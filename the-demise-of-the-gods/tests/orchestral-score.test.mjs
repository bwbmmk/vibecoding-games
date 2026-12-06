import test from 'node:test';
import assert from 'node:assert/strict';
import {OrchestralPlayer,AmbientPlayer,ScoreBufferCache,SCORE_TRACKS,sceneScore,sceneAmbience} from '../src/orchestral-score.js';
import {Soundscape} from '../src/audio.js';

function scoreMock(cache={get:async()=>({duration:80})}){
  const sources=[];
  const param=()=>({value:0,events:[],cancelScheduledValues(at){this.events.push(['cancel',at]);},setValueAtTime(value,at){this.events.push(['set',value,at]);},linearRampToValueAtTime(value,at){this.events.push(['linear',value,at]);},setTargetAtTime(value,at){this.events.push(['target',value,at]);}});
  const ctx={currentTime:10,createGain:()=>({gain:param(),connect(){},disconnect(){}}),createBufferSource(){const source={playbackRate:{value:1},connect(){},disconnect(){},start(...args){this.startArgs=args;},stop(at){this.stopAt=at;}};sources.push(source);return source;}};
  const statuses=[],player=new OrchestralPlayer(ctx,ctx.createGain(),{cache,onStatus:(id,state)=>statuses.push([id,state])});
  return{player,ctx,sources,statuses};
}

test('scene selection follows actual levels, three boss stages and ending',()=>{
  assert.equal(sceneScore({mode:'menu',levelId:'finale'}),'ash');
  for(const [levelId,id]of Object.entries({prologue:'ash',district:'village',covenant:'domains',fate:'memory',dawn:'pursuit',finale:'pursuit'}))assert.equal(sceneScore({levelId}),id);
  assert.equal(sceneScore({levelId:'dawn',chapter:3}),'pursuit');
  for(const levelId of ['boss-practice','covenant-boss-practice','dawn-boss-practice'])assert.equal(sceneScore({levelId}),'king1');
  for(const levelId of ['district','covenant','dawn'])assert.equal(sceneScore({levelId,battle:true}),'king1');
  assert.equal(sceneScore({levelId:'district',battle:false}),'village');
  assert.equal(sceneScore({levelId:'covenant',battle:false}),'domains');
  assert.equal(sceneScore({levelId:'finale',battle:true,bossStage:2}),'king3');
  assert.deepEqual([0,1,2].map(bossStage=>sceneScore({levelId:'finale',bossStage})),['king1','king2','king3']);
  assert.equal(sceneScore({ending:true,bossStage:2}),'embers');
});

test('switching uses bounded native-speed sources and a real 1.6 second crossfade',async()=>{
  const{player,ctx,sources}=scoreMock();await player.select('ash');const first=player.current;
  ctx.currentTime=14;await player.select('village');
  const second=player.current;assert.equal(player.nodes.size,2);
  assert.equal(first.source.stopAt,second.at+1.6+.02);
  assert.deepEqual(second.gain.gain.events.find(e=>e[0]==='linear'),['linear',SCORE_TRACKS.village.gain,second.at+1.6]);
  await player.select('domains');assert.ok(player.nodes.size<=2);
  assert.ok(sources.every(source=>source.playbackRate.value===1));
  const count=sources.length;await player.select('domains');assert.equal(sources.length,count);
});

test('loop seam schedules overlapping tails without re-decoding or changing pitch',async()=>{
  let loads=0;const{player,ctx,sources}=scoreMock({get:async()=>{loads++;return{duration:80};}});
  await player.select('ash');const first=player.current;ctx.currentTime=first.end-1.7;player.tick();
  assert.equal(sources.length,2);assert.equal(player.current.at,first.end-1.6);assert.equal(player.current.offset,0);assert.equal(loads,1);
  assert.equal(first.source.stopAt,player.current.at+1.6+.02);
  player.tick();assert.equal(sources.length,2);
});

