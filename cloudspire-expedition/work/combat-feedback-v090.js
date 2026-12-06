/* Combat feedback is cosmetic except for a short, capped simulation hit stop. */
let combatFeedback=[],impactStop=0,impactCooldown=0,impactSoundCooldown=0,playerHurtFlash=0,shieldFlash=0;
function feedbackAdd(f){combatFeedback.push({...f,life:f.life||.3,maxLife:f.life||.3});if(combatFeedback.length>96)combatFeedback.splice(0,combatFeedback.length-96);}
function feedbackHit(e,dmg,angle,critical=false,melee=false){if(!e||!Number.isFinite(dmg)||dmg<=0)return;const c=rogueAttackCenter(e),heavy=dmg>=3||melee;
 feedbackAdd({kind:'hit',x:c.x,y:c.y,angle,dmg,critical,heavy,life:heavy?.32:.23,color:critical?'#fff3a0':melee?'#bdfaff':'#ffe7c2'});
 if(heavy&&impactCooldown<=0){impactStop=Math.max(impactStop,melee?.028:.022);impactCooldown=.11;shake=Math.max(shake,Math.min(4,dmg*.45));}
 if(impactSoundCooldown<=0){sound(heavy?150:490,heavy?.055:.025,heavy?'triangle':'square',heavy?.025:.012,heavy?65:280);impactSoundCooldown=.055;}
}
const feedbackHitBase=rogueOnProjectileHit;rogueOnProjectileHit=function(b,e){feedbackHitBase(b,e);feedbackHit(e,b.lastImpactDamage??b.dmg,Math.atan2(b.vy,b.vx),!!b.criticalHit);};
const feedbackMeleeBase=rogueMeleeDamage;rogueMeleeDamage=function(base,w,e){const raw=feedbackMeleeBase(base,w,e),amount=e===boss?archetypeIncomingBossDamage(raw,{kind:'melee'}):ecologyIncomingDamage(e,raw,{kind:'melee',x:player.x,y:player.y}),angle=attackWorldAngle(meleeAim,meleeFacing);feedbackHit(e,amount,angle,raw>base*1.01,true);return amount;};
const feedbackDieBase=dieEnemy;dieEnemy=function(e){if(!e.dead){const c=rogueAttackCenter(e);feedbackAdd({kind:'kill',x:c.x,y:c.y,color:e.type==='bomber'?'#ff966d':'#8fe9ef',life:.45});}return feedbackDieBase(e);};
const feedbackBossBase=finishBoss;finishBoss=function(){if(!boss.dead){feedbackAdd({kind:'kill',x:boss.x+boss.w/2,y:boss.y+boss.h/2,color:'#ffe49c',life:.8,boss:true});impactStop=.06;shake=Math.max(shake,8);}return feedbackBossBase();};
const feedbackDamageBase=damage;damage=function(...args){const hp=player.hp,shield=player.shield;feedbackDamageBase(...args);if(player.hp<hp)playerHurtFlash=.3;else if(shield>0&&shieldFlash<=0)shieldFlash=.15;};
const feedbackFireBase=fireBullet;fireBullet=function(...args){const w=weaponDef(),ok=feedbackFireBase(...args);if(ok===false)return false;const aim=aimDirection(),m=gunMuzzleWorld(player.x,player.y,player.dir,aim),a=attackWorldAngle(args[0]??aim);
 feedbackAdd({kind:'muzzle',x:m.x,y:m.y,angle:a,color:roguePatternColors[w.pattern]||'#ffe49d',heavy:gunHandling(w).kick>.1,life:.065});
 if(['straight','spread','burst','drill','needle'].includes(w.pattern))feedbackAdd({kind:'shell',x:player.x+7,y:player.y+10,vx:-player.dir*25,vy:-60,life:.6,color:'#d5ac63'});
 if(w.pattern==='beam'||w.pattern==='charge')sound(620,.08,'sine',.016,180);else if(['explosive','drill','cluster','spread'].includes(w.pattern))sound(105,.09,'sawtooth',.025,42);
 return ok;
};
const feedbackUpdateBase=update;update=function(dt){if(state==='playing'){
 impactCooldown=Math.max(0,impactCooldown-dt);impactSoundCooldown=Math.max(0,impactSoundCooldown-dt);playerHurtFlash=Math.max(0,playerHurtFlash-dt);shieldFlash=Math.max(0,shieldFlash-dt);
 for(const f of combatFeedback){f.life-=dt;if(f.kind==='shell'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=180*dt;}}
 combatFeedback=combatFeedback.filter(f=>f.life>0);
 if(impactStop>0){impactStop=Math.max(0,impactStop-dt);return;}
 }feedbackUpdateBase(dt);};
