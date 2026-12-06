const assert=require('node:assert/strict'),fs=require('node:fs'),{makeGame}=require('./harness-v050.cjs');
let groups=0;const matrix=[],arenas=[0,4,8];
function check(name,fn){fn();groups++;console.log('PASS '+name);}
function encounter(id,terrain=0,tier=2,difficulty='standard'){
 const g=makeGame();g.run(`setCombatStage({levelId:${terrain},tier:${tier},kind:'boss',bossId:'${id}'},EX_DIFFS['${difficulty}'],${tier*3-1});begin(${terrain});enemies=[];hazards=[];pickups=[];checkpoints=[];rogueDirector.waves=[];rogueDirector.warnings=[];var boundsFixture=archetypeArena();boss.x=(boundsFixture.min+boundsFixture.max)/2;boss.y=boundsFixture.ground-boss.h;player.x=boundsFixture.min+30;player.y=boundsFixture.ground-player.h;player.ground=true;player.stand=boundsFixture.p;player.inv=999;player.shield=0;boss.active=true;boss.timer=999;`);return g;
}
const ids=makeGame().run('BOSS_ARCHETYPES.map(b=>b.id)');
check('12 identities execute actual update/draw in three arenas with normal and low-HP mechanisms',()=>{
 for(const id of ids)for(const terrain of arenas){const g=encounter(id,terrain);assert.equal(g.run('bossArchetype.id'),id);assert.equal(g.run('boss.max'),160);assert.equal(g.run('pressure04State().config.bossId'),id);
  const row=g.run(`(()=>{
   const hazardsSeen=new Set(),objectsSeen=new Set(),warns=new Set(),startBoss={x:boss.x,y:boss.y};let maxShots=0,maxObjects=0,movement=0;
   ctx.fillRect=(...a)=>{if(a.some(v=>!Number.isFinite(v)))throw Error('Nonfinite boss drawing')};
   bossFire();
   for(let n=0;n<1500;n++){
    if(n===600)boss.hp=boss.max*.2;
    impactStop=0;update(1/60);drawBoss();
    if(bossArchetype.phase==='warn')warns.add(bossArchetype.action.warn);
    for(const h of bossArchetype.hazards){hazardsSeen.add(h.kind);for(const k of ['x','y','w','h','ax','ay','bx','by'])if(k in h&&!Number.isFinite(h[k]))throw Error('Nonfinite hazard '+k);}
    for(const o of bossArchetype.objects)if(!o.dead)objectsSeen.add(o.kind);
    maxObjects=Math.max(maxObjects,bossArchetype.objects.filter(o=>!o.dead).length);maxShots=Math.max(maxShots,shots.filter(s=>s.archetypeOwner).length);movement=Math.max(movement,Math.hypot(boss.x-startBoss.x,boss.y-startBoss.y));
    if(!Number.isFinite(boss.x)||!Number.isFinite(boss.y)||boss.x<boundsFixture.p.x-.01||boss.x+boss.w>boundsFixture.p.x+boundsFixture.p.w+.01)throw Error('Boss escaped support');
   }
   return {identity:bossArchetype.id,terrain:levelIndex,hp:boss.max,commits:bossArchetype.stats.commits,stages:bossArchetype.stats.stages,warnings:[...warns],hazards:[...hazardsSeen],objects:[...objectsSeen],maxShots,maxObjects,movement,secondary:pressure04State().stats.secondaryCommits,summons:bossArchetype.stats.summons,pressure:pressure04State().config.secondaryStyle,skill:armorSkillScale()};
  })()`);
  assert(row.commits>=2,id+' commits');assert(row.stages.includes(1)&&row.stages.includes(3),id+' HP phases');assert(row.warnings.length&&row.warnings.every(n=>Math.abs(n-1.3)<1e-9));assert(row.maxShots<=60&&row.maxObjects<=7);
  const expected={loader:()=>row.hazards.includes('slam'),furnace_king:()=>row.hazards.includes('flame')&&row.maxShots>0,dish_array:()=>row.hazards.includes('line'),stacker:()=>row.objects.includes('crate')&&row.maxShots>0,drill:()=>row.movement>30,rail_engine:()=>row.movement>30&&row.maxShots>0,electrode:()=>row.objects.includes('node')&&row.hazards.includes('node-line'),carrier:()=>row.summons>0,gravity_core:()=>row.hazards.includes('well'),prism:()=>row.objects.includes('decoy')&&row.maxShots>0,orbital:()=>row.hazards.includes('orbital'),terminal:()=>row.hazards.includes('slam')&&row.hazards.includes('orbital')&&row.movement>30};assert(expected[id](),id+' expected mechanism absent');matrix.push(JSON.parse(JSON.stringify(row)));
 }
 assert.equal(matrix.length,36);
 for(const id of ids){const rows=matrix.filter(r=>r.identity===id);assert.equal(new Set(rows.map(r=>JSON.stringify([r.hp,r.warnings,r.pressure,r.skill]))).size,1,id+' inherited terrain strength');}
});
check('all three tiers and difficulties set warning, HP and secondary gating before reset',()=>{
 for(const tier of [1,2,3])for(const difficulty of ['explore','standard','challenge']){
  const g=encounter('terminal',8,tier,difficulty),hp=g.run(`[80,160,260][${tier}-1]*EX_DIFFS['${difficulty}'].hp`),warning=g.run(`[1.25,1.3,1.4][${tier}-1]*EX_DIFFS['${difficulty}'].warn`);
  assert.equal(g.run('boss.max'),Math.round(hp));g.run('bossFire()');assert(Math.abs(g.run('bossArchetype.action.warn')-warning)<1e-9);assert.equal(g.run('pressure04State().config.secondaryCount'),tier===1?0:1);assert.equal(g.run('boss.timer'),999);
  g.run('archetypeStepAction(2)');assert.equal(g.run('pressure04State().queue.length'),tier===1?0:1);
 }
});
check('enemy initial, reinforcement, extra, boss summon and split HP use one tier/difficulty scaling',()=>{
 for(const terrain of arenas){const g=encounter('carrier',terrain,2,'challenge');
  const result=g.run(`(()=>{const p=boundsFixture.p;enemies=[];const initial=spawnEnemy('walker',p.x+210,p.y-20,20);const reinforcement=directorSpawn(directorMakeSpawn(p,()=>.5,'walker',p.x+290));const extra=spawnEnemy('shield_guard',p.x+350,p.y-22,20);const parent=spawnEnemy('summoner',p.x+430,p.y-16,20);parent.directorSupport=p;const fragment=ecologySummon(parent,25,true);const summoned=archetypeSummon(p.x+550);return {walker:initial.hp,reinforcement:reinforcement.hp,extra:extra.hp,fragment:fragment?.hp,summoned:summoned?.hp,mult:rogueDirector.config.hpMultiplier,floor:combatEnemyFloor()};})()`);
  assert.equal(result.mult,1.2*1.2);assert.equal(result.floor,7);assert.equal(result.walker,Math.round((4+6)*result.mult));assert.equal(result.reinforcement,result.walker);assert.equal(result.extra,Math.round((13+3*1.4)*result.mult));assert.equal(result.fragment,Math.round(Math.ceil(7*.55)*result.mult));assert(result.summoned>0);
 }
});
check('primary hazard is harmless while warning; actual D movement avoids the stationary-hit path',()=>{
 const g=encounter('loader',4);g.run('player.inv=0;bossFire();for(let i=0;i<36;i++)update(1/60)');assert.equal(g.run('player.hp'),5);g.run('for(let i=0;i<84;i++){impactStop=0;update(1/60)}');assert.equal(g.run('player.hp'),4);
 const h=encounter('loader',4);h.run("player.inv=0;bossFire();var startDodgeX=player.x;keys.add('KeyD');for(let i=0;i<120;i++){impactStop=0;update(1/60);drawBoss()}");assert.equal(h.run('player.hp'),5);assert(h.run('player.x-startDodgeX')>140);
});
check('E-key swings through actual update break a node and cancel its separately warned follow-up',()=>{
 const g=encounter('electrode',4);g.run('bossFire();archetypeStepAction(1.31);pressure04Step(.17);var qFixture=pressure04State().queue[0];var nodeFixture=bossArchetype.objects.find(o=>o.id===qFixture.sourceId);');assert(g.run('!!nodeFixture'));g.run("player.x=nodeFixture.x-24;player.y=boundsFixture.ground-player.h;player.dir=1;pressed.add('KeyE');keys.add('KeyE');for(let i=0;i<45;i++){update(1/60);if(i===25)pressed.add('KeyE')}");assert(g.run('nodeFixture.dead'));assert(g.run('pressure04State().stats.secondaryCancelled')>0);
});
check('identity-owned bullets damage through the actual projectile collision update',()=>{
 const g=encounter('prism',4);g.run('player.inv=0;bossFire();for(let i=0;i<240;i++){impactStop=0;update(1/60)}');assert.equal(g.run('player.hp'),4);assert(g.run("damageHistory.some(e=>e.source.kind==='projectile'&&e.source.id==='prism'&&e.source.attack==='boss')"));assert(g.run('bossArchetype.stats.shots')>0);
});
check('same expedition boundary seed recreates initial roster and reinforcement plans',()=>{
 const g=makeGame();g.run("exNewRun('28133','standard','assault','rifle');exEnterStage();exChooseRoute(EX_OFFERS[0].id)");const signature="JSON.stringify({seed:rogueDirector.seed,enemies:enemies.map(e=>[e.kind,e.x,e.y,e.maxHp]),waves:rogueDirector.waves.map(w=>w.plans.map(p=>[p.type,p.x,p.y]))})",before=g.run(signature),h=makeGame({store:g.store});h.run('exContinueRun()');assert.equal(h.run(signature),before);assert.equal(g.run('ecologyPoolForFloor(combatEnemyFloor()).length'),6);
});
check('context, objects and pressure clear on lobby/new run/end; ordinary stages have no boss pressure',()=>{
 const g=encounter('stacker',4);g.run('bossFire();archetypeStepAction(1.31);toLobby()');assert.equal(g.run('combatStageContext'),null);assert.equal(g.run('bossArchetype.objects.length'),0);assert.equal(g.run('pressure04State().queue.length'),0);
 g.run("exNewRun('28130','standard','assault','rifle');exEnterStage();exChooseRoute(EX_OFFERS[0].id)");assert.equal(g.run('combatStageContext.kind'),'normal');assert(g.run('boss.dead'));assert.equal(g.run('pressure04State().config.secondaryCount'),0);g.run('exFinishRun(false)');assert.equal(g.run('combatStageContext'),null);
});
check('non-expedition encounters retain authored legacy identity and table values',()=>{
 const g=makeGame();g.run('begin(8)');assert.equal(g.run('combatStageContext'),null);assert.equal(g.run('bossArchetype.id'),g.run('BOSS_ARCHETYPES[8].id'));assert.equal(g.run('pressure04State().config.minWarn'),g.run('BOSS_PRESSURE_ROUND04[8].minWarn'));assert.equal(g.run('armorSkillScale()'),2.6);
});
check('actual expedition boss defeat grants no terrain-index bonus and records codex only once',()=>{
 const g=require('./harness-run-v4.cjs').makeGame();g.run("exNewRun('28134','standard','assault','rifle');EX_RUN.stageIndex=2;fixtureEnterStage();var bossScrapBefore=EX_RUN.scrap;var defeatedIdentity=bossArchetype.id;boss.active=true;boss.hp=0;finishBoss();finishBoss()");assert.equal(g.run('save.codex.bosses[defeatedIdentity]'),1);assert.equal(g.run('EX_RUN.scrap'),g.run('bossScrapBefore'));g.run('exCompleteStage()');assert.equal(g.run('EX_RUN.scrap-bossScrapBefore'),30);assert.equal(g.run('save.cores'),8);
});
const manifest=JSON.parse(fs.readFileSync('outputs/横版射击Demo.html.build.json','utf8'));fs.mkdirSync('review/legacy-reports',{recursive:true});fs.writeFileSync('review/legacy-reports/boss-context-evidence.json',JSON.stringify({artifactSha256:manifest.artifactSha256,method:'Synthetic isolated context encounters; invulnerable target; actual update and boss draw. Not natural combat completion or balance validation.',groups,matrix},null,2)+'\n');
console.log(groups+' combat-context groups passed; '+matrix.length+' identity/arena cells');
