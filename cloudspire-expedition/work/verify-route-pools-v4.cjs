const assert=require('node:assert/strict'),{makeGame}=require('./harness-v050.cjs');
const key='untitled_pixel_shooter_save_v3';let groups=0;
const text=g=>g.run('JSON.stringify({save,run:EX_RUN})');
function fresh(seed=28110){const options={},g=makeGame(options);g.options=options;g.run(`exNewRun('${seed}','standard','assault','rifle');exEnterStage()`);return g;}
function reload(g){const h=makeGame({store:g.store});h.run('exContinueRun()');return h;}
function check(name,fn){fn();groups++;console.log('PASS '+name);}
check('new run first saves three seeded route options before combat',()=>{const g=fresh();assert.equal(g.run('state'),'route');assert.equal(g.run('EX_RUN.stageIndex'),0);assert.equal(g.run('EX_RUN.pending.options.length'),3);assert.equal(g.run('EX_RUN.active'),false);assert.equal(JSON.parse(g.store.get(key)).activeRun.phase,'route');const h=reload(g);assert.equal(h.run('state'),'route');assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),g.run('JSON.stringify(EX_RUN.pending)'));assert.equal(h.run('JSON.stringify(EX_RUN.routePools)'),g.run('JSON.stringify(EX_RUN.routePools)'));});
check('first choice failure preserves candidates, RNG, balances and stored run; retry grants once',()=>{const g=fresh(),before=text(g),disk=g.store.get(key),token=g.run('exFlowToken()');g.options.failWrite=true;assert.equal(g.run('exChooseRoute(EX_OFFERS[0].id)'),false);assert.equal(text(g),before);assert.equal(g.store.get(key),disk);g.options.failWrite=false;assert.equal(g.run('exChooseRoute(EX_OFFERS[0].id)'),true);const earned=g.run('EX_RUN.scrap');assert.equal(g.run(`exChooseRoute('forged','${token}')`),false);const h=reload(g);assert.equal(h.run('EX_RUN.scrap'),earned);assert.equal(h.run('state'),'playing');});
check('second draft is exactly the two unchosen original cards, with identical modifiers',()=>{const g=fresh(),all=JSON.parse(g.run('JSON.stringify(EX_RUN.pending.options)')),chosen=all[1];g.run(`exChooseRoute('${chosen.id}');exCompleteStage();exSkipReward();if(state==="shop"&&EX_RUN.pending.origin==="supply")exOfferRoute()`);assert.equal(g.run('state'),'route');assert.deepEqual(JSON.parse(g.run('JSON.stringify(EX_RUN.pending.options)')),all.filter(o=>o.id!==chosen.id));const h=reload(g);assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),g.run('JSON.stringify(EX_RUN.pending)'));const old=g.run('exFlowToken()');g.run('exChooseRoute(EX_OFFERS[0].id)');const mod=g.run('EX_RUN.routeMod');assert.equal(g.run('exStage().modifierId'),mod);g.run('exCompleteStage();exSkipReward();if(state==="shop"&&EX_RUN.pending.origin==="supply")exOfferRoute()');assert.equal(g.run('exStage().kind'),'boss');assert.equal(g.run('EX_RUN.routeMod'),null);assert.equal(g.run('state'),'playing');assert.equal(g.run(`exChooseRoute('${chosen.id}','${old}')`),false);});
check('three seeds traverse exactly six choices at indices 0 1 3 4 6 7 and nine stages with refreshes',()=>{
 const signatures=[];
 for(const seed of [28110,28111,28112]){let g=fresh(seed),routeLog=[],stages=0;const chosen={};
  for(let step=0;step<100;step++){
   const state=g.run('state');
   if(state==='route'){const index=g.run('EX_RUN.stageIndex'),act=Math.floor(index/3),options=JSON.parse(g.run('JSON.stringify(EX_RUN.pending.options)'));assert.equal(options.length,index%3===0?3:2);routeLog.push(index);const pick=options[(seed+index)%options.length];(chosen[act]??=[]).push(pick.levelId);g=reload(g);assert.equal(g.run('JSON.stringify(EX_RUN.pending.options)'),JSON.stringify(options));g.run(`exChooseRoute('${pick.id}')`);}
   else if(state==='playing'){stages++;assert(g.run('exNormalizeRun(EX_RUN)!==null'));g.run('exCompleteStage()');g=reload(g);}
   else if(state==='reward')g.run('exSkipReward();if(state==="shop"&&EX_RUN.pending.origin==="supply")exOfferRoute()');else if(state==='weapon')g.run('exSkipWeapon()');else if(state==='shop')g.run('exOfferRoute()');else if(state==='runend')break;else throw Error(state);
  }
  assert.equal(g.run('state'),'runend');assert.equal(g.run('save.lastRun.win'),true);assert.equal(stages,9);assert.deepEqual(routeLog,[0,1,3,4,6,7]);for(const levels of Object.values(chosen))assert.equal(new Set(levels).size,2);signatures.push(JSON.stringify(chosen));
 }
 assert.equal(new Set(signatures).size,3);
});
check('second choice and next-act shop transition failures preserve their saved boundary',()=>{
 const g=fresh();g.run('exChooseRoute(EX_OFFERS[0].id);exCompleteStage();exSkipReward();if(state==="shop"&&EX_RUN.pending.origin==="supply")exOfferRoute()');let before=text(g),disk=g.store.get(key);g.options.failWrite=true;assert.equal(g.run('exChooseRoute(EX_OFFERS[0].id)'),false);assert.equal(text(g),before);assert.equal(g.store.get(key),disk);g.options.failWrite=false;g.run('exChooseRoute(EX_OFFERS[0].id);exCompleteStage();exSkipReward();if(state==="shop"&&EX_RUN.pending.origin==="supply")exOfferRoute();exCompleteStage();exSkipReward();if(state==="shop"&&EX_RUN.pending.origin==="supply")exOfferRoute();exSkipWeapon()');assert.equal(g.run('state'),'shop');assert.equal(g.run('EX_RUN.stageIndex'),3);
 before=text(g);disk=g.store.get(key);g.options.failWrite=true;assert.equal(g.run('exOfferRoute()'),false);assert.equal(text(g),before);assert.equal(g.store.get(key),disk);g.options.failWrite=false;g.run('exOfferRoute()');assert.equal(g.run('EX_RUN.pending.options.length'),3);const h=reload(g);assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),g.run('JSON.stringify(EX_RUN.pending)'));
});
check('rendered button token from the first draft cannot submit a later draft',()=>{
 const g=fresh(),html=g.elements['ex-panel'].innerHTML,token=/data-ex-step="([^"]+)"/.exec(html)?.[1];assert(token);g.run('exChooseRoute(EX_OFFERS[0].id);exCompleteStage();exSkipReward();if(state==="shop"&&EX_RUN.pending.origin==="supply")exOfferRoute()');const before=text(g);assert.equal(g.run(`exChooseRoute(EX_OFFERS[0].id,'${token}')`),false);assert.equal(text(g),before);
});
check('version-one generation has a golden signature and does not depend on mutable catalog order',()=>{
 const g=fresh();const signature=g.run("exGenPlan(28110,1).routePools.map(p=>p.candidates.map(o=>o.levelId+':'+o.modifierId).join(',')).join('|')");assert.equal(signature,'2:supply,0:supply,3:rush|4:hazard,5:supply,6:elite|9:supply,8:elite,10:supply');const before=g.run('JSON.stringify(exGenPlan(28110,1))');g.run("EX_MODS.reverse();BOSS_ARCHETYPES.reverse();exRng=()=>{throw Error('mutable RNG')}");assert.equal(g.run('JSON.stringify(exGenPlan(28110,1))'),before);assert(g.run('exNormalizeRun(EX_RUN)!==null'));
});
check('new route schema rejects tampering and cannot degrade to legacy when fields are lost',()=>{
 const g=fresh();const corrupt=["delete r.phase","delete r.routePools","delete r.routeVersion","delete r.routePools;delete r.routeVersion","r.routeVersion=99","r.pending.options.reverse()","r.pending.options.pop()","r.routePools[0].candidates[0].modifierId='forged'","r.routePools[0].selected.push(r.routePools[0].candidates[0].id)","r.plan[2].bossId='forged'"];
 for(const mutation of corrupt){g.run('var r=JSON.parse(JSON.stringify(EX_RUN))');g.run(mutation);assert.equal(g.run('exNormalizeRun(r)'),null,mutation);}
 g.run('exChooseRoute(EX_OFFERS[0].id)');g.run('var r=JSON.parse(JSON.stringify(EX_RUN));r.plan[0].levelId=(r.plan[0].levelId+1)%4');assert.equal(g.run('exNormalizeRun(r)'),null);
});
check('malformed active route retains permanent meta and drops only run on reload',()=>{const g=fresh();g.run('save.coins=123;totalCoins=123;persist()');const saved=JSON.parse(g.store.get(key));delete saved.activeRun.routePools;g.store.set(key,JSON.stringify(saved));const h=makeGame({store:g.store});assert.equal(h.run('save.coins'),123);assert.equal(h.run('save.activeRun'),null);assert.equal(h.run('EX_RUN'),null);});
check('legacy combat and pending routes keep plan, choices and modifiers without rerolling',()=>{
 const g=fresh();g.run("delete EX_RUN.routeVersion;delete EX_RUN.routePools;EX_RUN.id='run-legacy-fixture';EX_RUN.phase='combat';EX_RUN.pending=null;EX_RUN.routeMod=null;EX_RUN.alts=[3,7,11];exSaveRun()");const legacy=JSON.parse(g.store.get(key));for(const phase of ['combat','route','shop','reward','finish']){
  const record=JSON.parse(JSON.stringify(legacy));const run=record.activeRun;
  if(phase==='route'){run.stageIndex=1;run.pending={kind:'route',options:[{id:'keep',levelId:run.plan[1].levelId,modifierId:'supply'},{id:'alt',levelId:3,modifierId:'elite'}]};}
  else if(phase==='shop'){run.stageIndex=3;run.pending={kind:'shop',quotes:g.run('EX_SHOP.map(o=>({id:o.id,price:exShopPrice(o)}))')};}
  else if(phase==='reward'){run.stageIndex=1;run.pending={kind:'reward',boss:false,ids:[]};}
  else if(phase==='finish'){run.stageIndex=9;run.pending={kind:'finish'};}
  run.phase=phase;const store=new Map([[key,JSON.stringify(record)]]),h=makeGame({store});assert.equal(h.run('EX_RUN.phase'),phase);assert.deepEqual(JSON.parse(h.run('JSON.stringify(EX_RUN.plan)')),run.plan);if(phase==='route')assert.deepEqual(JSON.parse(h.run('JSON.stringify(EX_RUN.pending)')),run.pending);assert.match(h.run('saveRecoveryNote'),/旧 v4/);
 }
});
console.log(groups+' route-pool generation/transactions/refresh/legacy groups passed');
