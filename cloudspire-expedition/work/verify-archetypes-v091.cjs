const fs=require('fs'),assert=require('assert'),{makeGame}=require('./harness-v050.cjs');
const source=fs.readFileSync(__dirname+'/boss-archetypes-v091.js','utf8');let passed=0,failed=0;
function test(n,f){try{f();passed++;console.log('PASS '+n);}catch(e){failed++;console.error('FAIL '+n+'\n'+e.stack);}}
function game(floor=1){const g=makeGame();if(g.run("typeof BOSS_ARCHETYPES==='undefined'"))g.run(source);g.run(`begin(${floor-1});enemies=[];hazards=[];pickups=[];rogueDirector.waves=[];rogueDirector.warnings=[];const boundsTest=archetypeArena();player.x=boundsTest.min+80;player.y=boundsTest.ground-player.h;player.ground=true;player.stand=boundsTest.p;player.inv=0;player.shield=0;boss.active=true;boss.timer=999;`);return g;}
function commit(g){g.run('bossFire();archetypeStepAction(bossArchetype.profile.warning+.01)');}

test('12 unique mechanisms, 12 distinct uncolored geometries entirely inside 44x48 collision body',()=>{
 const g=game();assert.strictEqual(g.run('BOSS_ARCHETYPES.length'),12);assert.strictEqual(g.run('new Set(BOSS_ARCHETYPES.map(p=>p.id)).size'),12);assert.strictEqual(g.run('new Set(BOSS_ARCHETYPES.map(p=>p.mechanic)).size'),12);
 assert.strictEqual(g.run('new Set(BOSS_ARCHETYPES.map(p=>JSON.stringify(archetypeGeometry(p.id).map(r=>r.slice(0,4))))).size'),12);
 assert.ok(g.run('BOSS_ARCHETYPES.every(p=>p.warning>=1&&p.counter&&archetypeGeometry(p.id).every(r=>r[0]>=0&&r[1]>=0&&r[0]+r[2]<=44&&r[1]+r[3]<=48))'));
});

test('all 12 execute actual current update/draw, warn then commit, recover and preserve finite arena bounds',()=>{
 for(let floor=1;floor<=12;floor++){
  const g=game(floor);g.run('player.inv=99;ctx.globalAlpha=1;ctx.fillRect=(...a)=>{if(a.some(v=>!Number.isFinite(v)))throw Error("nonfinite draw")};bossFire();');
  assert.strictEqual(g.run('bossArchetype.phase'),'warn');g.run('for(let frame=0;frame<600;frame++){update(1/60);drawBoss();}');
  assert.ok(g.run('bossArchetype.stats.commits')>0,'floor '+floor);assert.ok(g.run('Number.isFinite(boss.x)&&Number.isFinite(boss.y)&&boss.x>=boundsTest.p.x&&boss.x+boss.w<=boundsTest.p.x+boundsTest.p.w'),'floor '+floor+' escaped arena');
  assert.ok(g.run('bossArchetype.hazards.length<=18&&shots.filter(s=>s.archetypeOwner).length<=60'),'floor '+floor+' cap');
  console.log('  MECHANIC '+floor+' '+g.run('JSON.stringify(window.archetypeSnapshot())'));
 }
});

test('loader warning itself cannot damage; committed locked slam really damages and is avoidable by leaving marker',()=>{
 const g=game(1);g.run('bossFire();const locked= bossArchetype.action.target.x;archetypeStepAction(.99);archetypeStepHazards(.05)');assert.strictEqual(g.run('player.hp'),5);
 g.run('archetypeStepAction(.02);for(let i=0;i<20;i++)archetypeStepHazards(1/60)');assert.strictEqual(g.run('player.hp'),4);
 const h=game(1);commit(h);h.run('player.x+=100;for(let i=0;i<30;i++)archetypeStepHazards(1/60)');assert.strictEqual(h.run('player.hp'),5);
});

test('furnace fixed low flame can damage ground target but jumping above the band avoids it',()=>{
 const g=game(2);commit(g);g.run('const flameTest=bossArchetype.hazards.find(h=>h.kind===\'flame\');player.x=flameTest.x+30;player.y=boundsTest.ground-player.h;archetypeStepHazards(1/60)');assert.strictEqual(g.run('player.hp'),4);
 const h=game(2);commit(h);h.run('const flameTest=bossArchetype.hazards[0];player.x=flameTest.x+30;player.y=boundsTest.ground-90;archetypeStepHazards(1/60)');assert.strictEqual(h.run('player.hp'),5);
});

