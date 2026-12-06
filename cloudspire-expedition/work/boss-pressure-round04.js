/* Round 04: attack cadence and authored, separately telegraphed follow-ups. */
const BOSS_PRESSURE_ROUND04=Array.from({length:12},(_,i)=>{
 const floor=i+1,tutorial=floor<=3,late=floor>=7;
 return {floor,initial:tutorial?1.1:.65,preWarn:tutorial?.46:late?.14:.2,idle:tutorial?.7:late?Math.max(.16,.30-(floor-7)*.024):.36,
  recovery:tutorial?1.55:late?Math.max(.64,.92-(floor-7)*.045):1.02,carrierRecovery:1.7,warnScale:tutorial?1:late?.84-(floor-7)*.012:.86,minWarn:tutorial?1:.78,
  secondaryWarn:late?Math.max(.66,.72-(floor-7)*.012):.76,secondaryCount:tutorial?0:1,secondaryStyle:['none','none','none','crate-nails','drill-debris','rail-signal','node-relay','carrier-broadside','polarity','prism-echo','orbital-return','terminal-combo'][i]};
});
function pressure04Disabled(){return !!window.testBossPressureBaseline;}
function pressure04State(){
 if(!bossArchetype)return null;
 return bossArchetype.pressure04||(bossArchetype.pressure04={queue:[],serial:0,config:BOSS_PRESSURE_ROUND04[levelIndex],stats:{secondaryWarnings:0,secondaryCommits:0,secondaryCancelled:0,idle:0,warn:0,active:0,recover:0,secondaryWarn:0,total:0,maxQueue:0}});
}
function pressure04Clear(){const p=bossArchetype&&bossArchetype.pressure04;if(p)p.queue=[];}
const pressure04ResetBase=reset;
reset=function(...args){const result=pressure04ResetBase(...args);if(!pressure04Disabled()){pressure04State();boss.timer=BOSS_PRESSURE_ROUND04[levelIndex].initial;}return result;};
const pressure04BeginBase=archetypeBeginAction;
archetypeBeginAction=function(...args){const result=pressure04BeginBase(...args);if(pressure04Disabled()||!bossArchetype||!bossArchetype.action)return result;
 const p=pressure04State(),t=bossArchetype.action;
 t.warn=Math.max(p.config.minWarn,t.warn*p.config.warnScale);
 t.pressure04Lock=Object.freeze({x:t.target.x,y:t.target.y});return result;
};
function pressure04Queue(t,kind,delay,ordinal=0){
 const p=pressure04State();if(!p||p.queue.length>=4)return;
 p.queue.push({id:++p.serial,kind,delay,warn:p.config.secondaryWarn,time:0,phase:'waiting',target:{x:t.pressure04Lock.x,y:t.pressure04Lock.y},bounds:t.bounds,stage:t.stage,ordinal,
  origin:{x:boss.x+boss.w/2,y:boss.y+boss.h*.45},dir:t.dir,sourceId:null});p.stats.maxQueue=Math.max(p.stats.maxQueue,p.queue.length);
}
const pressure04CommitBase=archetypeCommit;
archetypeCommit=function(...args){const result=pressure04CommitBase(...args);if(pressure04Disabled()||!bossArchetype||!bossArchetype.action)return result;
 const p=pressure04State(),t=bossArchetype.action;if(!t.pressure04Lock)t.pressure04Lock=Object.freeze({x:t.target.x,y:t.target.y});
 if(p.config.secondaryCount){pressure04Queue(t,p.config.secondaryStyle,.16,0);if(levelIndex>=6&&t.stage>=2)pressure04Queue(t,p.config.secondaryStyle,1.12,1);}
 return result;
};
const pressure04StepBase=archetypeStepAction;
archetypeStepAction=function(dt){
 if(pressure04Disabled())return pressure04StepBase(dt);
 const a=bossArchetype;if(!a)return;const phase=a.phase,action=a.action,result=pressure04StepBase(dt),p=pressure04State();
 if(phase==='active'&&a.phase==='recover'&&a.action){const phaseBonus=a.stage>=3?.1:0;a.action.duration=a.id==='carrier'?p.config.carrierRecovery:Math.max(.62,p.config.recovery-phaseBonus);}
 if(phase==='recover'&&a.phase==='idle'&&action&&!a.action)boss.timer=p.config.idle;
 return result;
};
function pressure04Arm(q){
 const a=bossArchetype,p=pressure04State();q.phase='warn';q.time=0;
 // Origins are committed once with the warning; the already locked target is never reacquired.
 if(q.kind==='crate-nails'){
  const box=a.objects.find(o=>!o.dead&&o.kind==='crate');if(box){q.sourceId=box.id;q.origin={x:box.x+box.w/2,y:box.y+5};}
 }else if(q.kind==='node-relay'){
  const nodes=a.objects.filter(o=>!o.dead&&o.kind==='node');const node=nodes[q.ordinal%Math.max(1,nodes.length)];if(!node){q.cancelled=true;p.stats.secondaryCancelled++;return;}q.sourceId=node.id;q.origin={x:node.x+node.w/2,y:node.y+10};
 }else if(q.kind==='prism-echo'){
  const fakes=a.objects.filter(o=>!o.dead&&o.kind==='decoy');const fake=fakes[q.ordinal%Math.max(1,fakes.length)];if(!fake){q.cancelled=true;p.stats.secondaryCancelled++;return;}q.sourceId=fake.id;q.origin={x:fake.x+fake.w/2,y:fake.y+fake.h/2};
 }else if(q.kind==='rail-signal'||q.kind==='terminal-combo'&&q.stage>=3){q.origin={x:q.ordinal%2?q.bounds.max+20:q.bounds.min+20,y:q.target.y-8};}
 p.stats.secondaryWarnings++;
}
function pressure04SourceAlive(q){return !q.sourceId||bossArchetype.objects.some(o=>!o.dead&&o.id===q.sourceId);}
function pressure04Fire(q){
 const a=bossArchetype,p=pressure04State();if(!pressure04SourceAlive(q)){p.stats.secondaryCancelled++;return;}
 p.stats.secondaryCommits++;
 switch(q.kind){
  case 'crate-nails':archetypeFan(q.target,2,135,.12,q.origin);break;
  case 'drill-debris':{const x=q.target.x+(q.ordinal?32:-32),y=Math.max(25,Math.min(q.bounds.ground-44,q.target.y-9));archetypeAddHazard('drill-shard',{x:x-7,y,w:14,h:q.bounds.ground-y},0,.27);break;}
  case 'rail-signal':if(Math.hypot(q.target.x-q.origin.x,q.target.y-q.origin.y)>65)archetypeFan(q.target,1,125,0,q.origin);break;
  case 'node-relay':archetypeAddHazard('node-line',{ax:q.origin.x,ay:q.origin.y,bx:q.target.x,by:q.target.y,pad:2,nodeId:q.sourceId},0,.28);break;
  case 'carrier-broadside':{const origin={x:q.origin.x+(q.ordinal?13:-13),y:q.origin.y+10};archetypeFan(q.target,2,135,.16,origin);break;}
  case 'polarity':if(a.action&&a.phase==='active')a.action.force=-(a.action.force||1);archetypeAddHazard('well',{x:q.target.x-9,y:q.target.y-10,w:18,h:20},0,.32);break;
  case 'prism-echo':archetypeFan(q.target,2,138,.1,q.origin);break;
  case 'orbital-return':archetypeAddHazard('orbital',{x:q.target.x-8,y:25,w:16,h:q.bounds.ground-25},0,.25);break;
  case 'terminal-combo':
   if(q.stage===1){const y=Math.max(20,Math.min(q.bounds.ground-50,q.target.y-12));archetypeAddHazard('slam',{x:q.target.x-12,y,w:24,h:q.bounds.ground-y},0,.25);}
   else if(q.stage===2)archetypeAddHazard('orbital',{x:q.target.x-8,y:25,w:16,h:q.bounds.ground-25},0,.25);
   else if(Math.hypot(q.target.x-q.origin.x,q.target.y-q.origin.y)>65)archetypeFan(q.target,2,160,.12,q.origin);
   break;
 }
}
function pressure04Step(dt){
 const p=pressure04State();if(!p)return;
 for(const q of p.queue){
  if(q.phase==='waiting'){q.delay-=dt;if(q.delay<=0)pressure04Arm(q);}
  else{q.time+=dt;if(!pressure04SourceAlive(q)){q.cancelled=true;p.stats.secondaryCancelled++;}else if(q.time>=q.warn){pressure04Fire(q);q.done=true;}}
 }
 p.queue=p.queue.filter(q=>!q.done&&!q.cancelled);
}
const pressure04DirectorBase=directorUpdate;
directorUpdate=function(dt){
 const result=pressure04DirectorBase(dt);if(pressure04Disabled()||!bossArchetype)return result;
 if(state!=='playing'||!boss||boss.dead){if(state!=='paused')pressure04Clear();return result;}
 if(!boss.active)return result;const p=pressure04State();dt=Math.min(.05,Math.max(0,dt));
 if(!bossArchetype.action&&boss.phase==='warn')boss.timer=Math.min(boss.timer,p.config.preWarn);
 pressure04Step(dt);const phase=['warn','active','recover'].includes(bossArchetype.phase)?bossArchetype.phase:'idle';p.stats[phase]+=dt;p.stats.total+=dt;
 if(p.queue.some(q=>q.phase==='warn'))p.stats.secondaryWarn+=dt;
 return result;
};
const pressure04CleanupBase=archetypeCleanup;
archetypeCleanup=function(...args){pressure04Clear();return pressure04CleanupBase(...args);};
const pressure04DrawBase=drawBoss;
drawBoss=function(){pressure04DrawBase();if(pressure04Disabled()||!bossArchetype||!boss||boss.dead)return;
 const p=pressure04State();ctx.save();ctx.strokeStyle='#ffd49a';ctx.lineWidth=1;ctx.setLineDash([4,4]);
 for(const q of p.queue){if(q.phase!=='warn'||!pressure04SourceAlive(q))continue;
  const x=q.target.x,y=q.target.y;let label='续击';
  if(q.kind==='drill-debris'){const dx=q.ordinal?32:-32,top=Math.max(25,Math.min(q.bounds.ground-44,y-9));ctx.strokeRect(x+dx-7,top,14,q.bounds.ground-top);label='碎屑';}
  else if(q.kind==='terminal-combo'&&q.stage===1){const top=Math.max(20,Math.min(q.bounds.ground-50,y-12));ctx.strokeRect(x-12,top,24,q.bounds.ground-top);label='重砸续击';}
  else if(q.kind==='orbital-return'||q.kind==='terminal-combo'&&q.stage===2){ctx.strokeRect(x-8,25,16,q.bounds.ground-25);label='返程锁列';}
  else if(q.kind==='polarity'){ctx.strokeRect(x-10,y-11,20,22);label='反极脉冲';}
  else{const ox=q.origin.x+(q.kind==='carrier-broadside'?(q.ordinal?13:-13):0),oy=q.origin.y+(q.kind==='carrier-broadside'?10:0);ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(x,y);ctx.stroke();label={ 'crate-nails':'货箱射钉','rail-signal':'轨道信号','node-relay':'电极再充','carrier-broadside':'舷炮','prism-echo':'假身追射','terminal-combo':'终端信号'}[q.kind]||label;}
  text(label+' '+Math.max(0,q.warn-q.time).toFixed(1),x,y-18,6,'#ffd49a','center');
 }
 ctx.restore();
};
window.BOSS_PRESSURE_ROUND04=BOSS_PRESSURE_ROUND04;
window.bossPressureSnapshot=()=>{const p=bossArchetype&&bossArchetype.pressure04;return p?{floor:levelIndex+1,phase:bossArchetype.phase,queue:p.queue.map(q=>({kind:q.kind,phase:q.phase,warn:q.warn,target:{...q.target}})),stats:{...p.stats}}:null;};
