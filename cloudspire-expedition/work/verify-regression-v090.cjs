// Execute the current delivered HTML through its real historical harness.
// Preserve all current keyboard listeners; minimal historical harness kept only the last.
const assert=require('assert');
const fs=require('node:fs');let harness=fs.readFileSync(require.resolve('./harness-v050.cjs'),'utf8').replaceAll('addEventListener:(e,f)=>events[e]=f','addEventListener:(e,f,options)=>{(events[e]??=[]).push({f,options})}');const moduleStub={exports:{}};new Function('require','module','exports','__dirname',harness)(require,moduleStub,moduleStub.exports,__dirname);const {makeGame,code}=moduleStub.exports;
const SAVE='untitled_pixel_shooter_save_v3',V2='untitled_pixel_shooter_save_v2',WALLET='untitled_pixel_shooter_wallet_v1',BACKUP='untitled_pixel_shooter_modifier_backup_v1';
const password=code.match(/input\.value==='(\d+)'/)[1];
let passed=0,failed=0,moverCases=0;
function test(name,fn){try{fn();passed++;console.log('PASS '+name);}catch(e){failed++;console.error('FAIL '+name+'\n'+e.stack);}}
function close(a,b,epsilon=1e-6){assert.ok(Math.abs(a-b)<epsilon,`${a} != ${b}`);}
function oldSave(){return {version:3,coins:777,upgrades:{armor:1,power:2,rate:0,magnet:1,bonus:0},unlocked:3,achievements:['first_run'],stats:{kills:9,deaths:1,runs:2,clears:1,coinsEarned:900,noDamageClears:0,purchases:3,bestTimes:{0:61}},weapons:['rifle','rail'],weapon:'rail',characters:['assault','guard'],character:'guard',items:{medkit:4,shield:2,bomb:1,cell:3}};}
function auth(g){g.run('openMenu("modifier")');g.elements['mod-password'].value=password;assert.strictEqual(g.run('unlockModifier()'),true);}
// The harness does not parse innerHTML. Materialize the actual modifier input ids,
// reading current game catalogs instead of assuming the old four-item UI.
function modifierFields(g,coins=1234,levels=12){
 const doc=g.sandbox.document;doc.getElementById('mod-coins').value=String(coins);doc.getElementById('mod-levels').value=String(levels);
 for(const u of g.run('UPGRADES.map(u=>({id:u.id}))'))doc.getElementById('mod-up-'+u.id).value='0';
 for(const item of g.run('ITEMS.map(i=>({id:i.id}))'))doc.getElementById('mod-item-'+item.id).value='0';
}
function calm(g,n=0){g.run(`begin(${n});enemies=[];hazards=[];pickups=[];rogueDirector.waves=[];rogueDirector.warnings=[];modifierGod=true;keys.clear();pressed.clear();`);}
function emit(g,type,code,repeat=false){const e={type,code,repeat,target:{closest:()=>null},preventDefault(){},stopImmediatePropagation(){this.stopped=true}};for(const {f}of [...(g.events[type]||[])].sort((a,b)=>Number(!!b.options)-Number(!!a.options))){f(e);if(e.stopped)break}}
function down(g,code,repeat=false){emit(g,'keydown',code,repeat)}
function up(g,code){emit(g,'keyup',code)}

test('v0.9 specification: 12 stages / 72 weapons / 12 armors / 12 items',()=>{
 const g=makeGame();assert.strictEqual(g.run('state'),'title');
 for(const [key,n] of [['LEVELS',12],['WEAPONS',72],['CHARACTERS',12],['ITEMS',12]])assert.strictEqual(g.run(key+'.length'),n,key);
 for(const slot of ['primary','secondary','melee'])assert.strictEqual(g.run(`WEAPONS.filter(w=>w.slot==='${slot}').length`),24);
});

