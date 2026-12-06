// Original generated environment paintings. The offline builder embeds these files.
export const EMBEDDED_ART = null;
export const SCENE_PLATES={
  ashCity:'prologue',sanctuary:'prologue',boneAbyss:'prologue',
  quarter:'district',bellTower:'district',ferry:'district',nameBridge:'district',
  supplyRoad:'district',coldArcade:'district',shelter:'district',
  windArchive:'covenant',tideHarbor:'covenant',harvestGranary:'covenant',sealGate:'covenant',
  fateArchive:'fate',warGate:'fate',namePyre:'fate',greyRefuge:'fate',
  refugeHall:'dawn',courtRoad:'dawn',throneCity:'dawn',dawnChest:'dawn',finalGate:'finale'
};
function sceneArtLine(c,points,color,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function sceneArtPoly(c,points,fill,edge){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke();}}
function sceneArtNoise(i){const q=Math.sin(i*79.17+17.3)*43758.5453;return q-Math.floor(q);}
// Location tints for the engraved sky bloom and the distant compress. The same
// painting family gets one warm/cool accent so acts stay distinguishable.
// 与 art-palette.js 的 ACT_ART 同源：天空、雾和剧情插画用的是同一套幕色。
const SCENE_TINTS={
  prologue:{glow:'#f7e7bd',haze:'#8fa19c'},
  district:{glow:'#ffd79a',haze:'#8d9a92'},
  covenant:{glow:'#f4f0d8',haze:'#b3bdb0'},
  fate:{glow:'#efe4c8',haze:'#8e91a6'},
  dawn:{glow:'#ffd59b',haze:'#a08070'},
  finale:{glow:'#fff6dc',haze:'#c2c6b4'},
};
const EDGE_FRAME_SCENES=new Set(['boneAbyss','ferry','nameBridge','windArchive','tideHarbor','fateArchive','warGate','greyRefuge','throneCity','dawnChest','finalGate']);

