/* Defense recovery is separate from attack speed. All blade cues use the real segment. */
let meleeDashMotion=null,meleeDashGuardCD=0,meleeShieldCD=0,meleeSwingSerial=0,meleeCues=[],meleeTrail=[];
function meleeCue(c){meleeCues.push({...c,life:c.life||.22,maxLife:c.life||.22});if(meleeCues.length>32)meleeCues.splice(0,meleeCues.length-32);}
const meleeStartFeelBase=rogueMeleeStart;rogueMeleeStart=function(w){
 meleeSwingSerial++;
 meleeStartFeelBase(['dash','guard'].includes(w.effect)?{...w,effect:'plain'}:w);
 if(w.effect==='dash'){
  const duration=Math.min(.1,meleeSwingDuration*.6),angle=attackWorldAngle(meleeAim,meleeFacing);
  meleeDashMotion={remaining:duration,duration,dx:22*Math.cos(angle)};
  if(meleeDashGuardCD<=0){player.inv=Math.max(player.inv||0,.09);meleeDashGuardCD=.65;meleeCue({kind:'dashGuard',x:player.x+7,y:player.y+11,color:'#b2f3e5',life:.09});}
 }
 if(w.effect==='guard'&&meleeShieldCD<=0){player.shield=Math.max(player.shield||0,.16);meleeShieldCD=.9;meleeCue({kind:'shield',x:player.x+7,y:player.y+11,color:'#a8e7ff',life:.16});}
};
const meleeCombatFeelBase=updateCombat;updateCombat=function(dt){
 if(state==='playing'&&Number.isFinite(dt)&&dt>=0){
  meleeDashGuardCD=Math.max(0,meleeDashGuardCD-dt);meleeShieldCD=Math.max(0,meleeShieldCD-dt);
  if(meleeDashMotion){const step=Math.min(dt,meleeDashMotion.remaining);movePlayerHorizontal(meleeDashMotion.dx*step/meleeDashMotion.duration);meleeDashMotion.remaining-=step;if(meleeDashMotion.remaining<=1e-8)meleeDashMotion=null;}
  for(const c of meleeCues)c.life-=dt;meleeCues=meleeCues.filter(c=>c.life>0);
  for(const c of meleeTrail)c.life-=dt;meleeTrail=meleeTrail.filter(c=>c.life>0);
 }
 meleeCombatFeelBase(dt);
 if(state==='playing'&&meleeRemaining>0&&meleeRemaining<meleeSwingDuration*.82&&meleeRemaining>meleeSwingDuration*.25){
  meleeTrail.push({...meleeSegmentWorld(player.x,player.y,meleeFacing),life:.07});if(meleeTrail.length>6)meleeTrail.shift();
 }
};
const meleeParryFeelBase=rogueParry;rogueParry=function(segment,w){
 const candidates=shots.filter(s=>s.life>0&&segmentHitsBox(segment,s,4));
 const n=meleeParryFeelBase(segment,w);
 let warning=false;
 for(const s of candidates){
  if(s.unparryable){if(s.meleeWarnSerial!==meleeSwingSerial){s.meleeWarnSerial=meleeSwingSerial;warning=true;meleeCue({kind:'blocked',x:s.x+s.w/2,y:s.y+s.h/2,color:'#ff927e',life:.16});}continue;}
  if(s.life<=0)meleeCue({kind:w.effect==='reflect'?'reflect':'parry',x:s.x+s.w/2,y:s.y+s.h/2,angle:Math.atan2(-s.vy,-s.vx),color:w.effect==='reflect'?'#b0f9e4':'#fff0b5'});
 }
 if(n>0){sound(w.effect==='reflect'?880:640,.04,'triangle',.018,420);impactStop=Math.max(impactStop,.018);}
 else if(warning)sound(120,.025,'triangle',.01,90);
 return n;
};
function clearMeleeFeel(){meleeDashMotion=null;meleeDashGuardCD=0;meleeShieldCD=0;meleeCues=[];meleeTrail=[];}
const meleeResetFeelBase=resetCombat;resetCombat=function(){clearMeleeFeel();return meleeResetFeelBase();};
const meleeClearFeelBase=clearRogueTemporary;clearRogueTemporary=function(){clearMeleeFeel();return meleeClearFeelBase();};
const meleeDrawFeelBase=drawRogueWorld;drawRogueWorld=function(){meleeDrawFeelBase();ctx.save();ctx.lineWidth=.8;
 for(const t of meleeTrail){ctx.globalAlpha=Math.max(0,t.life/.07)*.24;ctx.strokeStyle='#dfedff';ctx.beginPath();ctx.moveTo(t.ax,t.ay);ctx.lineTo(t.bx,t.by);ctx.stroke();}
 for(const c of meleeCues){const p=1-c.life/c.maxLife;ctx.globalAlpha=Math.max(0,1-p);ctx.strokeStyle=c.color;ctx.lineWidth=c.kind==='reflect'?1.5:1;
  if(['shield','dashGuard'].includes(c.kind)){ctx.beginPath();ctx.arc(player.x+7,player.y+11,c.kind==='shield'?17:13,0,Math.PI*2);ctx.stroke();continue;}
  ctx.save();ctx.translate(c.x,c.y);
  if(c.kind==='reflect'){ctx.rotate(c.angle);ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(11+p*6,0);ctx.lineTo(6+p*6,-4);ctx.moveTo(11+p*6,0);ctx.lineTo(6+p*6,4);ctx.stroke();}
  else if(c.kind==='blocked'){ctx.beginPath();ctx.moveTo(-4,-4);ctx.lineTo(4,4);ctx.moveTo(-4,4);ctx.lineTo(4,-4);ctx.stroke();}
  else {ctx.beginPath();ctx.arc(0,0,3+p*10,0,Math.PI*2);ctx.stroke();for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.beginPath();ctx.moveTo(Math.cos(a)*5,Math.sin(a)*5);ctx.lineTo(Math.cos(a)*(8+p*7),Math.sin(a)*(8+p*7));ctx.stroke();}}
  ctx.restore();
 }ctx.restore();};
WEAPONS.find(w=>w.id==='rushblade').desc='起挥后沿锁定刀向的水平分量平滑突进22；每0.65秒可触发0.09秒保护，上下突刺不横移。';
WEAPONS.find(w=>w.id==='aegis_blade').desc='起挥提供0.16秒护盾，独立防护恢复0.9秒；攻击加速不会连续刷新护盾。';
