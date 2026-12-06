const assert=require('node:assert/strict');
const {makeGame}=require('./harness-run-v4.cjs');
const key='untitled_pixel_shooter_save_v3';
let groups=0;
function check(name,fn){fn();groups++;console.log('PASS '+name);}
const plain=value=>JSON.parse(JSON.stringify(value));
check('canonical v4 loads without compatibility fields',()=>{
 const seed=makeGame().run('initialSaveV4()');seed.coins=123;seed.cores=9;
 for(const id of ['upgrades','weaponMods','stageBoons','items','weapons','characters','character','weapon','secondary','melee','unlocked'])delete seed[id];
 const g=makeGame({store:new Map([[key,JSON.stringify(seed)]])});
 assert.equal(g.run('save.coins'),123);assert.equal(g.run('save.cores'),9);assert.equal(g.run('saveWriteLocked'),false);
 assert.equal(g.run('save.version'),4);
});
check('v3 migration is pure, price based and idempotent',()=>{
 const g=makeGame();const result=plain(g.run(`(()=>{
  const old={version:3,coins:1000,upgrades:{armor:2,power:3,rate:1,magnet:1,bonus:1},weaponMods:{rifle:{power:2,cycle:1}},items:{medkit:2},stageBoons:{0:ROGUE_BOONS[0].id,1:ROGUE_BOONS[1].id,2:ROGUE_BOONS[2].id}};
  const before=JSON.stringify(old),next=exMigrateV4(old);return {same:before===JSON.stringify(old),next,again:exMigrateV4(next)};
 })()`));
 assert.equal(result.same,true);assert.equal(result.next.coins,1832);assert.equal(result.next.cores,30);
 assert.equal(result.next.migration.weaponRefund,92);assert.equal(result.next.migration.upgradeRefund,680);
 assert.deepEqual(result.next.research,{armor:2,reroll:0,scrap:1});assert.deepEqual(result.next,result.again);
});
check('legacy raw is backed up before migration and not refunded twice',()=>{
 const old=JSON.stringify({version:3,coins:40,weaponMods:{rifle:{power:1}}});
 const store=new Map([[key,old]]),g=makeGame({store});
 assert.equal(g.run('save.coins'),60);assert.equal(store.get(key+'_v3_before_v4'),old);
 assert.equal(store.get(g.run('SAVE_RAW_KEY')),old);assert.equal(makeGame({store}).run('save.coins'),60);
});
check('every startup migration write failure preserves original and does not apply refund',()=>{
 const old=JSON.stringify({version:3,coins:40,weaponMods:{rifle:{power:1}}});
 const probe=makeGame(),goodKey=probe.run('SAVE_GOOD_KEY'),raw=probe.run('SAVE_RAW_KEY');
 for(const failure of [raw,key+'_v3_before_v4',goodKey,key]){
  const store=new Map([[key,old]]);const base=store.set.bind(store);store.set=(k,v)=>{if(k===failure)throw Error('quota');return base(k,v)};
  const g=makeGame({store});assert.equal(store.get(key),old,failure);assert.equal(g.run('save.coins'),40,failure);assert.equal(g.run('storageAvailable'),false,failure);assert.equal(g.run('saveWriteLocked'),true,failure);
 }
});
check('all storage read failures are caught during boot',()=>{
 const g=makeGame({failRead:true});assert.equal(g.run('saveWriteLocked'),true);assert.equal(g.run('storageAvailable'),false);
});
check('fresh save gets a last-good backup; write failures do not claim success',()=>{
 const options={},g=makeGame(options),goodKey=g.run('SAVE_GOOD_KEY');assert.ok(g.store.has(goodKey));
 const before=g.store.get(key);options.failWrite=true;assert.equal(g.run('(()=>{totalCoins=888;return persist()})()'),false);
 assert.equal(g.store.get(key),before);assert.equal(g.run('storageAvailable'),false);
});
check('bad JSON and unsupported future versions are preserved and locked',()=>{
 for(const text of ['{broken',JSON.stringify({version:99,coins:999})]){
  const store=new Map([[key,text]]),g=makeGame({store});assert.equal(store.get(key),text);assert.equal(g.run('saveWriteLocked'),true);
  assert.equal(g.run('savePreservedRaw'),text);assert.equal(g.run('persist()'),false);assert.equal(store.get(key),text);
 }
});
check('bad active run is dropped while permanent progress survives',()=>{
 const g=makeGame();g.run("exNewRun('27','standard','assault','rifle')");
 const data=plain(g.run('save'));data.coins=700;data.cores=22;data.activeRun.plan[0].levelId=11;
 const store=new Map([[key,JSON.stringify(data)]]),reload=makeGame({store});
 assert.equal(reload.run('save.activeRun'),null);assert.equal(reload.run('save.coins'),700);assert.equal(reload.run('save.cores'),22);assert.equal(reload.run('saveWriteLocked'),false);
 assert.match(reload.run('saveRecoveryNote'),/永久进度保留/);assert.equal(store.get(reload.run('SAVE_RAW_KEY')),JSON.stringify(data));
});
check('run save uses stage boundary health and reload has no alias',()=>{
 const g=makeGame();g.run("exNewRun('27','standard','assault','rifle');fixtureEnterStage();EX_RUN.stageStartHp=5;EX_RUN.hp=1;EX_RUN.maxHp=6;exSaveRun()");
 assert.equal(g.run('save.activeRun.hp'),5);g.run('exLoadRun();EX_RUN.scrap+=12');assert.notEqual(g.run('save.activeRun.scrap'),g.run('EX_RUN.scrap'));
 const before=g.store.get(key);assert.equal(g.run('(()=>{EX_RUN.plan[0].levelId=11;return exSaveRun()})()'),false);assert.equal(g.store.get(key),before);
});
check('failed discard preserves current state; successful discard retains raw and migration backup',()=>{
 const text='{broken',options={store:new Map([[key,text],[key+'_v3_before_v4','original-v3']])},g=makeGame(options);
 const before=g.run('JSON.stringify(save)');options.failWrite=true;assert.equal(g.run('exDiscardDamagedSave()'),false);assert.equal(g.run('JSON.stringify(save)'),before);assert.equal(g.store.get(key),text);
 options.failWrite=false;assert.equal(g.run('exDiscardDamagedSave()'),true);assert.equal(g.run('saveWriteLocked'),false);
 assert.equal(g.store.get(g.run('SAVE_RAW_KEY')),text);assert.equal(g.store.get(key+'_v3_before_v4'),'original-v3');assert.equal(JSON.parse(g.store.get(key)).version,4);
});
check('old v2 key and valid v1 wallet get dedicated original backups',()=>{
 for(const [source,data,coins]of [['untitled_pixel_shooter_save_v2',{version:2,coins:77},77],['untitled_pixel_shooter_wallet_v1',{version:1,coins:88},88]]){
  const raw=JSON.stringify(data),store=new Map([[source,raw]]),g=makeGame({store});
  assert.equal(g.run('save.coins'),coins);assert.equal(store.get(key+'_v3_before_v4'),raw);assert.equal(store.get(source),raw);assert.equal(makeGame({store}).run('save.coins'),coins);
 }
});
check('corrupt or unknown legacy wallet cannot silently become a fresh save',()=>{
 for(const raw of ['{bad',JSON.stringify({version:99,coins:8}),JSON.stringify({version:1,coins:-1})]){
  const store=new Map([['untitled_pixel_shooter_wallet_v1',raw]]),g=makeGame({store});
  assert.equal(store.has(key),false);assert.equal(g.run('saveWriteLocked'),true);assert.equal(g.run('savePreservedRaw'),raw);
 }
});
check('recovery main-write failure preserves the old good backup',()=>{
 const g=makeGame(),goodKey=g.run('SAVE_GOOD_KEY'),oldMain=g.store.get(key),oldGood=g.store.get(goodKey),before=g.run('JSON.stringify(save)');
 const set=g.sandbox.localStorage.setItem;g.sandbox.localStorage.setItem=(k,v)=>{if(k===key)throw Error('quota');set(k,v)};
 assert.equal(g.run('commitSaveRecovery({...save,coins:12345})'),false);
 assert.equal(g.store.get(key),oldMain);assert.equal(g.store.get(goodKey),oldGood);assert.equal(g.run('JSON.stringify(save)'),before);
 g.sandbox.localStorage.setItem=set;assert.equal(g.run('commitSaveRecovery({...save,coins:12345})'),true);assert.equal(g.run('save.coins'),12345);assert.equal(g.store.get(goodKey),oldGood);
});
check('failed migration acknowledgement remains available to retry',()=>{
 const options={store:new Map([[key,JSON.stringify({version:3,coins:40})]])},g=makeGame(options);
 options.failWrite=true;g.elements['migration-dismiss'].onclick();assert.equal(g.run('save.migration.noticeDismissed'),false);assert.match(g.elements['migration-dismiss'].textContent,/重试/);
 options.failWrite=false;g.elements['migration-dismiss'].onclick();assert.equal(g.run('save.migration.noticeDismissed'),true);
});
check('malformed migration receipt and history cannot break boot or inject display markup',()=>{
 const base=plain(makeGame().run('save'));base.migration={coins:'<img>',research:null};base.runHistory=[{seed:'<img>',difficulty:'standard'},{seed:1,difficulty:'standard',stage:'<img>',coins:'<img>'}];
 const g=makeGame({store:new Map([[key,JSON.stringify(base)]])});assert.equal(g.run('saveWriteLocked'),false);assert.equal(g.run('save.migration.coins'),0);
 assert.equal(g.run('save.runHistory.length'),1);assert.equal(g.run('save.runHistory[0].stage'),0);assert.equal(g.run('save.runHistory[0].coins'),0);
});
check('meta purchases commit currency and unlock together, including write failure and duplicate clicks',()=>{
 const options={},g=makeGame(options);g.run('save.coins=totalCoins=5000;save.cores=1000;persist()');
 const id=g.run('WEAPONS.find(w=>!save.unlocks.weapons.includes(w.id)).id'),before=g.run('JSON.stringify(save)'),disk=g.store.get(key),price=g.run(`exWeaponPrice(WEAPONS.find(w=>w.id==='${id}'))`);
 options.failWrite=true;assert.equal(g.run(`exUnlockItem('${id}')`),false);assert.equal(g.run('JSON.stringify(save)'),before);assert.equal(g.store.get(key),disk);
 assert.equal(g.run("exBuyResearch('reroll')"),false);assert.equal(g.run('JSON.stringify(save)'),before);
 options.failWrite=false;g.run(`exUnlockItem('${id}')`);assert.equal(g.run('save.coins'),5000-price);assert.equal(g.run(`save.unlocks.weapons.includes('${id}')`),true);
 g.run(`exUnlockItem('${id}')`);assert.equal(g.run('save.coins'),5000-price);
 g.run("exBuyResearch('reroll');exBuyResearch('reroll');exBuyResearch('reroll')");assert.equal(g.run('save.research.reroll'),2);assert.equal(g.run('save.cores'),840);
 assert.equal(makeGame({store:g.store}).run('save.research.reroll'),2);
});
check('failed new run leaves the old run and inventory untouched',()=>{
 const options={},g=makeGame(options);g.run("exNewRun('27','standard','assault','rifle');save.items.medkit=3");const before=g.run('JSON.stringify({save,EX_RUN})');
 options.failWrite=true;assert.equal(g.run("exNewRun('28','standard','assault','rifle')"),null);assert.equal(g.run('JSON.stringify({save,EX_RUN})'),before);
 options.failWrite=false;g.run('persist()');g.run("exNewRun('28','standard','assault','rifle')");assert.equal(g.run('save.items.medkit'),0);
});
check('failed settlement can retry once; only standard victory unlocks challenge',()=>{
 for(const difficulty of ['explore','standard']){
  const options={},g=makeGame(options);g.run(`exNewRun('27','${difficulty}','assault','rifle');EX_RUN.scrap=100;EX_RUN.stageIndex=9;EX_RUN.phase='finish';EX_RUN.pending={kind:'finish'};EX_ENDED=false`);
  const before=g.run('JSON.stringify(save)'),disk=g.store.get(key);options.failWrite=true;assert.equal(g.run('exFinishRun(true)'),false);assert.equal(g.run('state'),'saveerror');assert.equal(g.run('JSON.stringify(save)'),before);assert.equal(g.store.get(key),disk);assert.equal(g.run('EX_ENDED'),false);
  options.failWrite=false;g.run('exFinishRun(true)');assert.equal(g.run('state'),'runend');assert.equal(g.run('save.coins'),20);assert.equal(g.run('save.cores'),35);assert.equal(g.run('save.unlocks.difficulties.includes("challenge")'),difficulty==='standard');
  g.run('exFinishRun(true)');assert.equal(g.run('save.coins'),20);assert.equal(g.run('save.cores'),35);assert.equal(g.run('save.runHistory.length'),1);
 }
 const g=makeGame();g.run("exNewRun('27','challenge','assault','rifle')");assert.equal(g.run('EX_RUN.difficulty'),'standard');
});
check('new armor determines first saved HP in both directions, including failed start rollback',()=>{
 const options={},g=makeGame(options);g.run("save.unlocks.armors.push('guard');persist();exNewRun('27','standard','assault','rifle');exNewRun('28','standard','guard','rifle')");
 assert.equal(g.run('EX_RUN.maxHp'),6);assert.equal(g.run('save.activeRun.maxHp'),6);assert.equal(makeGame({store:g.store}).run('EX_RUN.maxHp'),6);
 const before=g.run('JSON.stringify({save,EX_RUN})');options.failWrite=true;assert.equal(g.run("exNewRun('29','standard','assault','rifle')"),null);assert.equal(g.run('JSON.stringify({save,EX_RUN})'),before);
 options.failWrite=false;g.run('persist()');g.run("exNewRun('29','standard','assault','rifle')");assert.equal(g.run('EX_RUN.maxHp'),5);assert.equal(makeGame({store:g.store}).run('EX_RUN.maxHp'),5);
 for(const [id,hp]of [['engineer',6],['anchor',7]]){g.run(`save.unlocks.armors.push('${id}');persist();exNewRun('30','standard','${id}','rifle')`);assert.equal(g.run('EX_RUN.maxHp'),hp);assert.equal(makeGame({store:g.store}).run('EX_RUN.maxHp'),hp);g.run("exNewRun('31','standard','assault','rifle')");assert.equal(g.run('EX_RUN.maxHp'),5);}
});
console.log(groups+' v4 storage groups passed');