test('every moving platform starts at its authored phase without first-frame jumps',()=>{
 const g=makeGame();for(let n=0;n<12;n++){
  calm(g,n);const movers=g.run('movers.map(p=>({x:p.x,y:p.y,baseX:p.baseX,baseY:p.baseY,phase:p.phase,move:p.move}))');
  for(const p of movers){const axis=p.move.axis;close(p[axis],p[axis==='x'?'baseX':'baseY']+Math.sin(p.phase)*p.move.range);}
  g.run('update(1/60)');const after=g.run('movers.map(p=>({x:p.x,y:p.y}))');
  for(let i=0;i<movers.length;i++){assert.ok(Math.abs(after[i].x-movers[i].x)<1);assert.ok(Math.abs(after[i].y-movers[i].y)<1);}
 }
});

test('every moving platform carries standing player for a full cycle, then releases on jump',()=>{
 const g=makeGame();for(let n=0;n<12;n++){
  calm(g,n);const count=g.run('movers.length');for(let i=0;i<count;i++){
   calm(g,n);g.run(`{
    const platformUnderTest=movers[${i}];player.x=platformUnderTest.x+30;player.y=platformUnderTest.y-player.h;player.stand=platformUnderTest;player.ground=true;player.vy=0;
    const frames=Math.ceil(Math.PI*2/platformUnderTest.move.speed*60)+3;
    for(let frame=0;frame<frames;frame++){update(1/60);if(Math.abs(player.y+player.h-platformUnderTest.y)>1e-5||player.stand!==platformUnderTest)throw Error('stage ${n+1} mover ${i}: lost support at frame '+frame);}
    pressed.add('Space');update(1/60);if(player.stand!==null||player.vy>=0)throw Error('stage ${n+1} mover ${i}: jump did not release support');
   }`);moverCases++;
  }
 }
});

test('pause freezes every stage platform and laser phase; resume changes by one frame only',()=>{
 const g=makeGame();for(let n=0;n<12;n++){
  calm(g,n);g.run('hazards=level.hazards.map(h=>({x:h[1],phase:h[2],period:h[3],on:false,warn:false}));for(let k=0;k<30;k++)update(1/60);pause()');
  const frozen=g.run('JSON.stringify({tick,movers:movers.map(p=>[p.x,p.y]),hazards})');
  g.run('for(let k=0;k<600;k++)update(1/60)');assert.strictEqual(g.run('JSON.stringify({tick,movers:movers.map(p=>[p.x,p.y]),hazards})'),frozen);
  const coords=g.run('movers.map(p=>({x:p.x,y:p.y}))'),tick=g.run('tick');g.run('pause();update(1/60)');close(g.run('tick'),tick+1/60);
  const resumed=g.run('movers.map(p=>({x:p.x,y:p.y}))');for(let k=0;k<coords.length;k++){assert.ok(Math.abs(resumed[k].x-coords[k].x)<1);assert.ok(Math.abs(resumed[k].y-coords[k].y)<1);}
 }
});

test('relative landing catches upward moving platforms and thin floors at high fall speed',()=>{
 const g=makeGame();calm(g);g.run("platformList=[];movers=[];const relativePlatform=platform(100,180,80,12);relativePlatform.prevY=184;relativePlatform.prevX=100;player.x=120;player.y=161;player.vy=40;player.stand=null;movePlayerStable(1/60)");
 assert.strictEqual(g.run('player.ground'),true);close(g.run('player.y'),158);
 g.run('player.y=100;player.vy=410;player.stand=null;movePlayerStable(.2)');close(g.run('player.y'),158);assert.strictEqual(g.run('player.stand===relativePlatform'),true);
});

test('legacy wallet migrates coins into v3 without inventing earnings or unlocks',()=>{
 const store=new Map([[WALLET,JSON.stringify({version:1,coins:777})]]),g=makeGame({store});
 assert.strictEqual(g.run('totalCoins'),777);assert.strictEqual(g.run('save.unlocked'),1);assert.strictEqual(g.run('save.stats.coinsEarned'),0);assert.strictEqual(JSON.parse(store.get(SAVE)).version,3);assert.ok(store.has(WALLET));
});

