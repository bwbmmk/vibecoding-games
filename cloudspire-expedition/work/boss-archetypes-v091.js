/* Twelve authored boss mechanisms. The core owns HP, death, coins and stage completion. */
const BOSS_ARCHETYPES=[
 {id:'loader',name:'装卸巨臂',mechanic:'锁定落点重砸',warning:1,counter:'离开金色落点；重砸后2秒反击'},
 {id:'furnace_king',name:'熔炉暴君',mechanic:'低位喷焰与锁点抛物弹',warning:1.05,counter:'跳避低位喷焰，锁点后离开抛物线落区'},
 {id:'dish_array',name:'碟阵监视者',mechanic:'三碟分时锁线',warning:1.15,counter:'锁线后横移；线束依次激活'},
 {id:'stacker',name:'堆垛统领',mechanic:'可破坏实体货箱',warning:1.05,counter:'射破6血货箱或跳过；每箱限时9秒'},
 {id:'drill',name:'深井钻王',mechanic:'地下定位与延迟钻出',warning:1.1,counter:'离开定位圈；出土恢复期全额反击'},
 {id:'rail_engine',name:'调度暴走列车',mechanic:'横穿轨道与锁线信号弹',warning:1.25,counter:'跃过车身并在锁线后换位；横穿后停机'},
 {id:'electrode',name:'雷暴双极',mechanic:'可击破电极与联接电弧',warning:1.2,counter:'先打6血电极断弧，失去电极后本体更脆弱'},
 {id:'carrier',name:'云舰母巢',mechanic:'有上限的召唤与周期露核',warning:1.25,counter:'清理最多3个存活护卫；露核3秒提高伤害'},
 {id:'gravity_core',name:'引力执政官',mechanic:'预警拉推场与定点引力井',warning:1.2,counter:'起跳避开地面拉推，移动离开引力井'},
 {id:'prism',name:'棱镜伪王',mechanic:'可击破假身与真身标识',warning:1.15,counter:'真身实心白核，假身空心；打散假身减少交叉火力'},
 {id:'orbital',name:'轨道裁决者',mechanic:'三点分时轨道打击',warning:1.3,counter:'锁点后离开竖列，利用分时打击间隙反击'},
 {id:'terminal',name:'终端合议体',mechanic:'按血量切换重砸/引力轨道/列车轨道组合',warning:1.4,counter:'观察阶段：前期避落点，中期跳出拉场，后期先让横穿再避轨道'}
];
for(let i=0;i<LEVELS.length;i++){LEVELS[i].bossArchetype=BOSS_ARCHETYPES[i].id;LEVELS[i].bossName=BOSS_ARCHETYPES[i].name;LEVELS[i].desc=BOSS_ARCHETYPES[i].mechanic+'。'+BOSS_ARCHETYPES[i].counter+'。';}
let bossArchetype=null;
function archetypeClamp(v,a,b){return Math.max(a,Math.min(b,v));}
function archetypeArena(){
 const p=platformList.find(f=>f.isFloor&&!f.archetypeSolid&&level.bossX>=f.x&&level.bossX+boss.w<=f.x+f.w);
 return {p,min:Math.max(level.bossStart,p?p.x+12:level.bossStart),max:Math.min(level.length-boss.w-20,p?p.x+p.w-boss.w-12:level.length-boss.w-20),ground:p?p.y:230};
}
function archetypeRemoveObject(o){
 o.dead=true;if(o.platform){platformList=platformList.filter(p=>p!==o.platform);if(player&&player.stand===o.platform){player.stand=null;player.ground=false;}}
}
function archetypeCleanup(){
 if(!bossArchetype)return;
 for(const o of bossArchetype.objects)archetypeRemoveObject(o);
 shots=shots.filter(b=>!b.archetypeOwner);for(const e of enemies)if(e.archetypeSummon)e.dead=true;bossArchetype.objects=[];bossArchetype.hazards=[];bossArchetype.action=null;
 if(typeof rogueDirector!=='undefined'&&rogueDirector){rogueDirector.bossAction=null;rogueDirector.bossAim=null;}
}
const archetypeResetBase=reset;
reset=function(...args){archetypeCleanup();const result=archetypeResetBase(...args);
 bossArchetype={id:BOSS_ARCHETYPES[levelIndex].id,profile:BOSS_ARCHETYPES[levelIndex],cycle:0,stage:1,phase:'idle',action:null,objects:[],hazards:[],sequence:0,coreOpen:false,
  stats:{warnings:0,commits:0,shots:0,damageWindows:0,objectsBroken:0,summons:0,pulls:0,stages:[]}};
 boss.archetype=bossArchetype.id;const arena=archetypeArena();boss.x=archetypeClamp(boss.x,arena.min,arena.max);boss.y=arena.ground-boss.h;return result;
};
function archetypeShot(x,y,vx,vy=0,gravity=0,life=3){
 if(!bossArchetype||shots.length>=350||shots.filter(b=>b.archetypeOwner).length>=60)return false;
 enemyShot(x,y,vx,vy,gravity);const b=shots[shots.length-1];b.archetypeOwner=bossArchetype.id;b.life=Math.min(3.5,life);bossArchetype.stats.shots++;return true;
}
function archetypeFan(target,count=3,speed=110,spread=.2,origin){
 const x=origin?origin.x:boss.x+boss.w/2,y=origin?origin.y:boss.y+boss.h*.45,a=Math.atan2(target.y-y,target.x-x);speed=Math.max(speed,Math.min(260,Math.hypot(target.x-x,target.y-y)/2.4));
 for(let k=0;k<count;k++){const angle=a+(k-(count-1)/2)*spread;archetypeShot(x,y,Math.cos(angle)*speed,Math.sin(angle)*speed);}
}
function archetypeAddHazard(kind,rectOrLine,delay,life){
 if(bossArchetype.hazards.length>=18)return null;const h={kind,...rectOrLine,delay,life,active:false};bossArchetype.hazards.push(h);return h;
}
function archetypeAddObject(kind,x,y,w,h,hp=6,life=9){
 const a=bossArchetype;if(a.objects.filter(o=>!o.dead&&o.kind===kind).length>=(kind==='crate'?3:kind==='node'?2:2))return null;
 if(a.objects.some(o=>!o.dead&&o.kind===kind&&hit({x:x-3,y,w:w+6,h},o)))return null;
 const o={id:'arch-'+a.id+'-'+(++a.sequence),kind,x,y,w,h,hp,maxHp:hp,life,dead:false};
 if(kind==='crate'){o.platform={x,y,w,h,isFloor:true,baseX:x,baseY:y,prevX:x,prevY:y,move:null,archetypeSolid:true};platformList.push(o.platform);}
 a.objects.push(o);return o;
}
function archetypeObjectDamage(o,amount){if(o.dead||!Number.isFinite(amount)||amount<=0)return;o.hp-=amount;if(o.hp<=0){archetypeRemoveObject(o);bossArchetype.stats.objectsBroken++;burst(o.x+o.w/2,o.y+o.h/2,colors.gold,10);}}
function archetypeStrikeObjects(segment,amount){
 if(!bossArchetype)return 0;let count=0;
 for(const o of bossArchetype.objects)if(!o.dead&&!meleeHits.has(o.id)&&segmentHitsBox(segment,o)){meleeHits.add(o.id);archetypeObjectDamage(o,amount);count++;}
 return count;
}
function archetypeBulletObjects(dt){
 for(const b of bullets){if(b.life<=0||b.rogueDormant||!Number.isFinite(b.dmg))continue;
  for(const o of bossArchetype.objects){if(o.dead||(b.hitSet&&b.hitSet.has(o.id)))continue;
   const s={ax:b.x+b.w/2,ay:b.y+b.h/2,bx:b.x+b.w/2+b.vx*dt,by:b.y+b.h/2+b.vy*dt};
   if(segmentHitsBox(s,o,Math.max(b.w,b.h)/2)){const amount=primaryImpactDamage(b);if(b.hitSet)b.hitSet.add(o.id);archetypeObjectDamage(o,amount);if(!b.pierce)b.life=0;break;}
  }
 }
}
function archetypeIncomingBossDamage(amount,source={}){
 if(!Number.isFinite(amount)||amount<=0)return 0;const a=bossArchetype;if(!a)return amount;
 if(a.id==='carrier')return amount*(a.coreOpen?1.25:.35);
 if(a.id==='drill'&&a.action&&a.phase==='active'&&a.action.time<.8)return amount*.15;
 if(a.id==='electrode')return amount*(a.objects.some(o=>o.kind==='node'&&!o.dead)?.65:1.2);
 return amount*(a.phase==='recover'?1.12:1);
}
function archetypeSummon(x){
 const a=bossArchetype,bounds=archetypeArena(),p=bounds.p;if(!p)return;
 const cap=rogueDirector?rogueDirector.config.localCap:16;
 if(enemies.filter(e=>!e.dead&&e.archetypeSummon).length>=3||enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).length>=cap)return;
 x=archetypeClamp(x,p.x+18,p.x+p.w-38);if(Math.abs(x-player.x)<105)return;
 const kind=a.cycle%2?'drone':'charger',plan=directorMakeSpawn(p,rogueDirector?rogueDirector.random:()=>.5,kind,x),e=directorSpawn(plan);
 e.archetypeSummon=true;e.stun=Math.max(e.stun||0,1.2);a.stats.summons++;level.totalEnemies++;return e;
}
function archetypeBeginAction(){
 const a=bossArchetype;if(!a||boss.dead)return;const bounds=archetypeArena();
 a.cycle++;a.phase='warn';a.coreOpen=false;
 const target={x:archetypeClamp(player.x+7,7,level.length-7),y:archetypeClamp(player.y+11,12,H-10)};
 a.action={kind:a.id,time:0,warn:a.profile.warning,target,dir:target.x<boss.x+boss.w/2?-1:1,startX:boss.x,startY:boss.y,bounds,
  slamX:target.x,railEnd:boss.x>(bounds.min+bounds.max)/2?bounds.min:bounds.max,stage:a.stage,locks:[],orbs:[]};
 const action=a.action;
 if(a.id==='dish_array')for(let k=0;k<3;k++)action.orbs.push({x:archetypeClamp(boss.x-65+k*70,bounds.min,bounds.max+boss.w),y:100+k%2*22});
 if(a.id==='stacker')action.locks=[target.x-95,target.x+75].map(x=>archetypeClamp(x,bounds.min+18,bounds.max-18));
 if(a.id==='electrode'&&!a.objects.some(o=>o.kind==='node'&&!o.dead))for(const side of [-1,1]){
  const x=archetypeClamp(boss.x+side*112,bounds.min+10,bounds.max);archetypeAddObject('node',x,bounds.ground-29,18,29,6,14);
 }
 if(a.id==='carrier')action.locks=[boss.x-145,boss.x+125].map(x=>archetypeClamp(x,bounds.min+15,bounds.max));
 if(a.id==='gravity_core'){action.force=a.cycle%2?1:-1;action.locks=[target.x-55,target.x+55];}
 if(a.id==='prism'){
  for(const side of [-1,1]){const x=archetypeClamp(boss.x+side*110,bounds.min,bounds.max);if(Math.abs(x-boss.x)>55)archetypeAddObject('decoy',x,boss.y,boss.w,boss.h,3,4);}
 }
 if(a.id==='orbital')action.locks=[target.x-95,target.x,target.x+95].map(x=>archetypeClamp(x,bounds.min+12,bounds.max+boss.w-12));
 if(a.id==='terminal'){
  action.locks=(a.stage===2?[target.x-65,target.x,target.x+65]:a.stage===3?[target.x]:[]).map(x=>archetypeClamp(x,bounds.min+12,bounds.max+boss.w-12));
  action.force=a.stage===2?1:0;
 }
 boss.phase='idle';boss.timer=Math.max(boss.timer,action.warn+.5);a.stats.warnings++;
}
bossFire=function(){archetypeBeginAction();};
function archetypeSlamRect(t,width=34){const y=Math.max(20,Math.min(t.bounds.ground-65,t.target.y-18));return{x:t.target.x-width/2,y,w:width,h:t.bounds.ground-y};}
function archetypeLob(t,offset=0){const flight=1.35,gravity=130,x=boss.x+boss.w/2,y=boss.y+8;return{x,y,vx:(t.target.x+offset-x)/flight,vy:(t.target.y-y-.5*gravity*flight*flight)/flight,gravity,flight};}
function archetypeCommit(){
 const a=bossArchetype,t=a.action,b=t.bounds,g=b.ground;a.phase='active';t.time=0;a.stats.commits++;
 const bodyCenter=boss.x+boss.w/2;
 switch(a.id){
  case 'loader':archetypeAddHazard('slam',archetypeSlamRect(t),.25,.24);t.duration=.75;break;
  case 'furnace_king':archetypeAddHazard('flame',{x:t.dir>0?boss.x+boss.w:boss.x-115,y:g-20,w:115,h:18},0,.95);for(const offset of [0,18]){const lob=archetypeLob(t,offset);archetypeShot(lob.x,lob.y,lob.vx,lob.vy,lob.gravity,2.8);}t.duration=1;break;
  case 'dish_array':for(let k=0;k<t.orbs.length;k++)archetypeAddHazard('line',{ax:t.orbs[k].x,ay:t.orbs[k].y,bx:t.target.x,by:t.target.y,pad:2},k*.32,.2);t.duration=1.2;break;
  case 'stacker':for(const x of t.locks)if(!hit(player,{x:x-13,y:g-38,w:26,h:38}))archetypeAddObject('crate',x-13,g-38,26,38,6,9);archetypeFan(t.target,3,105,.2);t.duration=.6;break;
  case 'drill':boss.y=g+20;t.duration=1.65;break;
  case 'rail_engine':archetypeFan(t.target,1,135,0);t.duration=1.3;break;
  case 'electrode':for(const node of a.objects.filter(o=>o.kind==='node'&&!o.dead))archetypeAddHazard('node-line',{ax:node.x+node.w/2,ay:node.y+10,bx:t.target.x,by:t.target.y,pad:3,nodeId:node.id},0,.8);t.duration=.9;break;
  case 'carrier':for(const x of t.locks)archetypeSummon(x);archetypeFan(t.target,3,95,.25);t.duration=.9;break;
  case 'gravity_core':archetypeAddHazard('well',{x:t.target.x-12,y:t.target.y-11,w:24,h:22},.2,1.1);for(const x of t.locks)archetypeAddHazard('well',{x:archetypeClamp(x,b.min,b.max),y:g-18,w:24,h:18},.2,1.1);t.duration=1.6;break;
  case 'prism':archetypeFan(t.target,3,118,.16);for(const fake of a.objects.filter(o=>o.kind==='decoy'&&!o.dead))archetypeFan(t.target,1,105,.1,{x:fake.x+fake.w/2,y:fake.y+fake.h/2});t.duration=.6;break;
  case 'orbital':for(let k=0;k<t.locks.length;k++)archetypeAddHazard('orbital',{x:t.locks[k]-9,y:25,w:18,h:g-25},k*.45,.25);t.duration=1.4;break;
  case 'terminal':
   if(t.stage===1){archetypeAddHazard('slam',archetypeSlamRect(t,38),.2,.25);archetypeFan(t.target,3,100,.24);t.duration=.9;}
   else if(t.stage===2){for(let k=0;k<t.locks.length;k++)archetypeAddHazard('orbital',{x:t.locks[k]-9,y:25,w:18,h:g-25},.35+k*.5,.24);t.duration=1.6;}
   else{archetypeAddHazard('orbital',{x:t.target.x-9,y:25,w:18,h:g-25},1.15,.22);t.duration=1.55;}
   break;
 }
}
function archetypeStepAction(dt){
 const a=bossArchetype,t=a.action;if(!t)return;
 t.time+=dt;boss.timer=Math.max(boss.timer,.3);boss.phase='idle';
 if(a.phase==='warn'){if(t.time>=t.warn)archetypeCommit();return;}
 if(a.phase==='recover'){
  if(t.time>=t.duration){a.phase='idle';a.action=null;a.coreOpen=false;boss.timer=1.2;}
  return;
 }
 if(a.id==='loader'){
  // Crane follows a readable downward stroke above the locked danger box.
  t.armY=t.bounds.ground-90+Math.min(1,t.time/.3)*50;
 }else if(a.id==='drill'){
  if(t.time>=.8){const p=Math.min(1,(t.time-.8)/.85);boss.x=archetypeClamp(t.target.x-boss.w/2,t.bounds.min,t.bounds.max);boss.y=t.bounds.ground-boss.h-Math.sin(p*Math.PI)*56;}
 }else if(a.id==='rail_engine'||(a.id==='terminal'&&t.stage===3)){
  const p=Math.min(1,t.time/1.15);boss.x=t.startX+(t.railEnd-t.startX)*p;boss.y=t.bounds.ground-boss.h;
 }else if(a.id==='gravity_core'||(a.id==='terminal'&&t.stage===2)){
  if(player.ground&&Math.abs(player.x-boss.x)<175&&Math.abs(player.y-boss.y)<55){const force=Math.sign(boss.x-player.x)*(t.force||1)*24*dt;movePlayerHorizontal(force);a.stats.pulls+=Math.abs(force);}
 }
 if(t.time>=t.duration){
  boss.y=t.bounds.ground-boss.h;a.phase='recover';a.coreOpen=a.id==='carrier';t.time=0;t.duration=a.id==='carrier'?3:a.id==='rail_engine'?2.5:2;
 }
}
function archetypeStepHazards(dt){
 const a=bossArchetype;
 for(const h of a.hazards){
  if(h.nodeId&&!a.objects.some(o=>!o.dead&&o.id===h.nodeId)){h.life=0;continue;}
  if(h.delay>0){h.delay-=dt;continue;}h.active=true;h.life-=dt;
  const touching=h.kind==='line'||h.kind==='node-line'?segmentHitsBox(h,player,h.pad||2):hit(player,h);
  if(touching){const before=player.hp;damage();if(player.hp<before)a.stats.damageWindows++;}
 }
 a.hazards=a.hazards.filter(h=>h.life>0);
}
const archetypeDirectorBase=directorUpdate;
directorUpdate=function(dt){
 if(!bossArchetype){archetypeDirectorBase(dt);return;}
 if(state!=='playing'){if(state==='dead'||state==='title'||state==='won'||state==='draft')archetypeCleanup();return;}
 const wasActive=boss&&boss.active;if(boss)boss.active=false;
 archetypeDirectorBase(dt);if(boss)boss.active=wasActive;
 if(rogueDirector){rogueDirector.bossAction=null;rogueDirector.bossAim=null;}
 if(!boss||boss.dead){archetypeCleanup();return;}
 const a=bossArchetype;a.stage=boss.hp/boss.max<.32?3:boss.hp/boss.max<.68?2:1;
 if(!a.stats.stages.includes(a.stage))a.stats.stages.push(a.stage);
 dt=Math.min(.05,Math.max(0,dt));
 for(const o of a.objects){o.life-=dt;if(o.life<=0)archetypeRemoveObject(o);}a.objects=a.objects.filter(o=>!o.dead);
 archetypeBulletObjects(dt);if(boss.active){archetypeStepAction(dt);archetypeStepHazards(dt);}
};
const archetypeFinishBase=finishBoss;finishBoss=function(...args){const result=archetypeFinishBase(...args);if(boss&&boss.dead)archetypeCleanup();return result;};
const archetypeDamageBase=damage;damage=function(...args){const result=archetypeDamageBase(...args);if(state==='dead')archetypeCleanup();return result;};
const archetypeHomeBase=toLobby;toLobby=function(...args){archetypeCleanup();return archetypeHomeBase(...args);};
// Coordinates are deliberately different for every archetype, not color substitutions.
function archetypeGeometry(id){const r=[],b=(x,y,w,h,c='metal')=>r.push([x,y,w,h,c]);
 switch(id){
  case 'loader':b(4,8,28,29);b(0,2,39,7,'gold');b(32,4,9,33);b(28,32,16,8,'red');b(8,37,8,11);b(23,37,8,11);b(8,13,17,7,'ink');b(0,24,8,8);break;
  case 'furnace_king':b(2,8,40,34);b(8,2,29,8,'red');b(10,15,24,20,'ink');b(15,19,14,13,'gold');b(0,13,7,17);b(37,13,7,17);b(7,42,12,6);b(27,42,12,6);b(19,0,7,6);break;
  case 'dish_array':b(15,13,14,28);b(19,2,6,12);b(4,2,36,5,'gold');b(8,7,28,4);b(1,15,12,6);b(31,15,12,6);b(16,23,12,5,'cyan');b(9,41,27,7);b(20,16,4,5,'ink');break;
  case 'stacker':b(1,14,33,26);b(4,4,24,11,'gold');b(32,0,5,45);b(37,33,7,4);b(37,43,7,4);b(3,40,12,8);b(23,40,12,8);b(7,18,19,12,'ink');b(9,21,15,4,'cyan');break;
  case 'drill':b(7,10,30,26);b(13,3,18,9);b(19,0,6,4,'gold');b(3,32,38,8);b(0,38,44,6,'ink');b(5,43,11,5);b(28,43,11,5);b(13,17,18,5,'red');b(17,24,10,7,'cyan');break;
  case 'rail_engine':b(0,17,44,20);b(4,8,30,10);b(7,1,8,9);b(8,20,22,9,'ink');b(10,22,7,5,'cyan');b(21,22,7,5,'cyan');b(0,35,44,5,'red');b(4,40,10,8);b(30,40,10,8);b(36,10,8,8,'gold');break;
  case 'electrode':b(15,17,14,27);b(18,7,8,13,'cyan');b(0,2,11,8,'gold');b(33,2,11,8,'gold');b(3,10,5,20);b(36,10,5,20);b(7,28,30,5);b(10,43,24,5);b(18,25,8,5,'ink');break;
  case 'carrier':b(0,10,44,14);b(7,4,30,7);b(5,24,34,12);b(14,35,16,9,'gold');b(17,23,10,15,'cyan');b(0,27,7,14);b(37,27,7,14);b(2,42,10,6,'red');b(32,42,10,6,'red');b(8,14,7,4,'ink');b(29,14,7,4,'ink');break;
  case 'gravity_core':b(15,15,14,17,'cyan');b(5,7,34,5);b(5,36,34,5);b(1,12,5,24,'gold');b(38,12,5,24,'gold');b(17,0,10,7);b(17,41,10,7);b(8,17,5,14,'ink');b(31,17,5,14,'ink');break;
  case 'prism':b(17,0,10,7,'gold');b(11,7,22,7);b(5,14,34,7);b(0,21,44,7);b(5,28,34,7);b(11,35,22,7);b(17,42,10,6,'gold');b(18,17,8,16,'cyan');b(20,20,4,10,'ink');break;
  case 'orbital':b(3,12,38,25);b(9,4,26,9);b(18,0,8,4,'gold');b(0,20,8,8);b(36,20,8,8);b(9,37,8,11);b(27,37,8,11);b(11,17,22,12,'ink');b(18,18,8,10,'red');b(5,8,4,5,'cyan');b(35,8,4,5,'cyan');break;
  case 'terminal':b(0,4,10,12);b(34,4,10,12);b(0,32,10,12);b(34,32,10,12);b(10,0,24,7,'gold');b(10,41,24,7,'gold');b(6,13,32,22);b(12,8,20,32);b(15,16,14,16,'ink');b(19,20,6,8,'cyan');b(0,21,8,6,'red');b(36,21,8,6,'red');break;
 }
 return r;
}
function archetypeDrawBody(x,y,id,alpha=1){const pal={ink:'#142536',metal:'#8ca5b7',gold:'#f1ca83',cyan:'#9fe0d3',red:'#d98e88'};ctx.save();ctx.globalAlpha=alpha;for(const [rx,ry,w,h,c]of archetypeGeometry(id))rect(x+rx,y+ry,w,h,boss.flash>0?colors.cream:pal[c]);ctx.restore();}
function archetypeDrawLine(s,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(s.ax,s.ay);ctx.lineTo(s.bx,s.by);ctx.stroke();}
drawBoss=function(){
 if(!boss||boss.dead||!bossArchetype)return;const a=bossArchetype,t=a.action;ctx.save();
 for(const o of a.objects){
  if(o.dead)continue;
  if(o.kind==='decoy'){archetypeDrawBody(o.x,o.y,'prism',.35);rect(o.x+19,o.y+18,6,13,'#142536');}
  else{rect(o.x,o.y,o.w,o.h,o.kind==='crate'?'#9c805c':'#8ac8dd');rect(o.x+3,o.y+3,o.w-6,o.h-6,'#263d4c');rect(o.x+2,o.y-5,o.w*(o.hp/o.maxHp),2,'#ffd17e');if(o.kind==='crate')for(let k=0;k<3;k++)rect(o.x+5+k*7,o.y+5,2,o.h-10,'#c0a376');}
 }
 if(t&&a.phase==='warn'){
  ctx.strokeStyle='#ffca84';ctx.setLineDash([5,4]);
  text(a.profile.name+' · '+a.profile.mechanic,boss.x+boss.w/2,boss.y-14,7,'#ffca84','center');
  if(['loader','drill'].includes(a.id)||(a.id==='terminal'&&t.stage===1)){ctx.beginPath();ctx.ellipse(t.target.x,t.bounds.ground,32,8,0,0,Math.PI*2);ctx.stroke();}
  if(a.id==='furnace_king'){rect(t.dir>0?boss.x+boss.w:boss.x-115,t.bounds.ground-22,115,2,'#ffca84');for(const offset of [0,18]){const l=archetypeLob(t,offset);ctx.beginPath();ctx.moveTo(l.x,l.y);for(let k=1;k<=12;k++){const time=l.flight*k/12;ctx.lineTo(l.x+l.vx*time,l.y+l.vy*time+.5*l.gravity*time*time);}ctx.stroke();}ctx.strokeRect(t.target.x-9,t.target.y-9,36,18);}
  if(a.id==='rail_engine'||(a.id==='terminal'&&t.stage===3))archetypeDrawLine({ax:t.bounds.min,ay:t.bounds.ground-8,bx:t.bounds.max+boss.w,by:t.bounds.ground-8},'#ffca84');
  if(['loader','drill'].includes(a.id)||(a.id==='terminal'&&t.stage===1)){const slab=archetypeSlamRect(t,a.id==='terminal'?38:34);ctx.strokeRect(slab.x,slab.y,slab.w,slab.h);}
  if(['stacker','carrier','prism','rail_engine'].includes(a.id)||(a.id==='terminal'&&t.stage===1)){archetypeDrawLine({ax:boss.x+boss.w/2,ay:boss.y+boss.h*.45,bx:t.target.x,by:t.target.y},'#ffca84');}
  if(a.id==='gravity_core')ctx.strokeRect(t.target.x-12,t.target.y-11,24,22);
  if(a.id==='dish_array')for(const orb of t.orbs){rect(orb.x-6,orb.y-4,12,8,'#a9d9dd');archetypeDrawLine({ax:orb.x,ay:orb.y,bx:t.target.x,by:t.target.y},'#ffca84');}
  if(a.id==='electrode')for(const node of a.objects.filter(o=>o.kind==='node'&&!o.dead))archetypeDrawLine({ax:node.x+9,ay:node.y+10,bx:t.target.x,by:t.target.y},'#ffca84');
  for(const x of t.locks){rect(x-12,t.bounds.ground-3,24,3,'#ffca84');if(a.id==='orbital'||a.id==='terminal')archetypeDrawLine({ax:x,ay:25,bx:x,by:t.bounds.ground},'#ffca84');}
  if(a.id==='gravity_core'||(a.id==='terminal'&&t.stage===2)){ctx.beginPath();ctx.ellipse(boss.x+22,t.bounds.ground,175,18,0,0,Math.PI*2);ctx.stroke();text((t.force||1)>0?'拉力 · 跳跃脱离':'推力 · 跳跃脱离',boss.x+22,boss.y-25,6,'#ffca84','center');}
  ctx.setLineDash([]);
 }
 for(const h of a.hazards){const active=h.delay<=0;ctx.globalAlpha=active?.72:.35;
  if(h.kind==='line'||h.kind==='node-line')archetypeDrawLine(h,active?'#a9efff':'#ffca84',active?3:1);
  else{rect(h.x,h.y,h.w,h.h,active?'#ee9b73':'#eac780');if(active&&h.kind==='orbital')rect(h.x+h.w/2-2,h.y,4,h.h,'#f9eacc');}
 }ctx.globalAlpha=1;
 archetypeDrawBody(boss.x,boss.y,a.id,a.id==='drill'&&a.phase==='active'&&t&&t.time<.8?.2:1);
 if(a.id==='carrier'){rect(boss.x+16,boss.y+24,12,13,a.coreOpen?'#fff0ae':'#3c5865');text(a.coreOpen?'露核':'装甲闭合',boss.x+22,boss.y-8,6,a.coreOpen?'#ffe5a0':'#aac7ce','center');}
 if(a.id==='prism')rect(boss.x+20,boss.y+19,4,12,'#fff7d6');
 if(a.phase==='recover')text('反击窗口',boss.x+22,boss.y-9,6,'#b8e6ce','center');
 ctx.restore();
};
window.BOSS_ARCHETYPES=BOSS_ARCHETYPES;
window.archetypeSnapshot=()=>bossArchetype?{id:bossArchetype.id,stage:bossArchetype.stage,phase:bossArchetype.phase,objects:bossArchetype.objects.filter(o=>!o.dead).map(o=>({kind:o.kind,hp:o.hp,x:o.x,y:o.y})),hazards:bossArchetype.hazards.length,stats:JSON.parse(JSON.stringify(bossArchetype.stats))}:null;
