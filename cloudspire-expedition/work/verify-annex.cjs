const assert=require('node:assert/strict');
const r=require('./harness-v050.cjs').makeGame().run;
r(`exStartCampaign('standard');
function indoorFrame(code,press){
 keys.clear();pressed.clear();if(code)keys.add(code);if(press)pressed.add(press);
 update(1/60);
}
function walkTo(canonical){
 const map=annexSession.map,x=(map.mirrored?map.width-canonical:canonical)-player.w/2;
 for(let n=0;n<650&&Math.abs(x-player.x)>1.2;n++)indoorFrame(player.x<x?'KeyD':'KeyA');
 for(let n=0;n<5;n++)indoorFrame();
 if(Math.abs(x-player.x)>5)throw Error('blocked walking to '+canonical+' at '+player.x+','+player.y);
}
function changeFloor(y,down){
 indoorFrame(down?'KeyS':null,'Space');
 for(let n=0;n<100;n++)indoorFrame();
 if(Math.abs(player.y+player.h-y)>1)throw Error('expected floor '+y+' at '+player.x+' actual '+(player.y+player.h));
}
function traverseInterior(){
 const map=annexSession.map,w=map.width;
 for(let n=0;n<5;n++)indoorFrame();
 if(map.descending){
  walkTo(115);walkTo(52);changeFloor(124,true);changeFloor(164,true);
  walkTo(w-60);changeFloor(204,true);changeFloor(244,true);walkTo(70);walkTo(36);
 }else if(map.split){
  walkTo(54);changeFloor(124);changeFloor(84);walkTo(w*.44+47);changeFloor(49);
  walkTo(54);for(let n=0;n<70;n++)indoorFrame();changeFloor(124,true);changeFloor(164,true);
  walkTo(w-60);changeFloor(204,true);changeFloor(244,true);walkTo(70);walkTo(36);
 }else{
  walkTo(w-54);changeFloor(204);changeFloor(164);
  walkTo(39);walkTo(54);changeFloor(124);changeFloor(84);
  walkTo(w*.44+47);changeFloor(49);walkTo(w-37);
  for(let n=0;n<70;n++)indoorFrame();
 }
 if(!annexSession.door.opened)throw Error('unclaimed vault '+annexSession.door.relays);
 indoorFrame(null,'KeyW');if(annexSession)throw Error('exit');
}`);
let crossings=0,interiors=0;
for(let i=0;i<9;i++){
 r('exStartCampaignMission(exFlowToken())');
 const count=r('level.skyRooms.length');
 for(let n=0;n<count;n++){
  const result=r(`(()=>{
   const room=level.skyRooms[${n}],{high,low,walkY}=room.passage;
   const parked={...player};
   function pushAt(wall,y){
    player.x=wall.x-15;player.y=y;movePlayerHorizontal(33);
    return player.x>wall.x;
   }
   const checks=[!pushAt(high,room.groundY-player.h),pushAt(high,high.y-player.h),!pushAt(low,low.y+low.h-30),pushAt(low,walkY-player.h)];
   Object.assign(player,parked);return checks;
  })()`);assert.ok(result.every(Boolean),'gate '+i+'/'+n+': '+result);crossings++;
 }
 for(let j=0;j<2;j++){
  const ok=r(`(()=>{const door=skyEncounters[${j}];door.guards.forEach(dieEnemy);player.x=door.x;player.y=door.y+14-player.h;pressed.add('KeyW');return tryAnnexDoor();})()`);
  assert.ok(ok);r('enemies.forEach(dieEnemy);traverseInterior()');interiors++;
 }
 r('exCompleteStage();flightDepart(exFlowToken())');
}
console.log(crossings+' crossings block ground-level and high-level shortcuts. '+interiors+' interiors traversed with movement, jumps and door input; vaults collected and players returned.');