export const SCENE_LAYER_RATES=Object.freeze({painting:.016,relics:.15,landmarks:.12});
export function sceneRoutePan(distance,w,h,sourceW,sourceH,worldEnd=48000){
  const min=-512,max=Math.max(0,worldEnd)+1024,span=max-min;
  // Spend at most half the viewport on the entire route's horizontal travel.
  // Short acts use .016 directly; long acts slow slightly instead of zooming
  // into a tiny architectural detail. Mid-distance objects keep their full speed.
  const rate=Math.min(SCENE_LAYER_RATES.painting,w*.5/span),travel=span*rate;
  const width=Math.max(w+travel+4,(h+16)*sourceW/sourceH),height=width*sourceH/sourceW;
  const position=Math.max(min,Math.min(max,distance)),spare=width-w-travel;
  return {x:-spare*.5-(position-min)*rate,y:(h-height)*.22-6,width,height,rate,min,max};
}
export function sceneParallaxTiles(distance,rate,tileWidth,viewportWidth){
  const camera=distance*rate,tiles=[];
  for(let index=Math.floor(camera/tileWidth);index*tileWidth-camera<viewportWidth;index++)tiles.push({index,x:index*tileWidth-camera,width:tileWidth,mirror:Math.abs(index%2)===1});
  return tiles;
}
export class SceneArt {
  constructor(){
    this.enabled=true;this.images=new Map();this.pending=[];this.relicTiles=new Map();this.gradients=new WeakMap();
    if(typeof Image==='undefined')return;
    for(const id of new Set(Object.values(SCENE_PLATES))){
      const img=new Image();this.images.set(id,img);
      this.pending.push(new Promise(resolve=>{img.onload=()=>resolve(true);img.onerror=()=>resolve(false);}));
      img.src=EMBEDDED_ART?.[id]||new URL('../assets/art/v2/'+id+'.jpg',import.meta.url).href;
    }
  }
  ready(name){const img=this.images.get(SCENE_PLATES[name]);return this.enabled&&!!(img?.complete&&img.naturalWidth>0);}
  whenReady(){return Promise.all(this.pending);}
  // Cached gradients: coordinates depend only on (w, h, palette), so the
  // per-frame allocation disappears after the first frame of a size change.
  grad(c,key,x0,y0,x1,y1,stops){
    let map=this.gradients.get(c);
    if(!map){map=new Map();this.gradients.set(c,map);}
    const cached=map.get(key);if(cached)return cached;
    if(map.size>=24)map.clear();
    const gradient=c.createLinearGradient(x0,y0,x1,y1);
    for(const [offset,color] of stops)gradient.addColorStop(offset,color);
    map.set(key,gradient);return gradient;
  }
  // Soft sky bloom above the plate plus a cool band that compresses the far
  // architecture. Drawn under all gameplay geometry; breathing is frozen by
  // reduced motion, and no new gradient is built per frame.
  skyGlow(c,w,h,family,t,reducedMotion){
    const tint=SCENE_TINTS[family]||SCENE_TINTS.prologue,y1=Math.round(h*.52);
    const gradient=this.grad(c,'sky:'+family+':'+Math.round(h),0,0,0,y1,[[0,tint.glow+'00'],[.42,tint.glow+'1f'],[.72,tint.haze+'14'],[1,tint.haze+'00']]);
    c.save();
    c.globalAlpha=Math.max(0,Math.min(1,(c.globalAlpha||1)*(reducedMotion?1:.9+.1*Math.sin(t*.28))));
    c.fillStyle=gradient;c.fillRect(0,0,w,y1);c.restore();
  }
  // A thin damp/water skin above the real floor: broad low-alpha bands plus
  // broken crest lines. Never round glints, so nothing reads as a pickup.
  wetLayer(c,w,h,name,distance){
    const water=name==='ferry'||name==='nameBridge'||name==='tideHarbor';
    const stone=['quarter','bellTower','supplyRoad','coldArcade','shelter','refugeHall','courtRoad','throneCity','dawnChest','harvestGranary'].includes(name);
    if(!water&&!stone)return;
    const y0=Math.round(h*.55),y1=Math.round(h*.70);
    const color=water?'#dfeee8':(name==='refugeHall'||name==='dawnChest'||name==='throneCity'?'#e0bd86':'#a9b8ae');
    const skin=this.grad(c,'wet:'+color,0,y0,0,y1,[[0,color+'00'],[.45,color+(water?'1c':'12')],[1,color+'00']]);
    c.fillStyle=skin;c.fillRect(0,y0,w,y1-y0);
    // The band is tied to the mid-distance camera: it slides with travel and
    // holds perfectly still while the player stands.
    const spacing=water?210:260,camera=distance*(water?.09:.06),first=Math.floor(camera/spacing)-1;
    c.save();c.lineWidth=.8;
    for(let i=first;i<first+w/spacing+3;i++){
      const n=sceneArtNoise(i+401),x=i*spacing-camera,y=h*(.575+n*.085),len=spacing*(.28+n*.36);
      c.strokeStyle=color+(water?'2e':'1f');
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+len*.5,y+1.2,x+len,y-.8);c.stroke();
      if(water&&n>.52){const x2=x+len*.55;c.beginPath();c.moveTo(x2,y+5);c.lineTo(x2+len*.32,y+4.2);c.stroke();}
    }
    c.restore();
  }
  // Near ruined frames hug the left/right screen edges, above the play line and
  // drawn before entities, road and warnings. They add close depth without
  // touching the run lane or the usable safe bands.
  edgeFrame(c,w,h,name){
    if(!EDGE_FRAME_SCENES.has(name))return;
    c.save();c.fillStyle='#0a161c26';
    for(const side of [-1,1]){
      const edge=side<0?0:w,inner=side<0?w*.055:w*.945;
      c.beginPath();
      c.moveTo(edge,Math.round(h*.74));c.lineTo(edge,Math.round(h*.27));
      c.lineTo(edge+(inner-edge)*.30,Math.round(h*.33));
      c.lineTo(edge+(inner-edge)*.58,Math.round(h*.30));
      c.lineTo(edge+(inner-edge)*.84,Math.round(h*.40));
      c.lineTo(inner,Math.round(h*.55));c.lineTo(inner,Math.round(h*.74));
      c.closePath();c.fill();
    }
    c.restore();
  }
  draw(c,w,h,distance,name,t,{reducedMotion=false,mode='running',worldEnd=48000}={}){
    if(!this.ready(name))return false;
    const img=this.images.get(SCENE_PLATES[name]),bottom=h,family=SCENE_PLATES[name];
    c.save();c.beginPath();c.rect(0,0,w,bottom);c.clip();
    // The scenic camera is separate from collision and never suggests a platform.
    // Cover preserves the painting's proportions, including tall/narrow screens.
    // The whole canvas receives the same distant scene so road gaps and bridge
    // arches never reveal a rectangular crop or the previous procedural skyline.
    const sourceW=img.naturalWidth,sourceH=img.naturalHeight||sourceW*9/16;
    const frame=sceneRoutePan(distance,w,h,sourceW,sourceH,worldEnd);
    // One original painting, one non-repeating route pan. The top-biased vertical
    // framing preserves tower crowns and the horizon instead of centering a crop.
    c.drawImage(img,frame.x,frame.y,frame.width,frame.height);
    // A thin cool matte reduces the painting's contrast toward the etched actors.
    // This is a flat wash, never a blur/filter or a generated full-screen texture.
    c.fillStyle='#75878020';c.fillRect(0,0,w,bottom);
    // Per-act sky bloom and a cool far compress sit over the plate but under
    // every landmark, so they deepen the scene without touching gameplay colors.
    this.skyGlow(c,w,h,family,t,reducedMotion);
    const veil=this.grad(c,'veil',0,120,0,510,[[0,'#334c5220'],[.55,'#778d812c'],[1,'#263d4600']]);
    c.fillStyle=veil;c.fillRect(0,120,w,390);
    this.relicLayer(c,w,distance,family);
    this.placeDetails(c,w,distance,name,t,reducedMotion);
    const fog=this.grad(c,'fog:'+Math.round(h),0,360,0,bottom,[[0,'#11232b00'],[.45,'#11232b25'],[1,'#11232bd9']]);
    c.fillStyle=fog;c.fillRect(0,360,w,bottom-360);
    this.wetLayer(c,w,h,name,distance);
    this.edgeFrame(c,w,h,name);
    const grade=this.grad(c,'grade',0,0,0,145,[[0,'#08151b90'],[1,'#08151b00']]);
    c.fillStyle=grade;c.fillRect(0,0,w,145);
    if(mode==='menu'||mode==='intro'){
      const scrim=this.grad(c,'scrim:'+Math.round(w*.72),0,0,w*.72,0,[[0,'#08151bc7'],[.60,'#08151b75'],[1,'#08151b00']]);
      c.fillStyle=scrim;c.fillRect(0,0,w*.72,bottom);
    }
    // Sparse distant dust, fixed spatial seeds; reduced motion freezes it.
    c.fillStyle='#dfc790';
    for(let i=0;i<12;i++){const x=((i*173.7-distance*.013)%w+w)%w,y=155+(i*71.31)%250;c.globalAlpha=.12+(i%3)*.035;c.beginPath();c.arc(x,y+(reducedMotion?0:Math.sin(t*.3+i)*3),.7+(i%2)*.5,0,Math.PI*2);c.fill();}
    c.restore();return true;
  }
  placeDetails(c,w,distance,name,t,reducedMotion){
    // The painting supplies the shared divine architecture. These small middle
    // distance silhouettes supply the current location, below its focal skyline.
    // All motifs stop above y=548 (floor is around y=606) and are fogged by draw().
    if(!['windArchive','tideHarbor','harvestGranary','sealGate'].includes(name))return;
    c.save();c.lineCap='round';c.lineJoin='round';
    const camera=distance*SCENE_LAYER_RATES.landmarks,spacing=1380,first=Math.floor(camera/spacing)-1,last=Math.ceil((camera+w)/spacing)+1;
    if(name==='tideHarbor'){
      const water=this.grad(c,'tide-water',0,447,0,548,[[0,'#668a9500'],[.35,'#23495644'],[.7,'#23495633'],[1,'#1d3b4c00']]);
      sceneArtPoly(c,[[0,455],[w*.19,448],[w*.43,460],[w*.68,451],[w,458],[w,548],[0,548]],water);
      // Broken glints and curved ripples describe water, never a straight floor.
      for(let i=Math.floor(camera/118)-1;i<Math.ceil((camera+w)/118)+1;i++){
        const x=i*118-camera,n=sceneArtNoise(i+7),s=reducedMotion?0:Math.sin(t*.55+i)*3;
        for(let row=0;row<3;row++){
          const yy=465+row*23+n*9;c.beginPath();c.moveTo(x,yy);c.quadraticCurveTo(x+26,yy-2+s*.25,x+64+n*22,yy+1);c.strokeStyle=row===1?'#b1c8bd66':'#829f9c55';c.lineWidth=.8;c.stroke();
        }
      }
    }
    if(name==='harvestGranary'){
      const field=this.grad(c,'harvest-field',0,449,0,548,[[0,'#a58a4f00'],[.48,'#c5a56a3b'],[1,'#6c674233']]);
      sceneArtPoly(c,[[0,486],[w*.3,468],[w*.62,479],[w,463],[w,548],[0,548]],field);
      // Stems use stable world seeds; reduced motion retains a perfectly still crop.
      for(let i=Math.floor(camera/25)-1;i<Math.ceil((camera+w)/25)+1;i++){
        const n=sceneArtNoise(i+29),x=i*25-camera,base=516+n*17,height=21+n*24,sway=reducedMotion?0:Math.sin(t*.7+i*.51)*2;
        sceneArtLine(c,[[x,base],[x+sway*.4,base-height*.5],[x+sway,base-height]],'#c8b17a66',.8);
        for(let k=0;k<3;k++){
          const yy=base-height+3+k*4,stem=x+sway*(1-k*.12);
          sceneArtLine(c,[[stem-4,yy-3],[stem,yy+1],[stem+4,yy-4]],'#dcc08d88',1.3);
        }
      }
    }
    for(let cell=first;cell<=last;cell++){
      const x=cell*spacing-camera+300,n=sceneArtNoise(cell+12),sway=reducedMotion?0:Math.sin(t*.62+cell)*3;
      if(name==='windArchive'){
        // A wind-cut ridge and tall slotted stones are quite different from the
        // plate's level causeway. Flags move only at their free ends.
        sceneArtPoly(c,[[x-240,512],[x-80,445],[x+81,386],[x+187,406],[x+360,489],[x+460,525]],'#2039447d','#73939645');
        for(const [dx,base,height] of [[0,470,239],[155,474,174],[286,508,137]]){
          const px=x+dx;
          sceneArtPoly(c,[[px-14,base],[px-12,base-height+13],[px,base-height],[px+15,base-height+13],[px+18,base]],'#233e4bea','#a4b6a38c');
          sceneArtLine(c,[[px-7,base-15],[px-7,base-height+26]],'#9aaf9a66',1);
          for(let j=0;j<4;j++)sceneArtLine(c,[[px-6,base-48-j*31],[px+6,base-59-j*31]],'#93ac9c88',1);
          sceneArtLine(c,[[px+8,base-height+31],[px+8,base-height-28]],'#bdc4a9aa',1.5);
          sceneArtPoly(c,[[px+8,base-height-23],[px+64,base-height-15+sway],[px+79,base-height+8+sway],[px+39,base-height+3],[px+8,base-height+7]],'#6c9b9b8c','#c1cbb09c');
          sceneArtLine(c,[[px+21,base-height-18],[px+27,base-height+2]],'#e0d3a780',1);
        }
        c.strokeStyle='#a4c2b64d';c.lineWidth=.8;
        // Wind-shrine brazier: the one warm point of this domain, breathing in
        // place and kept well above the play line.
        const brazier=reducedMotion?1:.72+.28*Math.sin(t*1.35+cell);
        c.save();c.globalAlpha*=.32*brazier;
        c.fillStyle='#d7a96c';c.fillRect(x+338,503,8,6);
        c.globalAlpha*=.16;c.fillRect(x+331,494,22,18);c.restore();
        for(let k=0;k<3;k++){c.beginPath();c.moveTo(x-110,340+k*13);c.bezierCurveTo(x+20,316+k*13,x+88,356+k*13,x+197,332+k*13);c.stroke();}
      }else if(name==='tideHarbor'){
        const bx=x+430,base=476;
        // A moored boat sits in the water, behind the playable road. Rigging and
        // a reefed pale sail keep the harbor readable without a bright beacon.
        sceneArtPoly(c,[[bx-105,base-10],[bx+113,base-14],[bx+83,base+15],[bx-68,base+14]],'#213b46d9','#9aafa080');
        sceneArtLine(c,[[bx-1,base-11],[bx-1,base-214]],'#324c52',5);
        sceneArtLine(c,[[bx+1,base-12],[bx+1,base-212]],'#b5b99a88',1);
        sceneArtLine(c,[[bx-71,base-153],[bx+70,base-153]],'#5e7777',2);
        sceneArtLine(c,[[bx-1,base-201],[bx-85,base-4]],'#a0b5a15e',.8);sceneArtLine(c,[[bx-1,base-201],[bx+97,base-6]],'#a0b5a15e',.8);
        sceneArtPoly(c,[[bx-6,base-190],[bx-10,base-83],[bx-66,base-106],[bx-45,base-160]],'#b7bca26b','#c9c8a875');
        sceneArtLine(c,[[bx-10,base-177],[bx-25,base-114]],'#47677877',1);
        sceneArtPoly(c,[[bx+1,base-214],[bx+29+sway,base-205],[bx+4,base-199]],'#ad9d795e');
        // Stern lantern: a small warm point tying the boat to inhabited
        // windows; it never turns into a bright pickup-like glint.
        const lantern=reducedMotion?1:.68+.32*Math.sin(t*1.15+cell*.9);
        c.save();
        c.globalAlpha*=.52*lantern;c.fillStyle='#d8b579';c.fillRect(bx-14,base-188,5,8);
        c.globalAlpha*=.18*lantern;c.fillStyle='#e2c48c';c.fillRect(bx-20,base-194,17,20);c.restore();
        // Irregular shore rocks leave gaps through which the water is visible.
        for(let j=0;j<5;j++){const xx=x+310+j*32;sceneArtPoly(c,[[xx-16,514],[xx-10,492-sceneArtNoise(j+cell)*11],[xx+10,487],[xx+25,517]],'#29434fbd','#83998e35');}
      }else if(name==='harvestGranary'){
        const bx=x+100,base=487;
        sceneArtPoly(c,[[bx-93,base],[bx-93,base-103],[bx,base-164],[bx+99,base-105],[bx+99,base]],'#4e4b3dbd','#baa87c88');
        sceneArtPoly(c,[[bx-112,base-99],[bx,base-175],[bx+119,base-99],[bx+101,base-98],[bx,base-157],[bx-94,base-91]],'#2b3c43db','#bba87b75');
        for(let j=-3;j<=3;j++)sceneArtLine(c,[[bx+j*22,base-16],[bx+j*22,base-103+Math.abs(j)*7]],'#a69d775e',.8);
        sceneArtPoly(c,[[bx-30,base],[bx-30,base-76],[bx+31,base-76],[bx+31,base]],'#263d43e8','#b0a47877');
        sceneArtLine(c,[[bx,base-73],[bx,base-4]],'#b8a5796b',1);sceneArtLine(c,[[bx-24,base-61],[bx+24,base-16]],'#b8a5796b',1);
        c.fillStyle='#dbbc7f7d';c.fillRect(bx-10,base-127,20,15);
        // Granary lamp breathes with the harvest dust; reduced motion holds it
        // at a steady warm value instead of flickering.
        const windowLight=reducedMotion?1:.72+.28*Math.sin(t*1.2+cell*1.7);
        c.save();c.globalAlpha=Math.max(0,Math.min(1,(c.globalAlpha||1)*windowLight));
        c.fillStyle='#f0d49a55';c.fillRect(bx-5,base-123,11,7);c.restore();
        for(const dx of [-122,133]){
          const xx=bx+dx;sceneArtPoly(c,[[xx-15,base],[xx-16,base-58],[xx+17,base-61],[xx+19,base]],'#7c704e9e','#c5b17d66');
          for(let j=0;j<4;j++)sceneArtLine(c,[[xx-12,base-8-j*12],[xx+14,base-8-j*12]],'#c5b17d55',.8);
        }
      }else if(name==='sealGate'){
        const gx=x+180,base=520;
        for(const side of [-1,1]){
          sceneArtPoly(c,[[gx+side*121,base],[gx+side*112,base-224],[gx+side*88,base-278],[gx+side*77,base-226],[gx+side*79,base]],'#1c3542dc','#91a79a80');
          sceneArtLine(c,[[gx+side*98,base-14],[gx+side*95,base-221]],'#c0b59466',1.3);
          for(let j=0;j<5;j++)sceneArtLine(c,[[gx+side*86,base-45-j*33],[gx+side*107,base-49-j*33]],'#819b955e',1);
        }
        c.beginPath();c.arc(gx,base-206,83,Math.PI,0);c.strokeStyle='#223d49d9';c.lineWidth=17;c.stroke();
        c.beginPath();c.arc(gx,base-206,87,Math.PI,0);c.strokeStyle='#c0b59088';c.lineWidth=1.2;c.stroke();
        sceneArtLine(c,[[gx,base-272],[gx,base-17]],'#c7b78b70',1);
        for(let j=0;j<3;j++){
          const yy=base-192+j*54;
          c.beginPath();c.ellipse(gx,yy,31,21,0,0,Math.PI*2);c.strokeStyle='#122e3de0';c.lineWidth=8;c.stroke();
          c.beginPath();c.ellipse(gx,yy,31,21,0,0,Math.PI*2);c.strokeStyle='#cfba8d99';c.lineWidth=2;c.stroke();
          sceneArtPoly(c,[[gx,yy-10],[gx+6,yy],[gx,yy+10],[gx-6,yy]],'#809c8e80','#dac39799');
          sceneArtLine(c,[[gx-75,yy],[gx-36,yy],[gx-29,yy-7]],'#97b4a373',1);sceneArtLine(c,[[gx+75,yy],[gx+36,yy],[gx+29,yy+7]],'#97b4a373',1);
        }
        // The gate sigil keeps a slow cold pulse; it is pale cyan, not a warm
        // light, so the sealed-gate identity survives the danger palette.
        const sigil=reducedMotion?1:.7+.3*Math.sin(t*1.5);
        c.save();c.globalAlpha*=.30*sigil;c.fillStyle='#9fc0b4';
        c.beginPath();c.ellipse(gx,base-206,27,18,0,0,Math.PI*2);c.fill();
        c.globalAlpha*=.5;c.fillStyle='#cfe2d8';c.beginPath();c.ellipse(gx,base-206,9,6,0,0,Math.PI*2);c.fill();c.restore();
      }
    }
    c.restore();
  }
  relicTile(family){
    if(this.relicTiles.has(family))return this.relicTiles.get(family);
    if(!Object.values(SCENE_PLATES).includes(family))return null;
    const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,600):typeof document!=='undefined'?document.createElement('canvas'):null;
    if(!canvas){this.relicTiles.set(family,null);return null;}
    canvas.width=1024;canvas.height=600;const c=canvas.getContext('2d');
    if(!c){this.relicTiles.set(family,null);return null;}
    const warm=family==='dawn'||family==='finale',edge=warm?'#b5a4877d':'#a6b9ac73',face=warm?'#33424c':'#2b4552';
    // Transparent etched fragments, painted exactly once per family. Deliberate
    // empty space leaves the original illustration's main shapes unobstructed.
    for(const [x,base,height] of [[178,527,211],[772,542,275]]){
      const outline=[[x-21,base],[x-17,base-height+11],[x-7,base-height],[x+13,base-height+7],[x+21,base]];
      sceneArtPoly(c,outline,face,edge);
      sceneArtPoly(c,[[x+8,base-height+12],[x+13,base-height+7],[x+21,base],[x+10,base]],'#142e3ba8');
      sceneArtLine(c,[[x-12,base-height+24],[x-13,base-15]],edge,1.3);
      for(let j=0;j<7;j++){
        const yy=base-22-j*27;if(yy<base-height+14)break;
        sceneArtLine(c,[[x-16,yy],[x+17,yy-3]],'#0e2836bc',1.3);
        sceneArtLine(c,[[x-14,yy+1],[x+16,yy-2]],'#b9c2a740',.8);
        sceneArtLine(c,[[x-9+(j%2)*7,yy-10],[x-3+(j%2)*7,yy-16]],'#bcc7b150',.6);
      }
    }
    // A broken arcade bends into depth; no horizontal ledge resembles a platform.
    c.beginPath();c.moveTo(185,333);c.bezierCurveTo(237,244,301,234,346,271);c.strokeStyle=face;c.lineWidth=20;c.stroke();
    c.beginPath();c.moveTo(184,328);c.bezierCurveTo(237,239,301,229,347,266);c.strokeStyle=edge;c.lineWidth=1.2;c.stroke();
    for(let j=0;j<7;j++){const a=3.5+j*.16,xx=276+Math.cos(a)*95,yy=330+Math.sin(a)*88;sceneArtLine(c,[[xx,yy],[xx+Math.cos(a)*14,yy+Math.sin(a)*14]],'#b8c6b35d',.8);}
    sceneArtPoly(c,[[762,312],[728,291],[707,274],[697,286],[732,321],[759,335]],face,edge);
    sceneArtLine(c,[[522,541],[510,482],[520,429],[504,384],[513,349]],'#253f4c',7);
    sceneArtLine(c,[[510,482],[474,446],[458,407],[441,393]],'#253f4c',4);
    sceneArtLine(c,[[520,429],[550,402],[563,362]],'#253f4c',3);
    sceneArtLine(c,[[513,479],[523,430],[507,384]],'#a7bba65c',.8);
    // Short bark cuts; their seeds depend on the family, never on the camera.
    for(let j=0;j<8;j++)sceneArtLine(c,[[512+(j%2)*3,520-j*15],[515+(j%2)*3,514-j*15]],'#b0bdab40',.7);
    this.relicTiles.set(family,canvas);return canvas;
  }
  relicLayer(c,w,distance,family){
    const image=this.relicTile(family);if(!image)return;
    c.save();c.globalAlpha*=.53;
    for(const tile of sceneParallaxTiles(distance,SCENE_LAYER_RATES.relics,1024,w)){
      c.save();c.translate(tile.x+(tile.mirror?1024:0),0);if(tile.mirror)c.scale(-1,1);c.drawImage(image,0,0,1024,600);c.restore();
    }c.restore();
  }
}
