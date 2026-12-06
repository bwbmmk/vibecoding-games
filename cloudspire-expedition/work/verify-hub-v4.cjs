const fs=require('node:fs'),assert=require('node:assert/strict'),{makeGame}=require('./harness-run-v4.cjs');
const template=fs.readFileSync('src/index.template.html','utf8'),key='untitled_pixel_shooter_save_v3';let groups=0;
function check(name,fn){fn();groups++;console.log('PASS '+name);}
function fresh(){const options={},g=makeGame(options);g.options=options;return g;}
function combat(g){g.run("exNewRun('28140','standard','assault','rifle');fixtureEnterStage()");}
function unchanged(g,action){const before=g.run('JSON.stringify(save)'),disk=g.store.get(key);g.run(action);assert.equal(g.run('JSON.stringify(save)'),before);assert.equal(g.store.get(key),disk);}
check('actual template has one expedition action and three utility routes without obsolete controls',()=>{
 const nav=template.match(/<nav class="entry-grid"[\s\S]*?<\/nav>/)[0];assert.deepEqual([...nav.matchAll(/data-menu="([^"]+)"/g)].map(m=>m[1]),['collection','archives','settings']);assert.equal([...template.matchAll(/data-menu="expedition"/g)].length,1);assert(template.includes('id="launch-game" class="primary'));assert(template.includes('data-menu="expedition" id="launch-setup"'));for(const id of ['page-shop','page-upgrade','page-modes','page-draft','mod-levels','mod-upgrades','weapon-mods','stage-boons'])assert(!template.includes('id="'+id+'"'),id);assert(!template.includes('9级'));assert(!template.includes('12关远征'));
});
check('quick start saves the first mission, retries a denied write, and resumes its briefing on reload',()=>{
 const g=fresh(),before=g.store.get(key);
 g.options.failWrite=true;
 assert.equal(g.elements['launch-game'].onclick(),false);
 assert.equal(g.store.get(key),before);
 assert.equal(g.run('EX_RUN'),null);
 g.options.failWrite=false;
 assert.equal(g.elements['launch-game'].onclick(),true);
 assert.equal(g.run('state'),'mission');
 assert.equal(g.run('EX_RUN.mode'),'campaign');
 assert.equal(g.run('EX_RUN.stageIndex'),0);
 assert.equal(g.run('EX_RUN.pending.kind'),'mission');
 const h=makeGame({store:g.store}),pending=h.run('JSON.stringify(EX_RUN.pending)'),disk=h.store.get(key);
 h.elements['launch-game'].onclick();
 assert.equal(h.run('state'),'mission');
 assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),pending);
 assert.equal(h.store.get(key),disk);
});
check('old menus, purchases, equipment aliases and permanent boon APIs cannot change progress',()=>{
 const g=fresh();g.run('save.coins=99999;totalCoins=99999;persist()');for(const name of ['shop','upgrade','modes','draft']){unchanged(g,`openMenu('${name}')`);assert.equal(g.run('menuOpen'),null);}
 for(const call of ["chooseWeapon('shotgun')","equipWeapon('shotgun')","chooseCharacter('guard')","buyItem('medkit')","buyUpgrade('power')","buyWeaponMod('rifle','power')","selectLevel(4)","economyUpgradeBase('power')","economyWeaponModBase('rifle','power')","economyEquipBase('shotgun')","economyCharacterBase('guard')","economyItemBase('medkit')"]){unchanged(g,call);}
 g.run("state='draft';rogueChoicePending=true;rogueOffers=[ROGUE_BOONS[0]]");unchanged(g,'chooseRogueBoon(0);receiptChooseBase(0)');
});
check('current routes and collection models are real renderers with no save-side effects',()=>{
 const g=fresh();unchanged(g,"openMenu('archives')");assert(g.elements['ex-panel'].innerHTML.includes('最近远征'));unchanged(g,"openMenu('collection')");assert.equal((g.elements['ex-panel'].innerHTML.match(/<svg /g)||[]).length,24);unchanged(g,"exOpenCollection('armor')");assert.equal((g.elements['ex-panel'].innerHTML.match(/<svg /g)||[]).length,12);unchanged(g,"openMenu('expedition')");assert(g.elements['ex-panel'].innerHTML.includes('选择出发难度'));
});
check('guide and settings keep combat paused; archive subpage close returns to archives',()=>{
 const g=fresh();combat(g);g.run("pause();openMenu('settings');closeMenu()");assert.equal(g.run('state'),'paused');g.run("openMenu('guide');closeMenu()");assert.equal(g.run('state'),'paused');g.run("toLobby();EX_HUB_RETURN='archives';openMenu('codex');closeMenu()");assert(g.elements['ex-panel'].innerHTML.includes('ARCHIVES'));assert.equal(g.run('EX_HUB_RETURN'),null);
});
check('abandon cancel preserves run and pending choices, while stale confirmation cannot settle a new run',()=>{
 const source=fs.readFileSync('src/game.js','utf8'),bindings=[...source.matchAll(/document\.getElementById\('round-home'\)\.onclick=([^;]+);/g)];assert.equal(bindings.length,1);const wired=fresh();combat(wired);wired.run('pause();'+bindings[0][0]+"document.getElementById('round-home').onclick()");assert(wired.run('!!EX_ABANDON'));assert.equal(wired.run('state'),'paused');
 const g=fresh();combat(g);g.run('pause()');const before=g.run('JSON.stringify(EX_RUN)'),disk=g.store.get(key);g.run('exAbandonRun()');assert(g.elements['ex-panel'].innerHTML.includes('确认放弃并结算'));g.run('exCancelAbandon()');assert.equal(g.run('state'),'paused');assert.equal(g.run('JSON.stringify(EX_RUN)'),before);assert.equal(g.store.get(key),disk);
 g.run('exAbandonRun();var oldAbandonToken=exFlowToken()');g.run("exNewRun('28141','standard','assault','rifle')");unchanged(g,'exConfirmAbandon(oldAbandonToken)');assert.equal(g.run('EX_ABANDON'),null);
 const h=fresh();h.run("exNewRun('28142','standard','assault','rifle');exEnterStage();var priorDraft=JSON.stringify(EX_RUN.pending);exAbandonRun();exCancelAbandon()");assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),h.run('priorDraft'));assert.equal(h.run('state'),'route');
});
check('abandon write failure keeps stored run, retry pays once, and refresh cannot resurrect it',()=>{
 const g=fresh();combat(g);g.run('EX_RUN.scrap=100;exSaveRun();pause();exAbandonRun();var abandonToken=exFlowToken()');const disk=g.store.get(key);g.options.failWrite=true;assert.equal(g.run('exConfirmAbandon(abandonToken)'),false);assert.equal(g.store.get(key),disk);assert.equal(g.run('state'),'saveerror');assert.equal(g.run('save.coins'),0);g.options.failWrite=false;g.run('exFinishRun(false)');assert.equal(g.run('save.coins'),20);assert.equal(g.run('save.runHistory.length'),1);unchanged(g,'exConfirmAbandon(abandonToken);exFinishRun(false)');const h=makeGame({store:g.store});assert.equal(h.run('EX_RUN'),null);assert.equal(h.run('save.coins'),20);
});
check('failed abandon retry clears its keyboard gate and a new run accepts the real root key handler',()=>{
 const g=fresh();combat(g);g.run('pause();exAbandonRun();var tokenForRetry=exFlowToken()');g.options.failWrite=true;g.run('exConfirmAbandon(tokenForRetry)');g.options.failWrite=false;g.run('exFinishRun(false)');assert.equal(g.run('EX_ABANDON'),null);
 g.run("exNewRun('28144','standard','assault','rifle');fixtureEnterStage();var oldKeyX=player.x");const source=fs.readFileSync('src/game.js','utf8'),start=source.indexOf("window.addEventListener('keydown',e=>{"),end=source.indexOf("window.addEventListener('keyup'",start);assert(start>=0&&end>start);g.run(source.slice(start,end));g.events.keydown({code:'KeyD',key:'d',repeat:false,preventDefault(){}});assert(g.run("keys.has('KeyD')"));g.run('for(let i=0;i<30;i++)update(1/60)');assert(g.run('player.x>oldKeyX'));
});
function metaFields(g){g.run("modifierUnlocked=true;document.getElementById('mod-coins').value='123';document.getElementById('mod-cores').value='45';for(const id of ['armor','reroll','scrap'])document.getElementById('mod-research-'+id).value='2';document.getElementById('mod-all-weapons').checked=true;document.getElementById('mod-all-characters').checked=true");}
check('password modifier writes v4 assets and capped research atomically, with no old growth fields',()=>{
 const g=fresh();metaFields(g);const before=g.run('JSON.stringify(save)');g.options.failWrite=true;assert.equal(g.run('applyModifierSave()'),false);assert.equal(g.run('JSON.stringify(save)'),before);g.options.failWrite=false;assert.equal(g.run('applyModifierSave()'),true);assert.equal(g.run('save.coins'),123);assert.equal(g.run('save.cores'),45);assert.equal(g.run('save.research.armor'),2);assert.equal(g.run('save.unlocks.weapons.length'),72);assert.equal(g.run('save.unlocks.armors.length'),12);assert.equal(g.run('save.upgrades.power'),0);assert.equal(g.run('Object.keys(save.weaponMods).length'),0);assert.equal(g.run('Object.keys(save.stageBoons).length'),0);
 g.run("document.getElementById('mod-research-armor').value='3'");unchanged(g,'applyModifierSave()');assert(g.store.has(g.run('MOD_BACKUP_KEY')));
});
check('round modifier rolls back resources on failure, and remains paused on success',()=>{
 const g=fresh();combat(g);g.run("pause();modifierUnlocked=true;document.getElementById('mod-hp').value='3';document.getElementById('mod-energy').value='77';document.getElementById('mod-scrap').value='333';document.getElementById('mod-rerolls').value='4';for(const item of ITEMS)document.getElementById('mod-item-'+item.id).value='1';document.getElementById('mod-god').checked=true");const before=g.run('JSON.stringify({hp:player.hp,scrap:EX_RUN.scrap,rerolls:EX_RUN.rerolls,items:save.items})');g.options.failWrite=true;assert.equal(g.run('applyModifierRound()'),false);assert.equal(g.run('JSON.stringify({hp:player.hp,scrap:EX_RUN.scrap,rerolls:EX_RUN.rerolls,items:save.items})'),before);g.options.failWrite=false;assert.equal(g.run('applyModifierRound()'),true);assert.equal(g.run('state'),'paused');assert.equal(g.run('player.hp'),3);assert.equal(g.run('EX_RUN.scrap'),333);assert.equal(g.run('save.items.medkit'),1);
});
console.log(groups+' hub/navigation/retired-economy/abandon/modifier groups passed');
