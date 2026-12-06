/* v0.9 seeded encounter / stage / boss director. Inject after v0.8 definitions. */
const DIRECTOR_INFO = [];
let rogueDirector = null;
function directorHash(value) {
 let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;
}
function directorRandom(seed) {
 let a=seed>>>0;return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
function directorClamp(n,a,b){return Math.max(a,Math.min(b,n));}
// Each motif specifies floor width, floor height, gap, and upper-route pattern.
// Gaps stay <=56px; floor rises <=30px; upper routes climb in <=38px steps.
const DIRECTOR_STAGE_SPECS = [
 ['装配回廊','factory','guard',[[360,230,44,0],[240,215,48,1],[480,230,40,2],[290,240,50,0],[400,215,44,1]],3],
 ['赤炉阶梯','lava','furnace',[[250,240,44,1],[300,220,48,1],[350,200,50,2],[260,220,42,0],[420,240,44,2]],4],
 ['风切双桥','sky','eye',[[480,230,52,2],[220,215,50,0],[260,230,48,1],[500,210,52,2]],4],
 ['重锤铸造厂','factory','guard',[[560,240,38,0],[240,220,50,1],[270,200,48,2],[260,220,44,1],[420,240,40,0]],4],
 ['熔井蛇行道','lava','furnace',[[220,230,52,1],[260,245,44,0],[320,225,48,2],[240,205,52,1],[360,225,46,2],[300,245,42,0]],4],
 ['浮空阶岛','sky','eye',[[240,240,54,1],[220,220,50,1],[260,200,54,2],[240,220,50,1],[300,240,54,0]],5],
 ['机库纵深','factory','guard',[[650,230,40,2],[240,215,50,1],[230,235,48,0],[520,215,44,2]],4],
 ['地心断层','lava','furnace',[[330,245,52,2],[250,220,50,1],[280,200,48,2],[400,225,52,0],[290,245,44,1]],5],
 ['云顶王座','sky','eye',[[220,240,54,1],[260,215,52,2],[340,195,50,2],[240,220,54,1],[460,240,50,0]],5]
];
for(let s=0;s<DIRECTOR_STAGE_SPECS.length;s++){
 const [name,themeName,bossType,motif,repeats]=DIRECTOR_STAGE_SPECS[s],number=s+4;
 const floors=[[0,230,410]],plats=[[160,190,90],[300,152,90]],moving=[],checks=[],hearts=[],hazards=[];
 let x=454,serial=0;
 for(let r=0;r<repeats;r++)for(let m=0;m<motif.length;m++){
  const [width,y,gap,route]=motif[m];floors.push([x,y,width]);
  // Broad safe lower route, varied optional terraces and hanging catwalks.
  if(route===0){plats.push([x+50,y-40,100]);if(width>350)plats.push([x+width-150,y-40,100]);}
  if(route===1){plats.push([x+30,y-40,90],[x+135,y-76,90]);if(width>300)plats.push([x+width-110,y-40,90]);}
  if(route===2){plats.push([x+28,y-40,100],[x+140,y-78,110]);if(width>330)plats.push([x+270,y-110,110]);}
  if(serial%5===2&&width>=280)moving.push({x:x+width-90,y:y-72,w:80,h:12,axis:'y',range:16,speed:.65+(s%3)*.1});
  if(serial%5===0&&y>=215){checks.push(x+22);hearts.push(x+90);}
  // Fixed lasers lie on wide ground, with bypass terrace and room to wait.
  if(serial%6===4&&width>=300)hazards.push(['laser',x+width-80,(serial*.23)%1,1.9-(number-4)*.035]);
  x+=width+gap;serial++;
 }
 // The arena is uninterrupted ground and level with its entrance.
 const arenaY=230,arenaStart=x;
 floors.push([arenaStart,arenaY,800]);plats.push([arenaStart+90,arenaY-42,110],[arenaStart+260,arenaY-80,110],[arenaStart+530,arenaY-42,110]);
 checks.push(arenaStart+25);hearts.push(arenaStart+75);
 const stage={code:String(number).padStart(2,'0'),name,theme:themeName,length:arenaStart+800,bossX:arenaStart+535,bossStart:arenaStart+80,exitX:arenaStart+725,par:150+s*14,bossType,bossHp:100+s*24,
  desc:['随机编队接管生产线，先观察增援标记。','纵向阶梯与熔炉伏击，善用上层绕行。','双桥交替与空中敌群，保持移动。','宽阔火力区与短阶梯交替，防范冲刺。','高低熔井反复切换，利用检查点补给。','短岛连续攀升，提前清理对岸。','长机库交火区接窄桥，警惕夹击。','深层阶梯与密集增援，分批推进。','王座守卫采用全部机动招式。'][s],
  floors,plats,movers:moving,enemies:[],checks,hearts,hazards};
 LEVELS.push(stage);
}
for(let i=0;i<LEVELS.length;i++){
 const n=i+1,hard=n>=4;
 DIRECTOR_INFO.push({level:n,name:LEVELS[i].name,layout:hard?'motif-'+(n-4):'original-'+n,
  hpMultiplier:hard?1.25+(n-4)*.12:1+(n-1)*.035,speedMultiplier:hard?1.16+(n-4)*.035:1,
  fireMultiplier:hard?1.2+(n-4)*.065:1,localCap:hard?Math.min(23,16+n-4):12,
  waveSize:hard?4+Math.floor((n-4)/2):2,bossHp:LEVELS[i].bossHp,bossPatterns:hard?['aimed-fan','warn-dash','leap','summon','ground-wave']:['legacy','aimed-fan'],
  floorCount:LEVELS[i].floors.length,platformCount:LEVELS[i].plats.length});
 LEVELS[i].totalEnemies=LEVELS[i].enemies.length+1;
}
const directorOriginalSpawn=spawnEnemy;
spawnEnemy=function(type,x,y,range=60){
 directorOriginalSpawn(type,x,y,range);const e=enemies[enemies.length-1];
 if(!rogueDirector)return e;
 const cfg=rogueDirector.config;e.hp=e.maxHp=Math.max(1,Math.round(e.maxHp*cfg.hpMultiplier));
 e.cool=1.25+rogueDirector.random()*.9;e.directorSpeed=cfg.speedMultiplier;e.directorFire=cfg.fireMultiplier;
 return e;
};
function directorSurfaceFor(x,w=22){return platformList.filter(p=>!p.move&&x>=p.x+6&&x+w<=p.x+p.w-6).sort((a,b)=>b.y-a.y)[0];}
function directorMakeSpawn(surface,rng,type,xOverride){
 const dimensions={walker:[18,20],elite:[20,22],charger:[18,18],turret:[20,16],drone:[20,14],bomber:[18,16]},[w,h]=dimensions[type];
 const x=xOverride===undefined?surface.x+18+rng()*Math.max(1,surface.w-w-36):directorClamp(xOverride,surface.x+12,surface.x+surface.w-w-12);
 const flying=type==='drone'||type==='bomber';
 const y=surface.y-h-(flying?48+rng()*30:0),span=flying?Math.min(62,(surface.w-w)/2-12):Math.min(52,(surface.w-w)/2-12);
 return {type,x,y,w,h,range:Math.max(0,Math.min(span,x-surface.x-10,surface.x+surface.w-x-w-10)),support:surface};
}
function directorSpawn(plan){
 const e=spawnEnemy(plan.type,plan.x,plan.y,plan.range);e.directorSupport=plan.support;
 if(plan.type==='bomber')e.cool=7+rogueDirector.random()*3;
 return e;
}
const directorOriginalReset=reset;
reset=function(levelNumber=selectedLevel,seedOverride){
 const explicit=seedOverride!==undefined?seedOverride:(window.testRunSeed!==undefined?window.testRunSeed:window.rogueRunSeed);
 const seed=explicit!==undefined?((typeof explicit==='number'||/^\d+$/.test(String(explicit)))?Number(explicit)>>>0:directorHash(explicit)):directorHash(Date.now()+'-'+Math.random());
 rogueDirector=null;directorOriginalReset(levelNumber);
 const cfg=DIRECTOR_INFO[levelIndex],rng=directorRandom(directorHash(seed+':'+levelIndex));
 rogueDirector={seed,random:rng,config:cfg,waves:[],warnings:[],spawned:0,bossAction:null,bossAim:null,bossSpecialCooldown:2.8,bossStage:1,bossMoves:0};
 // Replace fixed roster; stage geometry / pickups remain authored.
 enemies=[];entityId=0;
 const hard=levelIndex>=3,types=typeof ecologyPoolForFloor==='function'?ecologyPoolForFloor(levelIndex+1):hard?['walker','elite','charger','drone','turret','bomber']:['walker','walker','drone','charger','turret'];
 const grounds=platformList.filter(p=>p.isFloor&&p.x+p.w>430&&p.x<level.bossStart-90);
 for(let j=0;j<grounds.length;j++){
  const p=grounds[j],density=hard?170-Math.min(46,(levelIndex-3)*6):260;
  const count=Math.max(1,Math.floor(p.w/density))+(hard&&rng()<.55?1:0);
  for(let k=0;k<count;k++){
   const type=types[Math.floor(rng()*types.length)],plan=directorMakeSpawn(p,rng,type,p.x+(k+1)*p.w/(count+1)+(rng()-.5)*32);
   if(plan.x<300||plan.x>level.bossStart-70)continue;directorSpawn(plan);rogueDirector.spawned++;
  }
  if(j%3===1){
   const plans=[];
   for(let k=0;k<cfg.waveSize;k++){
    const dest=grounds[Math.min(grounds.length-1,j+(k%2))];
    plans.push(directorMakeSpawn(dest,rng,types[Math.floor(rng()*types.length)]));
   }
   rogueDirector.waves.push({trigger:p.x-280,plans,armed:false,done:false});
  }
 }
 // Upper-route sentries have their feet on a real static platform.
 if(hard){const uppers=platformList.filter(p=>!p.isFloor&&!p.move&&p.x>600&&p.x<level.bossStart-100);
  for(let j=0;j<uppers.length;j+=4){directorSpawn(directorMakeSpawn(uppers[j],rng,rng()<.55?'turret':'walker'));rogueDirector.spawned++;}}
 level.totalEnemies=enemies.length+rogueDirector.waves.reduce((sum,w)=>sum+w.plans.length,0)+1;
 const ground=directorSurfaceFor(boss.x,boss.w);boss.y=(ground?ground.y:230)-boss.h;
 boss.dir=-1;boss.directorHomeY=boss.y;
 notice=level.name+' · 随机编队种子 '+seed;noticeTime=4;
 window.lastDirectorSeed=seed;
 return seed;
};
function directorQueueWarning(plan,delay=1.25){
 rogueDirector.warnings.push({kind:'spawn',x:plan.x,y:plan.support.y,w:plan.w,time:delay,plan});
}
function directorLocalAlive(){return enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).length;}
function directorBossBounds(){
 const arenaFloor=platformList.find(p=>p.isFloor&&level.bossX>=p.x&&level.bossX+boss.w<=p.x+p.w);
 // Old arenas include stepping gaps. Keep dash within its supporting floor.
 return {min:Math.max(level.bossStart,arenaFloor?arenaFloor.x+10:level.bossStart),max:Math.min(level.length-boss.w-25,arenaFloor?arenaFloor.x+arenaFloor.w-boss.w-10:level.length-boss.w-25),y:(arenaFloor?arenaFloor.y:230)-boss.h};
}
function directorBeginBossAction(kind){
 const d=rogueDirector,bounds=directorBossBounds(),stage=d.bossStage;
 const target=directorClamp(player.x+(player.dir>0?-100:100),bounds.min,bounds.max);
 d.bossAction={kind,time:0,duration:kind==='dash'?.82:kind==='leap'?1.05:.72,startX:boss.x,startY:boss.y,targetX:target,targetY:bounds.y,stage};
 if(kind==='dash')d.bossAction.targetX=directorClamp(boss.x+Math.sign(player.x-boss.x||-1)*(185+stage*20),bounds.min,bounds.max);
 boss.timer=Math.max(boss.timer,1.8);boss.phase='idle';
}
function directorBossFan(count,speed,spread=.16){
 const target=rogueDirector.bossAim||{x:player.x+7,y:player.y+11};
 const x=boss.x+boss.w/2,y=boss.y+boss.h*.48,a=Math.atan2(target.y-y,target.x-x);
 for(let k=0;k<count;k++){const angle=a+(k-(count-1)/2)*spread;enemyShot(x,y,Math.cos(angle)*speed,Math.sin(angle)*speed);}
}
const directorOriginalBossFire=bossFire;
bossFire=function(){
 if(!rogueDirector){directorOriginalBossFire();return;}
 const target=rogueDirector.bossAim||{x:player.x+7,y:player.y+11};
 boss.aimX=target.x-7;boss.aimY=target.y-11;
 boss.dir=target.x<boss.x+boss.w/2?-1:1;
 if(levelIndex<3){directorOriginalBossFire();if(boss.cycle%3===0)directorBeginBossAction(boss.type==='eye'?'leap':'dash');rogueDirector.bossAim=null;return;}
 const d=rogueDirector,stage=d.bossStage,kind=['fan','dash','leap','summon','wave'][(boss.cycle-1)%5];
 // Original state machine already supplies a .75s warning; each special adds its own direction marker.
 if(kind==='fan'){
  directorBossFan(3+stage*2,110+levelIndex*4,.14);
  if(stage>=2){enemyShot(boss.x+boss.w/2,boss.y+6,-35,-120,85);enemyShot(boss.x+boss.w/2,boss.y+6,35,-120,85);}
 }else directorBeginBossAction(kind);
 boss.flash=.12;sound(120,.2,'sawtooth',.03,70);
};
function directorUpdate(dt){
 const d=rogueDirector;if(!d||state!=='playing')return;
 dt=Math.min(dt,.05);
 const nearby=enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).sort((a,b)=>Math.abs(a.x-player.x)-Math.abs(b.x-player.x));
 // Base AI honors stun before movement/fire, so distant overflow waits until a slot opens.
 for(let n=d.config.localCap;n<nearby.length;n++)nearby[n].stun=Math.max(nearby[n].stun||0,dt+.002);
 d.activeCount=Math.min(nearby.length,d.config.localCap);
 // Enforce support bounds before the base AI takes its small next step.
 for(const e of enemies){
  if(e.dead||Math.abs(e.x-player.x)>620)continue;
  if(e.stun>0||e.ecologyControlled)continue;
  if(e.directorSupport&&e.type!=='drone'&&e.type!=='bomber'){
   const p=e.directorSupport;e.x=directorClamp(e.x,p.x+6,p.x+p.w-e.w-6);e.y=p.y-e.h;
   e.min=Math.max(e.min,p.x+8);e.max=Math.min(e.max,p.x+p.w-e.w-8);
  }
  // Base AI still owns behaviors and collisions. Extra travel and clock progress apply real scaling.
  const baseSpeed=e.type==='charger'?(e.burst>0?150:20):e.type==='elite'?16:e.type==='walker'?28:e.type==='drone'?23:e.type==='bomber'?26:0;
  if(e.type!=='turret'&&e.wind<=0)e.x+=(e.type==='bomber'?Math.sign(player.x-e.x):e.dir)*baseSpeed*(e.directorSpeed-1)*dt;
  e.cool-=dt*((e.directorFire||1)-1);
 }
 for(const wave of d.waves){
  if(!wave.armed&&player.x>wave.trigger&&player.x<level.bossStart){
   wave.armed=true;wave.remaining=wave.plans.slice();notice='敌方增援接近 · 地面标记后到场';noticeTime=2;
  }
  if(wave.armed&&!wave.done&&directorLocalAlive()+d.warnings.length<d.config.localCap){
   const plan=wave.remaining[0];
   if(!plan){wave.done=true;continue;}
   // If passed, retire unspawned reinforcements rather than teleporting them beside the player.
   if(plan.x<player.x-430){wave.remaining.shift();level.totalEnemies=Math.max(kills+1,level.totalEnemies-1);continue;}
   if(Math.abs(plan.x-player.x)>115&&Math.abs(plan.x-player.x)<610){directorQueueWarning(plan);wave.remaining.shift();}
  }
 }
 for(const warning of d.warnings){
  warning.time-=dt;
  if(warning.time<=0){
   if(Math.abs(warning.plan.x-player.x)<95){warning.time=.4;continue;}
   if(directorLocalAlive()>=d.config.localCap){warning.time=.3;continue;}
   directorSpawn(warning.plan);d.spawned++;warning.done=true;
  }
 }
 d.warnings=d.warnings.filter(w=>!w.done);
 if(!boss||boss.dead){d.bossAction=null;d.bossAim=null;return;}
 if(!boss.active)return;
 d.bossStage=boss.hp/boss.max<.32?3:boss.hp/boss.max<.68?2:1;
 boss.dir=player.x+player.w/2<boss.x+boss.w/2?-1:1;
 // Follow during the early warning, then commit for the last .22s so crossing
 // the boss remains a dodge rather than causing a last-frame reversed shot.
 if(boss.phase==='warn'&&!d.bossAction){if(!d.bossAim||!d.bossAim.locked){d.bossAim={x:player.x+7,y:player.y+11,locked:boss.timer<=.22};}}
 else if(boss.phase==='idle'&&!d.bossAction)d.bossAim=null;
 const a=d.bossAction;
 if(!a){
  if(boss.phase==='idle'){
   const bounds=directorBossBounds(),distance=player.x-boss.x;
   // Constant slow pursuit remains readable; committed dash/leap provide fast repositioning.
   if(Math.abs(distance)>108)boss.x=directorClamp(boss.x+Math.sign(distance)*(levelIndex<3?8:10+d.bossStage*5)*dt,bounds.min,bounds.max);
  }
  return;
 }
 a.time+=dt;boss.timer=Math.max(boss.timer,.3);
 if(a.time<a.duration)return;
 const progress=(a.time-a.duration)/(a.kind==='dash'?.65:a.kind==='leap'?.95:.1);
 if(a.kind==='dash'||a.kind==='leap'){
  const t=directorClamp(progress,0,1);boss.x=a.startX+(a.targetX-a.startX)*t;
  boss.y=a.kind==='leap'?a.startY+(a.targetY-a.startY)*t-Math.sin(t*Math.PI)*90:a.startY;
  if(t<1)return;
  boss.y=a.targetY;d.bossMoves++;
  if(a.kind==='leap'){
   // Slow outward waves start at landing; warning circle covered the entire destination.
   for(const dir of [-1,1]){enemyShot(boss.x+boss.w/2,boss.y+boss.h-9,dir*(78+d.bossStage*8),0);}
  }
 }else if(a.kind==='summon'){
  const surfaces=platformList.filter(p=>p.isFloor&&p.x+p.w>level.bossStart&&p.w>110);
  for(let k=0;k<Math.min(2+a.stage,4);k++){
   if(directorLocalAlive()+d.warnings.length>=d.config.localCap)break;
   const p=surfaces[k%surfaces.length];if(!p)break;
   const plan=directorMakeSpawn(p,d.random,k%2?'drone':'charger');
   if(Math.abs(plan.x-player.x)>105){directorQueueWarning(plan,1.3);level.totalEnemies++;}
  }
 }else if(a.kind==='wave'){
  const bounds=directorBossBounds();
  for(const dir of [-1,1])for(let k=0;k<a.stage;k++){
   const shotX=boss.x+boss.w/2+dir*k*20;enemyShot(shotX,bounds.y+boss.h-10,dir*(86+k*16),0);
  }
  directorBossFan(3,105,.22);
 }
 d.bossAction=null;boss.phase='idle';boss.timer=.8;
}
function drawDirectorTelegraphs(){
 const d=rogueDirector;if(!d)return;
 ctx.save();ctx.globalAlpha=.65+Math.sin(tick*12)*.2;
 for(const w of d.warnings){if(Math.abs(w.x-cam)>W+80)continue;rect(w.x-12,w.y-3,w.w+24,3,'#ffc55a');text('增援',w.x+w.w/2,w.y-28,7,'#ffc55a','center');}
 if(d.bossAim&&boss.phase==='warn'&&!d.bossAction){const aim=d.bossAim;ctx.strokeStyle=aim.locked?'#ff8c76':'#ffd27b';ctx.lineWidth=1;ctx.beginPath();ctx.arc(aim.x,aim.y,aim.locked?10:14,0,Math.PI*2);ctx.stroke();text(aim.locked?'锁定':'追踪',aim.x,aim.y-18,6,aim.locked?'#ff8c76':'#ffd27b','center');}
 const a=d.bossAction;
 if(a&&boss&&!boss.dead&&a.time<a.duration){
  const t=1-a.time/a.duration;ctx.strokeStyle='#ffb563';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();
  if(a.kind==='dash'){ctx.moveTo(boss.x+boss.w/2,boss.y+boss.h-5);ctx.lineTo(a.targetX+boss.w/2,boss.y+boss.h-5);ctx.stroke();}
  else if(a.kind==='leap'){ctx.ellipse(a.targetX+boss.w/2,a.targetY+boss.h,40+14*t,9,0,0,Math.PI*2);ctx.stroke();}
  else{ctx.arc(boss.x+boss.w/2,boss.y+boss.h/2,35+20*t,0,Math.PI*2);ctx.stroke();}
  text({dash:'冲刺',leap:'跃击',summon:'召唤',wave:'地面波'}[a.kind]||'警戒',boss.x+boss.w/2,boss.y-15,8,'#ffc55a','center');
 }
 ctx.restore();
}
window.DIRECTOR_INFO=DIRECTOR_INFO;
window.directorSnapshot=()=>rogueDirector?{seed:rogueDirector.seed,level:levelIndex+1,config:rogueDirector.config,spawned:rogueDirector.spawned,active:rogueDirector.activeCount||0,waves:rogueDirector.waves.length,pendingWarnings:rogueDirector.warnings.length,bossStage:rogueDirector.bossStage,bossMoves:rogueDirector.bossMoves,roster:enemies.map(e=>({type:e.kind||e.type,family:e.type,coin:e.coin,x:e.x,y:e.y,hp:e.maxHp,min:e.min,max:e.max}))}:null;
