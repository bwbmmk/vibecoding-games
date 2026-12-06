const assert = require('node:assert/strict');
const {makeGame} = require('./harness-v050.cjs');
const {run} = makeGame();
run("exStartCampaign('standard');exStartCampaignMission(exFlowToken());player.x=320;cam=165;player.inv=100");
run(`
  const samples=[];
  for(let j=0;j<8;j++){
    keys.clear();keys.add(j%2?'KeyA':'KeyD');
    for(let i=0;i<8;i++){update(1/60);samples.push(cam);}
  }
`);
const span=run('Math.max(...samples)-Math.min(...samples)');
assert.equal(span,0,'short alternating strides keep the frame stationary');
run("keys.clear();keys.add('KeyD');for(let i=0;i<55;i++)update(1/60);keys.clear()");
assert.ok(run('cam>210 && player.x-cam<202'),'sustained travel follows at gameplay speed');
run('player.inv=0;pressed.add("ShiftLeft");update(1/60);shots.push({x:player.x+5,y:player.y+2,w:14,h:16,vx:0,vy:0,life:1});update(1/60)');
assert.ok(run('combatPolish.counterWindow>1'));
run(`
  for(let i=0;i<12;i++)update(1/60);
  const dummy=enemies.find(e=>!e.dead);
  Object.assign(dummy,{x:player.x+13,y:player.y,w:26,h:26,hp:100,stun:2});
  player.dir=1;pressed.add('KeyE');
  for(let i=0;i<8;i++)update(1/60);
`);
assert.ok(run('dummy.hp<100 && combatPolish.counterWindow===0 && !!combatPolish.counterFlash'),'a melee input connects and spends the window');
run('combatPolish.counterWindow=.01;stepCombatPolish(.02)');
assert.equal(run('applyEvadeCounter(3,dummy)'),3);
run('combatPolish.counterWindow=1;restoreCheckpointPosition()');
assert.equal(run('combatPolish.counterWindow'),0);
console.log('Alternating stride camera span:',span,'logical pixels. Travel, evade counter, expiry and respawn passed.');
