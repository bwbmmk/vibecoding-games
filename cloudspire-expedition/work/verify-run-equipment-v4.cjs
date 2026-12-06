/* Real v4 runs, not the removed permanent nine-tier upgrade fixture. */
const assert=require('node:assert/strict'),{makeGame}=require('./harness-run-v4.cjs');
let groups=0;
for(const id of makeGame().run("WEAPONS.filter(w=>w.slot==='secondary').map(w=>w.id)")){
 const g=makeGame();g.run(`save.unlocks.weapons.push('${id}');persist();exNewRun('2701','standard','assault','rifle');EX_RUN.secondary='${id}';EX_RUN.weaponMods['${id}']={power:3,cycle:3,utility:3};fixtureEnterStage();combatSlot='secondary';enemies=[];hazards=[];pickups=[];checkpoints=[];rogueDirector.waves=[];rogueDirector.warnings=[];boss.dead=true;boss.active=false;level.exitX=level.length+1000;const ground=archetypeArena().p;player.x=ground.x+90;player.y=ground.y-player.h;player.ground=true;player.stand=ground;player.inv=99;spawnEnemy('elite',player.x+45,player.y,0);enemies[0].hp=enemies[0].maxHp=100000;enemies[0].stun=999;var reloads=0;const original=startReload;startReload=function(){const ok=original();if(ok)reloads++;return ok};mouseAim.active=true;mouseAim.held=true;cam=0;for(let n=0;n<900;n++){mouseAim.sx=enemies[0].x+enemies[0].w/2-cam;mouseAim.sy=enemies[0].y+enemies[0].h/2;impactStop=0;update(1/60)}mouseAim.held=false`);
 assert.ok(g.run('100000-enemies[0].hp>0'),id+' actual damage');assert.ok(g.run('reloads>0'),id+' reload');
 assert.ok(g.run('bullets.length<=700&&variantObjects.length<=48'),id+' projectile caps');
 assert.equal(g.run('save.upgrades.rate'),0);assert.equal(g.run(`EX_RUN.weaponMods['${id}'].cycle`),3);
 g.run('exSaveRun()');const h=makeGame({store:g.store});assert.equal(h.run('EX_RUN.secondary'),id);assert.equal(h.run(`EX_RUN.weaponMods['${id}'].cycle`),3);
 groups++;
}
console.log(groups+' v4 secondary damage/reload/cap/temporary-mod resume groups passed');
