/* Restore on authored ground, not at a fixed world height or a temporary boss object. */
function checkpointRecoveryPlan(){
 const grounds=platformList.filter(p=>p.isFloor&&!p.move&&p.w>=player.w&&level.floors.some(([x,y,w])=>p.baseX===x&&p.baseY===y&&p.w===w));
 const position=Number.isFinite(checkpoint)?checkpoint:70;
 return grounds.map(p=>{const inset=Math.min(8,Math.max(0,(p.w-player.w)/2)),x=Math.max(p.x+inset,Math.min(p.x+p.w-player.w-inset,position));return {support:p,x,y:p.y-player.h,distance:Math.abs(x-position)};}).sort((a,b)=>a.distance-b.distance)[0]||null;
}
function restoreCheckpointPosition(){
 const plan=checkpointRecoveryPlan();if(!plan)return false;
 player.x=plan.x;player.y=plan.y;player.vx=0;player.vy=0;player.ground=true;player.stand=plan.support;player.coyote=.1;player.jumpBuffer=0;
 player.inv=1.5;shots=[];cam=Math.max(0,Math.min(level.length-W,player.x-130));return true;
}