test('pause resumes from the audible offset even when a future loop node is scheduled',async()=>{
  const{player,ctx,sources}=scoreMock();await player.select('ash');const first=player.current;
  ctx.currentTime=first.end-1.7;player.tick();assert.ok(player.current.at>ctx.currentTime);
  const expected=ctx.currentTime-first.at;player.pause(true);assert.ok(Math.abs(player.offset-expected)<1e-8);
  assert.ok(sources.every(source=>source.stopAt<=ctx.currentTime+.06));
  ctx.currentTime+=20;player.pause(false);assert.equal(player.current.offset,expected);
});

test('pending tracks cannot start after mute, retry or a newer chapter selection',async()=>{
  const pending=new Map(),cache={get:(_ctx,id)=>new Promise(resolve=>pending.set(id,resolve))};
  const{player,sources,statuses}=scoreMock(cache);const old=player.select('ash'),newer=player.select('village');
  pending.get('ash')({duration:80});await old;assert.equal(sources.length,0);
  pending.get('village')({duration:80});await newer;assert.equal(sources.length,1);assert.equal(player.current.id,'village');
  const retry=player.select('memory');player.stop();pending.get('memory')({duration:80});await retry;
  assert.equal(sources.length,1);assert.ok(!statuses.some(([id,state])=>id==='memory'&&state==='ready'));
});

test('failed load restores the procedural score and a later retry succeeds',async()=>{
  let fail=true;const{player,statuses}=scoreMock({get:async()=>{if(fail)throw Error('decode failed');return{duration:80};}});
  await player.select('ash');assert.equal(player.status,'failed');assert.equal(player.current,null);
  fail=false;await player.select('ash');assert.equal(player.status,'ready');assert.ok(player.current);
  const audio=new Soundscape();audio.enabled=true;audio.ctx={currentTime:1};let target;
  audio.synthBus={gain:{setTargetAtTime(value){target=value;}}};audio.orchestra=player;
  audio.refreshScoreStatus();assert.equal(target,0);
  player.current=null;player.status='failed';audio.refreshScoreStatus();assert.equal(target,1);
  assert.ok(statuses.some(([,status])=>status==='failed'));
});

test('LRU bounds decoded PCM by bytes, shares in-flight work and retries failures',async()=>{
  const fetchOriginal=globalThis.fetch;let calls=0,decodes=0,fail=false;
  globalThis.fetch=async()=>{calls++;return{ok:!fail,arrayBuffer:async()=>new ArrayBuffer(8)};};
  const ctx={decodeAudioData:async()=>{decodes++;return{duration:80,length:100,numberOfChannels:2,sampleRate:44100};}},cache=new ScoreBufferCache(2,1700);
  try{
    const[a,b]=await Promise.all([cache.get(ctx,'ash'),cache.get(ctx,'ash')]);assert.equal(a,b);assert.equal(calls,1);assert.equal(decodes,1);
    await cache.get(ctx,'village');await cache.get(ctx,'domains');assert.equal(cache.ready.size,2);assert.equal(cache.bytes,1600);assert.ok(!cache.ready.has('ash'));
    fail=true;await assert.rejects(cache.get(ctx,'memory'));assert.ok(!cache.pending.has('memory'));
    fail=false;await cache.get(ctx,'memory');assert.ok(cache.ready.has('memory'));assert.ok(cache.bytes<=1700);
    const abort=new AbortController();abort.abort();await assert.rejects(cache.get(ctx,'memory',abort.signal));
  }finally{globalThis.fetch=fetchOriginal;}
});

test('queued decode is cancelled before work and decode operations remain serial',async()=>{
  const fetchOriginal=globalThis.fetch;globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
  let release,decodes=0;const ctx={decodeAudioData:()=>{decodes++;return new Promise(resolve=>release=resolve);}},cache=new ScoreBufferCache(),abort=new AbortController();
  try{
    const one=cache.get(ctx,'ash');await new Promise(resolve=>setImmediate(resolve));
    const two=cache.get(ctx,'memory',abort.signal),rejected=assert.rejects(two);await new Promise(resolve=>setImmediate(resolve));assert.equal(decodes,1);
    abort.abort();release({duration:80,length:8,numberOfChannels:2});await one;await rejected;assert.equal(decodes,1);assert.ok(!cache.ready.has('memory'));
  }finally{globalThis.fetch=fetchOriginal;}
});

