/* v0.8.0 local pixel geometry. Canvas and SVG use these exact rectangle lists.
 * Public: drawPlayerV080, drawWeaponModel, weaponPreviewSVG, characterPreviewSVG.
 * Weapon origin is the trigger grip; models point right. Player art uses 2 art px/world px.
 */
const EQUIPMENT_ART_V080={
 ink:'#17273c',steel:'#6e8b9e',edge:'#c4dcdf',shade:'#344a62',wood:'#bc895f',cyan:'#67e7db',gold:'#ffd27c',purple:'#c09aef'
};
function weaponGeometryV080(id){
 const p=EQUIPMENT_ART_V080,a=[];const r=(x,y,w,h,c)=>a.push([x,y,w,h,p[c]||c]);
 if(id==='rifle'){
  r(-12,-5,10,7,'ink');r(-11,-4,7,4,'shade');r(-4,-7,20,8,'ink');r(-3,-6,18,3,'steel');r(5,-3,8,3,'shade');r(16,-5,12,4,'ink');r(17,-4,10,1,'edge');r(27,-6,3,6,'shade');r(-1,0,4,7,'ink');r(7,0,5,8,'ink');r(8,1,3,5,'steel');r(1,-9,5,2,'ink');r(2,-8,3,1,'cyan');
 }else if(id==='shotgun'){
  r(-14,-3,10,7,'ink');r(-13,-2,8,4,'wood');r(-5,-5,19,7,'ink');r(-4,-4,17,2,'steel');r(14,-5,20,3,'ink');r(15,-4,18,1,'edge');r(10,-1,19,3,'ink');r(11,0,16,1,'wood');r(0,1,4,6,'ink');r(1,2,2,4,'wood');r(18,-2,9,4,'wood');r(20,-2,1,4,'shade');r(24,-2,1,4,'shade');r(31,-7,2,2,'steel');
 }else if(id==='rail'){
  r(-13,-4,11,7,'ink');r(-12,-3,8,2,'steel');r(-5,-7,23,10,'ink');r(-4,-6,21,3,'steel');r(3,-2,12,3,'cyan');r(18,-6,20,3,'ink');r(18,0,20,3,'ink');r(19,-5,18,1,'edge');r(19,1,18,1,'cyan');r(35,-6,4,9,'steel');r(0,2,4,6,'ink');r(8,3,5,5,'shade');r(3,-11,10,4,'ink');r(5,-10,6,2,'cyan');
 }else if(id==='burst'){
  r(-10,-4,9,7,'ink');r(-9,-3,6,2,'purple');r(-3,-8,20,10,'ink');r(-2,-7,16,3,'steel');r(4,-3,10,3,'shade');r(17,-5,8,4,'ink');r(24,-6,4,6,'shade');r(18,-4,9,1,'edge');r(0,1,4,6,'ink');r(7,2,8,6,'ink');r(8,3,6,3,'purple');r(0,-10,10,2,'ink');r(2,-9,6,1,'purple');r(10,-5,2,2,'purple');
 }else if(id==='pistol'){
  r(-3,-7,20,7,'ink');r(-2,-6,18,3,'steel');r(15,-6,3,4,'shade');r(-2,0,6,8,'ink');r(-1,1,3,5,'wood');r(4,0,6,3,'ink');r(5,0,4,1,'edge');r(0,-9,2,2,'edge');r(14,-9,2,2,'ink');
 }else if(id==='revolver'){
  r(-4,-6,13,7,'ink');r(-2,-5,9,4,'steel');r(1,-4,5,5,'wood');r(2,-3,1,3,'gold');r(5,-3,1,3,'gold');r(9,-5,16,4,'ink');r(10,-4,14,1,'edge');r(-4,1,6,8,'ink');r(-3,2,4,5,'wood');r(2,1,7,3,'ink');r(-6,-5,2,3,'steel');r(21,-7,2,2,'ink');
 }else if(id==='micro'){
  r(-7,-7,23,9,'ink');r(-6,-6,19,3,'steel');r(16,-5,5,4,'shade');r(-3,1,5,7,'ink');r(-2,2,3,4,'purple');r(7,2,5,11,'ink');r(8,3,3,8,'steel');r(-10,-4,3,6,'ink');r(-9,-3,1,4,'edge');r(0,-10,8,3,'ink');r(1,-9,6,1,'edge');
 }else if(id==='knife'){
  r(-8,-2,10,5,'ink');r(-7,-1,7,2,'wood');r(1,-5,3,10,'ink');r(2,-4,1,8,'gold');r(4,-3,15,6,'ink');r(4,-2,13,4,'steel');r(5,-2,13,1,'edge');r(19,-2,3,4,'ink');r(18,-1,4,2,'edge');
 }else if(id==='baton'){
  r(-8,-2,14,5,'ink');r(-7,-1,11,2,'shade');r(3,-5,4,11,'ink');r(4,-4,2,9,'steel');r(7,-4,23,8,'ink');r(8,-3,21,5,'steel');r(10,-2,17,2,'cyan');r(28,-5,4,10,'ink');r(29,-4,2,8,'cyan');
 }else if(id==='saber'){
  r(-9,-2,12,5,'ink');r(-8,-1,9,2,'wood');r(2,-5,4,11,'ink');r(3,-4,2,9,'gold');r(6,-3,24,6,'ink');r(6,-2,23,4,'steel');r(7,-2,24,1,'edge');r(28,-5,5,6,'ink');r(29,-4,3,4,'edge');r(32,-6,3,4,'ink');r(32,-5,2,2,'edge');
 }else return weaponGeometryV080('rifle');
 return a;
}
function characterGeometryV080(id,step=0,air=false){
 const a=[],p=EQUIPMENT_ART_V080;let c={armor:'#607f91',light:'#b2d9d4',shade:'#365467',accent:'#67e7db'};
 if(typeof CHARACTERS!=='undefined'){const d=CHARACTERS.find(v=>v.id===id);if(d)c=d;}
 const r=(x,y,w,h,v)=>a.push([x,y,w,h,({ink:p.ink,metal:p.steel,edge:p.edge,...c})[v]||v]);
 // Backpack, legs and grounded soles are shared construction, not shared silhouettes.
 r(-3,19,8,16,'ink');r(-2,20,5,11,'shade');r(-1,22,2,5,'accent');
 const gait=air?[-2,-1]:step===1?[-2,0]:step===3?[0,-2]:[0,0];
 for(const [i,lx] of [4,17].entries()){const d=gait[i];r(lx,33+d,8,8,'ink');r(lx+1,34+d,6,4,'metal');r(lx+2,35+d,3,1,'edge');r(lx-1,40+d,10,4,'ink');r(lx,40+d,8,2,'shade');}
 if(id==='guard'){
  r(0,0,27,18,'ink');r(3,-3,21,3,'ink');r(3,0,21,3,'light');r(2,3,23,11,'armor');r(3,12,21,5,'shade');r(7,5,17,5,'ink');r(8,6,15,2,'accent');r(15,12,9,3,'metal');r(3,18,22,16,'ink');r(4,19,20,10,'armor');r(7,21,14,6,'light');r(10,22,8,4,'shade');r(12,23,4,2,'accent');r(-3,17,11,10,'ink');r(-2,18,9,6,'light');r(20,17,10,11,'ink');r(21,18,8,6,'light');r(3,29,22,5,'metal');r(11,30,6,4,'ink');
 }else if(id==='disruptor'){
  r(5,0,19,16,'ink');r(8,-3,14,3,'ink');r(6,1,17,3,'light');r(5,4,19,9,'armor');r(9,6,16,6,'ink');r(10,7,14,2,'accent');r(19,12,6,3,'shade');r(3,-10,3,14,'ink');r(4,-9,1,7,'accent');r(22,-7,2,9,'ink');r(22,-8,3,3,'accent');r(4,17,19,17,'ink');r(5,18,17,11,'shade');r(8,19,12,7,'armor');r(12,19,3,9,'accent');r(1,17,7,7,'ink');r(2,18,5,4,'metal');r(20,17,8,7,'ink');r(21,18,6,4,'armor');r(-5,24,8,9,'ink');r(-4,25,6,5,'armor');r(-3,26,4,1,'accent');r(4,30,20,4,'metal');r(10,30,5,4,'ink');
 }else{
  r(2,0,24,17,'ink');r(5,-2,17,2,'ink');r(4,1,20,3,'light');r(3,4,22,9,'armor');r(4,13,20,4,'shade');r(8,5,17,7,'ink');r(9,6,15,2,'accent');r(21,7,3,2,'edge');r(15,14,8,2,'metal');r(7,-5,9,3,'ink');r(8,-4,7,1,'accent');r(3,18,21,16,'ink');r(5,19,16,10,'armor');r(5,19,16,2,'light');r(10,22,8,5,'metal');r(12,23,4,2,'accent');r(0,17,8,8,'ink');r(1,18,6,4,'armor');r(20,18,8,7,'ink');r(21,19,6,3,'light');r(4,30,20,4,'metal');r(10,30,5,4,'ink');
 }
 return a;
}
function paintGeometryV080(parts){for(const [x,y,w,h,c] of parts){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}}
function drawWeaponModel(id,x,y,dir,scale=1,angle=0,alpha=1){
 ctx.save();ctx.translate(x,y);ctx.scale(dir*scale,scale);ctx.rotate(angle);ctx.globalAlpha*=alpha;paintGeometryV080(weaponGeometryV080(id));ctx.restore();
}
function weaponMuzzle(id){
 return ({rifle:{x:30,y:-3},shotgun:{x:34,y:-3.5},rail:{x:39,y:-1.5},burst:{x:28,y:-3},pistol:{x:18,y:-4},revolver:{x:25,y:-3},micro:{x:21,y:-3}})[id]||{x:30,y:-3};
}
// aim is -1/0/+1. Call this at fire time, after selecting the equipped slot.
// The same visual swap pose is included; callers decide whether firing is allowed.
function playerGunPose(x,y,dir,aim=0){
 const remain=typeof swapRemaining!=='undefined'?swapRemaining:0;
 const duration=typeof SWAP_DURATION!=='undefined'?SWAP_DURATION:.28;
 const fold=remain>0?Math.sin((1-remain/duration)*Math.PI):0;
 const angle=aim*Math.PI/2+fold*1.55;
 return {x:Math.round(x+(dir<0?14:0))+dir*((24-fold*4)*.5+Math.cos(angle)),y:Math.round(y)+(25+fold*6)*.5+Math.sin(angle),dir,scale:.36,angle};
}
function gunMuzzleWorld(x,y,dir,aim=0){
 const pose=playerGunPose(x,y,dir,aim),m=weaponMuzzle(weaponDef().id),c=Math.cos(pose.angle),s=Math.sin(pose.angle);
 return {x:pose.x+dir*pose.scale*(m.x*c-m.y*s),y:pose.y+pose.scale*(m.x*s+m.y*c),angle:pose.angle,dir};
}
function meleePoseV080(){
 const blade=typeof slotWeapon==='function'?slotWeapon('melee'):{id:'knife',reach:27};
 const duration=typeof MELEE_DURATION!=='undefined'?MELEE_DURATION:.28;
 const remaining=typeof meleeRemaining!=='undefined'?meleeRemaining:0;
 const t=Math.max(0,Math.min(1,1-remaining/duration));
 const aim=typeof meleeAim!=='undefined'?meleeAim:0,handX=23,handY=23;
 const reach=blade.reach||({knife:27,baton:34,saber:44})[blade.id]||27;
 const parts=weaponGeometryV080(blade.id),maxX=Math.max(...parts.map(r=>r[0]+r[2]));
 const tipParts=parts.filter(r=>r[0]+r[2]===maxX);
 const tipY=(Math.min(...tipParts.map(r=>r[1]))+Math.max(...tipParts.map(r=>r[1]+r[3])))/2;
 const lengthArt=aim<0?2*reach+handY-2:aim>0?2*(reach+22)-handY-2:2*(reach+14)-handX-2;
 return {id:blade.id,t,handX,handY,angle:aim*Math.PI/2-2.1+t*3.5,startAngle:aim*Math.PI/2-2.1,scaleX:lengthArt/maxX,scaleY:.92,tipX:lengthArt+2,tipY:tipY*.92,arcRadius:Math.hypot(lengthArt+2,tipY*.92)};
}
// Current-frame blade centerline, in world coordinates. The endpoint follows
// the actual outermost tip rectangle, including saber's raised curved point.
function meleeSegmentWorld(x,y,dir){
 const p=meleePoseV080(),active=typeof meleeRemaining!=='undefined'&&meleeRemaining>0;
 if(active&&typeof meleeFacing!=='undefined')dir=meleeFacing;
 const ox=Math.round(x+(dir<0?14:0)),oy=Math.round(y),c=Math.cos(p.angle),s=Math.sin(p.angle);
 const point=(lx,ly)=>({x:ox+dir*.5*(p.handX+lx*c-ly*s),y:oy+.5*(p.handY+lx*s+ly*c)});
 const a=point(2,0),b=point(p.tipX,p.tipY);
 return {ax:a.x,ay:a.y,bx:b.x,by:b.y};
}
function geometrySVGContentV080(parts){return parts.map(([x,y,w,h,c])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('');}
function weaponPreviewSVG(id){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-17 -15 61 32" shape-rendering="crispEdges" aria-hidden="true">${geometrySVGContentV080(weaponGeometryV080(id))}</svg>`;}
function characterPreviewSVG(id,weaponId='rifle'){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -13 53 60" shape-rendering="crispEdges" aria-hidden="true">${geometrySVGContentV080(characterGeometryV080(id))}<g transform="translate(24 26) scale(.44)">${geometrySVGContentV080(weaponGeometryV080(weaponId))}</g></svg>`;}
function drawPlayerV080(x,y,dir){
 const ch=charDef(),up=keys.has('KeyW')||keys.has('ArrowUp'),down=keys.has('KeyS')||keys.has('ArrowDown');
 const aim=up===down?0:up?-Math.PI/2:Math.PI/2;
 const swapping=typeof swapRemaining!=='undefined'?swapRemaining:0,melee=typeof meleeRemaining!=='undefined'?meleeRemaining:0;
 const swapDur=typeof SWAP_DURATION!=='undefined'?SWAP_DURATION:.28,meleeDur=typeof MELEE_DURATION!=='undefined'?MELEE_DURATION:.28;
 const slot=typeof combatSlot!=='undefined'?combatSlot:'primary';
 const equipped=s=>typeof slotWeapon==='function'?slotWeapon(s):({id:s==='primary'?'rifle':s==='secondary'?'pistol':'knife'});
 const active=equipped(slot),stowed=equipped(slot==='primary'?'secondary':'primary'),blade=equipped('melee');
 if(melee>0&&typeof meleeFacing!=='undefined')dir=meleeFacing;
 ctx.save();ctx.translate(Math.round(x+(dir<0?14:0)),Math.round(y));ctx.scale(dir*.5,.5);
 // Stowed gun and enclosed melee scabbard remain visible in every combat pose.
 drawWeaponModel(stowed.id,-1,18,1,.58,-Math.PI*.62,.95);
 ctx.save();ctx.translate(-4,18);ctx.rotate(Math.PI*.55);ctx.scale(.65,.65);ctx.fillStyle=EQUIPMENT_ART_V080.ink;ctx.fillRect(-6,-4,blade.id==='saber'?34:blade.id==='baton'?30:24,8);ctx.fillStyle=ch.shade;ctx.fillRect(-4,-2,blade.id==='saber'?30:blade.id==='baton'?26:20,4);ctx.fillStyle=ch.accent;ctx.fillRect(-4,-2,4,4);ctx.restore();
 if(typeof overdrive!=='undefined'&&overdrive>0){ctx.save();ctx.globalAlpha*=.19+Math.sin(tick*10)*.06;ctx.fillStyle=ch.accent;ctx.fillRect(-8,-12,44,58);ctx.restore();}
 paintGeometryV080(characterGeometryV080(ch.id,player.ground&&Math.abs(player.vx)>.1?Math.floor(tick*12)%4:0,!player.ground));
 let angle=aim,handX=24,handY=25;
 if(swapping>0){const t=1-swapping/swapDur;angle+=Math.sin(t*Math.PI)*1.55;handY+=Math.sin(t*Math.PI)*6;handX-=Math.sin(t*Math.PI)*4;}
 const meleePose=melee>0?meleePoseV080():null;
 if(meleePose){angle=meleePose.angle;handX=meleePose.handX;handY=meleePose.handY;}
 ctx.save();ctx.translate(handX,handY);ctx.rotate(angle);ctx.fillStyle=EQUIPMENT_ART_V080.ink;ctx.fillRect(-7,-4,10,8);ctx.fillStyle=ch.light;ctx.fillRect(-6,-3,6,3);ctx.fillStyle=EQUIPMENT_ART_V080.steel;ctx.fillRect(-2,-2,5,4);
 if(meleePose){ctx.save();ctx.translate(2,0);ctx.scale(meleePose.scaleX,meleePose.scaleY);drawWeaponModel(meleePose.id,0,0,1);ctx.restore();}
 else drawWeaponModel(active.id,2,0,1,.72);
 ctx.restore();
 if(meleePose){ctx.save();ctx.strokeStyle=ch.accent;ctx.globalAlpha*=Math.sin(Math.PI*meleePose.t)*.8;ctx.lineWidth=2;ctx.beginPath();ctx.arc(meleePose.handX,meleePose.handY,meleePose.arcRadius,meleePose.startAngle,meleePose.angle);ctx.stroke();ctx.restore();}
 if(player.shield>0){ctx.save();ctx.globalAlpha*=.65;ctx.strokeStyle=ch.accent;ctx.lineWidth=1;ctx.strokeRect(-8,-12,44,59);ctx.globalAlpha*=.25;ctx.fillStyle=ch.accent;ctx.fillRect(-8,-12,44,59);ctx.restore();}
 ctx.restore();
}
