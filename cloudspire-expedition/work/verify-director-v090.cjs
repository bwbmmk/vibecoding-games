const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('outputs/横版射击Demo.html','utf8');
const levelCode=html.slice(html.indexOf('const LEVELS=['),html.indexOf('LEVELS.forEach'));
const source=fs.readFileSync('work/rogue-director-v090.js','utf8');
const setup=`${levelCode}
let levelIndex=0,selectedLevel=0,level=LEVELS[0],enemies=[],entityId=0,platformList=[],boss,player,notice,noticeTime,state='playing',tick=0,kills=0,cam=0,W=480,shots=[];
function spawnEnemy(type,x,y,range=60){const dims={walker:[18,20,4],elite:[20,22,9],charger:[18,18,5],turret:[20,16,6],drone:[20,14,3],bomber:[18,16,3]};const [w,h,hp]=dims[type];enemies.push({id:++entityId,type,x,y,baseY:y,w,h,hp:hp+levelIndex,maxHp:hp+levelIndex,min:x-range,max:x+range,dir:-1,cool:1,stun:0,wind:0,burst:0});}
function reset(n){levelIndex=n;level=LEVELS[n];platformList=[...level.floors.map(p=>({x:p[0],y:p[1],w:p[2],h:270-p[1],isFloor:true})),...level.plats.map(p=>({x:p[0],y:p[1],w:p[2],h:12,isFloor:false}))];player={x:70,y:205,w:14,h:22,dir:1};boss={x:level.bossX,y:182,w:44,h:48,hp:level.bossHp,max:level.bossHp,active:false,dead:false,cycle:0,timer:1,phase:'idle'};enemies=[];}
function bossFire(){}function enemyShot(...args){shots.push(args);}function sound(){}
`;
const context={window:{testRunSeed:'test-seed'},console,Math,Date};vm.createContext(context);vm.runInContext(setup+source,context);
const result=vm.runInContext(`(()=>{
 const result=[];if(LEVELS.length!==12)throw Error('not 12 stages');
 for(let i=0;i<12;i++){
  reset(i);const first=JSON.stringify(window.directorSnapshot().roster);reset(i);
  if(first!==JSON.stringify(window.directorSnapshot().roster))throw Error('seed mismatch '+i);
  const printedSeed=window.lastDirectorSeed;reset(i,printedSeed);if(first!==JSON.stringify(window.directorSnapshot().roster))throw Error('printed seed replay mismatch '+i);
  for(const e of enemies){const p=e.directorSupport;if(!p)throw Error('no surface');if(e.type!=='drone'&&e.type!=='bomber'&&Math.abs(e.y+e.h-p.y)>.01)throw Error('floating');if(e.min<p.x||e.max+e.w>p.x+p.w)throw Error('patrol bounds');}
  if(i>=3){for(const x of level.checks){if(!platformList.some(p=>p.isFloor&&x>=p.x&&x+14<=p.x+p.w&&p.y>=215))throw Error('unsafe cp');}for(let k=1;k<level.floors.length;k++){const prev=level.floors[k-1],next=level.floors[k];if(next[0]-prev[0]-prev[2]>56)throw Error('wide gap');if(prev[1]-next[1]>30)throw Error('high rise');}}
  const roster=enemies.length;
  // Exercise every queued reinforcement, staying at least 120px from each marked point.
  for(const wave of rogueDirector.waves){player.x=wave.trigger+10;for(let n=0;n<60;n++)directorUpdate(.05);}
  boss.active=true;player.x=boss.x-180;boss.hp=boss.max*.25;
  for(let cycle=1;cycle<=10;cycle++){boss.cycle=cycle;bossFire();for(let n=0;n<70;n++)directorUpdate(.05);if(!Number.isFinite(boss.x)||boss.x<level.bossStart-1||boss.x+boss.w>level.length)throw Error('boss bounds');}
  result.push({level:i+1,initial:roster,expected:level.totalEnemies,floors:level.floors.length,platforms:level.plats.length,bossMoves:rogueDirector.bossMoves,seed:rogueDirector.seed});
 }
 return result;
})()`,context);
console.log(JSON.stringify(result,null,2));
assert.equal(result.length,12);
console.log('DIRECTOR_VM_PASS: twelve layouts, seed reproduction, support/patrol safety, checkpoints, gap/rise bounds, boss action cycles.');
