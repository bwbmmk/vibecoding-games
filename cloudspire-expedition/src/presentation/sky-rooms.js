/* Room blueprints use world pixels; a stock jump rises 56 px. Each entry
   overlaps or sits within one jump of the next support at its height. */
const SKY_ROOMS = {
  switchback:[[0,38,94],[66,76,88],[12,113,89],[79,148,120],[175,112,91],[242,76,93],[310,38,77]],
  aqueduct:[[0,34,66],[53,68,69],[106,102,90],[177,134,104],[262,99,63],[309,64,63],[350,30,52],[105,43,137]],
  gantry:[[0,39,83],[48,78,74],[91,115,195],[259,77,76],[308,38,82],[127,48,110]],
  well:[[0,37,92],[61,74,83],[23,109,81],[82,144,80],[155,145,79],[218,109,71],[278,73,73],[329,36,73],[157,49,80]],
  galleries:[[0,38,94],[66,73,105],[140,106,119],[180,140,104],[255,102,85],[319,67,67],[367,32,47],[158,41,117]],
  ribs:[[0,33,72],[47,65,78],[95,99,70],[139,131,85],[201,131,58],[245,99,66],[289,65,68],[334,32,66]],
  relay:[[0,40,109],[74,80,69],[107,120,87],[154,155,90],[224,117,82],[276,80,64],[328,40,68],[145,41,122]],
  rift:[[0,38,89],[55,74,69],[100,111,81],[160,142,78],[223,114,76],[274,78,82],[334,40,63],[146,58,78]],
  crown:[[0,40,108],[77,80,85],[130,117,84],[170,151,128],[267,112,65],[310,74,63],[353,36,57],[134,42,150]]
};
const SKY_DISTRICTS=[
 ['悬坞船台','gantry','switchback','ram','diver'],
 ['蓄电井','well','galleries','arc','dropper'],
 ['熔炉拱廊','ribs','well','hammer','ram'],
 ['风切渡槽','aqueduct','relay','diver','lancer'],
 ['矿笼回廊','well','rift','dropper','arc'],
 ['机库桁桥','galleries','gantry','lancer','ram'],
 ['雾塔中继','relay','switchback','arc','diver'],
 ['断层栈道','rift','ribs','hammer','dropper'],
 ['日冕王座','crown','galleries','lancer','hammer']
];
const SKY_FOES={
 ram:['铆甲冲兽','#c68758'],diver:['折翼猎隼','#72cada'],arc:['磁弧哨兵','#c291ea'],
 dropper:['吊索投手','#dda66a'],hammer:['震砧卫士','#df846b'],lancer:['伸枪守卫','#93c9a2']
};
let skyEncounters=[],skyZones=[];
function authorSkyRooms(v,index){
 const district=SKY_DISTRICTS[index],deploy=CAMPAIGN_DEPLOY_POINTS[index]||70;
 const finish=CAMPAIGN_ROUTE_ENDS[index]||v.bossStart;
 const start=deploy+(index===0?235:100),span=finish-65-start;
 const count=Math.max(2,Math.floor(span/450)),rooms=[];
 const rng=exRng(exHash(EX_RUN.id+'-deck-'+index));
 for(let n=0;n<count;n++){
  const desired=start+n*span/count;
  const nodes=SKY_ROOMS[district[1+n%2]],width=Math.max(...nodes.map(([x,,w])=>x+w));
  const reverse=rng()<.5, rise=.90+rng()*.10;
  const feet=v.floors.filter(([x,,w])=>w>=70&&x<finish-80);
  const candidates=feet.map(([x,y,w])=>({x:Math.max(x+6,Math.min(x+w-38,desired)),y}));
  const origin=candidates.sort((a,b)=>Math.abs(a.x-desired)-Math.abs(b.x-desired))[0];
  const decks=nodes.map(([x,h,w])=>[Math.round(origin.x+(reverse?width-x-w:x)),origin.y-Math.round(h*rise),w+Math.floor(rng()*6)]);
  const roof=decks.reduce((best,p)=>p[1]<best[1]?p:best);
  const chest=n===Math.floor((count-1)/3)||n===count-1;
  rooms.push({layout:district[1+n%2],groundY:origin.y,x:origin.x,end:origin.x+width,name:district[0],decks,roof,chest,foe:district[3+n%2],accent:SKY_FOES[district[3+n%2]][1]});
 }
 v.plats=v.plats.filter(([x,,w])=>!rooms.some(r=>x+w>r.x&&x<r.end));
 v.movers=v.movers.filter(p=>!rooms.some(r=>p.x+p.w+(p.range||0)>r.x&&p.x-(p.range||0)<r.end));
 v.plats.push(...rooms.flatMap(r=>r.decks));v.skyRooms=rooms;
 return v;
}
function skyAssign(e,kind,deck,index){
 const [name,color]=SKY_FOES[kind];
 e.type='walker';e.kind=kind;e.sky={kind,name,color,deck,phase:'idle',time:.6,dir:1,progress:0};
 e.ecologyControlled=false;e.directorSupport=deck;e.coin=5+Math.floor(index/3)*2;
 e.w=kind==='hammer'?23:kind==='diver'?19:18;e.h=kind==='hammer'?25:kind==='diver'?14:20;
 e.y=e.baseY=deck.y-e.h;e.hp=e.maxHp=(kind==='hammer'?7:kind==='ram'?5:4)+Math.floor(index/3)*2;
 e.hp=e.maxHp=Math.max(1,Math.round(e.hp*EX_RUN.diff.hp));return e;
}
function installSkyEncounters(index){
 skyEncounters=[];skyZones=[];
 const rooms=level.skyRooms||[];
 for(const [i,room] of rooms.entries()){
  installRouteGate(room);
  const byHeight=room.decks.slice().sort((a,b)=>a[1]-b[1]);
  for(const [x,y,w] of room.decks){
   if(!room.chest&&x===room.roof[0]&&y===room.roof[1])continue;
   pickups=pickups.filter(p=>!(p.type==='coin'&&p.x===x+w/2-4&&p.y===y-14));
  }
  const guards=[];
  for(const p of byHeight.slice(0,room.chest?2:1)){
   const deck=platformList.find(o=>o.x===p[0]&&o.y===p[1]&&o.w===p[2]);
   if(!deck)continue;
   const center=deck.x+deck.w/2-9;
   const resident=enemies.find(e=>!e.dead&&!e.sky&&Math.abs(e.x-center)<90&&Math.abs(e.y-(deck.y-20))<55);
   const e=resident||spawnEnemy('walker',center,deck.y-20,20);
   if(!resident)level.totalEnemies++;
   e.x=center;skyAssign(e,guards.length?SKY_DISTRICTS[index][i%2?3:4]:room.foe,deck,index);
   e.sky.guardsChest=room.chest;guards.push(e);
  }
  const low=enemies.find(e=>!e.sky&&!e.dead&&e.directorSupport?.isFloor&&e.x>=room.x&&e.x<room.end);
  if(low)skyAssign(low,SKY_DISTRICTS[index][4-i%2],low.directorSupport,index);
  if(room.chest)skyEncounters.push({room,guards,x:room.roof[0]+room.roof[2]*.75-9,y:room.roof[1]-14,w:18,h:14,opened:false});
 }
}
function skyTargetDamage(e,kind='contact'){
 damage(damageSource(kind,{id:e.id,enemyKind:e.kind,attack:e.sky.name,x:e.x+e.w/2,y:e.y+e.h/2}));
}
function skyZone(e,kind,x,y,dx=0){
 skyZones.push({e,kind,x,y,startX:x,dx,life:kind==='wave'?.78:.30});
}
function skyAttack(e,s){
 const cx=e.x+e.w/2,foot=s.deck.y;
 if(s.kind==='hammer'){skyZone(e,'wave',cx,foot,-1);skyZone(e,'wave',cx,foot,1);}
 if(s.kind==='dropper')skyZone(e,'strike',s.tx,s.ty);
 if(s.kind==='arc')skyZone(e,'arc',s.tx,s.ty);
 s.phase='strike';s.progress=0;s.time=s.kind==='diver'?.65:s.kind==='ram'?.43:.32;
}
function updateSkyFoe(e,dt){
 const s=e.sky,d=s.deck,cx=e.x+e.w/2,px=player.x+player.w/2,py=player.y+player.h;
 s.time-=dt;
 if(s.phase==='idle'){
  if(s.indoor){
   const sameLane=Math.abs(py-d.y)<35,visible=!annexBlocked(cx,e.y+e.h/2,px,player.y+player.h/2);
   const hunting=sameLane&&visible&&Math.abs(px-cx)<165;
   if(['ram','lancer','hammer','diver'].includes(s.kind)){
    const left=Math.max(d.x,s.post-38),right=Math.min(d.x+d.w-e.w,s.post+38);
    if(e.x<=left)s.patrol=1;else if(e.x>=right)s.patrol=-1;
    const dir=hunting?Math.sign(px-cx):s.patrol;
    const next=Math.max(d.x,Math.min(d.x+d.w-e.w,e.x+dir*dt*(hunting?23:13)));
    if(!annexBlocked(cx,e.y+8,next+e.w/2+dir*e.w/2,e.y+8)){e.x=next;s.dir=dir||s.dir;}
   }
   if(!visible)return;
  }
  if(s.time>0||Math.abs(px-cx)>({dropper:150,diver:118,arc:110}[s.kind]||100)||Math.abs(py-d.y)>(['diver','dropper','arc'].includes(s.kind)?91:30))return;
  s.dir=px<cx?-1:1;s.origin=e.x;s.tx=px;s.ty=py;s.progress=0;
  s.phase='warn';s.time=({diver:.79,dropper:.92,hammer:.82,arc:.88,ram:.63,lancer:.72}[s.kind])*EX_RUN.diff.warn;
 }else if(s.phase==='warn'){
  if(s.time<=0)skyAttack(e,s);
 }else if(s.phase==='strike'){
  s.progress+=dt;
  if(s.kind==='ram'){e.x=Math.max(d.x,Math.min(d.x+d.w-e.w,e.x+s.dir*185*dt));if(hit(player,e))skyTargetDamage(e);}
  if(s.kind==='diver'){
   const t=Math.min(1,s.progress/.65),lift=Math.sin(t*Math.PI);
   e.x=s.origin+(s.tx-s.origin-e.w/2)*lift;e.y=e.baseY+(s.ty-e.h-e.baseY)*lift-10*Math.sin(2*t*Math.PI);
   if(hit(player,e))skyTargetDamage(e);
  }
  if(s.kind==='lancer'){
   const ext=68*Math.sin(Math.PI*Math.min(1,s.progress/.32));
   if(hit(player,{x:s.dir>0?cx:cx-ext,y:e.y+7,w:ext,h:5}))skyTargetDamage(e);
  }
  if(s.time<=0){if(s.kind==='diver'){e.x=s.origin;e.y=e.baseY;}s.phase='recover';s.time=.8;}
 }else if(s.time<=0){s.phase='idle';s.time=1.1;}
}
function updateSkyZones(dt){
 for(const z of skyZones){
  z.life-=dt;
  let box;
  if(z.kind==='wave'){
   z.x+=z.dx*138*dt;
   if(z.x<z.e.sky.deck.x||z.x>z.e.sky.deck.x+z.e.sky.deck.w){z.life=0;continue;}
   box={x:z.x-5,y:z.y-8,w:10,h:8};
  }else if(z.kind==='strike')box={x:z.x-11,y:z.y-54,w:22,h:55};
  else box={x:z.x-24,y:z.y-9,w:48,h:10};
  if(z.life>0&&hit(player,box))skyTargetDamage(z.e,'enemy-arc');
 }
 skyZones=skyZones.filter(z=>z.life>0);
}
function skyLine(x,y,x2,y2,color,width=1){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
}
function skyShape(points,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);ctx.closePath();ctx.fill();
}
function drawSkyStructures(){
 if(!level.skyRooms)return;
 ctx.save();
 for(const room of level.skyRooms){
  if(room.end<cam||room.x>cam+W)continue;
  const pipes=['well','relay','rift'].includes(room.layout),arches=['ribs','crown','aqueduct'].includes(room.layout);
  for(const [x,y,w] of room.decks){
   if(x+w<cam||x>cam+W)continue;
   const a=x+7,b=x+w-7;
   if(arches){
    ctx.beginPath();ctx.moveTo(a,y+55);ctx.quadraticCurveTo(a,y+12,(a+b)/2,y+13);ctx.quadraticCurveTo(b,y+12,b,y+55);ctx.strokeStyle='#263c4a';ctx.lineWidth=5;ctx.stroke();
   }else if(pipes){
    skyLine(a,y+10,a,y+49,'#2e404c',6);skyLine(a-2,y+11,a-2,y+48,'#617071');rect(a-5,y+32,10,3,'#465764');
    skyLine(b,y+10,a+8,y+36,'#344957',3);
   }else{
    skyLine(a,y+11,a+18,y+34,'#354852',3);skyLine(a+18,y+34,b,y+11,'#364c55',3);skyLine(a+18,y+34,a+18,y+60,'#324450',3);
   }
  }
 }
 ctx.restore();
}
function drawSkyTreasures(){
 for(const c of skyEncounters){
  if(c.x<cam-30||c.x>cam+W+30)continue;
  const left=c.guards.filter(e=>!e.dead).length,d=c.y+14;
  drawServiceDoor(c.x+9,d,left?'#b6775c':'#81d9bd');
  if(Math.abs(player.x-c.x)<78&&Math.abs(player.y-c.y)<37)
    text(left?'门禁 · 剩余守卫 '+left:(c.opened?'已探索':'↑ 进入检修室'),c.x+9,d-36,7,'#fff2c8','center');
 }
}
function drawSkyZones(){
 for(const z of skyZones){
  if(z.kind==='wave')skyShape([z.x-6,z.y,z.x-2,z.y-9,z.x+1,z.y-4,z.x+4,z.y-8,z.x+6,z.y],'#ffbc81');
  if(z.kind==='strike'){skyShape([z.x-11,z.y-54,z.x+11,z.y-54,z.x+9,z.y-6,z.x,z.y,z.x-9,z.y-6],'#df935e');rect(z.x-7,z.y-54,4,47,'#ffddb0');}
  if(z.kind==='arc'){for(let n=0;n<6;n++)skyLine(z.x-24+n*8,z.y-2-(n%2)*7,z.x-16+n*8,z.y-2-((n+1)%2)*7,'#edbdff',2);}
 }
}
function drawSkyFoe(e){
 const s=e.sky,k=s.kind,c=s.color,cx=e.x+e.w/2,d=s.dir,warning=s.phase==='warn';
 ctx.save();
 if(warning){
  const mark='#ffd78d';
  if(k==='arc'||k==='dropper'){const half=k==='arc'?24:11;skyLine(s.tx-half,s.ty-1,s.tx+half,s.ty-1,mark,2);if(k==='dropper')for(let n=0;n<5;n++)skyLine(s.tx,s.ty-54+n*10,s.tx,s.ty-50+n*10,mark);}
  else if(k==='diver')skyLine(cx,e.y+7,s.tx,s.ty-6,'#b2cbaf');
  else if(k==='hammer')skyLine(Math.max(s.deck.x,cx-105),s.deck.y-2,Math.min(s.deck.x+s.deck.w,cx+105),s.deck.y-2,mark);
  else skyLine(cx,e.y+10,cx+d*(k==='lancer'?68:65),e.y+10,mark);
 }
 if(s.guardsChest){skyShape([cx,e.y-9,cx+3,e.y-6,cx,e.y-3,cx-3,e.y-6],'#f3ca85');}
 ctx.translate(cx,e.y+e.h);ctx.scale(d,1);
 const ink='#182532',body=e.flash>0?'#fff2d6':c,light=warning?'#fff3a9':'#c8e6de';
 if(k==='ram'){
  skyShape([-12,-6,-13,-12,-9,-18,0,-20,7,-16,12,-9,9,-4,-7,-2],ink);
  skyShape([-11,-8,-8,-15,2,-17,9,-12,10,-6,4,-3,-8,-4],body);
  skyShape([5,-13,15,-21,11,-11,7,-9],light);rect(-8,-5,4,5,ink);rect(4,-5,4,5,ink);rect(5,-13,3,2,ink);
  skyShape([-10,-12,-6,-16,1,-16,-2,-12], '#ebbd85');
  skyLine(-8,-9,1,-8,'#744e42',1.5);rect(4,-12,3,1,'#ffeab5');
 }else if(k==='diver'){
  const flap=Math.sin(tick*(warning?14:6))*3;
  skyShape([-3,-7,-16,-15+flap,-22,-12+flap,-12,-5,-17,-5,-6,-1,5,-6],body);
  skyShape([-1,-7,4,-13,9,-11,13,-8,7,-7,2,-3],light);
  skyLine(-14,-12+flap,-5,-6,'#9ccfd4');skyLine(-10,-8+flap,-4,-5,'#356174');rect(5,-10,2,1,ink);
 }else if(k==='hammer'){
  skyShape([-10,-19,-6,-22,7,-21,10,-16,9,-4,4,0,-7,0,-11,-6],ink);
  rect(-8,-18,15,15,body);rect(-12,-19,9,7,c);rect(-6,-25,11,8,ink);rect(-3,-22,8,2,light);rect(-8,-4,5,4,ink);rect(3,-4,5,4,ink);
  const hy=warning?-30:-12;skyLine(7,-13,13,hy,'#d3b897',3);rect(7,hy-5,14,8,body);
  skyShape([-8,-15,-4,-18,5,-16,4,-10,-5,-10],'#975b4d');rect(-3,-15,5,2,'#f6cb89');
  rect(-8,-8,14,3,'#4c4941');rect(-1,-8,3,2,'#cea674');skyLine(9,hy-4,17,hy-4,'#f8c594');
 }else if(k==='lancer'){
  skyShape([-8,-2,-4,-16,-3,-21,6,-20,7,-14,4,-13,7,-3,2,-5,-1,-10,-3,-1],body);rect(1,-18,6,2,ink);
  skyShape([-8,-15,-6,-12,-10,-3,-4,-6,-2,-13],'#526c70');skyLine(-2,-16,4,-12,'#e1ce97');
  const reach=s.phase==='strike'?68*Math.sin(Math.PI*Math.min(1,s.progress/.32)):18;
  skyLine(-6,-10,reach-4,-10,'#c4b68a',2);skyShape([reach-5,-13,reach,-10,reach-5,-7],light);
 }else if(k==='dropper'){
  rect(-8,-13,13,10,body);rect(-6,-17,8,4,ink);skyLine(-6,-13,1,-22,body,3);skyLine(1,-22,11,-20,body,3);skyLine(11,-20,11,-10,light);rect(8,-10,6,6,ink);rect(-9,-3,18,3,ink);
  rect(-6,-11,9,5,'#63584e');rect(-4,-10,4,2,'#ffd28b');skyLine(-7,-3,4,-3,'#c29663',1.5);
 }else{
  skyShape([-10,-1,-7,-6,6,-6,10,-1],ink);rect(-3,-11,6,7,body);
  skyShape([-8,-17,0,-24,8,-17,0,-9],body);skyShape([-3,-17,0,-20,3,-17,0,-14],light);
  skyLine(-10,-10,-10,-18,body,2);skyLine(10,-10,10,-18,body,2);skyLine(-8,-16,-3,-21,'#eaddec');rect(-6,-6,12,2,'#927ba0');
 }
 ctx.restore();
}
function skyPrintPosition(index){
 return '--district-x:'+(index%3)*50+'%;--district-y:'+Math.floor(index/3)*50+'%';
}
/* Each outdoor crossing has a solid abutment under its high bridge and a
   hanging counterweight beyond it. The only passages are over and under. */
