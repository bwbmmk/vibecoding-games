/* Sweep the actual per-frame AABB translation; no extra simulation substeps. */
function playerProjectileContactTime(b,target){
 if(!b||!target)return Infinity;
 const x=Number.isFinite(b.previousX)?b.previousX:b.x,y=Number.isFinite(b.previousY)?b.previousY:b.y;
 const dx=b.x-x,dy=b.y-y,epsilon=1e-7;
 let enter=0,leave=1;
 for(const [p,d,lo,hi] of [[x,dx,target.x-b.w+epsilon,target.x+target.w-epsilon],[y,dy,target.y-b.h+epsilon,target.y+target.h-epsilon]]){
  if(Math.abs(d)<1e-12){if(p<lo||p>hi)return Infinity;continue;}
  let a=(lo-p)/d,c=(hi-p)/d;if(a>c)[a,c]=[c,a];enter=Math.max(enter,a);leave=Math.min(leave,c);if(enter>leave)return Infinity;
 }
 return enter>=0&&enter<=1?enter:Infinity;
}
function playerProjectileHits(b,target){return Number.isFinite(playerProjectileContactTime(b,target));}
function playerProjectileTargets(b){
 // Preserve original roster, but resolve contacts in travel order for one-use shots.
 const targets=[...enemies];if(boss?.active&&!boss.dead)targets.push(boss);
 return targets.filter(e=>!e.dead&&!b.hitSet.has(e===boss?'boss':e.id)).map(e=>({e,t:playerProjectileContactTime(b,e)})).filter(r=>Number.isFinite(r.t)).sort((a,c)=>a.t-c.t).map(r=>r.e);
}
function resolvePlayerProjectileHits(b){
 for(const e of playerProjectileTargets(b)){
  if(e.dead||b.life<=0||b.hitSet.has(e===boss?'boss':e.id)||!playerProjectileHits(b,e))continue;
  if(e===boss){
   if(!boss.active)continue;
   b.lastImpactDamage=archetypeIncomingBossDamage(primaryImpactDamage(b),b);boss.hp-=b.lastImpactDamage;boss.flash=.09;rogueOnProjectileHit(b,boss);b.hitSet.add('boss');addCharge(1);burst(b.x,b.y,colors.cream,4);
   if(!b.pierce)b.life=0;if(boss.hp<=0)finishBoss();
  }else{
   b.lastImpactDamage=ecologyIncomingDamage(e,primaryImpactDamage(b),b);e.hp-=b.lastImpactDamage;e.flash=.09;rogueOnProjectileHit(b,e);b.hitSet.add(e.id);burst(b.x,b.y,colors.cream,3);sound(660,.02,'square',.012);
   if(e.hp<=0)dieEnemy(e);if(!b.pierce)b.life=0;
  }
 }
}