function drawCombatFeedback(){ctx.save();for(const f of combatFeedback){const t=1-f.life/f.maxLife;ctx.globalAlpha=Math.max(0,1-t);ctx.strokeStyle=f.color;ctx.fillStyle=f.color;ctx.lineWidth=f.heavy?1.3:.8;
 if(f.kind==='shell'){rect(f.x,f.y,2,1,f.color);continue;}
 if(f.kind==='muzzle'){const len=f.heavy?12:7;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(len,-2);ctx.lineTo(len*.55,0);ctx.lineTo(len,2);ctx.closePath();ctx.fill();rect(-1,-1,3,2,'#fff8de');ctx.restore();continue;}
 if(f.kind==='hit'){const length=(f.heavy?17:10)*t+3;for(let i=0;i<5;i++){const a=f.angle+(i-2)*.65,r=2+t*(f.heavy?12:6);ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r);ctx.lineTo(f.x+Math.cos(a)*(r+length*.4),f.y+Math.sin(a)*(r+length*.4));ctx.stroke();}
  ctx.beginPath();ctx.moveTo(f.x-4*(1-t),f.y);ctx.lineTo(f.x+4*(1-t),f.y);ctx.moveTo(f.x,f.y-4*(1-t));ctx.lineTo(f.x,f.y+4*(1-t));ctx.stroke();
  if(f.critical||f.heavy)text((f.critical?'暴击 ':'')+Number(f.dmg.toFixed(1)),f.x,f.y-10-t*16,f.critical?7:6,f.color,'center');
 }else if(f.kind==='kill'){const r=(f.boss?50:23)*t+3;ctx.beginPath();ctx.arc(f.x,f.y,r,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;rect(f.x+Math.cos(a)*r-1,f.y+Math.sin(a)*r-1,f.boss?4:2,f.boss?3:2,f.color);}}
 }ctx.restore();}
const feedbackWorldBase=drawRogueWorld;drawRogueWorld=function(){feedbackWorldBase();drawCombatFeedback();};
const feedbackHudBase=drawRogueHud;drawRogueHud=function(){feedbackHudBase();if(playerHurtFlash>0||shieldFlash>0){ctx.save();ctx.globalAlpha=Math.min(.5,(playerHurtFlash||shieldFlash)*1.5);const c=playerHurtFlash>0?'#ff735f':'#91ebfa';rect(0,0,W,3,c);rect(0,H-3,W,3,c);rect(0,0,3,H,c);rect(W-3,0,3,H,c);ctx.restore();}};
const feedbackBeginBase=begin;begin=function(...args){combatFeedback=[];impactStop=impactCooldown=impactSoundCooldown=playerHurtFlash=shieldFlash=0;return feedbackBeginBase(...args);};
function drawCombatProjectile(b){if(b.rogueDormant&&!(b.variant==='chase_mine'&&b.rogueAge>=.4)){ctx.save();ctx.globalAlpha=.45;ctx.strokeStyle=b.color||'#fff2aa';ctx.strokeRect(b.x-2,b.y-2,8,8);ctx.restore();return;}
 const x=b.x+b.w/2,y=b.y+b.h/2,a=Math.atan2(b.vy,b.vx),p=b.roguePattern||'straight',c=b.color||'#fff1bf';ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=1;
 if(['beam','needle','drill'].includes(p)){ctx.globalAlpha=.22;rect(-14,-2,p==='beam'?30:18,4,c);ctx.globalAlpha=1;rect(-8,-.5,p==='beam'?24:12,1,'#f2ffff');if(p==='drill'){ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-4);ctx.lineTo(-2,0);ctx.lineTo(-5,4);ctx.closePath();ctx.fill();}}
 else if(['boomerang','orbit','mine','cluster'].includes(p)){ctx.rotate(tick*12);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);rect(0,-1,p==='cluster'?5:4,2,c);}rect(-1,-1,2,2,'#fff9e4');if(p==='mine'){ctx.strokeRect(-4,-4,8,8);}}
 else if(p==='flame'||p==='poison'||p==='vortex'){ctx.globalAlpha=.32;ctx.beginPath();ctx.arc(-3,0,p==='vortex'?9:6,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.85;ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();rect(0,-1,2,2,'#fff4b0');}
 else if(p==='ice'||p==='charge'){ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(0,-3);ctx.lineTo(-5,0);ctx.lineTo(0,3);ctx.closePath();ctx.fill();rect(-1,-.5,4,1,'#f2ffff');}
 else if(p==='chain'||p==='wave'||p==='pulse'){ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-4,-2);ctx.lineTo(-1,2);ctx.lineTo(4,-1);ctx.lineTo(7,0);ctx.stroke();}
 else if(p==='explosive'){rect(-4,-2,7,4,'#9c7359');rect(1,-2,4,4,c);rect(-6,-1,2,2,'#ffe49b');}
 else {ctx.globalAlpha=.35;rect(-10,-1,10,2,c);ctx.globalAlpha=1;rect(-2,-1,5,2,c);rect(2,-.5,2,1,'#fff9df');}
 ctx.restore();}
