/* Standard difficulty. Reads exact state, writes input only between stage boundaries. */
const {makeGame}=require('../../work/harness-v050.cjs');
const g=makeGame();
let seed=20261123;
g.sandbox.Math=Object.create(Math);
g.sandbox.Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
g.run(`
function trialStep(){
 const feet=player.y+player.h, floor=player.stand;
 const threats=enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<315&&Math.abs(e.y-player.y)<85);
 const guard=boss.active&&!boss.dead;
 const target=guard?(bossCounterSources().map(x=>x.object).find(o=>o&&Math.abs(o.x-player.x)<290)||boss):
   threats.sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
 const aimX=target?target.x+target.w/2:player.x+200,aimY=target?target.y+target.h/2:player.y+11;
 mouseAim.active=true;mouseAim.held=!!target;mouseAim.sx=aimX-cam;mouseAim.sy=aimY;
 const incoming=shots.some(s=>{const t=.105,x=s.x+s.vx*t,y=s.y+s.vy*t;return x<player.x+player.w+10&&x+s.w>player.x-10&&y<feet+3&&y+s.h>player.y-4;});
 let axis=1;
 if(!guard&&target&&floor?.isFloor&&target.x>player.x+45&&target.x<player.x+205
  &&trialEngagement<90&&floor.x+floor.w-player.x>58){
  axis=0;trialEngagement++;
 }else if(!target||trialEngagement>=90&&trialEngagement<150)trialEngagement=target?trialEngagement+1:0;
 if(trialEngagement>=150)trialEngagement=0;
 if(guard){
  const arena=archetypeArena().p,left=arena.x+31,right=arena.x+arena.w-48;
  const desired=Math.max(left,Math.min(right,boss.x-145));
  axis=player.x<desired-12?1:player.x>desired+12?-1:0;
  if(incoming&&axis===0)axis=player.x>left+62?-1:1;
 }
 const drops=floor&&floor.isFloor&&axis>0&&floor.x+floor.w-(player.x+player.w)<12;
 const raised=floor&&floor.isFloor&&axis>0&&platformList.some(p=>p.isFloor&&p.x>floor.x&&p.x<player.x+player.w+23&&p.y<floor.y-8);
 keys.clear();pressed.clear();
 if(axis)keys.add(axis>0?'KeyD':'KeyA');
 keys.add('Space');
 if((drops||raised||incoming&&guard||trialStuck>8)&&player.ground){pressed.add('Space');trialStuck=0;}
 if(incoming&&combatPolish.evadeCooldown===0&&!drops&&(guard||floor&&floor.x+floor.w-player.x>100))pressed.add('ShiftLeft');
 if(incoming&&axis===0&&combatPolish.evadeCooldown>0&&player.ground)pressed.add('Space');
 if(target&&charge>=armorSkillCost())pressed.add('KeyK');
 if(shots.some(s=>Math.hypot(s.x-player.x,s.y-player.y)<26)&&!combatPolish.evadeTime)pressed.add('KeyE');
 if(player.hp<=2&&save.items.medkit)pressed.add('Digit1');
 if(!target&&ammoFor().rounds<7)pressed.add('KeyR');
 const old=player.x;update(1/60);
 trialStuck=player.ground&&axis&&Math.abs(player.x-old)<.3?trialStuck+1:0;
}
let trialStuck=0,trialEngagement=0;exStartCampaign('standard');exStartCampaignMission(exFlowToken());
`);
for(let index=0;index<9;index++){
 let finished=false;
 for(let attempt=0;attempt<2;attempt++){
  const r=g.run("trialStuck=trialEngagement=0;for(let i=0;i<9600&&state==='playing';i++)trialStep();JSON.stringify({state,elapsed:Math.round(elapsed),x:Math.round(player.x),hp:player.hp,kills,boss:Math.round(boss.hp),damage:damageHistory.map(d=>d.source.kind)})");
  console.log(index+1,attempt+1,r);
  const result=JSON.parse(r);
  if(result.state==='reward'||result.state==='runend'){finished=true;break;}
  if(result.state!=='dead')break;
  g.run('exContinueRun()');
 }
 if(!finished||g.run("state==='runend'"))break;
 g.run("(()=>{const talent=['power','armor','guard','energy','haste'].find(v=>EX_RUN.pending.ids.includes(v));exChooseBoon(talent,exFlowToken());exStartCampaignMission(exFlowToken());})()");
}
