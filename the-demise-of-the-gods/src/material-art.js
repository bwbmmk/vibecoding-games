// Native Canvas materials: the actor joints and all gameplay silhouettes stay in
// renderer/animation. This module only gives their surfaces a readable craft.
const MATERIAL_TAU=Math.PI*2;
function materialNoise(n){const a=Math.sin(n*71.17+93.6)*43758.5453;return a-Math.floor(a);}
function materialPath(c,points){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
function materialPoly(c,points,fill,edge,width=1){materialPath(c,points);if(fill){c.fillStyle=fill;c.fill();}if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}}
function materialLine(c,points,color,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
// Smooth closed chain: the 8 cape points read as cloth instead of a hard polygon.
function materialCurve(c,points){
  const n=points.length,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
  c.beginPath();const start=mid(points[n-1],points[0]);c.moveTo(start[0],start[1]);
  for(let i=0;i<n;i++){const q=mid(points[i],points[(i+1)%n]);c.quadraticCurveTo(points[i][0],points[i][1],q[0],q[1]);}
  c.closePath();
}
function materialMetal(c,x,y,w,h,dark='#243c45',light='#8faaa9'){
  const g=c.createLinearGradient(x,y,x+w,y+h*.18);g.addColorStop(0,dark);g.addColorStop(.4,light);g.addColorStop(.54,'#536c71');g.addColorStop(1,dark);return g;
}
// World anchored blocks. The returned cells do not change identity when a camera
// crosses a fractional position. Kept public for the geometry regression tests.
export function materialCells(from,to,step=88){
  const cells=[];for(let i=Math.floor(from/step);i<=Math.floor(to/step);i++)cells.push({index:i,x:i*step,wear:materialNoise(i+39)});return cells;
}
export class MaterialArt{
  constructor(){
    // Fixed etching vocabulary, shared by every instance of a material. No image
    // synthesis or random per-frame texture and no expanding cache of camera views.
    this.etching=Object.freeze(Array.from({length:18},(_,i)=>Object.freeze({x:materialNoise(i+12),y:materialNoise(i+41),length:3+materialNoise(i+59)*10})));
  }
  etch(c,outline,x,y,w,h,seed=0,light='#afc3bb25',dark='#081b2666'){
    c.save();materialPath(c,outline);c.clip();
    for(let i=0;i<this.etching.length;i++){
      const a=this.etching[(i+seed)%this.etching.length],px=x+a.x*w,py=y+a.y*h;
      materialLine(c,[[px,py],[px+a.length,py-a.length*.32]],i%3?dark:light,.65);
    }c.restore();
  }
  seam(c,a,b,width=5){
    materialLine(c,[a,b],'#071a21',width+2);
    materialLine(c,[a,b],'#526e72',width);
    materialLine(c,[[a[0]+1,a[1]],[b[0]+1,b[1]]],'#b4bb9c66',1);
  }
  hero(c,pose,t,ghost=false){
    const {hips:h,chest:b,head:n,hand:f}=pose;
    if(ghost){materialPoly(c,pose.cape,'#dcb46d');materialLine(c,[h,pose.kneeB,pose.footB],'#ad875a',8);materialLine(c,[h,pose.kneeA,pose.footA],'#dfb876',9);materialLine(c,[b,pose.elbow,f],'#e3bc78',6);materialLine(c,[h,b,n],'#e1bd7e',15);return;}
    c.lineCap='round';c.lineJoin='round';
    const cape=pose.cape,clasp=[b[0]-5,b[1]-1];
    // Cloak: a wide water-dark outer face with a warm inner lining along the hem.
    const cloth=c.createLinearGradient(-95,b[1]-8,b[0]+8,h[1]);
    cloth.addColorStop(0,'#2c1a25');cloth.addColorStop(.42,'#6b333c');cloth.addColorStop(.7,'#9d5546');cloth.addColorStop(1,'#3c242f');
    materialCurve(c,cape);c.fillStyle=cloth;c.fill();c.strokeStyle='#b58a6a55';c.lineWidth=.9;c.stroke();
    c.save();materialCurve(c,cape);c.clip();
    const hem=cape.slice(4);
    materialLine(c,hem,'#3a1a24',4.5);
    materialLine(c,hem,'#e2b98c5c',1);
    materialLine(c,cape.slice(0,5),'#8c5a4666',1);
    for(let i=2;i<6;i++){
      const q=cape[i];materialLine(c,[clasp,[q[0]*.6,q[1]-1],[q[0],q[1]]],i%2?'#e0b18c42':'#251b2c88',i%2?.7:2.2);
    }
    materialLine(c,[clasp,[cape[2][0],cape[2][1]-2]],'#d8a97c55',.8);
    materialLine(c,[[cape[4][0]+8,cape[4][1]+4],[cape[5][0]+7,cape[5][1]-2],[cape[6][0]+5,cape[6][1]-3]],'#2a1a2588',2);
    c.restore();
    // Far side (back) limbs and boots stay darker so the knee direction reads.
    materialLine(c,[h,pose.kneeB,pose.footB],'#0e1d27',10);
    materialLine(c,[[pose.footB[0]-1,pose.footB[1]+1.4],[pose.footB[0]+8,pose.footB[1]+1.4]],'#07151e',3);
    materialLine(c,[[pose.kneeB[0]+2,pose.kneeB[1]],[pose.footB[0]+5,pose.footB[1]-2]],'#b07f5e33',.8);
    materialLine(c,[b,pose.backElbow,pose.backHand],'#223a44',7);
    materialLine(c,[pose.backElbow,pose.backHand],'#31474e',3);
    materialLine(c,[[pose.backHand[0]-2,pose.backHand[1]],[pose.backHand[0]+5,pose.backHand[1]]],'#0a1a24',2.4);
    // Near leg: seam, knee cop with rivets, strapped boot with a real sole.
    materialLine(c,[h,pose.kneeA,pose.footA],'#304a53',10);
    this.seam(c,pose.kneeA,pose.footA,6);
    const fa=pose.footA,ka=pose.kneeA;
    materialLine(c,[[fa[0]-2,fa[1]+1.5],[fa[0]+9,fa[1]+1.5]],'#06151d',3);
    materialLine(c,[fa,[fa[0]+9,fa[1]]],'#152c35',5);
    materialLine(c,[[fa[0]+1,fa[1]-2],[fa[0]+7,fa[1]-2]],'#b9b59a',.9);
    materialLine(c,[[fa[0]+3,fa[1]-4],[fa[0]+6,fa[1]-3]],'#caa87888',1.1);
    materialLine(c,[[fa[0]+4,fa[1]-6],[fa[0]+7,fa[1]-5]],'#caa87855',.8);
    materialPoly(c,[[ka[0]-4,ka[1]-4],[ka[0]+4,ka[1]-5],[ka[0]+5,ka[1]+1],[ka[0],ka[1]+5],[ka[0]-4,ka[1]+2]],'#6d8588','#bec1a27a',.7);
    c.fillStyle='#d9b884';c.beginPath();c.arc(ka[0]+1,ka[1]-1,1,0,MATERIAL_TAU);c.fill();
    c.fillStyle='#e6c58c';c.fillRect(ka[0]-2,ka[1]+1,1.4,1.4);
    // Torso: layered lamellae, back shadow, stitched diagonal, belt, copper rivets.
    const torso=[[b[0]-10,b[1]-5],[b[0]+9,b[1]-4],[h[0]+10,h[1]+1],[h[0]-11,h[1]+1]];
    materialPoly(c,torso,materialMetal(c,b[0]-12,b[1],25,24),'#8fa8a46b',.8);
    this.etch(c,torso,b[0]-11,b[1],24,24);
    materialLine(c,[[b[0]-10,b[1]-4],[h[0]-11,h[1]+1]],'#0a1a2499',3.2);
    for(let i=0;i<3;i++){
      const yy=h[1]-7+i*4;materialLine(c,[[h[0]-8,yy],[h[0]+8,yy]],i===2?'#c0aa78':'#091b25',i===2?2:1);
      materialLine(c,[[h[0]-8,yy-1],[h[0]+8,yy-1]],'#b9b29233',.6);
    }
    materialLine(c,[[b[0]-6,b[1]+4],[h[0]+4,h[1]-6]],'#182a34',4);
    materialLine(c,[[b[0]-5,b[1]+3],[h[0]+5,h[1]-7]],'#bfb08a',.9);
    for(let i=0;i<3;i++){
      const k=.24+i*.26,sx=b[0]-6+(h[0]+4-(b[0]-6))*k,sy=b[1]+4+(h[1]-6-(b[1]+4))*k;
      materialLine(c,[[sx-1.6,sy-1.2],[sx+1.2,sy+1.4]],'#e4d3ab77',.7);
    }
    materialLine(c,[[h[0]-9,h[1]-8],[h[0]+9,h[1]-8]],'#0b1d27',4);
    materialLine(c,[[h[0]-8,h[1]-9],[h[0]+8,h[1]-9]],'#8a6f4c',1.6);
    materialPoly(c,[[h[0]-1,h[1]-7],[h[0]+4,h[1]-7],[h[0]+4,h[1]-2],[h[0]-1,h[1]-2]],'#685d48','#e1c18a',.8);
    c.fillStyle='#f0d59a';c.fillRect(h[0]+1,h[1]-5,1.3,1.3);
    for(let i=0;i<3;i++){c.fillStyle=i%2?'#c9ae7d':'#e0c795';c.beginPath();c.arc(b[0]-6+i*5,b[1]+1,1,0,MATERIAL_TAU);c.fill();}
    // Near arm: bracer plate, seam, fist highlight.
    const el=pose.elbow;
    materialLine(c,[b,el,f],'#29424b',8);
    this.seam(c,el,[f[0]-3,f[1]],5);
    materialPoly(c,[[el[0]-3,el[1]-3],[el[0]+4,el[1]-4],[f[0]-1,f[1]-2],[f[0]-4,f[1]+2]],'#3f585f','#b7b19155',.75);
    materialLine(c,[[f[0]-3,f[1]],[f[0]+6,f[1]-1]],'#d0b987',4);
    materialLine(c,[[f[0]-2,f[1]-3],[f[0]+3,f[1]-3]],'#f1d69a99',1);
    // Shoulder: double-layer pauldron with a raised, riveted rim.
    const shoulder=[[b[0]-11,b[1]-5],[b[0]-4,b[1]-10],[b[0]+8,b[1]-5],[b[0]+9,b[1]+1],[b[0]-7,b[1]+1]];
    materialPoly(c,shoulder,materialMetal(c,b[0]-12,b[1]-9,24,12),'#c4b895a1',.8);
    materialLine(c,[[b[0]-8,b[1]-3],[b[0]+5,b[1]-3]],'#192e38',1);
    materialPoly(c,[[b[0]-10,b[1]-6],[b[0]-4,b[1]-11],[b[0]+7,b[1]-6],[b[0]+4,b[1]-4],[b[0]-6,b[1]-3]],null,'#d8c79d88',.7);
    for(const s of [-1,1]){c.fillStyle='#d6ba86';c.beginPath();c.arc(b[0]+s*5,b[1]-4,1,0,MATERIAL_TAU);c.fill();}
    materialLine(c,[[b[0]-8,b[1]+1],[b[0]+9,b[1]+1]],'#081a24',2.2); // 肩甲与躯干之间留一道暗缝，强光下仍分得开
    // Hood: thick outer cloth, dark inner lining, one lit eye inside the shadow.
    const hoodBack=[[n[0]-13,n[1]+8],[n[0]-17,n[1]-2],[n[0]-9,n[1]-15],[n[0]+4,n[1]-13],[n[0]+14,n[1]-1],[n[0]+11,n[1]+10]];
    materialPoly(c,hoodBack,'#13242f','#0a1a2455',.8);
    const hood=[[n[0]-11,n[1]+7],[n[0]-14,n[1]-2],[n[0]-7,n[1]-13],[n[0]+4,n[1]-11],[n[0]+12,n[1]],[n[0]+9,n[1]+9]];
    materialPoly(c,hood,materialMetal(c,n[0]-14,n[1]-10,26,22,'#142a35','#566f79'),'#a1b9ad88',.85);
    materialLine(c,[[n[0]-12,n[1]-1],[n[0]-6,n[1]-10],[n[0]+3,n[1]-8]],'#c3c7af6b',.7);
    materialLine(c,[[n[0]-9,n[1]+3],[n[0]-6,n[1]-1]],'#b9c3b044',.6);
    materialPoly(c,[[n[0]+1,n[1]-5],[n[0]+11,n[1]],[n[0]+9,n[1]+5],[n[0]+1,n[1]+5],[n[0]-2,n[1]+1]],'#07131d','#caa57766',.8);
    materialLine(c,[[n[0]+2,n[1]-4],[n[0]+6,n[1]+1],[n[0]+4,n[1]+5]],'#0a1c26',2.4);
    materialLine(c,[[n[0]+5,n[1]-1],[n[0]+9,n[1]],[n[0]+8,n[1]+3]],'#8d7c6a88',1);
    materialLine(c,[[n[0]+4,n[1]+1],[n[0]+9,n[1]+1]],'#f0d096',1.2);
    c.fillStyle='#ffe9b8';c.fillRect(n[0]+7,n[1],1.4,1.2);
    materialLine(c,[[n[0]+9,n[1]+5],[n[0]+6,n[1]+8],[b[0]+9,b[1]-1]],'#d4ad76a0',.9);
    // Fire-side warm rim on hood/torso, cold rim along the back edge.
    materialLine(c,[[n[0]+12,n[1]-2],[n[0]+9,n[1]+8]],'#f0c18488',1.2);
    materialLine(c,[[n[0]-7,n[1]-13],[n[0]-14,n[1]-2],[n[0]-11,n[1]+7]],'#8fb1b488',.9);
    // 暗缝压在两条边缘光内侧：即使 renderer 的环形光偏亮，兜帽与肩甲轮廓也不会糊掉。
    materialLine(c,[[n[0]+10,n[1]-1],[n[0]+7,n[1]+8]],'#241a1999',1);
    materialLine(c,[[n[0]-6,n[1]-12],[n[0]+2,n[1]-10]],'#07182399',1.6);
    materialLine(c,[[b[0]+9,b[1]-4],[h[0]+10,h[1]+1]],'#e8b97b66',1.1);
    materialLine(c,[[b[0]+8,b[1]-5],[b[0]+9,b[1]+1]],'#e8b97b77',1);
    // Reflected light is local to the figure, never a screen wash.
    c.save();materialPath(c,torso);c.clip();const glow=c.createRadialGradient(f[0],f[1]-9,1,f[0],f[1]-9,45);
    glow.addColorStop(0,'#efbd7655');glow.addColorStop(1,'#e7bd7800');c.fillStyle=glow;c.fillRect(b[0]-15,b[1]-10,34,40);c.restore();
  }
  officer(c,t){
    const breath=Math.sin(t*1.6)*.7,plume=Math.sin(t*2.4)*1.6;
    // 披风：外层、内衬、随风摆动的褶与下摆。
    const cape=[[-22,-94],[-47,-82],[-62,-58],[-66,-29],[-49,-39],[-38,-38],[-24,-53]];
    const flap=Math.sin(t*3.4)*4;for(let i=1;i<5;i++){cape[i][0]-=flap;cape[i][1]+=Math.sin(t*2.2+i*.8)*1.3;}
    const cloth=c.createLinearGradient(-65,-77,-15,-40);cloth.addColorStop(0,'#321f2b');cloth.addColorStop(.6,'#81423e');cloth.addColorStop(1,'#b16a52');
    materialPoly(c,cape,cloth,'#b4876366');
    materialLine(c,cape.slice(1),'#3a1c2899',2.6);
    materialLine(c,cape.slice(2),'#d1a6794d',.9);
    for(let i=2;i<5;i++)materialLine(c,[[-22,-90],[-41,-65],cape[i]],i%2?'#d4a17855':'#2e233380',1);
    // 胸甲：蚀刻、中脊、颈甲、腰甲层与铆钉。
    const plate=[[-24,-31],[-21,-92+breath],[-12,-102+breath],[15,-99+breath],[23,-86+breath],[24,-31]];
    materialPoly(c,plate,materialMetal(c,-26,-90,52,70),'#a8bbb7',1);
    this.etch(c,plate,-25,-101,52,70,3);
    materialLine(c,[[0,-99+breath],[2,-84+breath],[1,-58],[-1,-33]],'#7d969366',1.2);
    materialPoly(c,[[-15,-101+breath],[-5,-107+breath],[8,-104+breath],[15,-98+breath],[3,-95+breath]],'#3d545c','#c3bf9b88',.8);
    for(let i=0;i<4;i++){c.fillStyle='#cbb184';c.beginPath();c.arc(-15+i*10,-99+breath,1,0,MATERIAL_TAU);c.fill();}
    materialLine(c,[[-22,-31],[-22,-88+breath]],'#0b2532aa',3);
    materialLine(c,[[22,-31],[22,-85+breath]],'#9aafa455',1.2);
    // 腿：护胫、膝甲、靴底与缝线。
    materialPoly(c,[[-28,0],[-25,-29],[-2,-34],[0,-1]],'#31434f','#8fa29e');
    materialPoly(c,[[4,-1],[3,-33],[24,-28],[29,0]],'#1e313e','#718c91');
    materialPoly(c,[[-18,-30],[-10,-34],[-3,-30],[-11,-25]],'#5d757b','#b9b99a99',.8);
    materialLine(c,[[18,-31],[24,-27],[26,-18]],'#0f2734',2);
    materialLine(c,[[-26,1.5],[-1,1.5]],'#071720',3);materialLine(c,[[4,1.5],[27,1.5]],'#071720',3);
    materialLine(c,[[-22,-22],[-9,-20]],'#a8b09a66',.8);materialLine(c,[[6,-23],[20,-21]],'#a8b09a66',.8);
    for(let i=0;i<4;i++){
      const yy=-54+i*7;
      materialLine(c,[[-19,yy+breath*.2],[-1,yy+3+breath*.2],[20,yy+breath*.2]],'#142a37',2);
      materialLine(c,[[-17,yy+1+breath*.2],[0,yy+4+breath*.2],[18,yy+1+breath*.2]],'#acb39b66',.6);
    }
    // 斜挂饰带 + 腰扣
    materialPoly(c,[[13,-95],[24,-85],[10,-42],[-1,-45]],'#904c46','#d09a71',.8);
    materialLine(c,[[16,-91],[3,-47]],'#e7c38b66',1);
    materialLine(c,[[-20,-44],[20,-44]],'#172f3b',3);materialPoly(c,[[-4,-46],[3,-46],[3,-41],[-4,-41]],'#6d6047','#e2c18b',.7);
    // 肩甲（双层）+ 铆钉
    for(const s of [-1,1]){
      const shoulder=[[s*4,-95+breath*.5],[s*19,-109+breath*.5],[s*36,-99+breath*.5],[s*32,-83+breath*.5],[s*18,-87+breath*.5]];
      materialPoly(c,shoulder,materialMetal(c,s<0?-36:4,-108,32,22),'#c1b995',1);
      materialLine(c,[[s*11,-96+breath*.5],[s*22,-101+breath*.5],[s*32,-95+breath*.5]],'#0e2734',1.4);
      materialLine(c,[[s*8,-94+breath*.5],[s*17,-96+breath*.5],[s*27,-92+breath*.5]],'#d3c79e77',.8);
      for(let j=0;j<3;j++){c.fillStyle='#c7ae7b';c.beginPath();c.arc(s*(14+j*7),-94+j,1.1,0,MATERIAL_TAU);c.fill();}
    }
    // 头盔：面甲、颊甲、盔脊、羽饰随风。
    const helm=[[-13,-99+breath],[-15,-124+breath],[-6,-136+breath],[0,-144+breath],[12,-129+breath],[14,-103+breath],[4,-96+breath]];
    materialPoly(c,helm,materialMetal(c,-16,-139,31,42),'#c6c9ac',1);
    materialPoly(c,[[0,-141+breath],[5,-131+breath],[3,-106+breath],[-2,-101+breath],[-3,-129+breath]],'#a0afa2');
    materialLine(c,[[-10,-118+breath],[-2,-120+breath],[10,-118+breath]],'#071b28',5);
    materialLine(c,[[-9,-118+breath],[-3,-117+breath]],'#f0cd8d',1.8);materialLine(c,[[4,-117+breath],[10,-118+breath]],'#f0cd8d',1.8);
    materialLine(c,[[-8,-107+breath],[-3,-103+breath]],'#b3bfab',.8);
    materialLine(c,[[9,-101+breath],[12,-94+breath]],'#0d2531',2);
    materialPoly(c,[[-3,-141+breath],[0,-153+breath],[5,-143+breath],[5,-138+breath]],'#806f55','#c8b689',.7);
    materialLine(c,[[0,-153+breath],[plume-1,-158+breath],[plume*1.5,-151+breath]],'#b76356',1.6);
    materialLine(c,[[-15,-98+breath],[0,-96+breath],[15,-100+breath]],'#9fb0a488',.9);
  }
  colossus(c,defeated=false){
    // Exact bounds of the existing three-seal mechanism: the heavy silhouette is
    // faceted into carved stone, bronze sockets and jointed greaves.
    const chest=[[-106,438],[-92,292],[0,258],[92,292],[106,438]];
    materialPoly(c,chest,materialMetal(c,-106,270,212,170,'#1c3440','#899e9c'),'#c3c6a9',1.4);
    this.etch(c,chest,-106,272,212,163,8,'#e0dbc044','#0b233280');
    for(const s of [-1,1]){
      materialPoly(c,[[s*8,277],[s*79,303],[s*92,326],[s*60,316],[s*12,301]],'#b0b5a0','#4b686d');
      materialPoly(c,[[s*11,312],[s*87,336],[s*87,419],[s*15,431]],'#263f4b','#6e898b');
      for(let i=0;i<5;i++)materialLine(c,[[s*19,326+i*18],[s*77,341+i*15]],'#a5b7ad44',1);
      const leg=[[s*31,606],[s*28,440],[s*77,440],[s*97,606]];
      materialPoly(c,leg,materialMetal(c,s<0?-98:28,444,70,160,'#253e49','#839b9a'),'#a3b3a9',1.2);
      this.etch(c,leg,s<0?-98:28,450,70,150,s<0?2:5);
      materialPoly(c,[[s*35,462],[s*74,463],[s*79,483],[s*56,499],[s*35,481]],'#526c74','#cabd96');
      materialLine(c,[[s*44,509],[s*49,575],[s*81,588]],'#18333f',3);
      materialLine(c,[[s*45,510],[s*51,575],[s*82,585]],'#b3bba680',1);
      materialPoly(c,[[s*34,587],[s*89,581],[s*98,606],[s*31,606]],'#203a47','#99ada7',1.2);
      // Chipped angular shoulder plates, inset with a repeated funerary arch.
      const shoulder=[[s*65,297],[s*90,282],[s*117,304],[s*123,337],[s*103,345],[s*87,314]];
      materialPoly(c,shoulder,materialMetal(c,s<0?-123:65,282,58,63),'#b8b79b',1.1);
      materialLine(c,[[s*82,303],[s*97,295],[s*111,313],[s*113,329]],'#142f3d',2);
    }
    const face=[[-43,284],[-38,218],[0,197],[39,218],[43,284]];
    materialPoly(c,face,materialMetal(c,-43,205,86,76),'#b8c4b3',1.2);
    this.etch(c,face,-41,205,83,78,4);
    materialPoly(c,[[-24,217],[0,204],[25,218],[14,229],[-13,228]],'#a5b1a5','#d4cfac',.8);
    materialLine(c,[[-31,244],[-13,249],[0,247],[13,249],[31,244]],'#092331',8);
    materialLine(c,[[-25,248],[25,248]],defeated?'#53665e':'#ebbb7e',3);
    materialLine(c,[[0,251],[0,276],[-13,283]],'#112d3d',3);
    materialLine(c,[[2,252],[3,273],[13,278]],'#bac3a17a',1);
    for(let i=0;i<3;i++){
      const x=-52+i*52;c.strokeStyle='#162e3b';c.lineWidth=7;c.beginPath();c.ellipse(x,360,20,31,0,0,MATERIAL_TAU);c.stroke();
      c.strokeStyle='#d1b17a77';c.lineWidth=1;c.beginPath();c.ellipse(x,360,19,30,0,0,MATERIAL_TAU);c.stroke();
      for(let j=0;j<4;j++){const a=j*MATERIAL_TAU/4;c.fillStyle='#a7ac92';c.fillRect(x+Math.cos(a)*24-1,360+Math.sin(a)*34-1,2,2);}
    }
    // 风化：裂缝、青铜镶边与关节铆钉，全部落在既有石像轮廓以内。
    for(const s of [-1,1]){
      materialLine(c,[[s*86,300],[s*80,332],[s*90,371],[s*78,404]],'#0b2230aa',1.6);
      materialLine(c,[[s*52,300],[s*44,340],[s*58,352]],'#0a213088',1.2);
      materialLine(c,[[s*35,450],[s*44,486],[s*38,520]],'#0a223088',1.4);
      materialLine(c,[[s*62,560],[s*55,584],[s*72,598]],'#0a2230aa',1.4);
      materialPoly(c,[[s*96,438],[s*106,438],[s*104,449],[s*96,446]],'#29424c','#aeb69a88',.8);
      materialLine(c,[[s*88,442],[s*100,436]],'#c8b17c66',.9);
      for(const y of [315,330]){c.fillStyle='#b8834c';c.beginPath();c.arc(s*100,y,1.7,0,MATERIAL_TAU);c.fill();}
      materialLine(c,[[s*82,303],[s*97,295]],'#d6cfa766',.8);
    }
    materialLine(c,[[-94,316],[-72,298],[0,272],[72,298],[94,316]],'#c2a26955',1);
    // 面部：眉脊阴影、颊部裂纹与下颌板。
    materialLine(c,[[-28,236],[-14,241],[0,239],[14,241],[28,236]],'#061c29aa',2.2);
    materialLine(c,[[-14,255],[-9,269],[-15,277]],'#0a223088',1.1);
    materialLine(c,[[16,252],[20,268]],'#0a223088',1);
    materialPoly(c,[[-14,278],[14,278],[10,288],[0,292],[-10,288]],'#8d9c92','#cbc39f77',.8);
    // 三封印：内环刻线、辐条与外缘结扣。
    for(let i=0;i<3;i++){
      const x=-52+i*52;
      materialLine(c,[[x-17,360],[x-6,346],[x+9,351],[x+17,363]],'#b9b29477',.8);
      for(let j=0;j<4;j++){const a=j*MATERIAL_TAU/4+Math.PI/4;materialLine(c,[[x+Math.cos(a)*11,360+Math.sin(a)*17],[x+Math.cos(a)*17,360+Math.sin(a)*27]],'#162f3c99',1.2);}
      c.fillStyle=defeated?'#5a6a63':'#e6bd82';c.beginPath();c.arc(x,360,2.4,0,MATERIAL_TAU);c.fill();
    }
    if(defeated){
      materialLine(c,[[-43,284],[-20,248],[0,222],[16,246],[34,282]],'#071c28bb',2);
      materialLine(c,[[-30,286],[-9,258],[6,238]],'#071c28aa',1.4);
    }
  }
  king(c,t,final=false){
    const breath=Math.sin(t*1.3)*1.1,top=final?-76:-84,hem=95;
    const robe=[[-48,hem],[-35,-27],[-17,top],[0,top-16],[17,top],[35,-27],[51,hem]];
    const velvet=c.createLinearGradient(-45,0,49,0);velvet.addColorStop(0,'#171f2c');velvet.addColorStop(.33,'#493643');velvet.addColorStop(.58,'#775249');velvet.addColorStop(.72,'#3c303f');velvet.addColorStop(1,'#182b36');
    materialPoly(c,robe,velvet,'#c9a779',1.1);
    c.save();materialPath(c,robe);c.clip();
    for(let i=-3;i<=3;i++){
      const x=i*11;materialLine(c,[[x*.35,top+12],[x*.55,-10],[x,hem+3]],i%2?'#071a2a99':'#c094704d',i%2?4:1);
    }
    for(let j=0;j<2;j++){
      const yy=hem-13+j*5;materialLine(c,[[-47,yy],[0,yy-5],[48,yy]],'#d1b38399',.8);
    }
    for(let i=-3;i<=3;i++)materialPoly(c,[[i*12,74],[i*12+3,79],[i*12,84],[i*12-3,79]],null,'#c8a16b99',.7);
    // 下摆衬里与缝线：长袍不是一块平布。
    materialLine(c,[[-47,hem-2],[0,hem-7],[50,hem-1]],'#3a2430',4);
    materialLine(c,[[-46,hem-4],[0,hem-9],[49,hem-3]],'#e0bb8a55',1);
    for(let i=-3;i<=3;i++)materialLine(c,[[i*12,90],[i*12-1,hem+2]],'#0b1f2c88',1);
    c.restore();
    // 腰带、扣与垂穗。
    materialLine(c,[[-34,-20],[0,-15],[37,-20]],'#162834',5);
    materialLine(c,[[-33,-22],[0,-17],[36,-22]],'#c8a274',1.6);
    materialPoly(c,[[-4,-22],[3,-22],[3,-16],[-4,-16]],'#6d5f48','#f0d29b',.8);
    for(let i=-2;i<=2;i++)materialLine(c,[[i*9,-14],[i*9-1,-4]],'#8d7954aa',1);
    const cuirass=[[-28,-24],[-23,top-2+breath*.4],[0,top+4+breath*.4],[23,top-2+breath*.4],[29,-24],[0,-10]];
    materialPoly(c,cuirass,materialMetal(c,-29,top,58,69,'#253642','#98978a'),'#dcc39b',1);
    this.etch(c,cuirass,-28,top,56,68,6);
    materialLine(c,[[0,top+6+breath*.4],[1,-12],[-1,-23]],'#7f949177',1.2);
    materialLine(c,[[-26,-22],[-23,top-2+breath*.4]],'#0a1c28aa',2.6);
    for(let i=0;i<5;i++){const yy=top+17+i*9+breath*.3;materialLine(c,[[-20,yy],[0,yy+6],[21,yy]],'#152a35',2);materialLine(c,[[-18,yy-1],[0,yy+4],[18,yy-1]],'#c9b99a99',.8);}
    for(let i=0;i<4;i++){c.fillStyle='#d3b982';c.beginPath();c.arc(-22+i*15,top+10+breath*.4,1.1,0,MATERIAL_TAU);c.fill();}
    // 披肩（毛领）：压住胸甲上缘，随呼吸起伏。
    const mantle=[[-30,top+3+breath*.3],[-14,top-8+breath*.3],[-2,top-4+breath*.3],[10,top-8+breath*.3],[27,top+2+breath*.3],[30,top+17+breath*.3],[0,top+23+breath*.3],[-30,top+17+breath*.3]];
    materialPoly(c,mantle,'#2b2530','#8f7f6966',.8);
    for(let i=-2;i<=2;i++)materialLine(c,[[i*10,top+3+breath*.3],[i*12,top+19+breath*.3]],'#5b4a4d99',1);
    for(const s of [-1,1]){
      const pauldron=[[s*15,top+5+breath*.3],[s*27,top-5+breath*.3],[s*43,top+9+breath*.3],[s*39,top+24+breath*.3],[s*26,top+19+breath*.3]];
      materialPoly(c,pauldron,materialMetal(c,s<0?-43:15,top-5,28,30),'#d4ba89',1);
      materialLine(c,[[s*20,top+7+breath*.3],[s*28,top+3+breath*.3],[s*37,top+11+breath*.3]],'#253b45',1.5);
      materialLine(c,[[s*18,top+13+breath*.3],[s*27,top+10+breath*.3],[s*36,top+16+breath*.3]],'#e2d3a888',.8);
      c.fillStyle='#e0c58c';c.beginPath();c.arc(s*33,top+17+breath*.3,1.2,0,MATERIAL_TAU);c.fill();
    }
    const neck=(final?-77:-79)+breath,eyes=(final?-102:-101)+breath;
    const face=[[-17,neck],[-16,eyes-18],[0,eyes-24],[17,eyes-18],[18,neck],[0,neck+9]];
    materialPoly(c,face,materialMetal(c,-18,eyes-24,37,53,'#0a1b28','#556c73'),'#bfb394',.9);
    materialLine(c,[[-16,eyes-16],[-4,eyes-19]],'#6d7f8099',1);
    materialLine(c,[[-12,eyes],[-4,eyes+2]],'#f7d99e',1.8);materialLine(c,[[4,eyes+2],[12,eyes]],'#f7d99e',1.8);
    materialLine(c,[[0,eyes-13],[0,eyes+13],[-5,eyes+18]],'#e6c69388',.9);
    materialLine(c,[[-13,neck-4],[-6,neck-2]],'#3a4d5499',1.2);
    materialLine(c,[[-5,neck+3],[5,neck+3]],'#091d2988',1.4);
    const crownBase=(final?-120:-98)+breath,crownTop=(final?-174:-146)+breath;
    const crown=[[-26,crownBase],[-32,crownTop+18],[-13,crownTop+35],[0,crownTop],[13,crownTop+35],[34,crownTop+17],[27,crownBase]];
    materialPoly(c,crown,materialMetal(c,-31,crownTop,65,60,'#4c433c','#e0c58f'),'#f3d69e',1.1);
    this.etch(c,crown,-31,crownTop,65,60,10,'#fff0c855','#1e2b3266');
    materialLine(c,[[-25,crownBase-4],[0,crownBase-8],[26,crownBase-4]],'#362f30',3);
    materialLine(c,[[-24,crownBase-3],[0,crownBase-7],[25,crownBase-3]],'#f2d7a7',.9);
    materialPoly(c,[[0,crownBase-24],[5,crownBase-17],[0,crownBase-10],[-5,crownBase-17]],'#7d4d40','#f0cd8e',.8);
    for(const s of [-1,1]){
      materialPoly(c,[[s*16,crownBase-7],[s*19,crownBase-13],[s*22,crownBase-7]],'#8a6a44','#f7dc9f88',.7);
      c.fillStyle=s<0?'#c9e0d4':'#f0cf8f';c.beginPath();c.arc(s*20,crownBase-9,1.3,0,MATERIAL_TAU);c.fill();
    }
    materialLine(c,[[-30,crownBase-2],[-16,crownBase-13],[0,crownBase-16],[16,crownBase-13],[31,crownBase-2]],'#f6e1b366',1);
    if(!final){
      for(const s of [-1,1]){
        const rib=[[s*56,62],[s*98,48],[s*109,-62],[s*78,-130],[s*87,-38],[s*70,28]];
        this.etch(c,rib,s<0?-109:55,-130,55,195,s<0?1:9,'#d2b17b55','#061e2b77');
        materialLine(c,[[s*61,51],[s*90,-19],[s*80,-93]],'#ceb48699',1);
        materialLine(c,[[s*65,58],[s*92,-14],[s*83,-88]],'#e7d2a766',.8);
        for(let j=0;j<4;j++)materialLine(c,[[s*(77+j*4),-64+j*29],[s*(91+j*3),-57+j*29]],'#c5b69377',1);
        for(let j=0;j<3;j++){const yy=-40+j*34;materialPoly(c,[[s*(79+j*2),yy],[s*(85+j*2),yy-4],[s*(90+j),yy],[s*(84+j),yy+3]],null,'#dbc59655',.7);}
      }
    }
    // 冷侧轮廓光，把王座上的剪影从背景里拉出来。
    materialLine(c,[[-32,crownTop+18],[-13,crownTop+35]],'#d6c9a688',1);
    materialLine(c,[[-23,top-2+breath*.4],[-28,-24]],'#a8c0bc44',1);
  }
  runeRim(c,x,y,rx,ry,color='#c2dfd288'){
    // The rim decorates an existing shield, with no translucent mass added to
    // the arena or the safe lanes. Glyphs stay still for reliable readability.
    c.save();
    for(let i=0;i<12;i++){
      const a=i*MATERIAL_TAU/12,px=x+Math.cos(a)*rx,py=y+Math.sin(a)*ry;
      if(i%3===0)materialPoly(c,[[px,py-3],[px+2,py],[px,py+3],[px-2,py]],null,color,.8);
      else materialLine(c,[[x+Math.cos(a)*(rx-2),y+Math.sin(a)*(ry-3)],[x+Math.cos(a)*(rx+2),y+Math.sin(a)*(ry+3)]],color,.8);
    }c.restore();
  }
  npc(c,kind,breath=0){
    const palette={healer:['#718078','#334f57'],bell:['#687985','#2e4658'],ferry:['#8b7b5f','#3e4e4e'],elder:['#9a9b87','#4e6261'],child:['#a18b68','#566366'],father:['#7b7c6c','#3a5157']};
    const [light,dark]=palette[kind]||palette.healer;
    const sway=Math.sin(breath)*.8,sway2=Math.cos(breath*.7)*.6;
    // 腿与靴底
    materialLine(c,[[-7,-18],[-12,-2]],'#152b35',9);materialLine(c,[[7,-18],[13,-2]],'#152b35',9);
    materialLine(c,[[-15,0],[-8,0]],'#0a1c26',2.4);materialLine(c,[[10,0],[17,0]],'#0a1c26',2.4);
    materialLine(c,[[-15,-1],[-8,-1]],'#92a09566',.8);materialLine(c,[[10,-1],[17,-1]],'#92a09566',.8);
    // 外袍：渐变、内衬、褶与下摆缝线
    const cloth=c.createLinearGradient(-20,-40,23,-35);cloth.addColorStop(0,dark);cloth.addColorStop(.4,light);cloth.addColorStop(.65,dark);cloth.addColorStop(1,light);
    const robe=[[-20,-7],[-15,-61+breath],[-5,-66+breath],[12,-65+breath],[21,-7]];
    materialPoly(c,robe,cloth,'#abb8a47d',.75);
    this.etch(c,robe,-20,-63,42,57,7,'#d0cbb742','#102c3866');
    for(let i=0;i<4;i++){const xx=-12+i*9;materialLine(c,[[xx*.5,-54+breath],[xx*.8,-29],[xx,-9]],i%2?'#0d293777':'#c5c5aa66',i%2?1.6:.65);}
    materialLine(c,[[-19,-10],[0,-14],[20,-10]],'#102b38aa',3);
    materialLine(c,[[-18,-12],[0,-16],[19,-12]],'#d5c69b55',.8);
    materialLine(c,[[-15,-59+breath],[-6,-66+breath],[11,-64+breath],[18,-49+breath]],'#e1d3ab44',.9);
    // 肩布与领口
    materialPoly(c,[[-15,-59+breath],[-5,-65+breath],[12,-64+breath],[17,-49+breath],[3,-51+breath]],light,'#b3b8a26b',.7);
    materialLine(c,[[-9,-55+breath],[4,-48+breath],[13,-54+breath]],'#223d48',1.2);
    materialLine(c,[[-7,-57+breath],[-2,-63+breath],[8,-62+breath]],'#e6dbb888',.8);
    // 手臂：袖口、手，随呼吸轻微摆动
    materialLine(c,[[-11,-55],[-22-sway,-35]],dark,8);materialLine(c,[[11,-54],[24+sway,-36]],light,8);
    materialLine(c,[[-13,-54],[-22-sway,-35]],'#bec1a66b',.8);materialLine(c,[[13,-52],[23+sway,-36]],'#142f3c88',1.3);
    materialLine(c,[[-24-sway,-36],[-23-sway,-33]],'#0d2632',2);materialLine(c,[[22+sway,-37],[23+sway,-34]],'#d8c69a77',1.4);
    c.fillStyle='#a99b7c';c.beginPath();c.arc(-22-sway,-34,2,0,MATERIAL_TAU);c.fill();
    c.fillStyle='#b9a985';c.beginPath();c.arc(24+sway,-35,2,0,MATERIAL_TAU);c.fill();
    // 腰带、药囊/绳结、扣
    materialLine(c,[[-14,-25],[15,-26]],'#263b43',3);materialLine(c,[[-13,-26],[15,-27]],'#c0b18b99',.9);
    materialPoly(c,[[0,-29],[4,-29],[4,-24],[0,-24]],'#827756','#d0c498',.6);
    materialPoly(c,[[-18,-26-sway2],[-12,-27-sway2],[-9,-18],[-15,-17]],'#5c5a45','#b7ad8666',.7);
    c.fillStyle='#c9b989';c.beginPath();c.arc(-13,-22-sway2,1.1,0,MATERIAL_TAU);c.fill();
    // 头巾/兜帽：内衬阴影、面部、眼神微光
    const hood=[[-13,-61],[-14,-77+breath],[-3,-88+breath],[8,-84+breath],[14,-76+breath],[11,-60]];
    materialPoly(c,hood,materialMetal(c,-14,-85,29,26,dark,light),'#a8b69c99',.75);
    materialPoly(c,[[-9,-74+breath],[-2,-80+breath],[6,-77+breath],[8,-72+breath],[-2,-70+breath]],'#0d232f99');
    materialLine(c,[[-11,-75+breath],[-3,-84+breath],[8,-80+breath]],'#d2c8a566',.65);
    materialPoly(c,[[-6,-74+breath],[9,-73+breath],[8,-63+breath],[-4,-64+breath]],'#9f9b83','#142e3b',.75);
    materialLine(c,[[-4,-72+breath],[7,-72+breath]],'#263d45',1.7);
    c.fillStyle='#ecdfb4';c.fillRect(2,-73+breath,1.3,1.2);
    materialLine(c,[[7,-68+breath],[4,-65+breath]],'#d2bd9688',.8);
    c.fillStyle='#c9b989';c.beginPath();c.arc(4,-53+breath,1.7,0,MATERIAL_TAU);c.fill();
    // 背侧暗面与靠火光一侧的暖线
    materialLine(c,[[-19,-10],[-17,-40+breath],[-12,-58+breath]],'#0c253077',2.2);
    materialLine(c,[[17,-49+breath],[20,-25]],'#e0bd8a44',.9);
    // 身份细节（固定几何量，落在既有轮廓内）
    if(kind==='healer'){materialLine(c,[[13,-45],[19,-49],[22,-44]],'#8fa07b',1.1);materialLine(c,[[17,-48],[21,-46]],'#c2c9a0',.7);}
    if(kind==='bell'){materialLine(c,[[-15,-43],[-20,-49],[-18,-54]],'#a89a6f',1.1);}
    if(kind==='ferry'){materialLine(c,[[-13,-28],[-19,-22],[-21,-15]],'#a89e7c',1.4);}
    if(kind==='elder'){materialPoly(c,[[-16,-56],[-21,-49],[-18,-38],[-14,-40]],'#6f7566','#b7bda088',.7);}
    if(kind==='father'){materialPoly(c,[[-11,-33],[11,-34],[14,-18],[-13,-17]],'#4b5c5d','#aab29a55',.7);}
    if(kind==='child'){materialLine(c,[[-9,-56],[8,-56]],'#d8cfae88',.9);}
  }
  // 弥娅：与 renderer.mia 同签名（含 translate），供 renderer 接线后替换原简化画法。
  mia(c,x,y,t){
    const breath=Math.sin(t*1.2)*.6,sway=Math.sin(t*1.6)*.8;
    c.save();c.translate(x,y);c.lineCap='round';c.lineJoin='round';
    const cloth=c.createLinearGradient(-22,-70,23,-20);
    cloth.addColorStop(0,'#33504f');cloth.addColorStop(.45,'#6c8477');cloth.addColorStop(.7,'#41605c');cloth.addColorStop(1,'#2c4748');
    const robe=[[-22,0],[-19,-69+breath],[-4,-84+breath],[12,-76+breath],[19,-69+breath],[23,0]];
    materialPoly(c,robe,cloth,'#94a18b',1);
    materialLine(c,[[-17,-2],[-13,-40+breath],[-6,-66+breath]],'#1b373d88',2);
    materialLine(c,[[4,-70+breath],[7,-36],[9,-2]],'#c4c9a766',.9);
    materialLine(c,[[-20,-4],[0,-9],[21,-4]],'#203a4188',3);
    materialLine(c,[[-19,-6],[0,-11],[20,-6]],'#d6c69b55',.8);
    materialLine(c,[[-19,-40],[20,-41]],'#22383f',3);
    materialLine(c,[[-18,-41],[20,-42]],'#cfbf98aa',1);
    materialPoly(c,[[-21,-41],[-8,-43],[-6,-20],[-19,-18]],'#5a4c46','#a99a7d66',.7);
    materialLine(c,[[-18,-37],[-9,-38]],'#c0b08a66',.8);
    c.fillStyle='#c79a58';c.beginPath();c.arc(12,-38,2.6,0,MATERIAL_TAU);c.fill();
    c.fillStyle='#f0d197';c.fillRect(11,-39,1.2,1.2);
    materialPoly(c,[[-18,-66+breath],[0,-80+breath],[16,-69+breath],[10,-57+breath],[-8,-60+breath]],'#435f5c','#a9b39a55',.8);
    materialLine(c,[[-16,-64+breath],[-4,-72+breath],[10,-66+breath]],'#c9c7a477',.8);
    materialLine(c,[[-21,-6],[-18,-38],[-14,-60+breath]],'#0f2a3399',2.4);
    // 手杖：木杆、金属箍、缠绳与握持的手。
    materialLine(c,[[14,-61],[31-sway*.4,-43],[39,-48],[45,-104]],'#b8aa80',3);
    materialLine(c,[[15,-60],[32,-44],[40,-49],[46,-103]],'#e0d3ab88',1);
    materialLine(c,[[20,-53],[25,-56]],'#9c8d6833',1.2);
    materialLine(c,[[33,-98],[46,-96]],'#8a9a8a99',2);
    materialLine(c,[[34,-74],[45,-72]],'#8fa19977',1.4);
    c.fillStyle='#b9ab8c';c.beginPath();c.arc(36,-49,3.2,0,MATERIAL_TAU);c.fill();
    // 头与蒙眼布：暗发、浅肤、布带，最后补一圈冷侧轮廓光。
    c.fillStyle='#2b3f42';c.beginPath();c.arc(0,-93+breath,11.5,0,MATERIAL_TAU);c.fill();
    c.fillStyle='#b9ab8c';c.beginPath();c.arc(0,-93+breath,10,0,MATERIAL_TAU);c.fill();
    materialLine(c,[[-11,-95+breath],[11,-95+breath]],'#e4d7b0',5);
    materialLine(c,[[-10,-93+breath],[10,-93+breath]],'#f2e7c4',1);
    c.fillStyle='#3b4b4c';c.fillRect(-10,-99+breath,1.6,2);
    materialLine(c,[[-2,-99+breath],[2,-101+breath],[5,-98+breath]],'#c8bd9a88',.8);
    materialLine(c,[[-4,-88+breath],[0,-86+breath],[4,-88+breath]],'#8a7a68aa',.9);
    materialLine(c,[[12,-86+breath],[18,-80+breath]],'#b9ab8c',2);
    materialLine(c,[[-22,-2],[-19,-69+breath],[-4,-84+breath]],'#a9c2b855',1);
    c.restore();
  }
  shelter(c,x,y,refuge=false){
    c.save();c.translate(x,y);
    const l=refuge?-170:-155,r=refuge?200:210,eave=refuge?-168:-160,ridge=refuge?-236:-225;
    const wall=[[l,0],[l,eave],[0,ridge],[r,eave],[r,0]],stone=c.createLinearGradient(l,-100,r,-65);
    stone.addColorStop(0,'#253d49');stone.addColorStop(.42,'#5a6c6b');stone.addColorStop(.6,'#3b535c');stone.addColorStop(1,'#223d48');
    materialPoly(c,wall,stone,'#a0b19d99',1);
    materialPoly(c,[[r-25,eave+2],[r,eave],[r,0],[r-25,0]],'#172e3c99');
    this.stone(c,[[l,0],[l,eave],[r,eave],[r,0]],l,eave,r-l,-eave,4);
    materialPoly(c,[[l-14,eave+4],[0,ridge-13],[r+15,eave+4],[r,eave+14],[0,ridge+2],[l,eave+15]],'#38464b','#b7b69b99',1);
    materialPoly(c,[[0,ridge-12],[r+15,eave+4],[r,eave+14],[0,ridge+2]],'#192f3d66');
    for(let j=1;j<7;j++){
      const q=j/7;materialLine(c,[[l*(1-q),eave+(ridge-eave)*q+3],[0,ridge+5],[r*(1-q),eave+(ridge-eave)*q+7]],'#a6b29a47',.8);
    }
    for(let i=0;i<9;i++){const xx=l+17+i*(r-l-30)/9;materialLine(c,[[xx,eave+17],[xx+3,eave+32]],'#172e3b99',2);}
    // Recessed wooden doorway: bevel, inset shadow, and uneven plank grain.
    materialPoly(c,[[-67,0],[-67,-132],[-52,-145],[36,-145],[42,-130],[42,0]],'#a2a78c66','#c0b28c66');
    materialPoly(c,[[-60,0],[-60,-126],[-49,-138],[27,-138],[34,-126],[34,0]],'#102b38','#708d8e77');
    for(let i=0;i<5;i++){const xx=-53+i*17;materialLine(c,[[xx,-128],[xx-1,-13]],'#8a967056',.9);materialLine(c,[[xx+6,-120],[xx+3,-74],[xx+7,-38]],'#6a807637',.8);}
    materialLine(c,[[-61,-126],[32,-126]],'#b9b29288',1.5);
    materialLine(c,[[-63,0],[-63,-130],[-53,-140],[34,-140]],'#d0c19a7d',.9);
    materialPoly(c,[[68,-137],[133,-137],[133,-77],[68,-77]],'#1a303b','#aaa98a',1);
    const light=c.createLinearGradient(71,-131,128,-82);light.addColorStop(0,'#d5bb8299');light.addColorStop(1,'#8c805a88');c.fillStyle=light;c.fillRect(73,-132,55,50);
    materialLine(c,[[100,-132],[100,-82]],'#293f48',3);materialLine(c,[[73,-108],[128,-108]],'#293f48',2);
    materialLine(c,[[69,-76],[137,-76]],'#b7b38c99',2);
    for(const xx of [l+13,r-37]){
      materialPoly(c,[[xx,0],[xx,eave+14],[xx+13,eave+17],[xx+13,0]],'#3c4a49','#b5b2927d');
      materialLine(c,[[xx+4,eave+26],[xx+4,-9]],'#c1c5a24d',.8);materialLine(c,[[xx+8,eave+40],[xx+7,-75],[xx+10,-35]],'#18344299',1);
    }
    // 门：门轴、横档、门环与门槛。
    materialLine(c,[[-62,-130],[-62,-6]],'#0b2431aa',2);
    materialLine(c,[[-60,-128],[-60,-8]],'#b99f7555',.8);
    for(const yy of [-108,-84,-60,-36])materialLine(c,[[-60,yy],[-47,yy+2]],'#0a223099',1.4);
    materialLine(c,[[-60,-8],[-47,-6]],'#1a303b',3);
    c.fillStyle='#c8b184';c.beginPath();c.arc(-51,-70,2.4,0,MATERIAL_TAU);c.fill();
    c.fillStyle='#e6c58a';c.beginPath();c.arc(-51,-70,1.1,0,MATERIAL_TAU);c.fill();
    materialLine(c,[[-60,-70],[-54,-70]],'#d3b681aa',2);
    // 窗：内框、暖边与窗台。
    materialLine(c,[[73,-120],[128,-120]],'#b08e5b55',1);
    materialLine(c,[[86,-132],[86,-82]],'#293f48',2.4);
    materialLine(c,[[114,-132],[114,-82]],'#293f48',2.4);
    materialLine(c,[[72,-79],[129,-79]],'#e0c78a66',1);
    const lamp=c.createRadialGradient(96,-104,2,96,-104,52);
    lamp.addColorStop(0,'#e8c28630');lamp.addColorStop(1,'#e8c28600');c.fillStyle=lamp;c.fillRect(44,-156,104,104);
    // 屋顶第二层瓦线与滴水，墙基阴影把避难所压在地上。
    for(let j=2;j<7;j++){const q=j/7;materialLine(c,[[l*(1-q)+12,eave+(ridge-eave)*q+9],[0,ridge+11],[r*(1-q)-12,eave+(ridge-eave)*q+13]],'#c2c19c33',.7);}
    materialLine(c,[[l-14,eave+6],[l+4,eave+10]],'#d0c99f66',1);materialLine(c,[[r,eave+10],[r+13,eave+6]],'#d0c99f66',1);
    materialLine(c,[[l+5,-3],[r-5,-3]],'#06182399',4);
    materialLine(c,[[l+7,-6],[r-7,-6]],'#9fb09a44',.8);
    materialLine(c,[[l,eave+26],[0,eave+(ridge-eave)*.1+20],[r,eave+26]],'#081d2a77',2);
    c.restore();
  }
  gateDetails(c,x,y,open=false){
    c.save();c.translate(x,y);
    for(const s of [-1,1]){
      const column=[[s*108,0],[s*108,-327],[s*132,-329],[s*132,0]];
      materialPoly(c,column,materialMetal(c,s<0?-132:108,-330,24,330,'#18313e','#849b98'),'#abb59c99',1);
      this.stone(c,column,s<0?-132:108,-325,24,323,s<0?2:5);
      materialLine(c,[[s*115,-12],[s*115,-318]],'#c7c8ac88',.9);
      materialPoly(c,[[s*100,-326],[s*100,-342],[s*141,-342],[s*141,-326]],'#647b7d','#c5bea09c');
      materialPoly(c,[[s*103,0],[s*103,-21],[s*140,-21],[s*145,0]],'#405e67','#acb99e99');
    }
    const curve=(t,outer=false)=>{const a=1-t;return [(outer?132:106)*(2*t-1),-330-(outer?260:220)*a*t];};
    for(let j=0;j<13;j++){
      const a=j/13,b=(j+1)/13;materialPoly(c,[curve(a),curve(b),curve(b,true),curve(a,true)],j%2?'#465f69':'#60777b','#b8bda288',.8);
    }
    materialPoly(c,[[-11,-386],[-15,-405],[15,-405],[11,-386]],'#a7b098','#d2c5a1');
    c.save();c.globalAlpha*=open?.26:1;
    for(const s of [-1,1]){
      materialPoly(c,[[s*6,-7],[s*6,-371],[s*35,-367],[s*100,-328],[s*100,-7]],'#203b47','#8eaaa28c');
      for(let j=0;j<3;j++){
        const yy=-63-j*81;materialPoly(c,[[s*20,yy],[s*20,yy-61],[s*85,yy-61],[s*85,yy]],'#2d4a54','#768e826b');
        materialLine(c,[[s*25,yy-4],[s*25,yy-55],[s*81,yy-55]],'#b7b99b66',.8);
        materialPoly(c,[[s*52,yy-46],[s*59,yy-31],[s*52,yy-16],[s*45,yy-31]],null,'#cab48a88',.8);
      }
      materialLine(c,[[s*10,-12],[s*10,-364]],'#c6ba9499',.9);
    }c.restore();
    c.restore();
  }
  road(c,left,right,y,worldStart,timber=false){
    // This pass is strictly below the floor. Gaps and obstacle clearance are never
    // repainted. All decorative motifs belong to a fixed world cell.
    const width=right-left;if(width<=0)return;const offset=left-worldStart;
    c.save();c.beginPath();c.rect(left,y+3,width,Math.max(0,810-y-3));c.clip();
    if(timber){
      for(const cell of materialCells(worldStart-42,worldStart+width+42,42)){
        const x=cell.x+offset;materialLine(c,[[x+5,y+6],[x+34,y+6]],'#dfcf9c66',.8);
        materialLine(c,[[x+7,y+14],[x+17,y+12],[x+34,y+14]],'#0e283599',.8);
        for(const xx of [x+7,x+33]){c.fillStyle='#b9b498';c.fillRect(xx,y+7,1.4,1.4);}
        if(cell.index%5===0){materialLine(c,[[x+8,y+29],[x+8,y+135]],'#b0b29544',1);materialLine(c,[[x+10,y+37],[x+11,y+91],[x+8,y+118]],'#0b2634aa',1.3);}
      }c.restore();return;
    }
    const lip=c.createLinearGradient(0,y+3,0,y+25);lip.addColorStop(0,'#9faeaa44');lip.addColorStop(.22,'#526d7580');lip.addColorStop(.45,'#071c29a0');lip.addColorStop(1,'#617b7c33');c.fillStyle=lip;c.fillRect(left,y+3,width,24);
    for(const cell of materialCells(worldStart-88,worldStart+width+88)){
      const x=cell.x+offset,n=cell.wear;
      materialLine(c,[[x+3,y+5],[x+4,y+17],[x+7,y+22]],'#0a202f',1.8);
      materialLine(c,[[x+8,y+6],[x+77,y+6]],'#d0d3b66b',.8);
      materialLine(c,[[x+12,y+18],[x+75,y+17]],'#d0d3b62b',.7);
      if(n>.62){materialPoly(c,[[x+35,y+3],[x+47,y+3],[x+43,y+9],[x+38,y+7]],'#132c39');}
      for(let row=0;row<2;row++){
        const xx=x+(row%2)*41,yy=y+30+row*38;
        materialPoly(c,[[xx+4,yy],[xx+78,yy-1],[xx+81,yy+27],[xx+3,yy+29]],null,'#9eb4aa1f',.8);
        materialLine(c,[[xx+4,yy+1],[xx+4,yy+27],[xx+79,yy+28]],'#081a2866',1.4);
        if(n>.34){materialLine(c,[[xx+25,yy+4],[xx+31,yy+12],[xx+27,yy+17],[xx+37,yy+26]],'#0b223088',.9);materialLine(c,[[xx+32,yy+12],[xx+42,yy+9]],'#b2bb9c3d',.6);}
        for(let j=0;j<3;j++){const q=this.etching[(cell.index%18+18+j*4)%18];materialLine(c,[[xx+8+q.x*59,yy+5+q.y*18],[xx+12+q.x*59,yy+4+q.y*18]],'#b6c8b733',.65);}
      }
      if(cell.index%4===0){
        materialLine(c,[[x+24,y+22],[x+24,y+68],[x+41,y+83],[x+58,y+68],[x+58,y+22]],'#b5b69238',1);
        materialPoly(c,[[x+41,y+34],[x+47,y+47],[x+41,y+60],[x+35,y+47]],null,'#c6b48750',.9);
      }
    }
    // Cut stone voussoirs follow the original cubic arch exactly. Their inner
    // edge stops at the dark opening, preserving the depth of the bridge.
    const archPoint=(x,q)=>{const a=1-q;return [x+155*(3*a*q*q+q*q*q),y+132-219*a*q];};
    for(const cell of materialCells(worldStart-280,worldStart+width+280,280)){
      const x=cell.x+offset,center=x+77.5;
      for(let j=0;j<9;j++){
        const a=archPoint(x,j/9),b=archPoint(x,(j+1)/9),outer=p=>[center+(p[0]-center)*1.13,y+132+(p[1]-y-132)*1.17];
        materialPoly(c,[a,b,outer(b),outer(a)],j%2?'#3d556050':'#74878028','#b6c2af38',.8);
      }
      materialLine(c,[[x-12,y+132],[x-12,y+195]],'#a3b59d2b',1.2);
      materialLine(c,[[x+167,y+132],[x+167,y+195]],'#a3b59d2b',1.2);
    }
    c.restore();
  }
  stone(c,outline,x,y,w,h,seed=0){
    this.etch(c,outline,x,y,w,h,seed%18,'#c1c5ac4d','#0a223177');
    c.save();materialPath(c,outline);c.clip();
    for(let i=1;i<Math.min(8,h/28);i++){
      const yy=y+i*28;materialLine(c,[[x+2,yy],[x+w-3,yy-2]],'#102b3d99',1.4);materialLine(c,[[x+3,yy+1],[x+w-4,yy-1]],'#c5c9ac40',.6);
      if(i%2===0)materialLine(c,[[x+w*.42,yy-27],[x+w*.42-2,yy]],'#142f3e99',1);
    }c.restore();
  }
}