test('dish array has 3 separately delayed locked lines with real damage at original aim point',()=>{
 const g=game(3);commit(g);assert.strictEqual(g.run('bossArchetype.hazards.filter(h=>h.kind===\'line\').length'),3);assert.strictEqual(g.run('new Set(bossArchetype.hazards.map(h=>h.delay)).size'),3);g.run('archetypeStepHazards(1/60)');assert.strictEqual(g.run('player.hp'),4);
 const h=game(3);commit(h);h.run('player.x+=120;archetypeStepHazards(1/60)');assert.strictEqual(h.run('player.hp'),5);
});

test('stacker crates are real collision platforms and active bullets / melee remove their HP and collision',()=>{
 const g=game(4);commit(g);assert.ok(g.run('bossArchetype.objects.some(o=>o.kind===\'crate\'&&platformList.includes(o.platform))'));
 g.run('const boxTest=bossArchetype.objects.find(o=>o.kind===\'crate\');bullets=[{x:boxTest.x-10,y:boxTest.y+10,w:4,h:4,vx:300,vy:0,life:1,dmg:6,pierce:false,hitSet:new Set()}];archetypeBulletObjects(.05)');assert.strictEqual(g.run('boxTest.dead'),true);assert.strictEqual(g.run('platformList.includes(boxTest.platform)'),false);assert.strictEqual(g.run('bullets[0].life'),0);
 g.run('const otherBox=bossArchetype.objects.find(o=>!o.dead);meleeHits=new Set();archetypeStrikeObjects({ax:otherBox.x-5,ay:otherBox.y+10,bx:otherBox.x+10,by:otherBox.y+10},6)');assert.strictEqual(g.run('otherBox.dead'),true);
});

test('dormant delayed / charge / mine projectiles never prematurely hit destructible objects',()=>{
 const g=game(4);commit(g);g.run('const dormantBox=bossArchetype.objects[0];bullets=[{x:dormantBox.x,y:dormantBox.y+10,w:5,h:5,vx:300,vy:0,life:3,dmg:99,rogueDormant:true,pierce:false,hitSet:new Set()}];archetypeBulletObjects(.05)');assert.strictEqual(g.run('dormantBox.hp'),6);assert.strictEqual(g.run('bullets[0].life'),3);
});

test('drill target is locked during underground travel, emergence stays in arena, reduction never makes it immune',()=>{
 const g=game(5);commit(g);assert.strictEqual(g.run('archetypeIncomingBossDamage(10)'),1.5);const target=g.run('bossArchetype.action.target.x');g.run('player.x+=100;archetypeStepAction(.9)');assert.strictEqual(g.run('bossArchetype.action.target.x'),target);assert.ok(g.run('Math.abs(boss.x+boss.w/2-bossArchetype.action.target.x)<1'));assert.strictEqual(g.run('archetypeIncomingBossDamage(10)'),10);g.run('archetypeStepAction(.9)');assert.strictEqual(g.run('bossArchetype.phase'),'recover');
});

test('rail engine really traverses horizontally, has fixed rail warning and grants a recovery interval',()=>{
 const g=game(6);commit(g);const start=g.run('boss.x');g.run('archetypeStepAction(.6)');assert.ok(Math.abs(g.run('boss.x')-start)>80);g.run('archetypeStepAction(.8)');assert.strictEqual(g.run('bossArchetype.phase'),'recover');assert.ok(g.run('archetypeIncomingBossDamage(10)')>10);
});

test('electrode nodes are breakable and destroying nodes cancels attached arcs without softlocking body damage',()=>{
 const g=game(7);commit(g);assert.strictEqual(g.run('bossArchetype.objects.filter(o=>o.kind===\'node\').length'),2);assert.strictEqual(g.run('archetypeIncomingBossDamage(10)'),6.5);
 g.run('for(const node of bossArchetype.objects)archetypeObjectDamage(node,6);archetypeStepHazards(.02)');assert.strictEqual(g.run('bossArchetype.hazards.length'),0);assert.strictEqual(g.run('archetypeIncomingBossDamage(10)'),12);assert.strictEqual(g.run('bossArchetype.stats.objectsBroken'),2);
});

test('carrier enforces at most 3 simultaneous children and opens a genuine damage opportunity',()=>{
 const g=game(8);assert.strictEqual(g.run('archetypeIncomingBossDamage(10)'),3.5);for(let i=0;i<8;i++)commit(g);
 assert.ok(g.run('enemies.filter(e=>!e.dead&&e.archetypeSummon).length')<=3);assert.ok(g.run('bossArchetype.stats.summons>0'));g.run('archetypeStepAction(1)');assert.strictEqual(g.run('bossArchetype.coreOpen'),true);assert.strictEqual(g.run('archetypeIncomingBossDamage(10)'),12.5);
});