test('v2 migration keeps upgrades, stats, achievements and adds valid default equipment',()=>{
 const old=oldSave();old.version=2;for(const key of ['weapons','weapon','characters','character','items'])delete old[key];
 const store=new Map([[V2,JSON.stringify(old)]]),g=makeGame({store});
 assert.strictEqual(g.run('totalCoins'),777);assert.strictEqual(g.run('save.upgrades.power'),2);assert.strictEqual(g.run('save.stats.kills'),9);assert.strictEqual(g.run('save.stats.bestTimes[0]'),61);
 assert.strictEqual(g.run("save.achievements.includes('first_run')"),true);assert.strictEqual(g.run("[save.weapon,save.secondary,save.melee].join(',')"),'rifle,pistol,knife');assert.ok(g.run('save.weaponMods'));assert.ok(store.has(V2));assert.ok(store.has(SAVE));
});

test('historical v3 migration preserves assets and fills slots, mods and expanded item inventory',()=>{
 const old=oldSave(),g=makeGame({store:new Map([[SAVE,JSON.stringify(old)]])});
 assert.strictEqual(g.run('totalCoins'),777);assert.strictEqual(g.run('save.weapon'),'rail');assert.strictEqual(g.run('save.character'),'guard');assert.strictEqual(g.run('save.items.medkit'),4);assert.strictEqual(g.run('save.upgrades.power'),2);assert.strictEqual(g.run('save.stats.purchases'),3);
 assert.strictEqual(g.run('save.secondary'),'pistol');assert.strictEqual(g.run('save.melee'),'knife');assert.strictEqual(g.run('Object.keys(save.items).length'),12);assert.ok(g.run('save.weaponMods'));
});

test('old modifier backup restores through current normalization without losing owned assets',()=>{
 const old=oldSave(),backup=JSON.stringify({version:1,data:old}),store=new Map([[BACKUP,backup]]),g=makeGame({store});
 auth(g);assert.strictEqual(g.run('confirmModifierRestore()'),false);assert.strictEqual(g.run('prepareModifierRestore()'),true);assert.strictEqual(g.run('confirmModifierRestore()'),true);
 assert.strictEqual(g.run('totalCoins'),777);assert.strictEqual(g.run('save.weapon'),'rail');assert.strictEqual(g.run('save.secondary'),'pistol');assert.strictEqual(g.run('save.melee'),'knife');assert.ok(g.run('save.weaponMods'));assert.strictEqual(store.get(BACKUP),backup);
});

test('storage failures keep session playable and modifier apply / restore do not partially mutate',()=>{
 const unreadable=makeGame({failRead:true});assert.strictEqual(unreadable.run('storageAvailable'),false);unreadable.run('begin()');assert.strictEqual(unreadable.run('state'),'playing');
 const g=makeGame({failWrite:true});auth(g);modifierFields(g);const before=g.run('JSON.stringify(save)');assert.strictEqual(g.run('applyModifierSave()'),false);assert.strictEqual(g.run('JSON.stringify(save)'),before);assert.strictEqual(g.run('totalCoins'),0);
 const store=new Map([[SAVE,JSON.stringify({...oldSave(),coins:42})],[BACKUP,JSON.stringify({version:1,data:oldSave()})]]),h=makeGame({store,failWrite:true});auth(h);h.run('prepareModifierRestore()');const current=h.run('JSON.stringify(save)');assert.strictEqual(h.run('confirmModifierRestore()'),false);assert.strictEqual(h.run('JSON.stringify(save)'),current);assert.strictEqual(h.run('totalCoins'),42);
});

test('password gate rejects invalid edits, closes locked, and validates new 12-stage range',()=>{
 const g=makeGame();g.run('openMenu("modifier")');g.elements['mod-password'].value='invalid';assert.strictEqual(g.run('unlockModifier()'),false);assert.strictEqual(g.run('applyModifierSave()'),false);auth(g);modifierFields(g);
 const original=g.run('JSON.stringify(save)');for(const invalid of ['', '-1','1.5','NaN','1e3']){g.elements['mod-coins'].value=invalid;assert.strictEqual(g.run('applyModifierSave()'),false);assert.strictEqual(g.run('JSON.stringify(save)'),original);}
 modifierFields(g);g.elements['mod-levels'].value='13';assert.strictEqual(g.run('applyModifierSave()'),false);assert.strictEqual(g.run('JSON.stringify(save)'),original);assert.strictEqual(g.store.has(BACKUP),false);
 g.run('closeMenu();openMenu("modifier")');assert.strictEqual(g.run('modifierUnlocked'),false);assert.strictEqual(g.elements['mod-password'].value,'');
});

