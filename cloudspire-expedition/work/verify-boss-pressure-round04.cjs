const fs=require('fs'),assert=require('assert'),{makeGame}=require('./harness-v050.cjs');
const source=fs.readFileSync(__dirname+'/boss-pressure-round04.js','utf8');let passed=0,failed=0;const rows=[];
function test(n,f){try{f();passed++;console.log('PASS '+n);}catch(e){failed++;console.error('FAIL '+n+'\n'+e.stack);}}
function game(floor=4,baseline=false,ratio=1){const g=makeGame();if(g.run("typeof BOSS_PRESSURE_ROUND04==='undefined'"))g.run(source);g.sandbox.window.testBossPressureBaseline=baseline;g.run(`document.getElementById('rogue-seed').value='1337';begin(${floor-1});enemies=[];pickups=[];hazards=[];checkpoints=[];rogueDirector.waves=[];rogueDirector.warnings=[];modifierGod=false;player.inv=0;player.shield=0;const arenaFixture=archetypeArena();player.x=arenaFixture.min+70;player.y=arenaFixture.ground-player.h;player.ground=true;player.stand=arenaFixture.p;boss.active=true;boss.hp=boss.max*${ratio};`);return g;}
function observe(floor,baseline=false,ratio=1){const g=game(floor,baseline,ratio);g.run(`player.maxHp=1000;player.hp=1000;const measure={idle:0,recover:0,warn:0,active:0,secondaryWarn:0,originalSupport:0};for(let frame=0;frame<2400&&state==='playing';frame++){update(1/60);const phase=['active','warn','recover'].includes(bossArchetype.phase)?bossArchetype.phase:'idle';measure[phase]+=1/60;const p=bossArchetype.pressure04;if(!window.testBossPressureBaseline&&p&&p.queue.some(q=>q.phase==='warn'))measure.secondaryWarn+=1/60;if(player.stand===arenaFixture.p)measure.originalSupport++;}const p=bossArchetype.pressure04;globalThis.observation={floor:${floor},baseline:${baseline},ratio:${ratio},seconds:+elapsed.toFixed(2),commits:bossArchetype.stats.commits,warnings:bossArchetype.stats.warnings,secondaryCommits:!window.testBossPressureBaseline&&p?p.stats.secondaryCommits:0,secondaryWarnings:!window.testBossPressureBaseline&&p?p.stats.secondaryWarnings:0,damage:1000-player.hp,fall:player.y>300,measure,queue:!window.testBossPressureBaseline&&p?p.queue.length:0,maxShots:shots.filter(s=>s.archetypeOwner).length};`);return JSON.parse(g.run('JSON.stringify(observation)'));}

test('40-second real-update comparison: primary frequency increases and late recovery/idle fall',()=>{
 const cases=Array.from({length:12},(_,i)=>[i+1,1]).concat([[4,.25],[8,.25],[12,.25]]);
 for(const [floor,ratio]of cases){const before=observe(floor,true,ratio),after=observe(floor,false,ratio);assert.strictEqual(after.seconds,40);assert.ok(after.commits>=before.commits,'floor '+floor+' no frequency gain');
  if(floor>=4){assert.ok(after.commits>=before.commits*1.25,'floor '+floor+' primary improvement too small');assert.ok(after.secondaryCommits>0,'floor '+floor+' no real follow-up');assert.ok(after.measure.idle+after.measure.recover<(before.measure.idle+before.measure.recover)*(floor===8?.82:.8),'floor '+floor+' ratio '+ratio+' excessive inactivity');}
  else assert.strictEqual(after.secondaryCommits,0,'tutorial unexpectedly gained follow-up');
  rows.push({floor,ratio,before:{commits:before.commits,inactive:+((before.measure.idle+before.measure.recover)/40).toFixed(3)},after:{commits:after.commits,followups:after.secondaryCommits,inactive:+((after.measure.idle+after.measure.recover)/40).toFixed(3),warning:+(after.measure.warn/40).toFixed(3),active:+(after.measure.active/40).toFixed(3),damage:after.damage}});
 }
 console.log('CADENCE '+JSON.stringify(rows));
});

test('all non-tutorial bosses use distinct own-mechanism styles and visible >=.66s follow-up warning',()=>{
 const g=game();assert.strictEqual(g.run('new Set(BOSS_PRESSURE_ROUND04.slice(3).map(p=>p.secondaryStyle)).size'),9);
 for(let floor=4;floor<=12;floor++){const h=game(floor,false,.25);h.run('bossFire();const originalTarget=JSON.stringify(bossArchetype.action.target);archetypeStepAction(2);const followupTarget=JSON.stringify(bossArchetype.pressure04.queue[0].target);player.x+=90;directorUpdate(.2);ctx.globalAlpha=1;drawBoss()');assert.strictEqual(h.run('followupTarget'),h.run('originalTarget'));assert.ok(h.run('bossArchetype.pressure04.queue.every(q=>q.warn>=.66)'));assert.ok(h.run('bossArchetype.action.warn>=.78'));}
});

test('locked follow-up target remains fixed after player moves and warning precedes real damage',()=>{
 const g=game(11);g.run('bossFire();archetypeStepAction(2);const q=bossArchetype.pressure04.queue[0];pressure04Step(.2);const locked=JSON.stringify(q.target);const extraBefore=bossArchetype.pressure04.stats.secondaryCommits;player.x+=75;pressure04Step(.4)');assert.strictEqual(g.run('JSON.stringify(q.target)'),g.run('locked'));assert.strictEqual(g.run('bossArchetype.pressure04.stats.secondaryCommits'),g.run('extraBefore'));g.run('pressure04Step(.3)');assert.ok(g.run('bossArchetype.pressure04.stats.secondaryCommits')>g.run('extraBefore'));
});

