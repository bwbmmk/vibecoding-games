import assert from 'node:assert/strict';
import {call,wait,evaluate,click,screenshot,open,key,close} from './browser.mjs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

const url=pathToFileURL(path.resolve('outputs/横版射击Demo.html')).href;
const playing=()=>evaluate('state');
const stats=()=>evaluate('({state,x:player.x,y:player.y,hp:player.hp,ground:player.ground,kills,charge,elapsed,frames:Math.round(tick*60),cache:combatPolish.cache})');
async function until(test,ms=8000){
 const end=Date.now()+ms;
 do {const result=await test();if(result)return result;await wait(24);}while(Date.now()<end);
 throw Error('Condition did not become true '+JSON.stringify(await stats().catch(()=>null)));
}
async function shoot(at,held=false){
 const pt=await evaluate(`(()=>{const r=canvas.getBoundingClientRect(),p=${JSON.stringify(at)};return {x:r.left+(p.x-cam)/W*r.width,y:r.top+p.y/H*r.height}})()`);
 await call('Input.dispatchMouseEvent',{type:'mouseMoved',...pt});
 await call('Input.dispatchMouseEvent',{type:'mousePressed',...pt,button:'left',buttons:1,clickCount:1});
 if(!held)await call('Input.dispatchMouseEvent',{type:'mouseReleased',...pt,button:'left',buttons:0,clickCount:1});
 return pt;
}
async function aimAndClear(){
 const started=await evaluate('kills');
 const e=await evaluate('enemies.find(e=>!e.dead&&e.x>player.x+22&&e.x<cam+W-10&&Math.abs(e.y-player.y)<65)?.id');
 if(e===undefined)return;
 const deadline=Date.now()+3200;
 while(Date.now()<deadline){
  const enemy=await evaluate(`enemies.find(e=>e.id===${e}&&!e.dead)?[enemies.find(e=>e.id===${e}).x+7,enemies.find(e=>e.id===${e}).y+9]:null`);
  if(!enemy)break;
  await shoot({x:enemy[0],y:enemy[1]});await wait(120);
 }
 if(await evaluate('kills')>started)console.log('Engaged patrol',await stats());
}
async function walkTo(x){
 await key('KeyD',true);
 try {await until(()=>evaluate(`state!=='playing'||player.x>=${x}`),18000);}
 finally{await key('KeyD',false);}
}
async function jumpGap(edge,floor){
 await walkTo(edge-20);
 await key('KeyD',true);await key('Space',true);
 try {await until(()=>evaluate(`player.x>=${floor+9}&&player.ground`),3000);}
 finally{await key('KeyD',false);await key('Space',false);}
}
try{
 await call('Network.enable');await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await open(url);
 await evaluate('localStorage.clear()');await call('Page.reload');await wait(350);
 await screenshot('release-lobby');
 assert.equal(await evaluate("getComputedStyle(document.querySelector('.launch-card')).backgroundImage.startsWith('url(\"data:image/webp;')"),true);
 await click('#launch-game');await wait(150);await screenshot('release-brief');
 await click('[data-ex-mission]');await wait(720);await screenshot('release-combat');
 assert.equal(await playing(),'playing');
 const early=await stats();
 console.log('Start',early);
 assert.equal(await evaluate('CloudAudio.inspect().contextState'),'running');
 assert.equal(await evaluate('CloudAudio.inspect().timer'),true);
 await key('Escape',true);await key('Escape',false);await wait(100);
 assert.equal(await playing(),'paused');assert.equal(await evaluate('CloudAudio.inspect().timer'),false);
 await key('Escape',true);await key('Escape',false);await wait(100);
 assert.equal(await playing(),'playing');assert.equal(await evaluate('CloudAudio.inspect().timer'),true);
 const ammo=await evaluate('ammoFor().rounds');
 await shoot({x:300,y:211});
 await until(()=>evaluate('ammoFor().rounds') .then(n=>n===ammo-1));
 await walkTo(175);
 await key('KeyD',true);await key('Space',true);
 try {
  await until(()=>evaluate('player.x>=218'),1200);
  await key('KeyD',false);
  await until(()=>evaluate('player.ground&&combatPolish.cache.taken'));
 }finally{await key('KeyD',false);await key('Space',false);}
 assert.equal(await evaluate('charge>=35'),true);
 await screenshot('release-supply');
 const x=await evaluate('player.x');
 await key('ShiftLeft',true);await key('ShiftLeft',false);
 await wait(220);
 assert.ok((await evaluate('player.x'))-x>=42);
 await walkTo(305);await aimAndClear();
 await jumpGap(480,525);
 await walkTo(650);await aimAndClear();
 await jumpGap(915,960);
 await walkTo(1025);await aimAndClear();
 await jumpGap(1380,1425);
 await walkTo(1510);await aimAndClear();
 await walkTo(1847);
 await until(()=>evaluate("state==='reward'"));
 await wait(370);await screenshot('release-reward');
 await click('[data-ex-boon]');await until(()=>evaluate("state==='mission'&&EX_RUN.stageIndex===1"));
 await call('Page.reload');await wait(450);await click('#launch-game');
 assert.equal(await evaluate("state==='mission'&&EX_RUN.stageIndex===1&&EX_RUN.boons.length===1"),true);
 console.log('Natural mission clear, talent choice, reload',await evaluate('({state,stage:EX_RUN.stageIndex,boons:EX_RUN.boons,coins:save.coins})'));
} finally {close();}
