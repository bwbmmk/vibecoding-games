/* Geometry-only armor polish. Never transforms the player canvas or equipment,
 * so muzzle, collision body and melee segment remain owned by existing code. */
const CHARACTER_POLISH_V092={version:'0.9.2',characters:12,equipmentTransforms:false,poses:['idle','walk','rise','fall','launch','land','reload']};
let characterViewV092=null,characterMotionV092={ground:null,launch:0,land:0,lastTick:-1};
const characterGeometryBaseV092=characterGeometryV080;
function characterPoseV092(){
 const p=typeof player!=='undefined'?player:null;
 if(!p)return{kind:'idle',phase:0};
 const ammo=typeof weaponAmmo!=='undefined'&&typeof weaponDef==='function'?weaponAmmo[weaponDef().id]:null;
 const reload=ammo&&ammo.remaining>0&&ammo.duration>0?1-ammo.remaining/ammo.duration:0;
 let kind=!p.ground?(p.vy<0?'rise':'fall'):Math.abs(p.vx)>.1?'walk':'idle';
 if(characterMotionV092.launch>0)kind='launch';
 if(p.ground&&characterMotionV092.land>0)kind='land';
 if(ammo&&ammo.remaining>0&&p.ground)kind='reload';
 return{kind,phase:Math.floor((typeof tick!=='undefined'?tick:0)*12)%4,reload};
}
characterGeometryV080=function(id,step=0,air=false){
 const ch=CHARACTERS.find(c=>c.id===id);if(!ch)return characterGeometryBaseV092(id,step,air);
 const pose=characterViewV092||{kind:air?'rise':step?'walk':'idle',phase:step,reload:0};
 const base=characterGeometryBaseV092(id,step,air).map(r=>r.slice());
 const a=base,p=EQUIPMENT_ART_V080;
 for(const piece of base)if(p[piece[4]])piece[4]=p[piece[4]];
 const r=(x,y,w,h,c)=>a.push([x,y,w,h,({ink:p.ink,metal:p.steel,edge:p.edge,...ch})[c]||c]);
 // Feet stay in the original grounded envelope. Movement affects armor pieces,
 // not the gun arm or the global transform used by the firing helpers.
 for(const piece of base){
  const leg=piece[1]>=33&&piece[0]>=3&&piece[0]<=25;
  if(leg&&(pose.kind==='rise'||pose.kind==='launch'))piece[1]-=piece[0]<14?2:1;
  if(leg&&pose.kind==='fall')piece[0]+=piece[0]<14?-1:1;
  if(piece[1]<30&&piece[1]>=0&&pose.kind==='land')piece[1]+=1;
 }
 // Layered hip belt, articulated knees, hinge rivets and visor seal.
 r(6,29,4,2,'ink');r(17,29,4,2,'ink');r(7,29,2,1,'light');r(18,29,2,1,'light');
 const walk=pose.kind==='walk',dy=walk&&pose.phase%2?1:0;
 const airLift=pose.kind==='rise'||pose.kind==='launch'?1:0;
 r(6,35+dy-airLift,4,3,'ink');r(7,35+dy-airLift,2,1,'light');
 r(19,35-dy-airLift,4,3,'ink');r(20,35-dy-airLift,2,1,'light');
 r(5,40-airLift,3,1,'metal');r(19,40-airLift,4,1,'metal');
 r(8,18,2,2,'ink');r(9,18,1,1,'edge');r(18,18,2,2,'ink');r(19,18,1,1,'edge');
 r(10,11,8,1,'shade');r(7,26,2,2,'metal');r(20,26,2,2,'metal');
 if(id==='assault'){r(-4,18,4,9,'ink');r(-3,19,2,5,'metal');r(1,18,4,2,'light');r(3,25,3,1,'accent');r(5,-3,4,1,'edge');r(14,2,6,1,'light');r(23,18,4,2,'accent');}
 else if(id==='guard'){r(-4,17,3,12,'ink');r(-3,18,1,8,'metal');r(27,19,3,7,'ink');r(28,20,1,5,'accent');r(8,21,2,5,'metal');r(18,21,2,5,'metal');r(4,2,3,1,'edge');r(4,30,3,2,'light');}
 else if(id==='disruptor'){r(-5,20,2,8,'accent');r(-4,19,4,2,'ink');r(-3,19,2,1,'edge');r(4,-8,1,3,'edge');r(23,-5,1,4,'light');r(7,22,3,1,'accent');r(17,27,4,2,'shade');r(18,27,2,1,'light');}
 else if(id==='runner'){r(-8,22,2,7,'ink');r(-7,23,1,4,'light');r(-3,28,4,2,'accent');r(22,19,7,1,'edge');r(1,-2,4,1,'light');r(11,26,7,1,'shade');r(9,20,2,4,'accent');}
 else if(id==='engineer'){r(-4,28,8,3,'ink');r(-3,29,2,1,'accent');r(1,29,2,1,'light');r(19,-9,1,3,'edge');r(24,18,4,2,'accent');r(24,23,3,2,'shade');r(8,23,2,5,'ink');r(9,24,1,3,'edge');}
 else if(id==='comet'){r(3,-4,1,3,'light');r(8,-6,3,2,'edge');r(-5,28,6,3,'ink');r(-4,29,4,1,'accent');r(23,20,4,1,'accent');r(11,23,2,2,'shade');r(17,23,2,2,'shade');r(9,30,2,2,'light');}
 else if(id==='cryonaut'){r(-5,18,2,9,'edge');r(29,19,2,8,'ink');r(29,20,1,5,'accent');r(0,-2,3,2,'metal');r(23,-2,3,2,'metal');r(9,23,2,5,'light');r(17,23,2,5,'light');r(9,27,10,1,'shade');}
 else if(id==='medic'){r(-5,29,7,3,'ink');r(-4,30,5,1,'accent');r(12,-2,3,1,'edge');r(12,20,5,1,'light');r(14,19,1,4,'light');r(23,21,3,1,'accent');r(7,28,4,1,'shade');r(17,28,4,1,'shade');}
 else if(id==='duelist'){r(24,16,6,1,'edge');r(-3,17,5,1,'light');r(-4,29,4,7,'ink');r(-3,30,2,4,'accent');r(7,-5,1,3,'edge');r(19,-5,1,3,'edge');r(9,23,2,4,'shade');r(20,25,3,2,'light');}
 else if(id==='anchor'){r(-5,20,2,6,'edge');r(28,20,2,6,'edge');r(-3,28,6,2,'accent');r(23,28,6,2,'accent');r(11,-3,4,1,'light');r(12,21,5,5,'ink');r(13,22,3,3,'accent');r(7,31,3,1,'light');}
 else if(id==='phantom'){r(-4,-4,1,8,'edge');r(25,-2,1,6,'light');r(-5,26,2,9,'shade');r(-4,27,1,6,'accent');r(23,19,6,1,'edge');r(9,22,2,6,'shade');r(18,22,2,6,'shade');r(13,20,3,1,'accent');}
 else if(id==='reactor'){r(10,-6,7,1,'light');r(-4,18,8,1,'edge');r(24,18,7,1,'edge');r(-5,29,6,2,'accent');r(13,21,4,6,'light');r(14,22,2,4,'accent');r(8,24,2,4,'ink');r(21,24,2,4,'ink');}
 // Reload is communicated with a lowered support-arm cuff and an open belt
 // cartridge port. The existing gun hand, angle and muzzle stay untouched.
 if(pose.kind==='reload'){
  const reach=Math.sin(Math.PI*pose.reload),handY=25+Math.round(reach*4);
  r(3,21,4,handY-19,'ink');r(4,22,2,handY-21,'armor');r(4,handY,5,3,'ink');r(5,handY,3,1,'light');r(7,29,4,3,'ink');r(8,30,2,1,'accent');
 }else if(pose.kind==='rise'||pose.kind==='launch'){r(-3,30,4,2,'accent');r(23,28,3,2,'light');}
 else if(pose.kind==='land'){r(5,31,4,2,'shade');r(18,31,4,2,'shade');}
 return a;
};
const characterDrawBaseV092=drawPlayer;
drawPlayer=function(...args){const old=characterViewV092;characterViewV092=characterPoseV092();try{return characterDrawBaseV092(...args);}finally{characterViewV092=old;}};
const characterUpdateBaseV092=update;
update=function(dt){
 const active=state==='playing',p=typeof player!=='undefined'?player:null,wasGround=p?.ground;
 const oldTick=typeof tick!=='undefined'?tick:0,result=characterUpdateBaseV092(dt);
 // Timers use actual simulation advancement, so pause and impact-stop freeze
 // poses instead of silently consuming their short animation windows.
 const advanced=typeof tick!=='undefined'?Math.max(0,tick-oldTick):0;
 if(active&&player&&advanced>0){
  if(oldTick<characterMotionV092.lastTick)characterMotionV092={ground:null,launch:0,land:0,lastTick:oldTick};
  characterMotionV092.launch=Math.max(0,characterMotionV092.launch-advanced);characterMotionV092.land=Math.max(0,characterMotionV092.land-advanced);
  if(wasGround===true&&!player.ground&&player.vy<0)characterMotionV092.launch=.12;
  if(wasGround===false&&player.ground)characterMotionV092.land=.16;
  characterMotionV092.ground=player.ground;characterMotionV092.lastTick=tick;
 }
 return result;
};
const characterBeginBaseV092=begin;
begin=function(...args){characterMotionV092={ground:null,launch:0,land:0,lastTick:-1};characterViewV092=null;return characterBeginBaseV092(...args);};