test('destroying charged electrode / fake source really cancels its follow-up',()=>{
 for(const floor of [7,10]){const g=game(floor);g.run('bossFire();archetypeStepAction(2);pressure04Step(.2);const q=bossArchetype.pressure04.queue[0];const source=bossArchetype.objects.find(o=>o.id===q.sourceId);archetypeObjectDamage(source,999);pressure04Step(.7)');assert.strictEqual(g.run('bossArchetype.pressure04.stats.secondaryCommits'),0);assert.ok(g.run('bossArchetype.pressure04.stats.secondaryCancelled')>0);}
});

test('drill and terminal follow-up warning rectangles exactly match their actual damage rectangles',()=>{
 for(const floor of [5,12]){const g=game(floor);g.run('bossFire();archetypeStepAction(2);const q=bossArchetype.pressure04.queue[0];pressure04Arm(q);const warningRects=[];ctx.strokeRect=(...r)=>warningRects.push(r);drawBoss();pressure04Fire(q);const actual=bossArchetype.hazards[bossArchetype.hazards.length-1]');assert.ok(g.run('warningRects.some(r=>JSON.stringify(r)===JSON.stringify([actual.x,actual.y,actual.w,actual.h]))'));}
});

test('normal-HP single-cycle movement can escape every strengthened non-tutorial mechanism',()=>{
 for(let floor=4;floor<=12;floor++){
  const attempts=[];
  for(const strategy of ['left','right','left-jump','right-jump','late-jump','shot-dodge','shot-dodge-wide']){
   const g=game(floor);g.run(`const support=platformList.filter(p=>!p.move&&!p.isFloor&&p.x+p.w>level.bossStart&&p.x<level.exitX).sort((a,b)=>a.y-b.y)[0]||arenaFixture.p;player.x=Math.max(level.bossStart+2,support.x+support.w/2-player.w/2);player.y=support.y-player.h;player.ground=true;player.stand=support;player.vy=0;boss.timer=999;const hp0=player.hp;bossFire();const t0=tick;for(let frame=0;frame<480&&state==='playing';frame++){keys.clear();pressed.clear();const strategy='${strategy}',age=tick-t0;if(strategy==='left'||strategy==='right')keys.add(strategy==='left'?'KeyA':'KeyD');if((strategy==='left-jump'||strategy==='right-jump')&&age<1.8)keys.add(strategy==='left-jump'?'KeyA':'KeyD');let imminent=false;for(const s of shots)for(const t of (strategy==='shot-dodge-wide'?[0,.05,.12,.25,.35]:[.25])){const x=s.x+s.vx*t,y=s.y+s.vy*t+(s.gravity||0)*t*t/2;if(x<player.x+player.w+6&&x+s.w>player.x-6&&y<player.y+player.h+4&&y+s.h>player.y-4)imminent=true;}if(player.ground&&((strategy==='left-jump'||strategy==='right-jump')&&frame%48===12||strategy==='late-jump'&&frame%70===50||strategy.startsWith('shot-dodge')&&imminent))pressed.add('Space');update(1/60);if(bossArchetype.stats.commits>0&&!bossArchetype.action&&bossArchetype.pressure04.queue.length===0)break;}globalThis.escape={strategy:'${strategy}',damage:hp0-player.hp,commits:bossArchetype.stats.commits,secondary:bossArchetype.pressure04.stats.secondaryCommits,state};`);
   attempts.push(JSON.parse(g.run('JSON.stringify(escape)')));
  }
  const safe=attempts.filter(a=>a.state==='playing'&&a.commits>0&&a.damage===0);assert.ok(safe.length,'floor '+floor+' no zero-damage physical escape '+JSON.stringify(attempts));console.log('ESCAPE '+floor+' '+safe.map(a=>a.strategy).join(','));
 }
});

test('queues and shots stay capped; pause freezes; death / draft / lobby leave no follow-up',()=>{
 const g=game(12,false,.25);g.run('bossFire();archetypeStepAction(2);const action=bossArchetype.action;for(let i=0;i<30;i++)pressure04Queue(action,\'terminal-combo\',.1);for(let i=0;i<100;i++)archetypeFan(action.target,3,120)');assert.ok(g.run('bossArchetype.pressure04.queue.length<=4'));assert.ok(g.run('shots.filter(s=>s.archetypeOwner).length<=60'));
 g.run('pause()');const before=g.run('JSON.stringify(bossArchetype.pressure04.queue)');g.run('for(let i=0;i<120;i++)update(1/60)');assert.strictEqual(g.run('JSON.stringify(bossArchetype.pressure04.queue)'),before);
 g.run('pause();player.hp=1;player.inv=0;player.shield=0;damage()');assert.strictEqual(g.run('state'),'dead');assert.strictEqual(g.run('bossArchetype.pressure04.queue.length'),0);assert.strictEqual(g.run('shots.some(s=>s.archetypeOwner)'),false);
 const h=game(8);h.run('bossFire();archetypeStepAction(2);boss.hp=0;finishBoss();winLevel()');assert.strictEqual(h.run('state'),'draft');assert.strictEqual(h.run('bossArchetype.pressure04.queue.length'),0);h.run('toLobby()');assert.strictEqual(h.run('bossArchetype.pressure04.queue.length'),0);
});

console.log(`${passed} boss-pressure groups passed; ${failed} failed. Scope: real 40s update cadence with high observational HP plus ordinary-HP single-cycle escape; not normal campaign completion.`);if(failed)process.exitCode=1;
