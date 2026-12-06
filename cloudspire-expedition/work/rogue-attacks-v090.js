/* Projectile integration remains owned by the original update loop. */
const ATTACK_INFO={
 perks:{fifth_pierce:'rifle fifth shot pierces',energy_hit:'pistol hit restores 1 energy',armor_break:'revolver knockback and 3s +25% subsequent-hit mark',heat_ramp:'micro heat raises spread and changes tracer color; heat cools with time'},
 patterns:{straight:'single ballistic',spread:'simultaneous fan',burst:'original w.burst trigger scheduler',homing:'turn toward nearest target',explosive:'impact/expiry radial damage',beam:'long piercing fast projectile',ricochet:'reflect from platform/boundary',orbit:'circle player',mine:'decelerate/arm/proximity explosion',boomerang:'return to player',chain:'impact chains to nearby targets',wave:'sinusoidal lateral velocity',flame:'short spray and burn DOT',ice:'temporary stun and movement suppression',poison:'long DOT',split:'timed three-way split',drill:'wide piercing shot',charge:'visible charging delay then accelerated projectile',pulse:'broad pulse plus knockback',cluster:'impact/expiry radial child projectiles',needle:'fast narrow piercing shot',leech:'hit heals armor',vortex:'nearby target pull'},
 effects:{plain:'base melee hit',reflect:'parry returns enemy shots',heal:'heal .28 armor',energy:'gain 9 energy',frost:'freeze 1.2s',burn:'burn DOT',poison:'poison DOT',shock:'stun and electric splash',dash:'forward movement and brief invulnerability',pull:'pull target toward player',blast:'radial impact damage',guard:'temporary shield',execute:'bonus damage below 35% HP',chain:'jump damage to two targets',leech:'heal .15 and drain .7',split:'two blade waves',quake:'wide splash and stun',mark:'target takes extra hit damage',haste:'temporary movement buff',coin:'bonus coin once per victim per cooldown',bleed:'stacking bleed DOT',range:'catalog reach and tip blade wave',stun:'stun for weapon duration'},
 hooks:['rogueProjectileStep(dt) before original bullet integration','rogueOnProjectileHit(b,e) after base hit','rogueMeleeEffect(e,w) after base hit','rogueParry(segment,w) during swing','rogueCombatFXDraw() in world space'],limits:{fx:200,projectiles:700},mechanicsImplemented:true
};
let rogueAttackFX=[],rogueHasteRemaining=0,rogueAttackLastTick=-1,rogueRifleShots=0,rogueMicroHeat=0;
const roguePatternColors={homing:'#ffe18c',explosive:'#ffab78',beam:'#a8efff',ricochet:'#fff0b8',orbit:'#e1b2ff',mine:'#ffcb76',boomerang:'#c2f0e4',chain:'#aff7ff',wave:'#95e7ef',flame:'#ff8d5c',ice:'#9adfff',poison:'#a3e67c',split:'#d4b8ff',drill:'#c0d4ed',charge:'#fff4a6',pulse:'#b7f2dd',cluster:'#ffbd88',needle:'#e1f9ff',leech:'#ffadc5',vortex:'#bca2ff'};
function shotEffective(w){return w;}
function rogueAttackTargets(){const list=enemies.filter(e=>!e.dead);if(typeof boss!=='undefined'&&boss&&boss.active&&!boss.dead)list.push(boss);return list;}
function rogueAttackCenter(e){return{x:e.x+e.w/2,y:e.y+e.h/2};}
function rogueAttackFXAdd(x,y,color,r=8,life=.25,x2=null,y2=null){rogueAttackFX.push({x,y,color,r,life,maxLife:life,x2,y2});if(rogueAttackFX.length>200)rogueAttackFX.splice(0,rogueAttackFX.length-200);}
function rogueAttackDamage(e,amount){
 if(!e||e.dead||!Number.isFinite(amount)||amount<=0)return;
 e.hp-=e===boss?archetypeIncomingBossDamage(amount,{kind:'effect'}):amount;e.flash=.1;
 if(e.hp<=0){if(typeof boss!=='undefined'&&e===boss)finishBoss();else dieEnemy(e);}
}
function rogueAttackHeal(amount){if(!player||player.hp<=0)return;player.hp=Math.min(typeof maxArmor==='function'?maxArmor():8,player.hp+amount);}
function rogueAttackDOT(e,type,dps,duration,cap=4){if(!e||e.dead)return;e.rogueDots=e.rogueDots||{};const old=e.rogueDots[type];e.rogueDots[type]={cap:Math.max(cap,old?.cap||0),dps:type==='bleed'?Math.min(Math.max(cap,old?.cap||0),(old?.dps||0)+dps):Math.max(dps,old?.dps||0),life:Math.max(duration,old?.life||0)};}
function rogueAttackExplosion(x,y,radius,dmg,exclude=null,color='#ffc58a'){
 rogueAttackFXAdd(x,y,color,radius,.35);
 for(const e of rogueAttackTargets()){if(e===exclude)continue;const c=rogueAttackCenter(e);if(Math.hypot(c.x-x,c.y-y)<radius+Math.max(e.w,e.h)/3)rogueAttackDamage(e,dmg);}
}
function rogueAttackChain(e,dmg,count=3,radius=100){let current=e;const visited=new Set([e]);for(let n=0;n<count;n++){const a=rogueAttackCenter(current);let best=null,dist=radius;for(const t of rogueAttackTargets()){if(visited.has(t))continue;const c=rogueAttackCenter(t),d=Math.hypot(c.x-a.x,c.y-a.y);if(d<dist){dist=d;best=t;}}if(!best)break;const c=rogueAttackCenter(best);rogueAttackFXAdd(a.x,a.y,'#b5faff',4,.18,c.x,c.y);visited.add(best);rogueAttackDamage(best,dmg);current=best;}}
function rogueAttackSpawn(x,y,angle,speed,dmg,life,pattern='straight',extra={}){
 if(bullets.length>=700)return null;
 const size=pattern==='needle'?2:pattern==='drill'?7:4;
 const b={x:x-size/2,y:y-size/2,w:size,h:size,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,dmg,pierce:['beam','drill','needle','orbit','vortex'].includes(pattern),hitSet:new Set(),color:roguePatternColors[pattern]||'#fff1bf',roguePattern:pattern,rogueAge:0,rogueBaseAngle:angle,rogueSpeed:speed,trail:['beam','drill','charge','needle'].includes(pattern),...extra};bullets.push(b);return b;
}
fireBullet=function(direction=0){
 if(!player)return;const aim=typeof direction==='number'?direction:direction?-1:0,w=shotEffective(weaponDef()),pattern=w.pattern||'straight';
 const m=gunMuzzleWorld(player.x,player.y,player.dir,aim),base=aim<0?-Math.PI/2:aim>0?Math.PI/2:player.dir<0?Math.PI:0;
 const powered=typeof overdrive!=='undefined'&&overdrive>0,dmg=w.dmg+(powered?skillOverdriveBonus():0),n=w.pellets||1;
 const perk=w.perk||({rifle:'fifth_pierce',pistol:'energy_hit',revolver:'armor_break',micro:'heat_ramp'})[w.id]||'';
 const fifth=perk==='fifth_pierce'&&++rogueRifleShots%5===0;
 if(perk==='heat_ramp')rogueMicroHeat=Math.min(1,rogueMicroHeat+.16);
 const shotSpread=(w.spread||0)+(perk==='heat_ramp'?rogueMicroHeat*.17:0);
 for(let i=0;i<n;i++){
  const off=n>1?(i/(n-1)-.5)*2*(shotSpread||.1):(Math.random()-.5)*2*shotSpread,angle=base+off;
  const b=rogueAttackSpawn(m.x,m.y,angle,w.speed||340,dmg,w.life||1.4,pattern,{pierce:perk==='return_hit'||fifth||!!w.pierce||powered||['beam','drill','needle','orbit','vortex'].includes(pattern),roguePerk:perk,rogueDamageScale:w.damageScale||1,criticalHit:!!w.criticalHit});if(!b)break;
  if(fifth){b.color='#98fff0';b.trail=true;}
  if(perk==='heat_ramp')b.color=rogueMicroHeat>.65?'#ffc680':'#93e0db';
  if(pattern==='beam'){b.w=Math.abs(Math.cos(angle))>.5?38:3;b.h=b.w===3?38:3;b.x=m.x-b.w/2;b.y=m.y-b.h/2;}
  if(pattern==='orbit'){b.rogueOrbitAngle=i/n*Math.PI*2;b.rogueOrbitRadius=30+i*7;}
  if(pattern==='mine'){b.life=Math.max(b.life,3);b.rogueArmed=.4;}
  if(pattern==='charge'){b.rogueCharge=.22;b.vx=0;b.vy=0;b.life+=.22;rogueAttackFXAdd(m.x,m.y,b.color,12,.22);}
 }
 if(typeof sound==='function')sound(pattern==='explosive'?150:pattern==='beam'?540:760,.045,'square',.015,220);
 rogueAttackFXAdd(m.x,m.y,roguePatternColors[pattern]||'#fff1bf',4,.09);
};
function rogueAttackChildren(b,count,radial=false){
 if(b.rogueSpawned)return;b.rogueSpawned=true;const base=Math.atan2(b.vy,b.vx);
 for(let i=0;i<count;i++)rogueAttackSpawn(b.x+b.w/2,b.y+b.h/2,radial?i/count*Math.PI*2:base+(i-(count-1)/2)*.25,Math.max(160,b.rogueSpeed||280),b.dmg*.55,.75,'straight',{color:b.color});
 rogueAttackFXAdd(b.x,b.y,b.color,12,.2);
}
function rogueOnProjectileHit(b,e){
 if(!b||!e)return;const pattern=b.roguePattern||'straight',c=rogueAttackCenter(e);
 rogueAttackFXAdd(c.x,c.y,b.color||'#fff1bf',5,.13);
 if(e.rogueMarked>0)rogueAttackDamage(e,b.dmg*.25);
 if(b.roguePerk==='energy_hit')addCharge(1);
 if(b.roguePerk==='armor_break'){if(e!==boss)e.x+=Math.sign(b.vx||player.dir)*9;e.rogueMarked=Math.max(e.rogueMarked||0,3);rogueAttackFXAdd(c.x,c.y,'#ffd28a',12,.22);}
 switch(pattern){
  case 'explosive':if(!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(c.x,c.y,42,b.dmg*.8,e,b.color);}break;
  case 'mine':if(!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(c.x,c.y,48,b.dmg,e,b.color);}break;
  case 'chain':rogueAttackChain(e,b.dmg*.65,3,105);break;
  case 'flame':rogueAttackDOT(e,'burn',1.1*(b.rogueDamageScale||1),2.2);break;
  case 'ice':e.rogueFrost=Math.max(e.rogueFrost||0,1.2);e.stun=Math.max(e.stun||0,.3);break;
  case 'poison':rogueAttackDOT(e,'poison',.8*(b.rogueDamageScale||1),4);break;
  case 'leech':rogueAttackHeal(.055);break;
  case 'pulse':if(e!==boss)e.x+=Math.sign(b.vx||player.dir)*12;e.stun=Math.max(e.stun||0,.14);break;
  case 'cluster':rogueAttackChildren(b,7,true);break;
  case 'split':rogueAttackChildren(b,3);break;
  case 'drill':e.stun=Math.max(e.stun||0,.08);break;
  case 'charge':rogueAttackExplosion(c.x,c.y,24,b.dmg*.35,e,b.color);break;
  case 'vortex':e.rogueFrost=Math.max(e.rogueFrost||0,.25);break;
 }
}
function rogueProjectileStep(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 // reset() resets tick; clear transient run effects when the clock moves back.
 if(typeof tick!=='undefined'&&tick<rogueAttackLastTick){rogueAttackFX=[];rogueHasteRemaining=0;rogueRifleShots=0;rogueMicroHeat=0;}
 if(typeof tick!=='undefined')rogueAttackLastTick=tick;
 rogueAttackFX=rogueAttackFX.filter(f=>(f.life-=dt)>0);
 rogueHasteRemaining=Math.max(0,rogueHasteRemaining-dt);
 rogueMicroHeat=Math.max(0,rogueMicroHeat-dt*.7);
 const targets=rogueAttackTargets();
 for(const e of targets){
  if(e.rogueMarked>0)e.rogueMarked=Math.max(0,e.rogueMarked-dt);
  if(e.rogueFrost>0){e.rogueFrost-=dt;e.stun=Math.max(e.stun||0,.06);}
  if(e.rogueDots)for(const [type,dot] of Object.entries(e.rogueDots)){const active=Math.min(dt,dot.life);dot.life-=dt;if(active>0)rogueAttackDamage(e,dot.dps*active);if(dot.life<=0)delete e.rogueDots[type];}
 }
 const snapshot=bullets.slice();
 for(const b of snapshot){
  if(b.life<=0)continue;b.rogueAge=(b.rogueAge||0)+dt;const p=b.roguePattern;if(!p)continue;
  if(p==='charge'&&b.rogueCharge>0){b.rogueCharge-=dt;if(b.rogueCharge<=0){b.vx=Math.cos(b.rogueBaseAngle)*b.rogueSpeed*1.3;b.vy=Math.sin(b.rogueBaseAngle)*b.rogueSpeed*1.3;}continue;}
  if(p==='homing'){
   let target=null,distance=360,lowest=Infinity;for(const e of targets){const c=rogueAttackCenter(e),d=Math.hypot(c.x-b.x,c.y-b.y);if(b.roguePerk==='weak_seek'){if(d<360&&(e.hp<lowest||e.hp===lowest&&d<distance)){distance=d;lowest=e.hp;target=c;}}else if(d<distance){distance=d;target=c;}}
   if(target){const current=Math.atan2(b.vy,b.vx),goal=Math.atan2(target.y-b.y,target.x-b.x),delta=Math.atan2(Math.sin(goal-current),Math.cos(goal-current)),a=current+Math.max(-dt*3.5,Math.min(dt*3.5,delta));b.vx=Math.cos(a)*b.rogueSpeed;b.vy=Math.sin(a)*b.rogueSpeed;}
  }else if(p==='wave'){const perpendicular=Math.cos(b.rogueAge*13)*100;b.vx=Math.cos(b.rogueBaseAngle)*b.rogueSpeed-Math.sin(b.rogueBaseAngle)*perpendicular;b.vy=Math.sin(b.rogueBaseAngle)*b.rogueSpeed+Math.cos(b.rogueBaseAngle)*perpendicular;}
  else if(p==='boomerang'&&b.rogueAge>.38){if(b.roguePerk==='return_hit'&&!b.rogueReturning){b.rogueReturning=true;b.hitSet.clear();rogueAttackFXAdd(b.x,b.y,'#c2f0e4',10,.2);}const tx=player.x+7-b.x,ty=player.y+11-b.y,len=Math.hypot(tx,ty)||1;b.vx=tx/len*b.rogueSpeed;b.vy=ty/len*b.rogueSpeed;if(len<10)b.life=0;}
  else if(p==='orbit'){
   if(b.roguePerk==='orbit_release'&&b.rogueAge>=.5){b.roguePattern='straight';b.vx=-Math.sin(b.rogueOrbitAngle)*b.rogueSpeed*1.5;b.vy=Math.cos(b.rogueOrbitAngle)*b.rogueSpeed*1.5;rogueAttackFXAdd(b.x,b.y,'#e1b2ff',10,.2);continue;}
   b.rogueOrbitAngle+=dt*4;const tx=player.x+7+Math.cos(b.rogueOrbitAngle)*b.rogueOrbitRadius-b.w/2,ty=player.y+11+Math.sin(b.rogueOrbitAngle)*b.rogueOrbitRadius-b.h/2;b.vx=(tx-b.x)/dt;b.vy=(ty-b.y)/dt;
  }else if(p==='mine'){
   b.vx*=Math.exp(-dt*8);b.vy*=Math.exp(-dt*8);
   if(b.rogueAge>.4&&!b.rogueDetonated&&targets.some(e=>{const c=rogueAttackCenter(e);return Math.hypot(c.x-b.x,c.y-b.y)<29;})){b.rogueDetonated=true;rogueAttackExplosion(b.x,b.y,48,b.dmg,null,b.color);b.life=0;}
  }else if(p==='vortex'){
   for(const e of targets){if(e===boss)continue;const c=rogueAttackCenter(e),dx=b.x-c.x,dy=b.y-c.y,d=Math.hypot(dx,dy);if(d>8&&d<95){e.x+=dx/d*45*dt;e.y+=dy/d*25*dt;if(Number.isFinite(e.baseY))e.baseY+=dy/d*25*dt;}}
  }else if(p==='ricochet'){
   const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt,box={x:nx,y:ny,w:b.w,h:b.h};let bounced=false;
   for(const platform of platformList){if(!hit(box,platform))continue;if(b.y+b.h<=platform.y||b.y>=platform.y+platform.h)b.vy*=-1;else b.vx*=-1;bounced=true;break;}
   const bound=typeof level!=='undefined'&&level?level.exitX+150:10000;if(nx<0||nx>bound)b.vx*=-1;if(ny<12||ny>230)b.vy*=-1;
   if(bounced){rogueAttackFXAdd(b.x,b.y,b.color,5,.12);if(b.roguePerk==='bank_seek'){let nearest=null,range=260;for(const e of targets){const c=rogueAttackCenter(e),dist=Math.hypot(c.x-b.x,c.y-b.y);if(dist<range){range=dist;nearest=c;}}if(nearest){const angle=Math.atan2(nearest.y-b.y,nearest.x-b.x);b.vx=Math.cos(angle)*b.rogueSpeed;b.vy=Math.sin(angle)*b.rogueSpeed;}b.roguePattern='straight';rogueAttackFXAdd(b.x,b.y,b.color,12,.2);}}
  }
  if(p==='split'&&b.rogueAge>.25&&!b.rogueSpawned){rogueAttackChildren(b,3);b.life=0;}
  if(b.life<=dt){if(p==='cluster')rogueAttackChildren(b,7,true);if((p==='explosive'||p==='mine')&&!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(b.x,b.y,p==='mine'?48:42,b.dmg,null,b.color);}}
 }
}
function rogueMeleeStart(w){
 if(w.effect==='dash'){movePlayerHorizontal(player.dir*13);player.inv=Math.max(player.inv||0,.22);}
 if(w.effect==='guard')player.shield=Math.max(player.shield||0,.55);
 if(w.effect==='split'){const angle=meleeAim<0?-Math.PI/2:meleeAim>0?Math.PI/2:meleeFacing<0?Math.PI:0;for(const off of [-.22,.22])rogueAttackSpawn(player.x+7,player.y+11,angle+off,240,w.dmg*.4,.4,'straight',{color:'#d6b5ff'});}
}
function rogueMeleeEffect(e,w){
 if(!e||!w)return;const effect=w.effect||'plain',c=rogueAttackCenter(e),dmg=w.dmg||3,scale=w.damageScale||1;
 rogueAttackFXAdd(c.x,c.y,roguePatternColors[effect]||'#ffe6a1',9,.2);
 if(e.rogueMarked>0)rogueAttackDamage(e,dmg*.25);
 switch(effect){
  case 'plain':break; // Base blade damage already applied by the caller.
  case 'reflect':rogueAttackFXAdd(c.x,c.y,'#dcfaff',15,.2);break; // Actual reflection is rogueParry.
  case 'heal':rogueAttackHeal(.28);break;
  case 'energy':addCharge(9);break;
  case 'frost':e.rogueFrost=Math.max(e.rogueFrost||0,1.2);e.stun=Math.max(e.stun||0,.4);break;
  case 'burn':rogueAttackDOT(e,'burn',1.5*scale,2.5);break;
  case 'poison':rogueAttackDOT(e,'poison',scale,4.5);break;
  case 'shock':e.stun=Math.max(e.stun||0,.7);rogueAttackExplosion(c.x,c.y,32,scale,e,'#b5faff');break;
  case 'dash':break; // Movement happens once at swing start, including empty swings.
  case 'pull':if(e!==boss){e.x+=(player.x-e.x)*.35;e.y+=(player.y-e.y)*.2;}break;
  case 'blast':rogueAttackExplosion(c.x,c.y,48,dmg*.55,e);break;
  case 'guard':break; // Guard starts with the swing, independent of a hit.
  case 'execute':if(e.hp<=(e.maxHp||e.hp+dmg)*.35)rogueAttackDamage(e,dmg*1.5);break;
  case 'chain':rogueAttackChain(e,dmg*.6,2,95);break;
  case 'leech':rogueAttackHeal(.15);rogueAttackDamage(e,.7*scale);break;
  case 'split':break; // Directional waves are emitted once at swing start.
  case 'quake':rogueAttackExplosion(c.x,c.y,68,dmg*.4,e,'#d3bb91');for(const t of rogueAttackTargets())if(Math.hypot(t.x-c.x,t.y-c.y)<68)t.stun=Math.max(t.stun||0,.35);break;
  case 'mark':e.rogueMarked=5;break;
  case 'haste':rogueHasteRemaining=2.5;break;
  case 'coin':if(!e.rogueCoinAt||tick-e.rogueCoinAt>2){e.rogueCoinAt=tick||.001;addCoins(1);}break;
  case 'bleed':rogueAttackDOT(e,'bleed',.65*scale,4,4*scale);break;
  case 'range':rogueAttackSpawn(c.x,c.y,attackWorldAngle(meleeAim,meleeFacing),190,dmg*.2,.22,'straight',{color:'#dbebff'});break;
  case 'stun':e.stun=Math.max(e.stun||0,w.stun||.65);break;
 }
}
function rogueParry(segment,w){
 let n=0;for(const s of shots){if(s.life<=0||s.unparryable||!segmentHitsBox(segment,s,4))continue;s.life=0;n++;const x=s.x+s.w/2,y=s.y+s.h/2;rogueAttackFXAdd(x,y,'#d5f6ff',7,.18);if(w.effect==='reflect')rogueAttackSpawn(x,y,Math.atan2(-s.vy,-s.vx),Math.max(180,Math.hypot(s.vx,s.vy)),Math.max(1,w.dmg*.5),1.3,'straight',{color:'#c6f5ff'});}shots=shots.filter(s=>s.life>0);return n;
}
function rogueCombatFXDraw(){
 ctx.save();for(const f of rogueAttackFX){ctx.globalAlpha=Math.max(0,f.life/f.maxLife)*.8;ctx.strokeStyle=f.color;ctx.lineWidth=1;
 if(f.x2!==null){ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.x2,f.y2);ctx.stroke();}
 else {const r=f.r*(1-f.life/f.maxLife*.5);ctx.beginPath();if(f.r>=25){ctx.arc(f.x,f.y,r,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;rect(f.x+Math.cos(a)*r-1,f.y+Math.sin(a)*r-1,2,2,f.color);}}else if(f.r>=10){ctx.moveTo(f.x-r,f.y);ctx.lineTo(f.x,f.y-r*.6);ctx.lineTo(f.x+r,f.y);ctx.lineTo(f.x,f.y+r*.6);ctx.closePath();ctx.stroke();}else{ctx.moveTo(f.x-r,f.y-r*.5);ctx.lineTo(f.x+r,f.y+r*.5);ctx.moveTo(f.x-r*.4,f.y+r);ctx.lineTo(f.x+r*.4,f.y-r);ctx.stroke();}}}
 ctx.restore();
}
