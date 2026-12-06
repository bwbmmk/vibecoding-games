/* Mouse coordinates stay in viewport space so camera movement does not drag aim. */
let mouseAim={active:false,held:false,sx:240,sy:135,touch:false};
function clearMouseFire(){mouseAim.held=false;}
function mouseAimPoint(){return{x:mouseAim.sx+cam,y:mouseAim.sy};}
function mouseLocalAim(){const p=mouseAimPoint(),dx=p.x-(player.x+7),dy=p.y-(player.y+12);return Math.atan2(dy,Math.abs(dx)||.0001)/(Math.PI/2);}
function mouseWorldAngle(){const p=mouseAimPoint();return Math.atan2(p.y-player.y-12,p.x-player.x-7);}
function updateMouseFacing(){if(!mouseAim.active||meleeRemaining>0)return;const dx=mouseAimPoint().x-player.x-7;if(Math.abs(dx)>1)player.dir=dx<0?-1:1;}
function setMousePoint(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;const sx=(e.clientX-(r.left||0))*W/r.width,sy=(e.clientY-(r.top||0))*H/r.height;if(sx<0||sx>W||sy<0||sy>H)return false;mouseAim.sx=sx;mouseAim.sy=sy;mouseAim.active=true;mouseAim.touch=false;return true;}
function mouseDown(e){if(e.button!==0||e.pointerType==='touch'||state!=='playing'||menuOpen)return;if(setMousePoint(e)){mouseAim.held=true;e.preventDefault();if(canvas.setPointerCapture&&e.pointerId!==undefined)canvas.setPointerCapture(e.pointerId);}}
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&state==='playing'&&!menuOpen)setMousePoint(e);});
canvas.addEventListener('pointerdown',mouseDown);
for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,clearMouseFire);
canvas.addEventListener('pointerleave',clearMouseFire);
window.addEventListener('blur',clearMouseFire);
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){mouseAim.touch=true;mouseAim.active=false;}});
function directionalAimHeld(){return ['KeyW','ArrowUp','KeyS','ArrowDown'].some(code=>keys.has(code));}
function attackWorldAngle(aim=aimDirection(),facing=player.dir){const local=aim*Math.PI/2;return facing<0?Math.PI-local:local;}
const mouseAimBase=aimDirection;aimDirection=function(){return directionalAimHeld()?mouseAimBase():mouseAim.active?mouseLocalAim():mouseAimBase();};
const mousePauseBase=pause;pause=function(){clearMouseFire();mousePauseBase();};
const mouseBeginBase=begin;begin=function(...args){mouseAim.active=false;clearMouseFire();return mouseBeginBase(...args);};
const mouseHomeBase=toLobby;toLobby=function(){mouseAim.active=false;clearMouseFire();return mouseHomeBase();};
const mouseMenuBase=openMenu;openMenu=function(...args){clearMouseFire();return mouseMenuBase(...args);};
const mouseHudBase=drawRogueHud;drawRogueHud=function(){mouseHudBase();if(mouseAim.active&&state==='playing'){const p={x:mouseAim.sx,y:mouseAim.sy};ctx.save();ctx.strokeStyle='#fff1bf';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.moveTo(p.x-7,p.y);ctx.lineTo(p.x-3,p.y);ctx.moveTo(p.x+3,p.y);ctx.lineTo(p.x+7,p.y);ctx.moveTo(p.x,p.y-7);ctx.lineTo(p.x,p.y-3);ctx.moveTo(p.x,p.y+3);ctx.lineTo(p.x,p.y+7);ctx.stroke();ctx.restore();}};

