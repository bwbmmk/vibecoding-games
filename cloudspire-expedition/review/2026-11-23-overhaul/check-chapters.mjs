import assert from 'node:assert/strict';
import {call,wait,evaluate,click,screenshot,open,key,close} from './browser.mjs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const url=pathToFileURL(path.resolve('outputs/横版射击Demo.html')).href;
async function started(){
 await evaluate('if(Runtime.isFailed())throw Error(Runtime.diagnostics())');
 assert.equal(await evaluate('state'),'playing');
}
async function enter(){
 await click('#launch-game');await wait(260);await click('[data-ex-mission]');await wait(400);await started();
}
try{
 await open(url);
 await evaluate('localStorage.clear()');
 await call('Page.reload');await wait(310);
 // Branch from the real master signal only in this QA tab.
 await evaluate(`(()=>{
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(destination,...rest){
   if(destination instanceof AudioDestinationNode&&!window.qaAudioMeter){
    const analyser=this.context.createAnalyser();analyser.fftSize=512;
    connect.call(this,analyser);window.qaAudioMeter=analyser;
   }
   return connect.call(this,destination,...rest);
  };
 })()`);
 await enter();
 const levels=await evaluate(`(async()=>{
  const peaks=[];
  for(let i=0;i<18;i++){
   await new Promise(r=>setTimeout(r,40));
   const a=window.qaAudioMeter, samples=new Float32Array(a.fftSize);
   a.getFloatTimeDomainData(samples);peaks.push(Math.max(...samples.map(Math.abs)));
  }
  return peaks;
 })()`);
 assert.ok(Math.max(...levels)>.005&&Math.max(...levels)<.96,'nonzero mixed audio without clipping in the sample');
 await key('Escape',true);await key('Escape',false);await wait(320);
 assert.equal(await evaluate('CloudAudio.inspect().timer'),false);
 const silence=await evaluate(`(()=>{const a=qaAudioMeter,s=new Float32Array(a.fftSize);a.getFloatTimeDomainData(s);return Math.max(...s.map(Math.abs));})()`);
 assert.ok(silence<.007,'master output fades to silence when paused');
 await key('Escape',true);await key('Escape',false);await wait(180);
 assert.equal(await evaluate('CloudAudio.inspect().timer'),true);
 console.log('Web Audio master peak',Math.max(...levels),'paused peak',silence);
 await key('Escape',true);await key('Escape',false);await click('#round-settings');await wait(200);
 await evaluate(`(()=>{const s=document.getElementById('ex-sfx-vol');s.value=0;s.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 assert.equal(await evaluate('CloudAudio.inspect().sfxLevel'),0);
 await evaluate(`(()=>{const s=document.getElementById('ex-music-vol');s.value=30;s.dispatchEvent(new Event('input',{bubbles:true}));})()`);
 assert.equal(await evaluate('CloudAudio.inspect().musicLevel'),.3);
 await screenshot('release-audio-settings');
 await click('#close-menu');
 if(await evaluate('state')==='paused'){await key('Escape',true);await key('Escape',false);}
 // Chapter fixtures start through the campaign state machine. Only placement
 // near the arena and the early mission completions are controlled.
 for(let index=0;index<9;index++){
   await started();
   if(index===3||index===6) {await wait(220);await screenshot('release-chapter-'+(index/3+1));}
   if(index===2||index===5||index===8){
     await evaluate('(()=>{const x=boss.x-115;const floor=level.floors.find(([l,,w])=>x>l+12&&x<l+w-18)??level.floors.at(-1);player.x=Math.max(floor[0]+20,x);player.y=floor[1]-player.h;cam=player.x-135;player.inv=0;})()');
     await wait(1200);
     assert.equal(await evaluate('CloudAudio.inspect().mode'),'boss');
     assert.ok(await evaluate("boss.x>cam&&boss.x<cam+W&&!notice.includes('undefined')"));
     await screenshot('release-boss-'+((index+1)/3));
   }
   await evaluate('exCompleteStage()');
   if(index<8) await evaluate('exChooseBoon(EX_RUN.pending.ids[0],exFlowToken());exStartCampaignMission(exFlowToken())');
 }
 assert.equal(await evaluate('state'),'runend');
 await wait(380);
 await screenshot('release-ending');
 await evaluate('localStorage.clear()');await call('Page.reload');await wait(320);
 await call('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true});
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await wait(250);
 await screenshot('release-mobile-lobby');
 await enter();
 const fit=await evaluate(`(()=>{
  const width=window.innerWidth;
  const target=document.querySelector('[data-key="ShiftLeft"]');
  const r=target.getBoundingClientRect();
  return {width,doc:document.documentElement.scrollWidth,x:r.x+r.width/2,y:r.y+r.height/2,size:Math.min(r.width,r.height),visible:r.width>0&&r.bottom<=innerHeight};
 })()`);
 assert.ok(fit.doc<=fit.width&&fit.visible&&fit.size>=44,JSON.stringify(fit));
 await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fit.x,y:fit.y,id:1}]});
 await wait(90);
 await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.ok(await evaluate('combatPolish.evadeCooldown>.6'),'mobile evade button dispatches real touch input');
 await screenshot('release-mobile-combat');
 assert.equal(await evaluate('Runtime.isFailed()'),false);
 console.log('All 9 controlled mission screens; all 3 real boss-mode transitions; touch evade and narrow layout',fit);
} finally{close();}