function installRouteGate(room){
 const [rx,ry,rw]=room.roof,highX=Math.round(rx+rw*.50);
 const gateX=Math.max(highX+62,room.end-16);
 const nearFloor=level.floors.reduce((best,f)=>{
  const distance=Math.max(f[0]-gateX,gateX-f[0]-f[2],0);
  return !best||distance<best.distance?{distance,y:f[1]}:best;
 },null);
 const underpass=level.floors.filter(([x,,w])=>x<gateX+90&&x+w>gateX-35);
 const walkY=Math.min(nearFloor.y,...underpass.map(f=>f[1]));
 const high=platform(highX,ry,Math.min(Math.round(rw*.44),58),340-ry);
 const low=platform(gateX,-190,room.layout==='well'?40:26,walkY-38+190);
 for(const [wall,kind] of [[high,'rise'],[low,'under']]){
  wall.isFloor=false;wall.routeSolid=true;wall.routeGate=kind;
 }
 // Bridge gaps at the low passage and give the player room to jump back up.
 platform(room.x-24,room.groundY,115,10);
 const landing=platform(highX+high.w-2,walkY,gateX-highX-high.w+122,12);
 landing.routeSolid=true;
 room.passage={high,low,walkY};
}
function drawRouteGate(p){
 const high=p.routeGate==='rise',y=Math.max(-5,p.y),bottom=Math.min(H+1,p.y+p.h);
 const cx0=p.x+p.w/2,depth=4;
 skyShape([p.x+p.w,y,p.x+p.w+depth,y+4,p.x+p.w+depth,bottom+4,p.x+p.w,bottom],'#16272f');
 const patina=ctx.createLinearGradient(p.x,0,p.x+p.w,0);
 patina.addColorStop(0,'#526360');patina.addColorStop(.24,'#364947');patina.addColorStop(.8,'#263840');patina.addColorStop(1,'#736c54');
 rect(p.x,y,p.w,bottom-y,patina);
 for(const dx of [2,p.w-5]){rect(p.x+dx,y,3,bottom-y,'#5a6054');rect(p.x+dx,y,1,bottom-y,'#c0a67b');}
 if(high){
  for(let j=y+8;j<bottom-13;j+=32){
   const xl=p.x+7,xr=p.x+p.w-7;
   skyShape([xl,j+8,xl+5,j+3,xr-5,j+3,xr,j+8,xr,j+27,xl,j+27],'#1a3038');
   skyLine(xl,j+26,xr,j+5,'#7b8070',2);skyLine(xl,j+5,xr,j+26,'#465e60',2);
   for(const x of [xl-2,xr+1])rect(x,j+4,1.6,1.6,'#d2b783');
  }
 }else{
  for(const x of [cx0-5,cx0+5])skyLine(x,y,x,bottom-25,'#a69a75',1.2);
  for(let j=y+12;j<bottom-35;j+=22){rect(cx0-6,j,12,3,'#4d5d5f');rect(cx0-6,j,12,1,'#b2a07e');}
  ctx.beginPath();ctx.arc(cx0,bottom-23,8,0,Math.PI*2);ctx.fillStyle='#1c3036';ctx.fill();ctx.strokeStyle='#be9d67';ctx.lineWidth=1.4;ctx.stroke();
  for(let n=0;n<6;n++){const a=n*Math.PI/3;skyLine(cx0,bottom-23,cx0+6*Math.cos(a),bottom-23+6*Math.sin(a),'#9c896a');}
 }
 const lip=high?p.y:bottom-4;
 rect(p.x-2,lip,p.w+4,4,'#ca9a60');rect(p.x,lip,6,2,'#f3db9a');
 const cx=p.x+p.w/2,cy=high?Math.min(bottom-13,y+22):bottom-15,dir=high?-1:1;
 skyLine(cx-4,cy-dir*2,cx,cy+dir*2,'#f1cc86',1.6);skyLine(cx,cy+dir*2,cx+4,cy-dir*2,'#f1cc86',1.6);
}
function drawServiceDoor(x,y,light){
 skyShape([x-12,y,x-12,y-22,x-7,y-30,x+7,y-30,x+12,y-22,x+12,y],'#172c36');
 skyShape([x-8,y,x-8,y-21,x-4,y-25,x+5,y-25,x+8,y-20,x+8,y],'#39505a');
 rect(x-1,y-22,1,22,'#172a34');rect(x+3,y-11,2,3,light);rect(x-5,y-28,10,2,light);
 for(const dx of [-13,11])rect(x+dx,y-16,2,10,'#a78c66');
}
let annexSession=null;
function annexUp(){return pressed.has('KeyW')||pressed.has('ArrowUp');}
function tryAnnexDoor(){
 if(!annexUp())return false;
 const door=skyEncounters.find(c=>Math.abs(player.x+player.w/2-c.x-9)<20&&Math.abs(player.y+player.h-c.y-14)<12);
 if(!door||door.guards.some(e=>!e.dead))return false;
 const index=EX_RUN.stageIndex*2+skyEncounters.indexOf(door);
 const map=makeAnnex(index);
 syncAnnexGates(map,door.relays||0);
 document.body?.classList.add('in-annex');
 const pose={x:player.x,y:player.y,ground:player.ground,stand:player.stand,dir:player.dir};
 const outside={pose,cam,platformList,boss,enemies,bullets,shots,pickups,checkpoints,hazards,movers,skyZones,
  particles,shockwaves,rogueDeploys,variantObjects,rogueAttackFX,combatFeedback,visualFloaters};
 annexSession={door,map,outside};
 Object.assign(player,{x:map.entry.x-7,y:map.entry.y-player.h,vx:0,vy:0,ground:true,stand:null,coyote:.1,jumpBuffer:0});
 platformList=map.solids;cam=Math.max(0,Math.min(map.width-W,player.x-W/2));
 boss={...boss,dead:true,active:false};enemies=door.residents||[];
 bullets=[];shots=[];pickups=[];checkpoints=[];hazards=[];movers=[];skyZones=[];
 particles=[];shockwaves=[];rogueDeploys=[];variantObjects=[];rogueAttackFX=[];combatFeedback=[];visualFloaters=[];
 if(!door.residents){
  populateAnnex(map,index);door.residents=enemies;
 }
 burstLeft=0;meleeRemaining=0;meleeDashMotion=null;combatPolish.evadeTime=0;combatPolish.fireBuffer=0;mouseAim.held=false;
 cloudSfx('checkpoint');return true;
}
function leaveAnnex(){
 const {outside,door}=annexSession;
 ({cam,platformList,boss,enemies,bullets,shots,pickups,checkpoints,hazards,movers,skyZones,particles,shockwaves,
   rogueDeploys,variantObjects,rogueAttackFX,combatFeedback,visualFloaters}=outside);
 Object.assign(player,outside.pose,{vx:0,vy:0,coyote:.1,jumpBuffer:0});
 player.inv=Math.max(.7,player.inv);burstLeft=0;meleeRemaining=0;meleeDashMotion=null;combatPolish.evadeTime=0;combatPolish.fireBuffer=0;
 notice=door.opened?'已返回主线 · 密室已探索':'已返回主线';noticeTime=1.6;
 document.body?.classList.remove('in-annex');annexSession=null;pressed.clear();mouseAim.held=false;
}
function makeAnnex(index){
 // Solid slabs force a traversal to the shaft on the opposite side of each floor.
 const width=[530,610,565][index%3],floor=244,middle=164,upper=84;
 const mirrored=Math.floor(index/2)%2===1,descending=index%3===1;
 const transform=x=>mirrored?width-x:x;
 const point=(x,y)=>({x:transform(x),y});
 const solids=[];
 function surface(x,y,w,h,solid=true){
  const px=mirrored?width-x-w:x;
  solids.push({x:px,y,w,h,baseX:px,baseY:y,isFloor:solid,annex:true});
 }
 surface(0,floor,width,26);surface(0,-50,12,320);surface(width-12,-50,12,320);
 surface(12,middle,width-104,13);surface(92,upper,width-104,13);
 surface(width-117,middle,74,9,false);surface(width-70,middle+40,54,9,false);
 surface(45,upper,65,9,false);surface(17,upper+40,53,9,false);
 // A service mezzanine divides the long traverse into a fourth walkable elevation.
 surface(width*.44,upper-35,95,8,false);
 const bottomDoor=point(36,floor),topDoor=point(width-37,upper);
 const split=index%3===2;
 const marks=descending?[point(115,upper),point(width-65,middle)]:
  split?[point(width*.44+48,upper-35),point(width-54,floor)]:[point(width-54,floor),point(39,middle)];
 const chest=descending||split?point(70,floor):point(width*.44+48,upper-35);
 const gates=[];
 for(const [x,y] of [[split?width*.70:width*.53,middle],[width*(split||descending?.38:.68),split||descending?floor:upper]]){
  surface(x,y-66,12,66);
  gates.push(solids.at(-1));
  solids.at(-1).gateNumber=gates.length;
 }
 return {width,solids,gates,mirrored,descending,split,entry:split?point(width*.53,middle):descending?topDoor:bottomDoor,returnDoor:descending||split?bottomDoor:topDoor,marks,chest,
  name:['水压调节室','逆流排水井','中继配电间'][index%3]};
}
function syncAnnexGates(map,count){
 map.solids=map.solids.filter(p=>!(p.gateNumber&&p.gateNumber<=count));
}
function annexTouch(p,margin=17){
 return Math.abs(player.x+player.w/2-p.x)<margin&&Math.abs(player.y+player.h-p.y)<12;
}
function annexBlocked(ax,ay,bx,by){
 return platformList.some(p=>p.isFloor&&segmentHitsBox({ax,ay,bx,by},p,0));
}
function populateAnnex(map,index){
 const roster=map.split?['lancer','arc','diver']:map.descending?['dropper','diver','ram']:['ram','hammer','arc'];
 const positions=[...map.marks,map.chest];
 if(EX_RUN.stageIndex>=3){positions.push(map.descending?map.marks[0]:map.marks[1]);roster.push(index%2?'hammer':'lancer');}
 for(const [i,point] of positions.entries()){
  const candidates=map.solids.filter(p=>p.y===point.y&&!p.gateNumber);
  const support=candidates.sort((a,b)=>Math.abs(point.x-Math.max(a.x,Math.min(point.x,a.x+a.w)))-Math.abs(point.x-Math.max(b.x,Math.min(point.x,b.x+b.w))))[0];
  const direction=point.x<map.width/2?1:-1,offset=i===3?118:39;
  const x=Math.max(support.x+2,Math.min(support.x+support.w-24,point.x+direction*offset));
  const enemy=spawnEnemy('walker',x,point.y-20,20);
  skyAssign(enemy,roster[i],support,EX_RUN.stageIndex);enemy.sky.indoor=true;enemy.sky.post=x;enemy.sky.patrol=direction;
  enemy.sky.keyholder=map.split&&i===1;enemy.sky.time=1.1;enemy.hp=enemy.maxHp=Math.ceil(enemy.maxHp*.85);
 }
}
function pulseAnnexValve(door,map,target){
 door.nextPulse=elapsed+6;annexSession.pulse={y:target.y,until:elapsed+.55};
 for(const e of enemies){
  if(e.dead||Math.abs(e.sky.deck.y-target.y)>22)continue;
  e.stun=Math.max(e.stun||0,map.descending?2.5:1.25);
  if(!map.descending){rogueAttackDamage(e,map.split?3:2);burst(e.x+e.w/2,e.y+8,map.split?'#b6dcff':'#96f2cf',9);}
 }
}
function annexLockThreats(map){
 if(map.descending)return 0;
 return enemies.filter(e=>!e.dead&&(!map.split||e.sky.keyholder)).length;
}
function advanceAnnexObjective(interact){
 const {door,map}=annexSession;
 const target=map.marks[door.relays||0];
 if(target&&annexTouch(target)){
  door.relays=(door.relays||0)+1;syncAnnexGates(map,door.relays);platformList=map.solids;cloudSfx('checkpoint');
  pulseAnnexValve(door,map,target);
 }else if(interact){
  const valve=map.marks.find((p,i)=>i<(door.relays||0)&&annexTouch(p));
  if(valve&&elapsed>=(door.nextPulse||0))pulseAnnexValve(door,map,valve);
 }
 if(!door.opened&&door.relays===2&&!annexLockThreats(map)&&annexTouch(map.chest)){
  door.opened=true;addCoins(12+3*Math.floor(EX_RUN.stageIndex/3));addCharge(12);cloudSfx('checkpoint');
 }
 if(interact&&(annexTouch(map.entry)||(door.opened&&annexTouch(map.returnDoor)))){leaveAnnex();return;}
 cam=Math.max(0,Math.min(map.width-W,cam));
}
function drawAnnex(){
 const {map,door}=annexSession;
 textQueue=[];ctx.setTransform(ART_SCALE,0,0,ART_SCALE,0,0);ctx.save();
 const copper=map.descending?'#b78259':'#9a8668',wall=map.descending?'#302a34':'#1c3940';
 const shade=ctx.createLinearGradient(0,0,0,H);shade.addColorStop(0,'#101e2b');shade.addColorStop(.55,wall);shade.addColorStop(1,'#101f2b');
 ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
 const painted=window.CloudScene.panorama(ctx,'interior',W,H,cam*3);
 if(painted){ctx.fillStyle=map.descending?'rgba(66,26,21,.18)':'rgba(8,26,32,.16)';ctx.fillRect(0,0,W,H);}
 ctx.translate(-cam,0);
 if(!painted)for(let x=28;x<map.width;x+=64){
  rect(x,24,4,224,'#2c4248');
  for(let y=42;y<240;y+=80){
   ctx.strokeStyle=copper;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x+22,y+19,12,0,Math.PI*2);ctx.stroke();
   for(let n=0;n<6;n++){const a=n*Math.PI/3;skyLine(x+22,y+19,x+22+10*Math.cos(a),y+19+10*Math.sin(a),'#4b6060',1);}
   skyLine(x+34,y+19,x+52,y+19,'#51676a',3);rect(x+50,y+16,4,7,copper);
  }
 }
 for(const p of map.solids){
  if(p.x+p.w<cam||p.x>cam+W)continue;
  if(!p.gateNumber)window.CloudScene.drawPlatform(ctx,p,{district:map.descending?3:map.split?5:1,camera:cam,width:W});
 }
 for(const p of map.gates){
  const opened=(door.relays||0)>=p.gateNumber;
  const bottom=opened?p.y+8:p.y+p.h;
  rect(p.x-4,p.y-3,p.w+8,6,'#927c58');rect(p.x,p.y+3,p.w,bottom-p.y-3,'#546064');
  for(let y=p.y+6;y<bottom-3;y+=6)skyLine(p.x+1,y,p.x+p.w-1,y+2,'#b89b74');
  rect(p.x+2,p.y+1,p.w-4,2,opened?'#8ce4c4':'#ec996b');
  if(!opened)text(String(p.gateNumber),p.x+p.w/2,p.y+14,7,'#f4d9a1','center');
 }
 for(const [i,p] of map.marks.entries()){
  const active=(door.relays||0)>i,on=active?'#91ecd2':'#ffd082';
  rect(p.x-5,p.y-13,10,13,'#292e34');skyLine(p.x,p.y-9,p.x+(active?5:-5),p.y-19,on,2);
  const cd=Math.max(0,Math.ceil((door.nextPulse||0)-elapsed));
  text(active?(annexTouch(p,38)?(cd?cd+' 秒':'↑ 再启动'):'通电'):String(i+1)+' 号阀',p.x,p.y-24,6,on,'center');
 }
 for(const [i,p] of [map.entry,map.returnDoor].entries()){
  drawServiceDoor(p.x,p.y,!i||door.opened?'#8adac1':'#a37966');
  if(annexTouch(p,38))text(!i||door.opened?'↑ 返回主线':'领取宝箱后开启',p.x,p.y-33,7,'#f4dfae','center');
 }
 const survivors=enemies.filter(e=>!e.dead).length;
 const threats=annexLockThreats(map);
 const t=map.chest,ready=door.relays===2&&!threats;
 rect(t.x-10,t.y-9,20,9,'#845739');rect(t.x-11,t.y-(door.opened?16:13),22,4,'#e0b575');
 rect(t.x-2,t.y-9,4,5,ready?'#b5edbb':'#cc8982');
 if(annexTouch(t,50))text(door.opened?'已领取':ready?'宝箱':door.relays===2?(map.split?'击败持钥哨兵':'清除守卫 '+threats):'接通两只阀门',t.x,t.y-21,6,'#ffe1aa','center');
 const pulse=annexSession.pulse;
 if(pulse&&pulse.until>elapsed){
  ctx.save();ctx.globalAlpha=Math.min(.65,(pulse.until-elapsed)*1.5);
  for(let j=0;j<3;j++){const y=pulse.y-3-j*5;skyLine(cam,y,cam+W,y,'#b9eed9',1);}
  ctx.restore();
 }
 drawSkyZones();drawRogueWorld();rogueCombatFXDraw();
 for(const e of enemies)if(!e.dead){drawSkyFoe(e);if(e.sky.keyholder)skyShape([e.x+5,e.y-10,e.x+8,e.y-13,e.x+11,e.y-10,e.x+8,e.y-7],'#ffdc88');rect(e.x,e.y-4,e.w,2,'#1a2530');rect(e.x,e.y-4,e.w*e.hp/e.maxHp,2,'#ffb78d');}
 for(const b of bullets)drawCombatProjectile(b);
 for(const b of shots)drawEnemyRound(b);
 drawPlayer(player.x,player.y,player.dir);drawWorldSparks();drawVisualFloaters();flightReloadMeter();ctx.restore();
 text(map.name+'  ·  '+(door.opened?'沿亮灯出口返回':'阀 '+(door.relays||0)+'/2 · '+(map.descending?'排水取宝 · 可绕敌撤离':map.split?(threats?'击败金标持钥哨兵':'钥匙已取得'):'清除守卫 '+survivors)),12,18,8,'#f4e5c1');drawLabels();
}
