// Preview-only fixture: no save edits, no production bundle inclusion.
const qaDirectionButton=document.createElement('button');
qaDirectionButton.textContent='向下攻击检查';
qaDirectionButton.onclick=()=>{
 qaDirectionButton.blur();rogueChoicePending=false;closeMenu();begin();enemies=[];hazards=[];pickups=[];boss.active=false;
 player.x=200;player.y=40;player.inv=99;modifierGod=true;cam=0;bullets=[];
 const report=document.getElementById('qa-report');report.textContent='请按S并点击角色上方';
 let frame=0;
 function observe(){
  if(state!=='playing'||++frame>900)return;
  const b=bullets.find(b=>b.vy>0&&directionalAimHeld()&&mouseAim.active&&mouseAim.sy<player.y+12);
  if(b){report.textContent='通过：鼠标在上方，S按下，实际弹丸朝下；aim='+aimDirection()+'，vy='+b.vy.toFixed(1);pause();return;}
  requestAnimationFrame(observe);
 }
 requestAnimationFrame(observe);
};
document.getElementById('qa-report').before(qaDirectionButton);