test('sample layers reject stale actions and keep voice count bounded',async()=>{
  const{ctx,sources}=scoreMock(),audio=new Soundscape();audio.ctx=ctx;audio.enabled=true;
  for(const key of ['music','effects','readingBus','scoreBus'])audio[key]=ctx.createGain();
  let release;audio.sampleCache={get:()=>new Promise(resolve=>release=resolve)};
  const stale=audio.playSample('sfx-metal');audio.resetPresentation();release({duration:.1});await stale;assert.equal(sources.length,0);
  audio.sampleCache={get:async()=>({duration:.1})};
  for(let i=0;i<12;i++){ctx.currentTime+=.1;await audio.playSample('sfx-metal');}
  assert.equal(audio.sampleNodes.size,8);audio.pause(true);assert.equal(audio.sampleNodes.size,0);
});

test('ambient selection uses ferry and harbor scenery with separate quiet wind elsewhere',()=>{
  assert.equal(sceneAmbience({levelId:'district',chapter:2}),'ambience-sea');
  assert.equal(sceneAmbience({levelId:'covenant',chapter:1}),'ambience-sea');
  assert.equal(sceneAmbience({sceneName:'tideHarbor'}),'ambience-sea');
  assert.equal(sceneAmbience({levelId:'district',chapter:0}),'ambience-wind');
});

test('ambient loop is native speed, bounded and quieter in battle, with offsets on resume',async()=>{
  const{ctx,sources}=scoreMock(),bus=ctx.createGain(),ambient=new AmbientPlayer(ctx,bus,{cache:{get:async()=>({duration:15})}});
  await ambient.select('ambience-wind');assert.equal(sources.length,1);assert.equal(ambient.current.source.loop,true);assert.equal(ambient.current.source.playbackRate.value,1);
  ambient.mix(true);assert.equal(ambient.current.gain.gain.events.at(-1)[1],SCORE_TRACKS['ambience-wind'].gain*.28);
  ctx.currentTime+=7;ambient.pause(true);assert.equal(ambient.offset,7);assert.equal(ambient.current,null);
  ctx.currentTime+=10;ambient.pause(false);assert.equal(ambient.current.source.startArgs[1],7);
  await ambient.select('ambience-sea');await ambient.select('ambience-wind');assert.ok(ambient.nodes.size<=2);
});

test('ambient async work cannot play after mute or a newer scenery, and failures are silent',async()=>{
  const{ctx,sources}=scoreMock(),pending=new Map(),ambient=new AmbientPlayer(ctx,ctx.createGain(),{cache:{get:(_ctx,id)=>new Promise(resolve=>pending.set(id,resolve))}});
  const wind=ambient.select('ambience-wind'),sea=ambient.select('ambience-sea');pending.get('ambience-wind')({duration:15});await wind;assert.equal(sources.length,0);
  ambient.stop();pending.get('ambience-sea')({duration:15});await sea;assert.equal(sources.length,0);
  ambient.enabled=true;ambient.cache={get:async()=>{throw Error('optional ambience unavailable');}};await ambient.select('ambience-wind');assert.equal(ambient.current,null);
});

test('journal and real pause suppress ambience; effects volume zero controls its bus',async()=>{
  const{ctx}=scoreMock(),audio=new Soundscape();audio.ctx=ctx;audio.enabled=true;
  for(const key of ['music','effects','readingBus','scoreBus'])audio[key]=ctx.createGain();
  audio.ambient=new AmbientPlayer(ctx,audio.effects,{cache:{get:async()=>({duration:15})}});
  audio.setScene({levelId:'district',chapter:2});await new Promise(resolve=>setImmediate(resolve));assert.equal(audio.ambient.current.id,'ambience-sea');
  audio.setEffectsVolume(0);assert.equal(audio.ambient.bus,audio.effects);assert.equal(audio.effects.gain.events.at(-1)[1],0);
  audio.journalOpen=true;audio.refreshAmbient();assert.equal(audio.ambient.current,null);assert.equal(audio.ambient.paused,true);
  audio.journalOpen=false;audio.refreshAmbient();assert.ok(audio.ambient.current);audio.pause(true);assert.equal(audio.ambient.current,null);
});
