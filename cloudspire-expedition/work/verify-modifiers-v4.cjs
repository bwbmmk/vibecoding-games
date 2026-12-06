const assert=require('node:assert/strict'),fs=require('node:fs'),{makeGame}=require('./harness-run-v4.cjs');
let groups=0;const checks=[],key='untitled_pixel_shooter_save_v3';
function check(name,fn){fn();groups++;checks.push(name);console.log('PASS '+name);}
function fresh(mod,version=2){const options={},g=makeGame(options);g.options=options;g.run(`var testVersion=${version};var seedForMod=1;while(!exGenPlan(seedForMod,testVersion).routePools[0].candidates.some(o=>o.modifierId==='${mod}'))seedForMod++;exNewRun(String(seedForMod),'standard','assault','rifle');if(testVersion===1){var oldGen=exGenPlan(seedForMod,1);EX_RUN.plan=oldGen.plan;EX_RUN.routePools=oldGen.routePools;EX_RUN.routeVersion=1;exPrepareRoute();exSaveRun()}exEnterStage();var picked=EX_RUN.pending.options.find(o=>o.modifierId==='${mod}');exChooseRoute(picked.id);`);return g;}
function reload(g){const h=makeGame({store:g.store});h.run('exContinueRun()');return h;}
function record(g){return g.run('JSON.stringify({save,run:EX_RUN})');}
function fault(g,op){const old=record(g),disk=g.store.get(key);g.options.failWrite=true;assert.equal(g.run(op),false);assert.equal(record(g),old);assert.equal(g.store.get(key),disk);g.options.failWrite=false;}
check('v2 freezes six modifiers while v1 generation and rewards retain original semantics',()=>{
 const g=fresh('elite');assert.equal(g.run('EX_RUN.routeVersion'),2);assert.equal(g.run('EX_RUN.scrap'),0);assert.equal(g.run('enemies.filter(e=>e.type==="elite").length')>=1,true);
 const signature=g.run("exGenPlan(28110,1).routePools.map(p=>p.candidates.map(o=>o.levelId+':'+o.modifierId).join(',')).join('|')");assert.equal(signature,'2:supply,0:supply,3:rush|4:hazard,5:supply,6:elite|9:supply,8:elite,10:supply');assert.equal(g.run('EX_ROUTE_V2_MODIFIERS.length'),6);
 for(const [id,scrap]of [['supply',35],['elite',20],['rush',20],['hazard',10]]){const h=fresh(id,1);assert.equal(h.run('EX_RUN.scrap'),scrap,id);const r=reload(h);assert.equal(r.run('EX_RUN.routeVersion'),1);assert.equal(r.run('EX_RUN.scrap'),scrap);assert.equal(r.run('EX_RUN.routeMod'),id);}
});
check('stage scrap percentages accumulate fractional small kills and exclude skip awards',()=>{
 for(const [id,expected]of [['elite',12],['storm',11],['fog',10]]){const g=fresh(id);g.run('for(let i=0;i<10;i++)addCoins(1)');assert.equal(g.run('EX_RUN.scrap'),expected,id);const before=g.run('EX_RUN.scrap');g.run('exCompleteStage()');assert.equal(g.run('EX_RUN.scrap')-before,id==='elite'?24:id==='storm'?23:20);const after=g.run('EX_RUN.scrap');g.run('exSkipReward()');assert.equal(g.run('EX_RUN.scrap')-after,30);}
});
check('hazard and fog cores commit only on clear, failures retry once and refresh never regrants',()=>{
 for(const id of ['hazard','fog']){const g=fresh(id);assert.equal(g.run('save.cores'),0);g.options.failWrite=true;assert.equal(g.run('exCompleteStage()'),false);assert.equal(g.run('save.cores'),0);g.options.failWrite=false;g.run('exRetryFlow()');assert.equal(g.run('save.cores'),4);const r=reload(g);assert.equal(r.run('save.cores'),4);assert.equal(r.run('state'),'reward');}
});
check('low gravity changes real jump and every enemy birth speed exactly once',()=>{
 const g=fresh('lowgravity');assert(Math.abs(g.run('rogueDirector.config.speedMultiplier')-.9)<1e-8);assert(g.run('enemies.every(e=>Math.abs(e.directorSpeed-.9)<1e-8)'));g.run("spawnEnemy('walker',600,200,50);player.ground=true;player.coyote=.1;player.jumpBuffer=.1;movePlayerStable(0)");assert.equal(g.run('enemies.at(-1).directorSpeed'),.9);assert.equal(g.run('player.vy'),-310.5);const h=reload(g);assert.equal(h.run('rogueDirector.config.speedMultiplier'),.9);
});
check('storm adds one bounded child per enemy firing event, including ecological shots',()=>{
 const g=fresh('storm');g.run("shots=[];tick=5;var emitter=enemies[0];enemyShotFrom(emitter,100,100,100,0);enemyShotFrom(emitter,100,100,100,10)");assert.equal(g.run('shots.length'),3);assert.equal(g.run('shots.filter(s=>s.exStormChild).length'),1);g.run('tick=6;ecologyShot(emitter,100,100,100,0)');assert.equal(g.run('shots.filter(s=>s.exStormChild).length'),2);g.run('for(let i=0;i<600;i++){tick++;enemyShotFrom(emitter,100,100,100,0)}');assert(g.run('shots.length')<=921,'legacy originals are bounded by existing frame trim; modifier children stop at320');g.run('rogueFrame(.01)');assert(g.run('shots.length')<=450);const h=fresh('elite');h.run('shots=[];enemyShotFrom(enemies[0],100,100,100,0)');assert.equal(h.run('shots.length'),1);
});
check('first supply reward opens a saved extra shop with atomic purchases, exit and stale-token guards',()=>{
 const g=fresh('supply');g.run('exCompleteStage()');assert(g.run('EX_RUN.pending.supply'));g.run('exSkipReward()');assert.equal(g.run('state'),'shop');assert.equal(g.run('EX_RUN.stageIndex'),1);assert.equal(g.run('EX_RUN.pending.origin'),'supply');assert.equal(g.run('EX_RUN.pending.destination'),'route');const h=reload(g);assert.equal(h.run('JSON.stringify(EX_RUN.pending)'),g.run('JSON.stringify(EX_RUN.pending)'));g.run('EX_RUN.scrap=200;exSaveRun()');fault(g,"exBuyShop('power')");const token=g.run('exFlowToken()');g.run("exBuyShop('power')");assert.equal(g.run('EX_RUN.weaponMods[EX_RUN.primary].power'),1);assert.equal(g.run('EX_RUN.pending.origin'),'supply');assert.equal(g.run(`exBuyShop('power','${token}')`),false);fault(g,'exOfferRoute()');g.run('exOfferRoute()');assert.equal(g.run('state'),'route');assert.equal(g.run('EX_RUN.pending.options.length'),2);assert.equal(g.run('save.cores'),3);
});
check('second normal supply shop proceeds to Boss rather than creating a seventh route choice',()=>{
 const g=fresh('supply');g.run('exCompleteStage();exSkipReward();exOfferRoute()');
 // Find a seed with two supply cards to exercise the actual second offered card.
 const h=makeGame();h.run("var seed=1;while(exGenPlan(seed).routePools[0].candidates.filter(o=>o.modifierId==='supply').length<2)seed++;exNewRun(String(seed),'standard','assault','rifle');exEnterStage();exChooseRoute(EX_OFFERS.find(o=>o.modifierId==='supply').id);exCompleteStage();exSkipReward();exOfferRoute();exChooseRoute(EX_OFFERS.find(o=>o.modifierId==='supply').id);exCompleteStage();exSkipReward()");assert.equal(h.run('state'),'shop');assert.equal(h.run('EX_RUN.pending.destination'),'boss');assert.equal(h.run('EX_RUN.pending.source'),1);const r=reload(h);r.run('exOfferRoute()');assert.equal(r.run('state'),'playing');assert.equal(r.run('exStage().kind'),'boss');assert.equal(r.run('EX_RUN.stageIndex'),2);
});
check('forged supply shops and edited generation versions drop only the active run',()=>{
 const g=fresh('supply');g.run('exCompleteStage();exSkipReward()');for(const change of ["pending.source=8","pending.destination='boss'","routeVersion=1","plan[0].modifierId='fog'"]){const raw=JSON.parse(g.store.get(key));const [field,value]=change.split('=');Function('r',`r.${field}=${value}`)(raw.activeRun);raw.coins=432;const h=makeGame({store:new Map([[key,JSON.stringify(raw)]])});assert.equal(h.run('EX_RUN'),null,change);assert.equal(h.run('save.coins'),432);}
});
check('fans have deterministic positions, pause freezes forces and swept pushes cannot cross walls',()=>{
 const g=fresh('elite'),before=g.run("JSON.stringify(hazards.filter(h=>h.kind==='fan'))"),r=reload(g);assert.equal(r.run("JSON.stringify(hazards.filter(h=>h.kind==='fan'))"),before);g.run("enemies=[];hazards=[{kind:'fan',x:100,dir:1,groundY:230,period:2.6,phase:0}];player.x=110;player.y=200;tick=0;platformList=[{x:130,y:180,w:30,h:80,isFloor:true}];exUpdateSpecialHazard(hazards[0],1)");assert(g.run('player.x+player.w')<=130);g.run("platformList=[];hazards[0].dir=-1;player.x=50;var priorX=player.x;exUpdateSpecialHazard(hazards[0],.1)");assert(g.run('player.x')<g.run('priorX'));g.run("pause();var pausedX=player.x;update(1)");assert.equal(g.run('player.x'),g.run('pausedX'));g.run("state='playing';player.x=400;var outside=player.x;exUpdateSpecialHazard(hazards[0],1)");assert.equal(g.run('player.x'),g.run('outside'));
});
check('flame and acid use supporting ground for real contact, and ordinary jumping avoids the active band',()=>{
 for(const kind of ['flame','acid'])for(const jumping of [false,true]){const g=fresh('elite');g.run(`enemies=[];shots=[];pickups=[];hazards=[{kind:'${kind}',x:350,groundY:230,phase:0,period:99}];platformList=[{x:0,y:230,w:2000,h:80,isFloor:true}];movers=[];player.x=290;player.y=230-player.h;player.stand=platformList[0];player.ground=true;player.inv=0;player.shield=0;keys.add('KeyD');${jumping?"pressed.add('Space');":''}for(let i=0;i<32;i++)update(1/60)`);assert.equal(g.run('player.hp')<5,!jumping,kind+' jump='+jumping);}
});
check('fog render does not mutate world or cover later projectile and HUD layers',()=>{
 const g=fresh('fog'),before=record(g);g.run('exDrawStageFog();draw()');assert.equal(record(g),before);
 const source=fs.readFileSync('src/game.js','utf8'),draw=source.slice(source.indexOf('function draw(){'),source.indexOf('function drawEnemyRound('));
 const fog=draw.indexOf('exDrawStageFog();');
 for(const layer of ['drawBoss();drawDirectorTelegraphs();drawRogueWorld()', 'drawEnemyRound(b)', 'drawHud();'])assert(fog>=0&&draw.indexOf(layer)>fog,layer);
});
check('fan placement proves complete static support with edge margins or skips missing ground',()=>{
 const g=fresh('elite');g.run('platformList=[]');assert.equal(g.run('exSafeFanSite(600,1)'),null);
 g.run('platformList=[{x:0,y:230,w:1000,h:80,isFloor:true},{x:1100,y:230,w:200,h:80,isFloor:true}]');
 for(const dir of [-1,1]){const site=g.run(`exSafeFanSite(950,${dir})`);assert(site);const zoneMin=site.x+(dir<0?-110:0),zoneMax=site.x+(dir>0?110:0);assert(zoneMin>=64&&zoneMax<=936);assert.equal(site.groundY,230);}
 const source=fs.readFileSync('src/game.js','utf8'),draw=source.slice(source.indexOf('function draw(){'));assert(draw.indexOf('exDrawStageFog();')<draw.indexOf('for(const hz of hazards){'),'fog must precede all scene hazard warnings');
 const carry=fresh('storm');carry.run('addCoins(1)');assert(carry.run('EX_RUN.modifierScrapCarry')>0);carry.run('exCompleteStage()');assert.equal(carry.run('EX_RUN.modifierScrapCarry'),0,'per-stage fractional remainder discarded after final award');
});
console.log(groups+' modifier/version/supply/hazard groups passed');
fs.mkdirSync('review/legacy-reports',{recursive:true});fs.writeFileSync('review/legacy-reports/modifiers-evidence.json',JSON.stringify({schema:1,artifactSha256:require('node:crypto').createHash('sha256').update(fs.readFileSync('outputs/横版射击Demo.html')).digest('hex'),groups,checks,scope:'Real engine isolated fixtures and synthetic stage completion; not natural runs, balance, or physical touch'},null,2)+'\n');
