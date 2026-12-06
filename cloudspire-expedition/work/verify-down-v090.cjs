const assert=require('assert'),{makeGame}=require('./harness-v050.cjs');
let count=0;const g=makeGame();
g.run('begin();enemies=[];hazards=[];player.x=200;player.y=80;modifierGod=true');
for(const key of ['KeyS','ArrowDown']){g.run(`keys.clear();keys.add('${key}')`);assert.strictEqual(g.run('aimDirection()'),1);count++;}
for(const dir of [-1,1])for(const w of g.run("WEAPONS.filter(w=>w.slot!=='melee').map(w=>({id:w.id,slot:w.slot}))")){
 g.run(`player.dir=${dir};combatSlot='${w.slot}';save[combatSlot==='primary'?'weapon':'secondary']='${w.id}';bullets=[];fireBullet(aimDirection())`);
 assert.ok(g.run('bullets.length>0&&bullets.every(b=>b.rogueBaseAngle>0&&b.rogueBaseAngle<Math.PI)'),w.id);
 assert.ok(g.run('gunMuzzleWorld(player.x,player.y,player.dir,1).y>player.y+12'),w.id);count++;
}
for(const dir of [-1,1])for(const id of g.run("WEAPONS.filter(w=>w.slot==='melee').map(w=>w.id)")){
 g.run(`player.x=200;player.y=80;player.dir=${dir};save.melee='${id}';meleeCooldown=0;meleeRemaining=0;enemies=[];beginMelee();meleeRemaining=.14;var blade=meleeSegmentWorld(player.x,player.y,player.dir);spawnEnemy('elite',(blade.ax+blade.bx)/2-4,(blade.ay+blade.by)/2-4,0);enemies[0].w=8;enemies[0].h=8;enemies[0].hp=100;enemies[0].maxHp=100;updateCombat(.001)`);
 assert.strictEqual(g.run('meleeAim'),1);assert.ok(g.run('blade.by>blade.ay'),id);assert.ok(g.run('enemies[0].hp<100'),id);count++;
}
g.run("keys.add('KeyW')");assert.strictEqual(g.run('aimDirection()'),0);count++;
console.log(count+' downward input / gun / melee checks passed');

