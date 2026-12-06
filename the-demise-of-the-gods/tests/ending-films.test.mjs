import test from 'node:test';
import assert from 'node:assert/strict';
import {ENDING_FILMS,EndingFilmSession,endingFilmForPage} from '../src/ending-films.js';
import {endingAsset} from '../src/ending-media.js';

function filmMock(){
  const calls=[],param=()=>({cancelScheduledValues(){},setTargetAtTime(value){this.target=value;}});
  const audio={ctx:{currentTime:10},music:{gain:param()},effects:{gain:param()},master:{gain:param()},enabled:true,paused:false,allowTail:false,journalOpen:true,
    setJournal(value){this.journalOpen=value;calls.push(['journal',value]);},pause(paused,allowTail=false){this.paused=paused;this.allowTail=allowTail;calls.push(['pause',paused,allowTail]);}};
  const video={muted:true,volume:0,attrs:{},paused:true,ended:false,getAttribute(key){return this.attrs[key]??null;},set src(value){this.attrs.src=value;},get src(){return this.attrs.src;},removeAttribute(key){delete this.attrs[key];},load(){},play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;}};
  const prefs={muted:false,musicVolume:.55},states=[],session=new EndingFilmSession({video,audio,getPreferences:()=>prefs,onState:state=>states.push(state)});
  const film={...ENDING_FILMS.embers,src:'embers.webm',posterSrc:'embers.jpg'};return{audio,video,prefs,states,session,film,calls};
}

test('all three main and theater endings expose only their corresponding final scene',()=>{
  for(const [id,film]of Object.entries(ENDING_FILMS)){
    const main={levelId:'finale',phase:'ending',choice:id,index:film.pages-1};assert.equal(endingFilmForPage(main),film);
    assert.equal(endingFilmForPage({...main,index:film.pages-2}),null);assert.equal(endingFilmForPage({...main,creator:true}),null);
    const theater={phase:'theater',panel:{kind:'scene',picture:{level:'finale',phase:id,index:film.pages-1}}};assert.equal(endingFilmForPage(theater),film);
    assert.equal(endingFilmForPage({...theater,creator:true}),null);
    assert.equal(endingFilmForPage({...theater,nextPanel:{kind:'record',picture:theater.panel.picture}}),null);
    assert.equal(endingFilmForPage({...theater,panel:{...theater.panel,kind:'record'}}),film);
    assert.match(endingAsset(film.video),new RegExp(id+'-v2\\.webm$'));assert.match(endingAsset(film.poster),new RegExp(id+'-v2\\.jpg$'));
  }
  assert.equal(endingAsset('epilogue'),endingAsset('film-embers'));
  assert.equal(endingAsset('transfer'),'assets/ending/transfer.jpg');assert.equal(endingAsset('gate'),'assets/ending/gate.jpg');
});

test('playing isolates original score and ambience, follows preferences, and closes without changing preferences',async()=>{
  const{session,film,video,audio,prefs}=filmMock();await session.open(film);
  assert.equal(session.state,'playing');assert.equal(video.src,film.src);assert.equal(video.muted,false);assert.equal(video.volume,.55);
  assert.equal(audio.paused,true);assert.equal(audio.journalOpen,false);assert.equal(audio.music.gain.target,0);assert.equal(audio.effects.gain.target,0);assert.equal(audio.master.gain.target,0);
  prefs.musicVolume=.23;prefs.muted=true;session.syncPreferences();assert.equal(video.volume,.23);assert.equal(video.muted,true);assert.equal(audio.music.gain.target,0);
  session.close();assert.equal(session.state,'closed');assert.equal(video.src,undefined);assert.equal(video.paused,true);assert.equal(audio.paused,false);assert.equal(audio.journalOpen,true);assert.equal(audio.master.gain.target,.65);
  assert.deepEqual(prefs,{muted:true,musicVolume:.23});
});

test('ending restores audio once and allows explicit replay without a second settlement',async()=>{
  const{session,film,audio,calls,video}=filmMock();audio.paused=true;audio.allowTail=true;audio.journalOpen=false;await session.open(film);
  session.finish();assert.equal(session.state,'ended');assert.equal(audio.paused,true);assert.equal(audio.allowTail,true);assert.equal(audio.journalOpen,false);assert.equal(session.active,true);
  const count=calls.length;session.close();assert.equal(calls.length,count);
  await session.open(film);video.ended=true;session.finish();await session.play();assert.equal(session.state,'playing');assert.equal(video.currentTime,0);assert.equal(session.isolated,true);session.close();
});

test('reduced motion opens static storyboard and full text without loading or muting audio',async()=>{
  const{session,film,video,audio,calls}=filmMock();await session.open(film,{defer:true});
  assert.equal(session.state,'poster');assert.equal(video.src,undefined);assert.equal(video.poster,film.posterSrc);assert.equal(calls.length,0);assert.equal(audio.paused,false);assert.ok(film.transcript.length>200);
  await session.play();assert.equal(session.state,'playing');assert.equal(audio.paused,true);session.close();
});

test('load/play failure restores original sound and leaves an accessible error state',async()=>{
  const{session,film,video,audio}=filmMock();video.play=()=>Promise.reject(Error('unsupported decoder'));
  await session.open(film);assert.equal(session.state,'error');assert.equal(session.active,true);assert.equal(video.src,undefined);assert.equal(audio.paused,false);assert.equal(audio.journalOpen,true);
  video.play=()=>Promise.resolve();await session.play();assert.equal(session.state,'playing');session.fail();assert.equal(audio.paused,false);session.close();
});

test('late media promises cannot reopen or re-duck after close and skip',async()=>{
  const{session,film,video,audio,states}=filmMock();let reject;video.play=()=>new Promise((_,r)=>reject=r);
  const pending=session.open(film);session.close();reject(Error('late rejection'));await pending;
  assert.equal(session.state,'closed');assert.equal(audio.paused,false);assert.equal(states.at(-1),'closed');session.finish();session.fail();assert.equal(session.state,'closed');
});

test('opening another branch restores original-speed playback independently of prior accelerated QA',async()=>{
  const{session,film,video}=filmMock();await session.open(film);video.playbackRate=8;video.defaultPlaybackRate=8;session.close();
  await session.open({...film,id:'night',src:'night.webm'});assert.equal(video.playbackRate,1);assert.equal(video.defaultPlaybackRate,1);assert.equal(video.src,'night.webm');session.close();
});

for(const position of [0,12])test(`native controls replay after ended at ${position}s re-isolates sound without recursive play`,async()=>{
  const{session,film,video,audio,prefs}=filmMock();await session.open(film);session.finish();assert.equal(session.isolated,false);assert.equal(audio.paused,false);assert.equal(audio.journalOpen,true);
  video.currentTime=position;video.ended=false;video.paused=false;video.play=()=>{throw Error('nativePlay must not call play recursively');};prefs.musicVolume=.21;
  session.nativePlay();assert.equal(session.state,'playing');assert.equal(session.isolated,true);assert.equal(audio.paused,true);assert.equal(audio.journalOpen,false);assert.equal(video.currentTime,position);assert.equal(video.volume,.21);
  for(const bus of [audio.music,audio.effects,audio.master])assert.equal(bus.gain.target,0);
  session.close();assert.equal(audio.paused,false);assert.equal(audio.journalOpen,true);assert.equal(audio.master.gain.target,.65);
  video.paused=false;session.nativePlay();assert.equal(session.state,'closed');assert.equal(session.isolated,false);
});