const detailEnemyBase=drawEnemy;drawEnemy=function(e){detailEnemyBase(e);ctx.save();
 if(e.type==='walker'||e.type==='elite'){rect(e.x+2,e.y+5,2,2,'#a7b8c2');rect(e.x+e.w-4,e.y+5,2,2,'#a7b8c2');rect(e.x+5,e.y+12,e.w-10,1,'#343c55');}
 else if(e.type==='drone'){rect(e.x+1,e.y+2,3,1,'#cddce1');rect(e.x+e.w-4,e.y+2,3,1,'#cddce1');rect(e.x+4,e.y+e.h,2,3+Math.sin(tick*20)*1.5,'#90e4e7');rect(e.x+e.w-6,e.y+e.h,2,3+Math.cos(tick*20)*1.5,'#90e4e7');}
 else if(e.type==='charger'){for(let i=0;i<3;i++)rect(e.x+2+i*5,e.y+e.h-2,3,2,'#9c929a');}
 else if(e.type==='turret'){rect(e.x+1,e.y+e.h-2,4,2,'#a7b8c2');rect(e.x+e.w-5,e.y+e.h-2,4,2,'#a7b8c2');}
 else{rect(e.x+3,e.y+2,2,3,'#e1b397');rect(e.x+e.w-5,e.y+e.h-5,2,3,'#e1b397');}
 if(e.hp>0&&e.hp<e.maxHp){rect(e.x,e.y-5,e.w,2,'#283148');rect(e.x,e.y-5,e.w*Math.max(0,e.hp/e.maxHp),1,e.rogueFrost>0?'#a0efff':'#e9b777');}
 if(e.rogueDots){let i=0;for(const k of Object.keys(e.rogueDots)){rect(e.x+i*4,e.y-9,3,2,k==='burn'?'#ffab72':k==='poison'?'#a1dc77':'#ec7994');i++;}}
 ctx.restore();};
const detailBossBase=drawBoss;drawBoss=function(){detailBossBase();if(!boss||boss.dead)return;const b=boss;ctx.save();ctx.translate(b.x+(b.dir>0?b.w:0),b.y);ctx.scale(b.dir>0?-1:1,1);
 if(b.type==='guard'){for(const x of [4,36])for(const y of [4,35]){rect(x,y,3,3,'#222d43');rect(x,y,2,1,'#bac6c7');}for(let i=0;i<4;i++)rect(12+i*5,27,2,2,'#37475d');rect(-10,27,4,2,'#ffe2a0');}
 else if(b.type==='furnace'){for(const x of [6,34]){rect(x,10,3,28,'#422938');rect(x+1,12,1,24,'#e5a46b');}for(let i=0;i<3;i++)rect(16+i*5,5,2,3,'#f1c78d');}
 else{for(const x of [1,37]){rect(x,18,6,2,'#a5d5da');rect(x,28,6,2,'#9baac7');}rect(19,16,5,1,'#fff3c9');}
 ctx.restore();};
