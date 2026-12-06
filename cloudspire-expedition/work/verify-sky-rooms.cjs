const assert=require('node:assert/strict');
const {makeGame}=require('./harness-v050.cjs');
const g=makeGame(),r=g.run;
r("exStartCampaign('standard')");
const modes=new Set();let rooms=0;
for(let i=0;i<9;i++){
 r('exStartCampaignMission(exFlowToken())');
 assert.equal(r('skyEncounters.length'),2);
 const decks=r('level.skyRooms.map(room=>room.decks)');
 rooms+=decks.length;
 for(const group of decks){
  // Connect only supports with a conservative running-jump horizontal gap.
  const todo=group.filter(p=>p[1]===Math.max(...group.map(p=>p[1]))),seen=new Set(todo);
  while(todo.length){const [x,y,w]=todo.pop();for(const p of group)if(!seen.has(p)&&Math.abs(y-p[1])<=42&&p[0]<=x+w+29&&x<=p[0]+p[2]+29){seen.add(p);todo.push(p);}}
  assert.equal(seen.size,group.length);
 }
 for(const kind of r('enemies.filter(e=>e.sky).map(e=>e.sky.kind)'))modes.add(kind);
 r("var probeChest=skyEncounters[0];player.x=probeChest.x;player.y=probeChest.y+14-player.h;pressed.add('KeyW')");
 assert.equal(r('probeChest.guards.length'),2);
 assert.equal(r('tryAnnexDoor()'),false);
 assert.ok(r('var startingScrap=EX_RUN.scrap;dieEnemy(probeChest.guards[0]);EX_RUN.scrap>startingScrap'));
 assert.equal(r('tryAnnexDoor()'),false);
 assert.ok(r('dieEnemy(probeChest.guards[1]);tryAnnexDoor()'));
 r('enemies.forEach(dieEnemy);pressed.clear();startingScrap=EX_RUN.scrap;var marker=annexSession.map.chest;player.x=marker.x-7;player.y=marker.y-player.h;update(1/60)');
 assert.equal(r('EX_RUN.scrap-startingScrap'),0);
 for(const n of [0,1])r('marker=annexSession.map.marks['+n+'];player.x=marker.x-7;player.y=marker.y-player.h;update(1/60)');
 r('marker=annexSession.map.chest;player.x=marker.x-7;player.y=marker.y-player.h;update(1/60);update(1/60)');
 assert.equal(r('EX_RUN.scrap-startingScrap'),12+3*Math.floor(i/3));
 r('leaveAnnex()');
 if(i===0){
  // Climb one whole room using only the normal movement controller after placing the player at its entrance.
  const result=r(`(()=>{
   const room=level.skyRooms[0],nodes=room.decks.slice(0,3);
   const ground=platformList.find(p=>p.isFloor&&p.x<=room.x+8&&p.x+p.w>room.x+8);
   const candidates=room.decks.filter(p=>ground.y-p[1]<=42&&ground.y>p[1]&&p[0]+p[2]>ground.x&&p[0]<ground.x+ground.w);
   const first=candidates[0];if(!first)return false;
   player.x=Math.max(ground.x,first[0])+5;player.y=ground.y-player.h;player.vy=0;player.ground=true;player.stand=ground;
   const path=[first];while(path.at(-1)[1]>room.roof[1]){
    const [x,y,w]=path.at(-1);const next=room.decks.find(p=>p[1]<y&&p[1]>=y-42&&p[0]<x+w&&p[0]+p[2]>x);if(!next)return false;path.push(next);
   }
   for(const target of path){
    const here=player.stand;const l=Math.max(here.x,target[0]),rr=Math.min(here.x+here.w,target[0]+target[2]);const desired=(l+rr)/2-player.w/2;
    for(let t=0;t<230&&Math.abs(player.x-desired)>2;t++){keys.clear();keys.add(player.x<desired?'KeyD':'KeyA');movePlayerStable(1/60);}
    keys.clear();pressed.add('Space');movePlayerStable(1/60);pressed.clear();
    for(let t=0;t<90&&!player.ground;t++)movePlayerStable(1/60);
    if(player.stand?.y!==target[1])return false;
   }
   keys.add('KeyS');pressed.add('Space');movePlayerStable(1/60);pressed.clear();keys.clear();
   return !player.ground&&player.vy>0;
  })()`);assert.ok(result,'walk/jump to roof and drop');
 }
 r('exCompleteStage()');
 if(i===5){r('totalCoins+=500');for(const id of ['crit','pierce','armor'])assert.equal(r('flightBuy('+JSON.stringify(id)+',exFlowToken())'),true);
 assert.equal(r('exNormalizeRun(save.activeRun).pending.trained'),3);}
 r('flightDepart(exFlowToken())');
}
assert.equal(modes.size,6);
console.log('Nine missions, '+rooms+' climbable room graphs, 18 guarded caches, six enemy types, real climb/drop and late purchase persistence passed.');
const battle=makeGame().run;
battle("exStartCampaign('standard');exStartCampaignMission(exFlowToken())");
for(const kind of modes){
 const evidence=battle(`(()=>{
  const e=enemies.find(e=>e.sky),deck={x:100,y:180,w:160};skyAssign(e,${JSON.stringify(kind)},deck,0);e.x=150;
  player.x=161;player.y=180-player.h;player.inv=0;player.shield=0;player.hp=player.maxHp;
  const hp=player.hp,shotCount=shots.length,s=e.sky;skyZones=[];s.time=0;updateSkyFoe(e,1/60);
  const warned=s.phase==='warn';for(let i=0;i<16;i++)updateSkyFoe(e,1/60);
  const safe=player.hp===hp&&s.phase==='warn';for(let i=0;i<90;i++){updateSkyFoe(e,1/60);updateSkyZones(1/60);}
  return {warned,safe,hit:player.hp<hp,bullets:shots.length-shotCount};
 })()`);
 assert.ok(evidence.warned&&evidence.safe&&evidence.hit&&evidence.bullets===0,kind+JSON.stringify(evidence));
}
console.log('All six attacks telegraph safely, hit their target, and use no standard bullet.');
