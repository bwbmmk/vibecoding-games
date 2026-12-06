/* Phase cues read existing combat state; rendering never advances a timer. */
function secondaryPhaseCue(b){
 if(b.variant==='two_beat'&&b.variantWait>0)return {kind:'delay',progress:1-b.variantWait/.12,color:'#ffe3a5'};
 if(b.variant==='charge_reaim'&&b.rogueCharge>0)return {kind:'charge',progress:1-b.rogueCharge/.22,color:'#a8efff'};
 if(b.roguePattern==='boomerang')return {kind:b.rogueReturning?'return':'outward',progress:0,color:b.rogueReturning?'#b0efdc':'#ffe3a5'};
 return null;
}
const secondaryProjectileDrawBase=drawCombatProjectile;drawCombatProjectile=function(b){
 const cue=secondaryPhaseCue(b);if(!cue)return secondaryProjectileDrawBase(b);
 if(cue.kind==='outward'||cue.kind==='return')secondaryProjectileDrawBase(b);
 ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);ctx.strokeStyle=cue.color;ctx.lineWidth=.9;
 if(cue.kind==='charge'||cue.kind==='delay'){
  const p=Math.max(0,Math.min(1,cue.progress)),r=cue.kind==='charge'?7:5;
  ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,-Math.PI/2+p*Math.PI*2);ctx.stroke();
  rect(-1,-1,2,2,'#f4ffef');if(cue.kind==='delay'){rect(-2,-3,1,2,cue.color);rect(1,-3,1,2,cue.color);}
 }else{
  ctx.rotate(Math.atan2(b.vy,b.vx));ctx.beginPath();ctx.moveTo(-7,-3);ctx.lineTo(-4,0);ctx.lineTo(-7,3);ctx.stroke();
  if(cue.kind==='return'){ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.stroke();}
 }
 ctx.restore();
};
const secondaryWorldDrawBase=drawRogueWorld;drawRogueWorld=function(){secondaryWorldDrawBase();ctx.save();ctx.lineWidth=.8;
 for(const o of variantObjects){
  if(o.kind==='flare'){const p=Math.max(0,Math.min(1,1-o.life/.45));ctx.strokeStyle='#ffe3a5';ctx.beginPath();ctx.arc(o.x,o.y,7,-Math.PI/2,-Math.PI/2+p*Math.PI*2);ctx.stroke();}
  else if(o.kind==='repair'){ctx.strokeStyle='#b0efdc';ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(o.x-5,o.y);ctx.lineTo(o.x-9,o.y);ctx.stroke();ctx.globalAlpha=1;}
 }
 for(const f of combatFeedback)if(f.kind==='recovery'){ctx.globalAlpha=Math.max(0,f.life/f.maxLife);text('+'+Number(f.amount.toFixed(2)),f.x,f.y-(1-f.life/f.maxLife)*12,6,f.color,'center');}
 ctx.restore();
};
