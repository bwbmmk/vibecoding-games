const assert = require('node:assert/strict');
const {makeGame} = require('./harness-v050.cjs');

const game = makeGame();
const run = game.run;
assert.equal(run('Runtime.isFailed()'), false);
assert.equal(run("exStartCampaign('standard') && exStartCampaignMission(exFlowToken())"), true);

run(`
  update(1/60);
  player.inv=0;
  const evadeStart=player.x;
  pressed.add('ShiftLeft');
  update(1/60);
  shots.push({x:player.x+4,y:player.y+2,w:12,h:15,vx:0,vy:0,life:1});
  update(1/60);
`);
assert.equal(run('player.hp'), 5, 'a real projectile collision during the roll avoids damage');
assert.equal(run('charge'), 15);
run("damage(damageSource('boss-zone'));damage(damageSource('contact'))");
assert.equal(run('charge'), 15, 'overlapping attacks reward only once');
run('for(let i=0;i<11;i++)update(1/60)');
assert.ok(run('player.x-evadeStart') >= 45);
assert.ok(run('combatPolish.evadeCooldown') > 1);
run("pressed.add('ShiftLeft');update(1/60);damage(damageSource('contact'))");
assert.equal(run('player.hp'), 4, 'cooldown prevents another roll');

run(`
  combatPolish.evadeCooldown=0;
  player.inv=0;
  charge=0;
  pressed.add('ShiftLeft');update(1/60);
  player.y=311;update(1/60);
`);
assert.equal(run('player.hp'), 3, 'a fall still costs armor while evading');
assert.equal(run('charge'), 0);
assert.equal(run('combatPolish.evadeTime'), 0);
assert.ok(run('player.ground'));

run(`
  const legacy={...CONTROL_DEFAULTS};
  delete legacy.evade;
  legacy.swap='ShiftLeft';
  const migrated=validateControlBindings(legacy);
`);
assert.equal(run('migrated.bindings.swap'), 'ShiftLeft');
assert.equal(run('migrated.bindings.evade'), 'ShiftRight');

for (let index=0; index<9; index++) {
  const data = JSON.parse(run(`JSON.stringify({
    player:player.x, exit:level.exitX, bossStart:level.bossStart, boss:exStage().kind==='boss',
    validExit:level.floors.some(([x,,w])=>level.exitX>x&&level.exitX<x+w),
    cache:combatPolish.cache
  })`));
  assert.ok(data.validExit, `mission ${index+1} exit is on authored ground`);
  assert.ok(data.cache && data.cache.x > data.player, `mission ${index+1} cache is ahead`);
  assert.ok(data.cache.x < (data.boss ? data.bossStart : data.exit));
  if (data.boss) assert.ok(data.player > 4500 && data.bossStart - data.player < 2200);
  else assert.ok(data.exit <= 4300);

  const value=run(`(()=>{
    const cache=combatPolish.cache;
    const saved=JSON.stringify(save.activeRun);
    charge=0;player.hp=1;ammoFor(slotWeapon('primary')).rounds=1;ammoFor(slotWeapon('secondary')).rounds=1;
    player.x=cache.x;player.y=cache.y;collectMissionSupply();
    const after=charge+player.hp+ammoFor(slotWeapon('primary')).rounds+ammoFor(slotWeapon('secondary')).rounds;
    collectMissionSupply();
    return JSON.stringify({taken:cache.taken, after, repeat:charge+player.hp+ammoFor(slotWeapon('primary')).rounds+ammoFor(slotWeapon('secondary')).rounds, saved:saved===JSON.stringify(save.activeRun)});
  })()`);
  const supply=JSON.parse(value);
  assert.ok(supply.taken&&supply.saved);
  assert.ok(supply.after>3);
  assert.equal(supply.after,supply.repeat);
  assert.equal(run('exCompleteStage()'), true);
  assert.equal(run('flightDepart(exFlowToken())'),true);
  if(index<8)assert.equal(run('exStartCampaignMission(exFlowToken())'),true);
}

assert.equal(run('state'), 'runend');
console.log('Evade collision, cooldown, fall handling, legacy keybind and nine supply/deployment routes passed.');
