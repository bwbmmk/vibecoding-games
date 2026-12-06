/* Secondary weapons trade direct damage for timing, control and recovery. */
const SECONDARY_VARIANTS=[
 ['backup_scatter','two_beat','四发分两拍发射，第二拍外展，适合封住近处路线。'],
 ['triad','angle_burst','三连依次直射、偏上、偏下，扫过不同高度。'],
 ['lightpen','marked_aim','命中留下标记，下一束在准星附近小角度修正一次。'],
 ['seedgun','chase_mine','地雷武装后追向100范围内敌人，贴近才引爆。'],
 ['sparkgun','rescue_chain','电链优先跳向靠近玩家的敌人，用于解围。'],
 ['ripplegun','hesitate_wave','波浪弹飞行0.2秒后停顿0.18秒，再继续前进。'],
 ['torchgun','flame_parry','火焰能抵消一颗普通敌弹，抵消后自身消失。'],
 ['coldshot','ice_break','首发冻结，再次命中冻结目标会破冰增伤并解除冻结。'],
 ['dartgun','poison_spread','补中毒目标时，将毒传给100范围内一名未中毒敌人。'],
 ['twingun','hit_fork','首弹只在命中后分裂，向附近两名其它敌人分流。'],
 ['borer','drill_hold','首次命中后钻弹停留0.16秒压制，再继续贯穿。'],
 ['flashcap','charge_reaim','蓄能结束时朝260范围内最近敌人重瞄一次，随后直飞。'],
 ['clapgun','escape_pulse','脉冲到期展开推退圈，推开附近普通敌人以留出退路。'],
 ['pocket_cluster','fold_cluster','爆开子弹从外圈短暂收束，再向外散射。'],
 ['suture','needle_redirect','穿过首名目标后，朝180范围内另一目标转向一次。'],
 ['siphon','repair_return','命中放出维修光点，玩家接到后才恢复0.3装甲。'],
 ['flaregun','sticky_flare','命中贴附目标，0.45秒后爆炸，适合把火力带入敌群。']
];
for(const [id,perk,desc] of SECONDARY_VARIANTS){Object.assign(WEAPONS.find(w=>w.id===id),{perk,desc});ATTACK_INFO.perks[perk]=desc;}
let variantObjects=[],variantMark=null,variantTriad={tick:-99,index:0};
function variantNear(x,y,range,exclude=null,filter=()=>true){return rogueAttackTargets().filter(e=>e!==exclude&&filter(e)).map(e=>({e,c:rogueAttackCenter(e)})).filter(o=>Math.hypot(o.c.x-x,o.c.y-y)<range).sort((a,b)=>Math.hypot(a.c.x-x,a.c.y-y)-Math.hypot(b.c.x-x,b.c.y-y)).map(o=>o.e);}
function variantSetVelocity(b,angle,speed=b.rogueSpeed){b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;b.rogueBaseAngle=angle;}
function variantPush(e,amount){if(e===boss)return;const p=e.directorSupport,lo=p?p.x+6:0,hi=p?p.x+p.w-e.w-6:level.length-e.w;e.x=Math.max(lo,Math.min(hi,e.x+amount));}
function variantAdd(o){variantObjects.push(o);if(variantObjects.length>48)variantObjects.splice(0,variantObjects.length-48);}
const variantFireBase=fireBullet;fireBullet=function(...args){const w=weaponDef(),startingBurst=args[1]===true||burstLeft<=0,before=new Set(bullets);const ok=variantFireBase(...args);if(ok===false)return false;const list=bullets.filter(b=>!before.has(b));
 if(w.perk==='angle_burst'){variantTriad.index=startingBurst?0:(variantTriad.index+1)%3;variantTriad.tick=tick;}
 list.forEach((b,i)=>{b.rogueWeaponId=w.id;b.variant=w.perk;
  if(w.perk==='two_beat'){variantSetVelocity(b,b.rogueBaseAngle+(i%2?1:-1)*.08);if(i>=2){b.variantWait=.12;b.variantVelocity=[b.vx,b.vy];b.vx=b.vy=0;b.rogueDormant=true;b.life+=.12;}}
  if(w.perk==='angle_burst')variantSetVelocity(b,b.rogueBaseAngle+[0,-.3,.3][variantTriad.index]);
  if(w.perk==='marked_aim'&&variantMark&&!variantMark.dead){const c=rogueAttackCenter(variantMark),angle=Math.atan2(c.y-b.y,c.x-b.x),delta=Math.atan2(Math.sin(angle-b.rogueBaseAngle),Math.cos(angle-b.rogueBaseAngle));if(Math.abs(delta)<.55&&Math.hypot(c.x-b.x,c.y-b.y)<360)variantSetVelocity(b,angle);variantMark=null;}
  if(w.perk==='hit_fork')b.roguePattern='straight';
  if(w.perk==='chase_mine')b.rogueDormant=true; // Mines deal only their armed proximity explosion.
 });return ok;
};
const variantChildrenBase=rogueAttackChildren;rogueAttackChildren=function(b,...args){const before=new Set(bullets);variantChildrenBase(b,...args);for(const child of bullets)if(!before.has(child)){child.rogueWeaponId=b.rogueWeaponId;child.rogueDamageScale=b.rogueDamageScale||1;if(b.variant==='fold_cluster'){const a=Math.atan2(child.vy,child.vx);child.x+=Math.cos(a)*18;child.y+=Math.sin(a)*18;child.variantFold=.12;child.variantVelocity=[child.vx,child.vy];child.vx*=-.5;child.vy*=-.5;child.color='#ffbbdd';}}};
const variantHitBase=rogueOnProjectileHit;rogueOnProjectileHit=function(b,e){
 const perk=b.variant||b.roguePerk,pattern=b.roguePattern,c=rogueAttackCenter(e),frozen=(e.rogueFrost||0)>0,poisoned=!!e.rogueDots?.poison;
 // These variants replace the parent's immediate hit hook, not its base hit damage.
 if(['rescue_chain','repair_return','sticky_flare'].includes(perk)||perk==='ice_break'&&frozen)b.roguePattern='straight';
 variantHitBase(b,e);b.roguePattern=pattern;
 if(perk==='marked_aim'){variantMark=e;rogueAttackFXAdd(c.x,c.y,'#a8efff',12,.3);}
 if(perk==='rescue_chain'){let from=e,visited=new Set([e]);for(let i=0;i<3;i++){const a=rogueAttackCenter(from),pool=variantNear(a.x,a.y,105,null,t=>!visited.has(t));pool.sort((x,y)=>Math.hypot(x.x-player.x,x.y-player.y)-Math.hypot(y.x-player.x,y.y-player.y));const t=pool[0];if(!t)break;const q=rogueAttackCenter(t);rogueAttackFXAdd(a.x,a.y,'#b4faff',3,.18,q.x,q.y);rogueAttackDamage(t,b.dmg*.65);visited.add(t);from=t;}}
 if(perk==='ice_break'&&frozen){e.rogueFrost=0;e.stun=0;rogueAttackDamage(e,b.dmg);rogueAttackFXAdd(c.x,c.y,'#d3fbff',22,.3);burst(c.x,c.y,'#9adfff',12);}
 if(perk==='poison_spread'&&poisoned){const t=variantNear(c.x,c.y,100,e,t=>!t.rogueDots?.poison)[0];if(t){rogueAttackDOT(t,'poison',.8*(b.rogueDamageScale||1),4);const q=rogueAttackCenter(t);rogueAttackFXAdd(c.x,c.y,'#b0ed86',4,.25,q.x,q.y);}}
 if(perk==='hit_fork'&&!b.variantForked){b.variantForked=true;const pool=variantNear(c.x,c.y,190,e);for(let i=0;i<2;i++){const target=pool[i],q=target?rogueAttackCenter(target):null,a=q?Math.atan2(q.y-c.y,q.x-c.x):b.rogueBaseAngle+(i?1:-1)*.4;rogueAttackSpawn(c.x,c.y,a,300,b.dmg*.55,.65,'straight',{color:'#d4b8ff',rogueWeaponId:b.rogueWeaponId,hitSet:new Set([e===boss?'boss':e.id])});}b.life=0;}
 if(perk==='drill_hold'&&!b.variantHeld){b.variantHeld=true;b.variantWait=.16;b.variantVelocity=[b.vx,b.vy];b.vx=b.vy=0;e.stun=Math.max(e.stun||0,.16);}
 if(perk==='needle_redirect'&&!b.variantRedirected){b.variantRedirected=true;const t=variantNear(c.x,c.y,180,e)[0];if(t){const q=rogueAttackCenter(t);variantSetVelocity(b,Math.atan2(q.y-b.y,q.x-b.x));rogueAttackFXAdd(c.x,c.y,'#edffff',8,.18);}}
 if(perk==='repair_return')variantAdd({kind:'repair',x:c.x,y:c.y,life:2,amount:.3});
 if(perk==='sticky_flare'){variantAdd({kind:'flare',x:c.x,y:c.y,target:e,life:.45,dmg:b.dmg*.8});b.rogueDetonated=true;b.life=0;}
};
const variantStepBase=rogueProjectileStep;rogueProjectileStep=function(dt){if(!Number.isFinite(dt)||dt<=0)return;
 const mines=[];for(const b of bullets)if(b.variant==='chase_mine'){mines.push(b);b.roguePattern='straight';}
 variantStepBase(dt);
 for(const b of mines)b.roguePattern='mine';
 for(const b of bullets){if(b.life<=0)continue;const perk=b.variant||b.roguePerk;
  if(b.roguePattern==='charge')b.rogueDormant=b.rogueCharge>0;
  if(b.variantWait>0){b.variantWait=Math.max(0,b.variantWait-dt);if(b.variantWait===0){[b.vx,b.vy]=b.variantVelocity;b.rogueDormant=false;}else b.vx=b.vy=0;}
  if(b.variantFold>0){b.variantFold=Math.max(0,b.variantFold-dt);if(b.variantFold===0)[b.vx,b.vy]=b.variantVelocity;}
  if(perk==='hesitate_wave'&&b.rogueAge>=.2&&b.rogueAge<.38){b.vx=b.vy=0;}
  if(perk==='charge_reaim'&&b.rogueCharge<=0&&!b.variantReaimed){b.variantReaimed=true;const t=variantNear(b.x,b.y,260)[0];if(t){const q=rogueAttackCenter(t);variantSetVelocity(b,Math.atan2(q.y-b.y,q.x-b.x),b.rogueSpeed*1.3);}}
  if(perk==='chase_mine'){if(b.rogueAge<.4){b.vx*=Math.exp(-dt*8);b.vy*=Math.exp(-dt*8);}else{const t=variantNear(b.x,b.y,100)[0];if(t){const q=rogueAttackCenter(t),dist=Math.hypot(q.x-b.x,q.y-b.y);variantSetVelocity(b,Math.atan2(q.y-b.y,q.x-b.x),90);if(dist<18)b.life=0;}}if((b.life<=dt||b.life<=0)&&!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(b.x,b.y,48,b.dmg);b.life=0;}}
  if(perk==='flame_parry'){const s=shots.find(s=>s.life>0&&!s.unparryable&&segmentHitsBox({ax:b.x,ay:b.y,bx:b.x+b.vx*dt,by:b.y+b.vy*dt},s,4));if(s){s.life=0;b.life=0;rogueAttackFXAdd(s.x,s.y,'#ffdbad',9,.18);}}
  if(perk==='escape_pulse'&&b.life<=dt&&!b.variantExpanded){b.variantExpanded=true;for(const e of variantNear(b.x,b.y,55)){variantPush(e,Math.sign(e.x-b.x||player.dir)*24);if(e!==boss)e.stun=Math.max(e.stun||0,.3);}rogueAttackFXAdd(b.x,b.y,'#b7f2dd',55,.32);}
 }
 for(const o of variantObjects){o.life-=dt;if(o.kind==='repair'){if(o.life<=0)continue;const dx=player.x+7-o.x,dy=player.y+11-o.y,dist=Math.hypot(dx,dy);if(dist<9){const hp=player.hp;rogueAttackHeal(o.amount);const healed=player.hp-hp;if(healed>0&&typeof feedbackAdd==='function')feedbackAdd({kind:'recovery',x:player.x+7,y:player.y-5,amount:healed,color:'#b0efdc',life:.6});o.life=0;rogueAttackFXAdd(o.x,o.y,'#b0efdc',9,.2);}else if(dist>0){const move=Math.min(dist,180*dt);o.x+=dx/dist*move;o.y+=dy/dist*move;}}
  else if(o.kind==='flare'){if(o.target&&!o.target.dead){const c=rogueAttackCenter(o.target);o.x=c.x;o.y=c.y;}if(o.life<=0)rogueAttackExplosion(o.x,o.y,42,o.dmg,null,'#ffad7c');}}
 variantObjects=variantObjects.filter(o=>o.life>0);shots=shots.filter(s=>s.life>0);
};
const variantDrawBase=drawRogueWorld;drawRogueWorld=function(){variantDrawBase();for(const o of variantObjects){if(o.kind==='repair'){rect(o.x-2,o.y-1,5,3,'#b0efdc');rect(o.x,o.y-3,1,7,'#e4fff4');}else{rect(o.x-2,o.y-3,5,7,'#ffad7c');text('◆',o.x,o.y-7,6,'#ffdd91','center');}}if(variantMark&&!variantMark.dead){const c=rogueAttackCenter(variantMark);ctx.save();ctx.strokeStyle='#a8efff';ctx.lineWidth=1;ctx.strokeRect(c.x-8,c.y-8,16,16);ctx.restore();}};
const variantBeginBase=begin;begin=function(...args){variantObjects=[];variantMark=null;variantTriad={tick:-99,index:0};return variantBeginBase(...args);};
const variantClearBase=clearRogueTemporary;clearRogueTemporary=function(){variantObjects=[];variantMark=null;variantTriad={tick:-99,index:0};return variantClearBase();};