test('modifier unlocks 72 weapons / 12 armors without fake earnings, keeps first backup and requires restore confirmation',()=>{
 const g=makeGame();auth(g);modifierFields(g);g.elements['mod-all-weapons'].checked=true;g.elements['mod-all-characters'].checked=true;
 assert.strictEqual(g.run('applyModifierSave()'),true);assert.strictEqual(g.run('save.weapons.length'),72);assert.strictEqual(g.run('save.characters.length'),12);assert.strictEqual(g.run('save.unlocked'),12);assert.strictEqual(g.run('save.stats.coinsEarned+save.stats.purchases'),0);
 const backup=g.store.get(BACKUP);modifierFields(g,5678);assert.strictEqual(g.run('applyModifierSave()'),true);assert.strictEqual(g.store.get(BACKUP),backup);assert.strictEqual(g.run('confirmModifierRestore()'),false);
 g.run('prepareModifierRestore();document.getElementById("mod-restore-no").onclick()');assert.strictEqual(g.run('confirmModifierRestore()'),false);assert.strictEqual(g.run('totalCoins'),5678);
 g.run('prepareModifierRestore()');assert.strictEqual(g.run('confirmModifierRestore()'),true);assert.strictEqual(g.run('totalCoins'),0);assert.strictEqual(g.run('save.weapons.length'),3);
 const h=makeGame({store:g.store});assert.strictEqual(h.run('totalCoins'),0);assert.strictEqual(h.run('save.unlocked'),1);
});

test('corrupt modifier backup is preserved and blocks partial save updates',()=>{
 const g=makeGame();g.store.set(BACKUP,'broken');auth(g);modifierFields(g);const before=g.run('JSON.stringify(save)');assert.strictEqual(g.run('applyModifierSave()'),false);assert.strictEqual(g.run('JSON.stringify(save)'),before);assert.strictEqual(g.store.get(BACKUP),'broken');
});

test('Q via real key handler switches once, cancels burst, respects cooldown and resets next run',()=>{
 const g=makeGame();calm(g);g.run('player.cool=.65;burstLeft=2');down(g,'KeyQ');down(g,'KeyJ');g.run('update(1/60)');assert.strictEqual(g.run('burstLeft'),0);assert.strictEqual(g.run('bullets.length'),0);assert.strictEqual(g.run('combatSlot'),'primary');
 up(g,'KeyJ');g.run('for(let k=0;k<10;k++)update(1/60)');assert.strictEqual(g.run('combatSlot'),'secondary');assert.ok(g.run('player.cool')>.4);
 down(g,'KeyQ',true);g.run('for(let k=0;k<40;k++)update(1/60)');assert.strictEqual(g.run('combatSlot'),'secondary');
 g.run('begin()');assert.strictEqual(g.run('combatSlot'),'primary');assert.strictEqual(g.run('swapRemaining+meleeRemaining+meleeCooldown'),0);
});

test('E melee / canonical touch-fire fallback / W+S neutral and paused menu input',()=>{
 const g=makeGame();calm(g);g.run("mouseAim.touch=true;keys.add('KeyJ')");down(g,'KeyS');g.run('update(1/60)');assert.ok(g.run('bullets.length')>0);assert.ok(g.run('bullets[0].vy')>0);g.run("keys.delete('KeyJ')");down(g,'KeyW');assert.strictEqual(g.run('aimDirection()'),0);up(g,'KeyW');up(g,'KeyS');
 down(g,'KeyE');g.run('update(1/60)');assert.ok(g.run('meleeRemaining')>0);g.run('begin();pause();openMenu("settings")');down(g,'KeyQ');down(g,'KeyE');down(g,'KeyS');down(g,'KeyJ');g.run('update(1/60)');assert.strictEqual(g.run('swapRemaining+meleeRemaining'),0);assert.strictEqual(g.run('bullets.length'),0);assert.strictEqual(g.run('state'),'paused');
});

console.log(`${passed} regression checks passed; ${failed} failed; ${moverCases} moving-platform full-cycle cases.`);
if(failed)process.exitCode=1;

