/* Twenty real encounter kinds. Inject after the director and combat definitions. */
const ENEMY_ECOLOGY=[
 {id:'walker',name:'巡逻兵',family:'walker',unlockFloor:1,baseHp:4,hpGrowth:1,coin:3,role:'平射巡逻',spawnRules:'静态地面或可达平台'},
 {id:'elite',name:'重装兵',family:'elite',unlockFloor:2,baseHp:9,hpGrowth:1,coin:6,role:'三连压制',spawnRules:'静态地面'},
 {id:'drone',name:'浮游机',family:'drone',unlockFloor:1,baseHp:3,hpGrowth:1,coin:3,role:'空中瞄准',spawnRules:'真实支撑面上方48–78像素'},
 {id:'turret',name:'固定炮台',family:'turret',unlockFloor:2,baseHp:6,hpGrowth:1,coin:5,role:'扇形封锁',spawnRules:'宽度足够的静态平台'},
 {id:'charger',name:'突进兽',family:'charger',unlockFloor:2,baseHp:5,hpGrowth:1,coin:4,role:'蓄力冲锋',spawnRules:'地面巡逻范围内'},
 {id:'bomber',name:'自爆虫',family:'bomber',unlockFloor:3,baseHp:3,hpGrowth:1,coin:4,role:'近身自爆',spawnRules:'支撑面上方，保持进场距离'},
 {id:'shield_guard',name:'盾壁卫士',family:'elite',unlockFloor:4,baseHp:13,hpGrowth:1.4,coin:10,role:'正面减伤与慢推',spawnRules:'地面；背后与近战破盾'},
 {id:'mortar',name:'弧轨炮手',family:'turret',unlockFloor:4,baseHp:10,hpGrowth:1.2,coin:9,role:'锁点抛物炮',spawnRules:'静态平台；落点提前标记'},
 {id:'sniper',name:'远目狙击手',family:'walker',unlockFloor:4,baseHp:8,hpGrowth:1.1,coin:8,role:'预警锁线狙击',spawnRules:'地面或上层平台；锁定后可横移'},
 {id:'leaper',name:'跃刃猎手',family:'charger',unlockFloor:4,baseHp:9,hpGrowth:1.2,coin:8,role:'标记跳扑',spawnRules:'同一支撑面内跳跃，不跨虚空'},
 {id:'minelayer',name:'布雷工兵',family:'walker',unlockFloor:4,baseHp:10,hpGrowth:1.2,coin:9,role:'延迟触发雷区',spawnRules:'同一支撑面最多3雷；临爆先闪'},
 {id:'repairer',name:'修理蜂',family:'drone',unlockFloor:7,baseHp:12,hpGrowth:1.4,coin:12,role:'有限修复友军',spawnRules:'空中；130像素内友军，自己不回血'},
 {id:'summoner',name:'增援信标',family:'turret',unlockFloor:7,baseHp:17,hpGrowth:1.6,coin:14,role:'预警增援',spawnRules:'同面安全位置；自身最多3名存活增援'},
 {id:'tractor',name:'牵引锚机',family:'turret',unlockFloor:7,baseHp:15,hpGrowth:1.5,coin:13,role:'低速地面牵引',spawnRules:'地面；只拉地上目标，可跑离或起跳'},
 {id:'splitter',name:'裂壳机',family:'walker',unlockFloor:7,baseHp:15,hpGrowth:1.5,coin:12,role:'死亡分裂幼机',spawnRules:'死亡后同面最多2只；1秒无伤进场预警'},
 {id:'arc_node',name:'电弧节点',family:'turret',unlockFloor:7,baseHp:14,hpGrowth:1.4,coin:13,role:'短线电弧封锁',spawnRules:'连至附近友军或同面端点；先标线'},
 {id:'flanker',name:'侧翼游隼',family:'drone',unlockFloor:10,baseHp:14,hpGrowth:1.8,coin:16,role:'横掠变位与斜射',spawnRules:'支撑面上空边界内横掠'},
 {id:'counter',name:'反击执卫',family:'elite',unlockFloor:10,baseHp:23,hpGrowth:2,coin:19,role:'受击延迟反击',spawnRules:'地面；反击有冷却与0.65秒预警'},
 {id:'bombardier',name:'重载轰炸机',family:'bomber',unlockFloor:10,baseHp:14,hpGrowth:1.8,coin:17,role:'三枚重力投弹',spawnRules:'空中支撑范围；落区标记，弹体限时'},
 {id:'crusher',name:'重压践踏者',family:'elite',unlockFloor:10,baseHp:28,hpGrowth:2.2,coin:22,role:'长预警地波与近压',spawnRules:'地面；地波可跳过，冲击不越支撑边界'}
];
const ECOLOGY_BY_ID=Object.fromEntries(ENEMY_ECOLOGY.map(c=>[c.id,c]));
const ECOLOGY_NEW_IDS=ENEMY_ECOLOGY.slice(6).map(c=>c.id);
function ecologyGetKind(e){return e&&ECOLOGY_BY_ID[e.kind]?e.kind:e&&e.type;}
function ecologyPoolForFloor(floor){return ENEMY_ECOLOGY.filter(c=>c.unlockFloor<=floor).map(c=>c.id);}
function ecologyClamp(x,a,b){return Math.max(a,Math.min(b,x));}
function ecologySurface(e){
 if(e.directorSupport)return e.directorSupport;
 const candidates=platformList.filter(p=>!p.move&&e.x+e.w>p.x+4&&e.x<p.x+p.w-4);
 const p=candidates.sort((a,b)=>Math.abs(a.y-e.y-e.h)-Math.abs(b.y-e.y-e.h))[0];
 if(p)e.directorSupport=p;return p;
}
function ecologyFresh(e){return e.ecology||(e.ecology={age:0,phase:'idle',timer:.7+(e.id%5)*.15,guard:0,counterTimer:0,counterCooldown:0,mines:[],stats:{attacks:0,shots:0,healed:0,summons:0,pulls:0}});}
const ecologySpawnBase=spawnEnemy;
spawnEnemy=function(kind,x,y,range=60){
 const cfg=ECOLOGY_BY_ID[kind],family=cfg?cfg.family:kind;
 const result=ecologySpawnBase(family,x,y,range),e=result||enemies[enemies.length-1];if(!e)return e;
 e.kind=cfg?cfg.id:family;e.ecologyControlled=!!cfg&&ECOLOGY_NEW_IDS.includes(cfg.id);
 if(cfg){const floor=levelIndex+1;e.coin=Math.max(e.coin||0,cfg.coin+Math.floor(Math.max(0,floor-cfg.unlockFloor)/2));
  if(e.ecologyControlled){const multiplier=typeof rogueDirector!=='undefined'&&rogueDirector?rogueDirector.config.hpMultiplier:1;e.hp=e.maxHp=Math.round((cfg.baseHp+Math.max(0,floor-cfg.unlockFloor)*cfg.hpGrowth)*multiplier);ecologyFresh(e);}}
 return e;
};
const ecologyPlanBase=directorMakeSpawn;
directorMakeSpawn=function(surface,rng,kind,xOverride){
 const cfg=ECOLOGY_BY_ID[kind],plan=ecologyPlanBase(surface,rng,cfg?cfg.family:kind,xOverride);
 plan.type=cfg?cfg.id:kind;plan.kind=plan.type;plan.family=cfg?cfg.family:kind;return plan;
};
function ecologyShot(e,x,y,vx,vy=0,gravity=0,options={}){
 if(shots.length>=320||shots.filter(b=>b.ecologyOwner===e.id&&b.life>0).length>=12)return false;
 enemyShot(x,y,vx,vy,gravity);const b=shots[shots.length-1];b.ecologyOwner=e.id;b.life=Math.min(3.5,options.life||3.2);b.w=options.w||6;b.h=options.h||6;b.ecologyKind=options.kind||e.kind;
 ecologyFresh(e).stats.shots++;return true;
}
function ecologyAimed(e,count=1,speed=120,spread=.16,target){
 const ai=ecologyFresh(e),x=e.x+e.w/2,y=e.y+e.h*.45,t=target||{x:player.x+7,y:player.y+11},a=Math.atan2(t.y-y,t.x-x);
 for(let k=0;k<count;k++){const angle=a+(k-(count-1)/2)*spread;ecologyShot(e,x,y,Math.cos(angle)*speed,Math.sin(angle)*speed);}
}
function ecologyWarn(e,attack,duration,data={}){
 const ai=ecologyFresh(e);ai.phase='warn';ai.attack=attack;ai.timer=duration;ai.duration=duration;ai.target={x:player.x+7,y:player.y+11,...data};
}
function ecologyLocalCount(){return enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).length;}
function ecologyCanSummon(e){const cap=typeof rogueDirector!=='undefined'&&rogueDirector?rogueDirector.config.localCap:16;return ecologyLocalCount()<cap&&enemies.filter(n=>!n.dead).length<160&&enemies.filter(n=>!n.dead&&n.ecologyOwner===e.id).length<3;}
function ecologySummon(e,offset,fragment=false){
 if(!ecologyCanSummon(e))return null;const p=ecologySurface(e);if(!p||p.w<70)return null;
 const w=fragment?12:18,h=fragment?12:20,x=ecologyClamp(e.x+offset,p.x+12,p.x+p.w-w-12);
 if(!fragment&&Math.abs(x-player.x)<95)return null;
 const child=spawnEnemy('walker',x,p.y-20,Math.min(35,p.w/4));
 child.ecologyOwner=e.id;child.ecologyControlled=true;child.ecologyFragment=fragment;child.w=w;child.h=h;child.y=p.y-h;child.directorSupport=p;child.baseY=child.y;
 child.hp=child.maxHp=Math.max(2,Math.ceil((levelIndex+1)*.55));child.coin=fragment?2:3;
 const ai=ecologyFresh(child);ai.spawnGrace=1;ai.phase='arriving';ai.timer=1;
 child.min=Math.max(p.x+8,child.x-35);child.max=Math.min(p.x+p.w-child.w-8,child.x+35);
 ecologyFresh(e).stats.summons++;level.totalEnemies=(level.totalEnemies||1)+1;
 return child;
}
function ecologyIncomingDamage(e,amount,source={}){
 if(!Number.isFinite(amount)||amount<=0)return 0;
 if(!e||!e.ecologyControlled)return amount;
 const ai=ecologyFresh(e),kind=ecologyGetKind(e),sx=Number.isFinite(source.x)?source.x+((source.w||0)/2):player.x+7,front=(sx-(e.x+e.w/2))*e.dir>=0;
 if(kind==='shield_guard'&&ai.guard>0&&front){
  if(source.kind==='melee'){ai.guard=0;ai.timer=Math.max(ai.timer,.65);e.stun=Math.max(e.stun||0,.4);return amount*.85;}
  return amount*.3;
 }
 if(kind==='counter'&&ai.counterCooldown<=0){ai.counterTimer=.65;ai.counterCooldown=2.8;ai.counterTarget={x:player.x+7,y:player.y+11};}
 return amount;
}
function ecologyCommit(e){
 const ai=ecologyFresh(e),p=ecologySurface(e),target=ai.target;ai.stats.attacks++;ai.phase='idle';ai.timer=2.2/Math.max(1,e.directorFire||1);
 switch(e.kind){
  case 'shield_guard':ai.guard=1.45;ecologyAimed(e,2,105,.13,target);ai.timer=2.7;break;
  case 'mortar':{const t=1.1,g=165,x=e.x+e.w/2,y=e.y+3;ecologyShot(e,x,y,(target.x-x)/t,(target.y-y-.5*g*t*t)/t,g,{w:8,h:8,life:2.7});ai.timer=2.9;break;}
  case 'sniper':{const x=e.x+e.w/2,y=e.y+8,a=Math.atan2(target.y-y,target.x-x);ecologyShot(e,x,y,Math.cos(a)*245,Math.sin(a)*245,0,{w:9,h:3,life:2.4});ai.timer=3.1;break;}
  case 'leaper':ai.phase='leaping';ai.motionAge=0;ai.startX=e.x;ai.startY=e.y;ai.endX=p?ecologyClamp(target.x-e.w/2,p.x+10,p.x+p.w-e.w-10):e.x;break;
  case 'minelayer':if(p&&ai.mines.length<3)ai.mines.push({x:ecologyClamp(e.x+e.dir*30,p.x+10,p.x+p.w-10),y:p.y,life:8,arm:.8,trigger:-1});ai.timer=2.6;break;
  case 'repairer':{const ally=enemies.find(n=>n.id===target.ally&&!n.dead);if(ally&&Math.hypot(ally.x-e.x,ally.y-e.y)<150){const heal=Math.min(5,Math.ceil(ally.maxHp*.15),ally.maxHp-ally.hp);ally.hp+=heal;ai.stats.healed+=heal;burst(ally.x+ally.w/2,ally.y,'#9dffad',5);}else ecologyAimed(e,1,95,.1,target);ai.timer=3.8;break;}
  case 'summoner':ecologySummon(e,-85);ecologySummon(e,85);ai.timer=5.5;break;
  case 'tractor':ai.phase='pulling';ai.fieldTime=1.5;ecologyAimed(e,2,80,.3,target);ai.timer=3.4;break;
  case 'splitter':ecologyAimed(e,3,105,.22,target);ai.timer=2.9;break;
  case 'arc_node':ai.phase='arc';ai.arcTime=.65;ai.arcEnd={x:target.x,y:target.y};ai.timer=3.3;break;
  case 'flanker':ai.phase='flanking';ai.motionAge=0;ai.startX=e.x;ai.endX=p?ecologyClamp(target.x+(player.x>e.x?55:-55),p.x+12,p.x+p.w-e.w-12):e.x;break;
  case 'counter':ecologyAimed(e,1,112,.1,target);ai.timer=3.4;break;
  case 'bombardier':for(let k=-1;k<=1;k++)ecologyShot(e,e.x+e.w/2+k*10,e.y+e.h,(target.x-e.x)*.12+k*14,30,120,{w:7,h:9,life:2.8});ai.timer=3.1;break;
  case 'crusher':for(const dir of [-1,1])ecologyShot(e,e.x+e.w/2,e.y+e.h-6,dir*105,0,0,{w:11,h:5,life:1.5});ai.timer=3.2;break;
 }
}
function ecologyUpdateEnemy(e,dt){
 if(!e||e.dead||state!=='playing')return;const ai=ecologyFresh(e),p=ecologySurface(e);dt=Math.min(.05,Math.max(0,dt));ai.age+=dt;
 ai.guard=Math.max(0,ai.guard-dt);ai.counterCooldown=Math.max(0,ai.counterCooldown-dt);
 const flying=e.type==='drone'||e.type==='bomber',bounds=p?{min:p.x+8,max:p.x+p.w-e.w-8}:{min:e.min,max:e.max};
 if(!flying&&p&&ai.phase!=='leaping')e.y=p.y-e.h;
 if(flying)e.y=ecologyClamp(e.baseY+Math.sin(ai.age*2+e.id)*8,35,p?p.y-e.h-28:190);
 if(ai.spawnGrace>0){ai.spawnGrace-=dt;if(ai.spawnGrace<=0)ai.phase='idle';return;}
 if(ai.counterTimer>0){ai.counterTimer-=dt;if(ai.counterTimer<=0)ecologyAimed(e,3,130,.16,ai.counterTarget);}
 for(const m of ai.mines){
  m.life-=dt;m.arm-=dt;if(m.arm<=0&&m.trigger<0&&Math.abs(player.x+7-m.x)<55&&Math.abs(player.y+player.h-m.y)<38)m.trigger=.6;
  if(m.trigger>=0){m.trigger-=dt;if(m.trigger<=0){for(const vx of [-65,0,65])ecologyShot(e,m.x,m.y-9,vx,-95,65,{life:1.7});m.life=0;}}
 }
 ai.mines=ai.mines.filter(m=>m.life>0);
 if(e.ecologyFragment||e.kind==='walker'){
  e.dir=player.x<e.x?-1:1;e.x+=e.dir*(e.ecologyFragment?43:27)*dt;
  ai.timer-=dt;if(ai.phase==='warn'&&ai.timer<=0){ecologyAimed(e,1,100);ai.phase='idle';ai.timer=2.8;}
  else if(ai.phase!=='warn'&&ai.timer<=0)ecologyWarn(e,'fragment-shot',.5);
 }else if(ai.phase==='leaping'){
  ai.motionAge+=dt;const t=Math.min(1,ai.motionAge/.82);e.x=ai.startX+(ai.endX-ai.startX)*t;e.y=ai.startY-Math.sin(t*Math.PI)*48;
  if(t>=1){e.y=p?p.y-e.h:ai.startY;ai.phase='idle';ai.timer=1.8;}
 }else if(ai.phase==='flanking'){
  ai.motionAge+=dt;const t=Math.min(1,ai.motionAge/.7);e.x=ai.startX+(ai.endX-ai.startX)*t;
  if(t>=1){ecologyAimed(e,2,132,.2);ai.phase='idle';ai.timer=2.6;}
 }else if(ai.phase==='pulling'){
  ai.fieldTime-=dt;
  if(player.ground&&Math.abs(player.x-e.x)<135&&Math.abs(player.y-e.y)<28){const delta=Math.sign(e.x-player.x)*22*dt;if(typeof movePlayerHorizontal==='function')movePlayerHorizontal(delta);ai.stats.pulls+=Math.abs(delta);}
  if(ai.fieldTime<=0){ai.phase='idle';ai.timer=3.2;}
 }else if(ai.phase==='arc'){
  ai.arcTime-=dt;const s={ax:e.x+e.w/2,ay:e.y+e.h/2,bx:ai.arcEnd.x,by:ai.arcEnd.y};
  if(segmentHitsBox(s,player,2))damage();if(ai.arcTime<=0){ai.phase='idle';ai.timer=3.2;}
 }else{
  ai.timer-=dt;
  if(ai.phase==='warn'&&ai.timer<=0)ecologyCommit(e);
  else if(ai.phase==='idle'){
   const speed={shield_guard:12,sniper:12,minelayer:20,splitter:21,repairer:15,counter:13,bombardier:17,crusher:12}[e.kind]||0;
   e.x+=e.dir*speed*dt*(e.directorSpeed||1);if(e.x<=bounds.min||e.x>=bounds.max)e.dir*=-1;
   if(ai.timer<=0&&Math.abs(player.x-e.x)<360){
    e.dir=player.x<e.x?-1:1;
    if(e.kind==='repairer'){const ally=enemies.filter(n=>n!==e&&!n.dead&&n.hp<n.maxHp&&Math.hypot(n.x-e.x,n.y-e.y)<130).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];ecologyWarn(e,'repair',.9,ally?{x:ally.x+ally.w/2,y:ally.y+ally.h/2,ally:ally.id}:{});}
    else if(e.kind==='arc_node'){const ally=enemies.find(n=>n!==e&&!n.dead&&Math.hypot(n.x-e.x,n.y-e.y)<125);const x=ally?ally.x+ally.w/2:ecologyClamp(e.x+e.dir*95,bounds.min,bounds.max+e.w);ecologyWarn(e,'arc',.9,{x,y:ally?ally.y+ally.h/2:e.y+e.h/2});}
    else ecologyWarn(e,e.kind,{shield_guard:.7,mortar:1,sniper:1.05,leaper:.7,minelayer:.6,summoner:1.2,tractor:1,splitter:.75,flanker:.7,counter:.65,bombardier:1,crusher:1.1}[e.kind]||.8);
   }
  }
 }
 e.x=ecologyClamp(e.x,bounds.min,bounds.max);
 if(hit(player,e))damage();
}
function ecologyAfterEnemyDeath(e){
 if(!e||e.ecologyDeathHandled)return;e.ecologyDeathHandled=true;
 if(e.kind==='splitter'){ecologySummon(e,-42,true);ecologySummon(e,42,true);}
}
// Every kind has a distinct rectangle topology; colors are supplementary.
function ecologyGeometry(kind){
 const a=[],r=(x,y,w,h,c='metal')=>a.push([x,y,w,h,c]);
 switch(kind){
  case 'shield_guard':r(4,2,11,15);r(1,0,12,5,'gold');r(0,5,5,17,'cyan');r(2,8,2,9,'ink');r(7,17,4,5);r(14,14,4,8);r(15,6,7,3);break;
  case 'mortar':r(0,12,20,4);r(3,8,14,4);r(5,1,4,10);r(8,0,8,4,'gold');r(13,3,4,8,'red');r(1,15,4,2);r(16,15,4,2);break;
  case 'sniper':r(3,4,10,11);r(2,0,13,6,'cyan');r(13,5,10,2,'gold');r(10,3,4,2);r(4,15,3,5);r(11,15,3,5);r(0,8,3,6,'ink');break;
  case 'leaper':r(5,3,9,9,'red');r(8,0,6,4);r(1,10,6,5);r(12,10,6,5);r(0,15,8,3,'gold');r(12,15,8,3,'gold');r(3,5,3,4,'cyan');break;
  case 'minelayer':r(3,3,12,12);r(1,0,14,5,'gold');r(0,7,5,7,'red');r(14,6,5,8,'red');r(5,15,3,5);r(11,15,3,5);r(7,6,5,2,'ink');break;
  case 'repairer':r(6,4,8,8,'cyan');r(0,1,7,4);r(13,1,7,4);r(1,9,5,2);r(14,9,5,2);r(9,1,2,12,'gold');r(5,6,10,2,'gold');break;
  case 'summoner':r(3,11,14,5);r(6,5,8,7,'cyan');r(8,0,4,7,'gold');r(2,1,3,6);r(15,1,3,6);r(0,7,4,3,'red');r(16,7,4,3,'red');break;
  case 'tractor':r(4,9,12,7);r(7,3,6,9);r(2,0,4,9,'cyan');r(14,0,4,9,'cyan');r(2,8,7,3,'gold');r(11,8,7,3,'gold');r(0,14,20,2,'ink');break;
  case 'splitter':r(1,4,7,12,'gold');r(10,4,7,12,'gold');r(4,0,10,5);r(7,5,4,10,'red');r(2,16,5,4);r(11,16,5,4);r(8,1,2,3,'ink');break;
  case 'arc_node':r(4,12,12,4);r(8,2,4,12,'cyan');r(2,4,16,2,'gold');r(1,0,4,7);r(15,0,4,7);r(6,7,8,3,'red');r(0,15,20,1,'ink');break;
  case 'flanker':r(5,5,10,5,'cyan');r(0,0,5,9);r(15,0,5,9);r(2,9,7,3,'gold');r(11,9,7,3,'gold');r(8,2,4,4,'ink');r(9,11,2,3,'red');break;
  case 'counter':r(4,5,12,12);r(5,0,11,7,'gold');r(0,7,5,9,'red');r(15,7,5,9,'red');r(6,17,4,5);r(13,17,4,5);r(8,7,5,3,'cyan');r(1,3,3,5,'ink');break;
  case 'bombardier':r(3,4,12,7,'red');r(0,0,18,4);r(0,5,3,8);r(15,5,3,8);r(4,11,3,5,'gold');r(11,11,3,5,'gold');r(7,2,4,4,'cyan');break;
  case 'crusher':r(1,4,18,11);r(4,0,12,6,'red');r(0,13,7,9);r(13,13,7,9);r(2,18,5,4,'gold');r(13,18,5,4,'gold');r(7,7,6,5,'ink');r(8,8,4,2,'cyan');break;
 }
 return a;
}
const ecologyDrawBase=drawEnemy;
drawEnemy=function(e){
 if(!e||e.dead)return;
 if(!e.ecologyControlled){ecologyDrawBase(e);return;}
 const ai=ecologyFresh(e),kind=ecologyGetKind(e),palette={ink:'#182a36',metal:'#8faaba',gold:'#ffd07a',cyan:'#8df4d7',red:'#e78c88'};
 if(kind==='walker'&&!e.ecologyFragment)ecologyDrawBase(e);
 else{ctx.save();ctx.globalAlpha=.22;rect(e.x-1,e.y+e.h+1,e.w+2,2,'#091621');ctx.globalAlpha=1;const bob=e.type==='drone'||e.type==='bomber'?0:ai.phase==='idle'?Math.sin(ai.age*7)*.55:0;ctx.translate(e.x+(e.dir<0?e.w:0),e.y+bob);ctx.scale(e.dir<0?-1:1,1);
  if(e.ecologyFragment){rect(0,5,12,7,palette.metal);rect(3,1,6,6,palette.gold);rect(2,6,8,2,palette.red);}
  else for(const [x,y,w,h,c]of ecologyGeometry(kind)){const leg=y>=15&&h>=3&&ai.phase==='idle'?Math.sin(ai.age*8+(x<10?0:Math.PI))*.8:0;rect(x+leg,y,w,h,e.flash>0?colors.cream:palette[c]);}if(e.type==='drone'||e.type==='bomber'){ctx.globalAlpha=.55;rect(4,e.h,2,2+Math.sin(ai.age*18)*1.5,palette.cyan);rect(e.w-6,e.h,2,2+Math.cos(ai.age*18)*1.5,palette.cyan);ctx.globalAlpha=1;}
  ctx.restore();}
 if(e.hp<e.maxHp){rect(e.x,e.y-5,e.w,2,'#142b3a');rect(e.x,e.y-5,e.w*Math.max(0,e.hp/e.maxHp),2,palette.red);}
 if(ai.guard>0){rect(e.dir>0?e.x+e.w+2:e.x-4,e.y-1,2,e.h+2,'#8df4d7');}
 if(ai.spawnGrace>0){text('到场',e.x+e.w/2,e.y-7,6,'#ffd07a','center');return;}
 if(ai.phase==='warn'||ai.counterTimer>0){
  const target=ai.counterTimer>0?ai.counterTarget:ai.target;
  text(kind==='repairer'?'修复':'!',e.x+e.w/2,e.y-7,8,'#ffd07a','center');
  if(target){ctx.save();ctx.strokeStyle=kind==='repairer'?'#9dffad':'#ffc379';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(e.x+e.w/2,e.y+e.h/2);ctx.lineTo(target.x,target.y);ctx.stroke();ctx.restore();
   if(['mortar','leaper','bombardier','crusher'].includes(kind)){const p=ecologySurface(e);rect(target.x-15,(p?p.y:230)-3,30,2,'#ffd07a');}}
 }
 for(const m of ai.mines){rect(m.x-4,m.y-5,8,5,m.trigger>=0?'#ffc379':'#8faaba');if(m.arm<=0)rect(m.x-1,m.y-8,2,2,'#ff8f89');}
 if(ai.phase==='pulling'){ctx.save();ctx.strokeStyle='#8df4d7';ctx.setLineDash([4,5]);ctx.beginPath();ctx.ellipse(e.x+e.w/2,e.y+e.h,135,20,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
 if(ai.phase==='arc'){ctx.save();ctx.strokeStyle='#b6edff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x+e.w/2,e.y+e.h/2);ctx.lineTo(ai.arcEnd.x,ai.arcEnd.y);ctx.stroke();ctx.restore();}
 if(e.stun>0)text('✦',e.x+e.w/2,e.y-10,7,'#ffd07a','center');
};
const ECOLOGY_WEAKNESSES={shield_guard:'举盾时正面枪伤降为30%；绕背全伤，近战破盾并短暂眩晕。',mortar:'炮弹只瞄准预警时位置；离开落点或进入炮手侧后方。',sniper:'1.05秒锁线预警，发射后冷却较长；锁点后换位。',leaper:'0.7秒标记跳扑，同一地面内飞行0.82秒；离开落点。',minelayer:'每只最多3雷；靠近触发后0.6秒才炸，离开标记或跳过。',repairer:'修复前0.9秒绿线，限130像素、单次最多5血、不自愈；优先打断。',summoner:'1.2秒预警后增援，最多3名自身存活召唤；先击毁信标。',tractor:'1秒预警后仅牵引地上135像素内目标，速度22像素/秒；跳跃或跑出。',splitter:'本体不减伤；死亡最多分裂2幼机，幼机1秒到场期间不接触伤害。',arc_node:'0.9秒标线后电弧持续0.65秒，跳离短线或先破坏节点。',flanker:'0.7秒锁位后在支撑范围内横掠；避开横掠终点并追踪射击。',counter:'直接受击后0.65秒预警三连反击，2.8秒冷却；换位射击，未设伤害免疫。',bombardier:'1秒落区预警后投3弹，弹体有重力和寿命；提前离开投弹列。',crusher:'1.1秒预警才释放双向低地波；跳过地波，在冷却期间反击。'};
for(const cfg of ENEMY_ECOLOGY.slice(6))if(!ENEMY_CODEX.some(c=>c.type===cfg.id))ENEMY_CODEX.push({type:cfg.id,name:cfg.name,glyph:'◆',tag:'第'+cfg.unlockFloor+'关起 · '+cfg.role,desc:ECOLOGY_WEAKNESSES[cfg.id]});
window.ENEMY_ECOLOGY=ENEMY_ECOLOGY;

const ecologyDieBase=dieEnemy;dieEnemy=function(e){const alive=e&&!e.dead;const result=ecologyDieBase(e);if(alive&&e.dead)ecologyAfterEnemyDeath(e);return result;};
