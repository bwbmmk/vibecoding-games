const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{makeGame}=require('./harness-v050.cjs');let groups=0,profiles=[];
function snapshot(seed,li,baseline){const g=makeGame();if(baseline)g.run('directorMakeSpawn=pacingPlanBase');g.run(`save=defaultSave();document.getElementById('rogue-seed').value='${seed}';begin(${li})`);const data=g.run(`({level:levelIndex+1,config:{...rogueDirector.config},boss:{max:boss.max,x:boss.x,y:boss.y},pickups:pickups.map(p=>({x:p.x,y:p.y,type:p.type})),checks:checkpoints.map(c=>({x:c.x,y:c.y})),planned:level.totalEnemies,roster:enemies.map(e=>({kind:e.kind,family:e.type,x:e.x,y:e.y,hp:e.maxHp,coin:e.coin})),waves:rogueDirector.waves.flatMap(w=>w.plans.map(p=>({kind:p.type,family:p.family,x:p.x,y:p.y})))})`);return JSON.parse(JSON.stringify(data));}
for(const seed of [15015,15016,15017])for(let li=0;li<12;li++){
 const before=snapshot(seed,li,true),after=snapshot(seed,li,false);
 for(const key of ['config','boss','pickups','checks','planned'])assert.deepEqual(after[key],before[key],`${seed}:${li}:${key}`);
 assert.equal(after.roster.length,before.roster.length);assert.equal(after.waves.length,before.waves.length);
 if(li!==3){assert.deepEqual(after.roster,before.roster);assert.deepEqual(after.waves,before.waves);}else{
  assert.deepEqual(after.roster.map(e=>[e.family,e.x,e.y]),before.roster.map(e=>[e.family,e.x,e.y]));assert.deepEqual(after.waves.map(e=>[e.family,e.x,e.y]),before.waves.map(e=>[e.family,e.x,e.y]));
  const counts=r=>Object.fromEntries([...r.roster,...r.waves].reduce((m,e)=>m.set(e.kind,(m.get(e.kind)||0)+1),new Map()));profiles.push({seed,before:counts(before),after:counts(after),planned:after.planned,initialBefore:{hp:before.roster.reduce((n,e)=>n+e.hp,0),coins:before.roster.reduce((n,e)=>n+e.coin,0)},initialAfter:{hp:after.roster.reduce((n,e)=>n+e.hp,0),coins:after.roster.reduce((n,e)=>n+e.coin,0)},note:'开场同家族替换改变类型数量及对应个体HP/金币，不宣称总HP或总金币相等；总敌数/位置/几何/倍率/Boss/补给不变'});
  const g=makeGame();g.run('begin(3)');for(const e of [...after.roster,...after.waves])assert.equal(g.run(`stage4EncounterKind('${e.kind}',${e.x})`),e.kind,e.kind+' premature');
 }
 groups++;
}
{const g=makeGame();g.run("begin(3);modifierGod=true;enemies=[];hazards=[];boss.dead=true;boss.active=false;rogueDirector.waves=[];noticeTime=0;var e=spawnEnemy('shield_guard',player.x+180,player.y,0);update(1/60)");assert.match(g.run('notice'),/盾壁/);assert.equal(g.run("pacingSeen.has('shield_guard')"),true);g.run("notice='关键增援';noticeTime=2;spawnEnemy('sniper',player.x+150,player.y,0);update(1/60)");assert.equal(g.run('notice'),'关键增援');g.run("state='paused';noticeTime=0;update(1/60)");assert.equal(g.run("pacingSeen.has('sniper')"),false);g.run('begin(3)');assert.equal(g.run('pacingSeen.size'),0);groups++;}
fs.mkdirSync('review/legacy-reports',{recursive:true});fs.writeFileSync(path.resolve(__dirname,'../review/legacy-reports/round15-roster-control.json'),JSON.stringify(profiles,null,2));console.log(groups+' stage/seed control-variable and encounter-tip groups passed');