test('gravity alternates pull/push, is bounded force rather than teleport, and airborne target avoids force',()=>{
 const g=game(9);commit(g);g.run('player.x=boss.x-100;player.y=boundsTest.ground-player.h;player.ground=true;const oldX=player.x;archetypeStepAction(.5)');assert.ok(g.run('player.x>oldX&&player.x-oldX<=12.01'));
 g.run('player.ground=false;const airX=player.x;archetypeStepAction(.2)');assert.strictEqual(g.run('player.x'),g.run('airX'));g.run('bossFire()');assert.strictEqual(g.run('bossArchetype.action.force'),-1);
});

test('prism decoys have HP and contribute removable crossfire while true core remains visible and hittable',()=>{
 const g=game(10);g.run('bossFire()');assert.strictEqual(g.run('bossArchetype.objects.filter(o=>o.kind===\'decoy\').length'),2);g.run('archetypeObjectDamage(bossArchetype.objects[0],3);archetypeStepAction(1.2)');assert.strictEqual(g.run('bossArchetype.stats.shots'),4);assert.ok(g.run('archetypeIncomingBossDamage(10)>0'));
});

test('orbital locks three separate columns before actual delayed damage and lets the player leave them',()=>{
 const g=game(11);commit(g);assert.strictEqual(g.run('bossArchetype.hazards.length'),3);assert.strictEqual(g.run('new Set(bossArchetype.hazards.map(h=>h.x)).size'),3);g.run('player.x=bossArchetype.action.target.x-7;for(let i=0;i<40;i++)archetypeStepHazards(1/60)');assert.ok(g.run('player.hp')<5);
 const h=game(11);commit(h);h.run('player.x=bossArchetype.action.target.x+40;for(let i=0;i<90;i++)archetypeStepHazards(1/60)');assert.strictEqual(h.run('player.hp'),5);
});

test('terminal three HP phases select different real combination attacks',()=>{
 const g=game(12);g.run('boss.hp=boss.max;directorUpdate(.01)');commit(g);assert.strictEqual(g.run('bossArchetype.action.stage'),1);assert.ok(g.run('bossArchetype.hazards.some(h=>h.kind===\'slam\')'));
 g.run('archetypeCleanup();boss.hp=boss.max*.5;directorUpdate(.01)');commit(g);assert.strictEqual(g.run('bossArchetype.action.stage'),2);assert.strictEqual(g.run('bossArchetype.hazards.filter(h=>h.kind===\'orbital\').length'),2);
 g.run('archetypeCleanup();boss.hp=boss.max*.2;directorUpdate(.01)');commit(g);assert.strictEqual(g.run('bossArchetype.action.stage'),3);assert.strictEqual(g.run('bossArchetype.hazards.filter(h=>h.kind===\'orbital\').length'),1);const x=g.run('boss.x');g.run('archetypeStepAction(.7)');assert.notStrictEqual(g.run('boss.x'),x);
});

test('pause freezes attack timing; death/lobby/reset remove hazards, solids and owned projectiles',()=>{
 const g=game(4);commit(g);g.run('pause()');const frozen=g.run('JSON.stringify({objects:bossArchetype.objects,action:bossArchetype.action,hazards:bossArchetype.hazards})');g.run('for(let i=0;i<120;i++)update(1/60)');assert.strictEqual(g.run('JSON.stringify({objects:bossArchetype.objects,action:bossArchetype.action,hazards:bossArchetype.hazards})'),frozen);
 g.run('pause();player.inv=0;player.hp=1;damage()');assert.strictEqual(g.run('state'),'dead');assert.strictEqual(g.run('bossArchetype.objects.length'),0);assert.strictEqual(g.run('platformList.some(p=>p.archetypeSolid)'),false);assert.strictEqual(g.run('shots.some(b=>b.archetypeOwner)'),false);
 const h=game(4);commit(h);h.run('toLobby()');assert.strictEqual(h.run('bossArchetype.action'),null);assert.strictEqual(h.run('platformList.some(p=>p.archetypeSolid)'),false);h.run('begin(10)');assert.strictEqual(h.run('bossArchetype.id'),'orbital');assert.strictEqual(h.run('bossArchetype.objects.length'),0);
});

test('original finishBoss still awards once, marks defeat, and clears mechanic objects without changing max HP',()=>{
 const g=game(7);commit(g);const max=g.run('boss.max'),coins=g.run('totalCoins');g.run('boss.hp=0;finishBoss();finishBoss()');assert.strictEqual(g.run('boss.dead'),true);assert.strictEqual(g.run('bossDefeated'),true);assert.strictEqual(g.run('totalCoins'),coins+85);assert.strictEqual(g.run('boss.max'),max);assert.strictEqual(g.run('bossArchetype.hazards.length'),0);
});

console.log(`${passed} boss archetype checks passed; ${failed} failed.`);if(failed)process.exitCode=1;
