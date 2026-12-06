/* Primary anchor mines fly to a shot-local point, then arm; secondary mines still chase. */
function anchorMinePlan(b){
 const start={x:b.x+b.w/2,y:b.y+b.h/2},angle=b.rogueBaseAngle;
 let dx=Math.cos(angle)*110,dy=Math.sin(angle)*110;
 if(mouseAim.active&&!directionalAimHeld()){const p=mouseAimPoint(),length=Math.hypot(p.x-start.x,p.y-start.y);if(length>1){const distance=Math.max(45,Math.min(180,length));dx=(p.x-start.x)/length*distance;dy=(p.y-start.y)/length*distance;}}
 const target=Object.freeze({x:Math.max(8,Math.min(level.length-8,start.x+dx)),y:Math.max(12,Math.min(H-12,start.y+dy))});
 return {start:Object.freeze(start),target,duration:Math.max(.12,(.28+Math.hypot(target.x-start.x,target.y-start.y)/700)*150/Math.max(1,b.rogueSpeed)),age:0,phase:'flight',arm:.18};
}
const anchorFireBase=fireBullet;fireBullet=function(...args){const before=new Set(bullets),result=anchorFireBase(...args);for(const b of bullets)if(!before.has(b)&&b.rogueWeaponId==='minelayer'){b.anchorMine=anchorMinePlan(b);b.rogueDormant=true;}return result;};
const anchorStepBase=rogueProjectileStep;rogueProjectileStep=function(dt){
 if(!Number.isFinite(dt)||dt<=0)return anchorStepBase(dt);
 const mines=bullets.filter(b=>b.anchorMine&&b.life>0);for(const b of mines)b.roguePattern='straight';
 try{anchorStepBase(dt);}finally{for(const b of mines)b.roguePattern='mine';}
 for(const b of mines){
  if(b.life<=0)continue;const m=b.anchorMine;m.age+=dt;b.rogueDormant=true;
  const t=Math.min(1,m.age/m.duration),x=m.start.x+(m.target.x-m.start.x)*t,y=m.start.y+(m.target.y-m.start.y)*t-Math.sin(t*Math.PI)*20;
  b.vx=(x-b.w/2-b.x)/dt;b.vy=(y-b.h/2-b.y)/dt;
  if(t<1){m.phase='flight';continue;}
  if(m.phase==='flight'){m.phase='arming';continue;}
  if(m.phase==='arming'){m.arm=Math.max(0,m.arm-dt);if(m.arm>0)continue;m.phase='armed';}
  const near=rogueAttackTargets().some(e=>{const c=rogueAttackCenter(e);return Math.hypot(c.x-m.target.x,c.y-m.target.y)<29;});
  if(!b.rogueDetonated&&(near||b.life<=dt)){b.rogueDetonated=true;rogueAttackExplosion(m.target.x,m.target.y,48,b.dmg,null,b.color);b.life=0;}
 }
};
const anchorDrawBase=drawCombatProjectile;drawCombatProjectile=function(b){anchorDrawBase(b);if(!b.anchorMine||b.life<=0)return;const m=b.anchorMine;ctx.save();const cx=b.x+b.w/2,cy=b.y+b.h/2;ctx.globalAlpha=1;ctx.fillStyle='#142c3d';ctx.fillRect(cx-4,cy-4,8,8);ctx.strokeStyle='#ffe3a5';ctx.lineWidth=1;ctx.strokeRect(cx-4,cy-4,8,8);ctx.fillStyle=m.phase==='armed'?'#b6efcd':'#ffe3a5';ctx.fillRect(cx-1.5,cy-1.5,3,3);ctx.beginPath();for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){ctx.moveTo(cx+dx*4,cy+dy*4);ctx.lineTo(cx+dx*7,cy+dy*7);}ctx.stroke();ctx.strokeStyle=m.phase==='armed'?'#b6efcd':'#ffe3a5';ctx.lineWidth=.8;ctx.globalAlpha=m.phase==='armed'?.65:.35;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(m.target.x,m.target.y,29,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);if(m.phase==='flight'){ctx.beginPath();ctx.moveTo(b.x+b.w/2,b.y+b.h/2);ctx.lineTo(m.target.x,m.target.y);ctx.stroke();}else if(m.phase==='arming'){ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(m.target.x,m.target.y,8,-Math.PI/2,-Math.PI/2+(1-m.arm/.18)*Math.PI*2);ctx.stroke();}ctx.restore();};
WEAPONS.find(w=>w.id==='minelayer').desc='瞄准定点投射悬锚雷，落点距枪口45–180；飞行后武装0.18秒才感应29范围，48范围爆炸。落点开火锁定，到期也引爆；飞行与武装不伤害，可越过平台悬停；关卡边缘会收回落点。';
WEAPONS.find(w=>w.id==='burst').desc='三连依次小角度偏下、偏上、归零；逐发跟随当前鼠标方向，每发消耗一发弹匣。';


