const assert=require('node:assert/strict'),{makeGame}=require('./harness-run-v4.cjs');
const key='untitled_pixel_shooter_save_v3';let groups=0;
const plain=v=>JSON.parse(JSON.stringify(v));
function check(name,fn){fn();groups++;console.log('PASS '+name);}
function fresh(){const options={},g=makeGame(options);g.options=options;g.run("exNewRun('27102','standard','assault','rifle');fixtureEnterStage()");return g;}
function complete(g){return g.run('exCompleteStage()');}
function resume(g){const h=makeGame({store:g.store});h.run('exContinueRun()');return h;}
function record(g){return g.run('JSON.stringify({save,run:EX_RUN,coins:totalCoins})');}
function fault(g,operation){const before=record(g),disk=g.store.get(key);g.options.failWrite=true;assert.equal(g.run(operation),false);assert.equal(record(g),before);assert.equal(g.store.get(key),disk);g.options.failWrite=false;}
function nextCombat(g){
 for(let i=0;i<10;i++){
  const state=g.run('state');if(state==='playing'||state==='runend')return state;
  if(state==='reward')g.run('exSkipReward()');else if(state==='weapon')g.run('exSkipWeapon()');else if(state==='shop')g.run('exOfferRoute()');else if(state==='route')g.run('exChooseRoute(EX_OFFERS[0].id)');else throw Error('Unexpected '+state);
 }throw Error('Flow loop');
}
check('completion failure stops combat, retries once, and resumes identical reward without RNG use',()=>{
 const g=fresh(),before=record(g),disk=g.store.get(key);g.options.failWrite=true;assert.equal(complete(g),false);assert.equal(g.run('state'),'saveerror');assert.equal(record(g),before);assert.equal(g.store.get(key),disk);
 g.options.failWrite=false;g.run('exRetryFlow()');assert.equal(g.run('state'),'reward');assert.equal(g.run('save.cores'),3);assert.equal(g.run('save.stats.clears'),1);g.run('exCompleteStage()');assert.equal(g.run('save.cores'),3);
 const pending=g.run('JSON.stringify(EX_RUN.pending)'),rng=g.run('EX_RUN.rngState'),h=resume(g);assert.equal(h.run('state'),'reward');assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),pending);assert.equal(h.run('EX_RUN.rngState'),rng);assert.equal(h.run('save.cores'),3);
});
check('reroll, boon and skip failures preserve all state; stale and forged choices are rejected',()=>{
 const g=fresh();g.run('EX_RUN.rerolls=2');complete(g);fault(g,'exRerollRewards()');
 const old=g.run('exFlowToken()'),ids=g.run('JSON.stringify(EX_RUN.pending.ids)');g.run('exRerollRewards()');assert.equal(g.run('EX_RUN.rerolls'),1);assert.equal(g.run(`exChooseBoon(EX_OFFERS[0].id,'${old}')`),false);
 const h=resume(g);assert.equal(h.run('EX_RUN.rerolls'),1);assert.equal(h.run('EX_RUN.rngState'),g.run('EX_RUN.rngState'));assert.equal(h.run('JSON.stringify(EX_RUN.pending.ids)'),g.run('JSON.stringify(EX_RUN.pending.ids)'));
 const before=record(g);assert.equal(g.run("exChooseBoon('forged')"),false);assert.equal(g.run('exOfferRoute()'),false);assert.equal(record(g),before);
 fault(g,'exChooseBoon(EX_OFFERS[0].id)');fault(g,'exSkipReward()');const chosen=g.run('EX_OFFERS[0].id');assert.equal(g.run(`exChooseBoon('${chosen}')`),true);if(g.run('state')==='shop')g.run('exOfferRoute()');assert.equal(g.run('state'),'route');assert.equal(g.run(`exChooseBoon('${chosen}')`),false);assert.equal(g.run(`EX_RUN.boons.filter(x=>x==='${chosen}').length`),1);
});
check('route choices and modifiers persist; refresh cannot repeat route scrap or core rewards',()=>{
 const g=fresh();complete(g);g.run("exSkipReward();if(state==='shop')exOfferRoute()");const pending=g.run('JSON.stringify(EX_RUN.pending)'),rng=g.run('EX_RUN.rngState'),h=resume(g);assert.equal(h.run('state'),'route');assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),pending);assert.equal(h.run('EX_RUN.rngState'),rng);
 fault(g,'exChooseRoute(EX_OFFERS[0].id)');g.run('exChooseRoute(EX_OFFERS[0].id)');const coins=g.run('save.cores'),scrap=g.run('EX_RUN.scrap'),mod=g.run('EX_RUN.routeMod');
 for(let n=0;n<3;n++){const r=resume(g);assert.equal(r.run('save.cores'),coins);assert.equal(r.run('EX_RUN.scrap'),scrap);assert.equal(r.run('EX_RUN.routeMod'),mod);}
 assert.equal(g.run("exChooseRoute('keep')"),false);
});
check('boss weapon choices use all weapons and replace only their offered slot',()=>{
 const g=fresh();g.run('EX_RUN.stageIndex=2;fixtureEnterStage()');complete(g);g.run('exSkipReward()');assert.equal(g.run('state'),'weapon');
 const pending=g.run('JSON.stringify(EX_RUN.pending)'),h=resume(g);assert.equal(h.run('state'),'weapon');assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),pending);
 const id=g.run('EX_OFFERS[0].id'),slot=g.run('EX_OFFERS[0].slot'),before=plain(g.run('({primary:EX_RUN.primary,secondary:EX_RUN.secondary,melee:EX_RUN.melee})'));
 fault(g,`exChooseWeapon('${id}')`);fault(g,'exSkipWeapon()');assert.equal(g.run("exChooseWeapon('forged')"),false);g.run(`exChooseWeapon('${id}')`);
 assert.equal(g.run(`EX_RUN['${slot}']`),id);for(const other of ['primary','secondary','melee'].filter(s=>s!==slot))assert.equal(g.run(`EX_RUN['${other}']`),before[other]);assert.equal(g.run('state'),'shop');
});
check('shop quote, stock effects, cap and revision survive write failures and reloads',()=>{
 const g=fresh();g.run('EX_RUN.stageIndex=2;fixtureEnterStage()');complete(g);g.run('exSkipReward();exSkipWeapon();EX_RUN.scrap=1000;exSaveRun()');
 fault(g,"exBuyShop('power')");assert.equal(g.run("exBuyShop('forged')"),false);const token=g.run('exFlowToken()');g.run("exBuyShop('power')");const paid=g.run('EX_RUN.scrap');assert.equal(g.run(`exBuyShop('power','${token}')`),false);assert.equal(g.run('EX_RUN.scrap'),paid);
 const h=resume(g);assert.equal(h.run('state'),'shop');assert.equal(h.run('EX_RUN.scrap'),paid);assert.equal(h.run('EX_RUN.weaponMods[EX_RUN.primary].power'),1);assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),g.run('JSON.stringify(EX_RUN.pending)'));
 g.run("exBuyShop('power');exBuyShop('power')");const capped=record(g);assert.equal(g.run("exBuyShop('power')"),false);assert.equal(record(g),capped);assert.equal(g.run("exBuyShop('heal')"),false);
 fault(g,'exOfferRoute()');g.run('exOfferRoute()');assert.equal(g.run('state'),'route');
});
check('last boss rewards and final settlement recover separately and pay each reward exactly once',()=>{
 const g=fresh(),expectedCoins=Math.floor((g.run('EX_RUN.scrap')+100)*.2);g.run('EX_RUN.stageIndex=8;fixtureEnterStage()');complete(g);assert.equal(g.run('EX_RUN.stageIndex'),9);assert.equal(g.run('state'),'reward');assert.equal(g.run('save.cores'),8);
 let h=resume(g);assert.equal(h.run('state'),'reward');h.run('exSkipReward()');h=resume(h);assert.equal(h.run('state'),'weapon');
 const set=h.sandbox.localStorage.setItem;let writes=0;h.sandbox.localStorage.setItem=(k,v)=>{if(k===key&&++writes===2)throw Error('quota final settlement');set(k,v)};
 h.run('exSkipWeapon()');assert.equal(h.run('state'),'saveerror');assert.equal(h.run('EX_RUN.phase'),'finish');assert.equal(h.run('save.cores'),8);assert.equal(JSON.parse(h.store.get(key)).activeRun.phase,'finish');assert.equal(h.run('save.lastRun'),null);
 h=resume(h);assert.equal(h.run('state'),'runend');assert.equal(h.run('save.cores'),43);assert.equal(h.run('save.coins'),expectedCoins);assert.equal(h.run('save.lastRun.cores'),43);assert.equal(h.run('save.runHistory.length'),1);
 h.run('exFinishRun(true);exContinueRun()');assert.equal(h.run('save.cores'),43);assert.equal(h.run('save.coins'),expectedCoins);assert.equal(makeGame({store:h.store}).run('save.activeRun'),null);
});
check('legacy v4 has a deterministic boundary fallback; damaged pending drops only the run',()=>{
 const g=fresh(),data=plain(g.run('save'));delete data.activeRun.routeVersion;delete data.activeRun.routePools;data.activeRun.id='run-old-boundary';delete data.activeRun.phase;delete data.activeRun.pending;data.coins=333;let h=makeGame({store:new Map([[key,JSON.stringify(data)]])});assert.equal(h.run('EX_RUN.phase'),'combat');assert.equal(h.run('EX_RUN.legacyBoundary'),true);
 complete(g);const bad=plain(g.run('save'));bad.activeRun.pending.ids=['forged'];bad.coins=333;h=makeGame({store:new Map([[key,JSON.stringify(bad)]])});assert.equal(h.run('save.activeRun'),null);assert.equal(h.run('save.coins'),333);assert.match(h.run('saveRecoveryNote'),/永久进度保留/);
});
check('second-act legacy route with a saved newer modifier resumes and pays its original entry reward once',()=>{
 for(const modifierId of ['lowgravity','storm','fog']){
  const g=fresh(),data=plain(g.run('save')),r=data.activeRun;
  delete r.routeVersion;delete r.routePools;
  Object.assign(r,{id:'run-legacy-route-repro',stageIndex:3,scrap:193,coresEarned:15,
   phase:'route',alts:[null,5,null],pending:{kind:'route',options:[{id:'keep',levelId:4,modifierId},{id:'alt',levelId:5,modifierId:'elite'}]}});
  data.coins=97;
  const h=makeGame({store:new Map([[key,JSON.stringify(data)]])});
  const pending=h.run('JSON.stringify(EX_RUN.pending)'),before=h.store.get(key);
  h.run('exContinueRun()');
  assert.equal(h.run('state'),'route');
  assert.match(h.elements['ex-panel'].innerHTML,/旧档补给/);
  assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),pending);
  assert.equal(h.store.get(key),before);
  assert.equal(h.run("exChooseRoute('keep')"),true);
  assert.equal(h.run('state'),'playing');assert.equal(h.run('EX_RUN.stageIndex'),3);
  assert.equal(h.run('EX_RUN.scrap'),203);assert.equal(h.run('save.coins'),97);
  const reloaded=resume(h);
  assert.equal(reloaded.run('EX_RUN.scrap'),203);assert.equal(reloaded.run('state'),'playing');
  reloaded.run('exCompleteStage();exSkipReward()');
  assert.equal(reloaded.run('state'),'route');
  assert.equal(reloaded.run('EX_RUN.pending.options.every(o=>EX_LEGACY_MODS.some(m=>m.id===o.modifierId))'),true);
 }
});
check('three nine-stage runs with refresh at every boundary finish with exact core totals',()=>{
 for(const seed of [27103,27104,27105]){let g=fresh();g.run(`exNewRun('${seed}','standard','assault','rifle');fixtureEnterStage()`);for(let n=0;n<9;n++){complete(g);g=resume(g);assert.equal(g.run('state'),'reward');assert.equal(nextCombat(g),n===8?'runend':'playing');}
  const extra=g.run("EX_RUN.plan.filter(s=>['hazard','fog'].includes(s.modifierId)).length");assert.equal(g.run('save.cores'),77+extra);assert.equal(g.run('save.stats.coresEarned'),77+extra);assert.equal(g.run('save.stats.clears'),9);assert.equal(g.run('save.stats.bossKills'),3);assert.equal(g.run('save.runHistory.length'),1);
 }
});
check('impossible phase combinations and exhausted or equipped offers are rejected',()=>{
 const g=fresh();g.run('EX_RUN.stageIndex=2;fixtureEnterStage()');complete(g);g.run('exSkipReward()');const weapon=plain(g.run('save'));
 const broken=[];let data=plain(weapon);data.activeRun.stageIndex=0;broken.push(data);data=plain(weapon);data.activeRun.pending.ids=[data.activeRun.primary];broken.push(data);
 g.run('exSkipWeapon()');const shop=plain(g.run('save'));data=plain(shop);data.activeRun.stageIndex=1;broken.push(data);data=plain(shop);data.activeRun.pending.quotes[0].price=1;broken.push(data);
 const r=fresh();complete(r);data=plain(r.run('save'));const id=data.activeRun.pending.ids[0],max=r.run(`EX_BOONS.find(b=>b.id==='${id}').max`);data.activeRun.boons=Array(max).fill(id);broken.push(data);
 for(const bad of broken){bad.coins=444;const h=makeGame({store:new Map([[key,JSON.stringify(bad)]])});assert.equal(h.run('save.activeRun'),null);assert.equal(h.run('save.coins'),444);}
});
check('old retry callbacks cannot act on a new or recovered run, and rendering has no save effects',()=>{
 const g=fresh();g.options.failWrite=true;complete(g);g.run('var staleRetry=EX_FLOW_RETRY');g.options.failWrite=false;g.run("exCommitSaveCandidate({...save});exNewRun('27999','standard','assault','rifle')");assert.equal(g.run('EX_FLOW_RETRY'),null);const before=record(g);
 g.run("EX_FLOW_RETRY=staleRetry;state='saveerror'");assert.equal(g.run('exRetryFlow()'),false);assert.equal(record(g),before);
 g.run("fixtureEnterStage()");g.options.failWrite=true;complete(g);g.options.failWrite=false;g.run("state='title';commitSaveRecovery(save)");assert.equal(g.run('EX_FLOW_RETRY'),null);
 const r=fresh();complete(r);const saved=record(r),disk=r.store.get(key);r.run('exRenderPending();exRenderPending()');assert.equal(record(r),saved);assert.equal(r.store.get(key),disk);
});
console.log(groups+' v4 run-flow groups passed');
