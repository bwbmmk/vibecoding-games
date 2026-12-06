const assert=require('node:assert/strict'),{makeGame}=require('./harness-v050.cjs');let checks=0;
{
 const g=makeGame();g.run(`save.character=CHARACTERS.find(c=>c.skill==='meteor').id;begin(11);enemies=[];boss.active=false;player.x=200;player.y=160;cam=0;mouseAim.active=true;mouseAim.sx=330;mouseAim.sy=45;charge=100;useSkill();var locked=rogueDeploys.map(d=>[d.x,d.targetY]);spawnEnemy('elite',324,35,0);enemies[0].hp=100;enemies[0].maxHp=100;var impacts=[];const observedArea=rogueArea;rogueArea=function(x,y,r,d,s){impacts.push([x,y]);return observedArea(x,y,r,d,s)};mouseAim.sx=30;mouseAim.sy=230;for(let n=0;n<120;n++)rogueFrame(.01)`);
 assert.deepEqual(Array.from(g.run('locked'),a=>Array.from(a)),[[285,45],[330,45],[375,45]]);
 assert.equal(g.run('impacts.length'),3);assert.ok(g.run('impacts.every(p=>p[1]===45)'));assert.ok(g.run('enemies[0].hp<100'));assert.equal(g.run('rogueDeploys.length'),0);checks++;
}
{
 const g=makeGame();g.run(`save.character=CHARACTERS.find(c=>c.skill==='decoy').id;begin(11);enemies=[];boss.active=false;player.x=200;player.y=100;charge=100;useSkill();spawnEnemy('elite',225,94,0);enemies[0].hp=100;enemies[0].maxHp=100;rogueFrame(.81);var emitted=bullets.length;enemies[0].stun=99;platformList=[];hazards=[];modifierGod=true;for(let n=0;n<50;n++){impactStop=0;update(.01)}`);
 assert.ok(g.run('emitted>0'));assert.ok(g.run('enemies[0].hp<100'),'Decoy projectile must actually hit');checks++;
}
{
 const g=makeGame();g.run(`save.character=CHARACTERS.find(c=>c.skill==='meteor').id;begin(11);enemies=[];charge=100;useSkill();var before=JSON.stringify(rogueDeploys);state='paused';update(.2)`);assert.equal(g.run('JSON.stringify(rogueDeploys)'),g.run('before'));g.run('toLobby()');assert.equal(g.run('rogueDeploys.length'),0);checks++;
}
console.log(checks+' real meteor locked XY / decoy impact / pause-cleanup groups passed');
