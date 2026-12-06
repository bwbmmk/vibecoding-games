const assert=require('node:assert/strict');
const r=require('./harness-v050.cjs').makeGame().run;
r(`exStartCampaign('standard');exStartCampaignMission(exFlowToken());
const door=skyEncounters[0];door.guards.forEach(dieEnemy);
const exterior=enemies,originalShots=shots,outsideHP=exterior.map(e=>e.hp);
player.x=door.x;player.y=door.y+14-player.h;pressed.add('KeyW');update(1/60);
function drill(target){
 const d=target.sky.deck;
 player.x=Math.max(d.x+1,Math.min(d.x+d.w-15,target.x-49));
 player.y=d.y-player.h;player.stand=d;player.ground=true;player.vx=player.vy=0;
 for(let i=0;i<600&&!target.dead&&state==='playing';i++){
  const distance=target.x-player.x;
  mouseAim.active=mouseAim.held=true;mouseAim.sx=target.x+target.w/2-cam;mouseAim.sy=target.y+target.h/2;
  keys.clear();if(Math.abs(distance)>65)keys.add(distance>0?'KeyD':'KeyA');
  update(1/60);
 }
 mouseAim.held=false;keys.clear();return target.dead;
}`);
assert.equal(r('enemies.length'),3);
assert.equal(r('enemies===exterior'),false);
assert.ok(r('enemies.every(e=>!e.dead)'));
r('door.relays=2;syncAnnexGates(annexSession.map,2);platformList=annexSession.map.solids;player.x=annexSession.map.chest.x-7;player.y=annexSession.map.chest.y-player.h;advanceAnnexObjective(false)');
assert.equal(r('door.opened'),false);
assert.ok(r('drill(enemies[0])'));
r('const paid=EX_RUN.scrap;const hurt=player.hp=Math.max(1,player.maxHp-2);leaveAnnex()');
assert.equal(r('player.hp===hurt&&enemies===exterior&&shots===originalShots'),true);
assert.ok(r('enemies.every((e,i)=>e.hp===outsideHP[i])'));
r("pressed.add('KeyW');tryAnnexDoor();pressed.clear()");
assert.equal(r('enemies.filter(e=>e.dead).length'),1);
assert.equal(r('EX_RUN.scrap'),r('paid'));
assert.ok(r('drill(enemies[1])'));
assert.ok(r('drill(enemies[2])'));
r('player.x=annexSession.map.chest.x-7;player.y=annexSession.map.chest.y-player.h;const beforeLoot=EX_RUN.scrap;advanceAnnexObjective(false);advanceAnnexObjective(false)');
assert.equal(r('EX_RUN.scrap-beforeLoot'),12);
console.log('Standard side room: three real weapon kills, survivor lock, HP carryover, exterior isolation, no respawn and single payout passed.');
r(`leaveAnnex();function enterDoor(i){const c=skyEncounters[i];c.guards.forEach(dieEnemy);player.x=c.x;player.y=c.y+14-player.h;pressed.add('KeyW');if(!tryAnnexDoor())throw Error('door');pressed.clear();}
function reachVault(){const {map,door}=annexSession;door.relays=2;syncAnnexGates(map,2);platformList=map.solids;player.x=map.chest.x-7;player.y=map.chest.y-player.h;advanceAnnexObjective(false);return door.opened;}
enterDoor(1)`);
assert.ok(r('enemies.every(e=>!e.dead)&&reachVault()'));
r('leaveAnnex();exCompleteStage();flightDepart(exFlowToken());exStartCampaignMission(exFlowToken());enterDoor(0)');
assert.equal(r('reachVault()'),false);
assert.ok(r('drill(enemies.find(e=>e.sky.keyholder))&&reachVault()&&enemies.some(e=>!e.dead)'));
console.log('Evacuation vault can open under pressure; relay vault checks the keyholder independently of other guards.');
