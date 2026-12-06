// Per-location light, layered fog and weather. Drawn behind landmarks
// (drawBack) and in the near air (drawFore) by the renderer; it never owns
// gameplay geometry, saves state on every call, and allocates bounded work.
//
// Invariants:
// - pure Canvas 2D, no DOM globals, no image/font loads;
// - one call creates at most ATMOSPHERE_LIMITS.gradientsPerCall gradients,
//   afterwards they are reused from a per-context cache;
// - at most 6 light shafts, 3 fog bands, 18 air dust and 22 weather flecks;
// - reduced motion freezes drift and breathing, but keeps the static mood;
// - the lower play band (below ~0.72 h) only gets sparse, tiny neutral flecks
//   so purple fire / cyan safe bands / red warnings keep full contrast.

export const ATMOSPHERE_LIMITS=Object.freeze({
  shafts:6, fogBands:3, dust:18, weather:22, particles:40,
  gradientsPerCall:6, backDraws:18, foreDraws:14, gradientCache:48,
});

const FOG_BANDS=[[.38,.49,.048],[.50,.61,.066],[.60,.71,.088]];
const FOOT_Y=.72;                 // weather/dust stay above this screen fraction

function atmoNoise(i){const q=Math.sin(i*79.17+17.3)*43758.5453;return q-Math.floor(q);}
function wrap(v,m){return ((v%m)+m)%m;}
function atmoFinite(v,fallback=0){return Number.isFinite(v)?v:fallback;}
function tint(color,alpha){
  const n=parseInt(String(color).slice(1),16);
  return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${Math.max(0,Math.min(1,alpha))})`;
}

const WEATHER={
  ash:      {kind:'fall', count:22, color:'#d3ccb8', alpha:.16, size:1.5, speed:14, fall:16},
  snow:     {kind:'fall', count:22, color:'#e8ebe2', alpha:.17, size:1.6, speed:20, fall:22},
  motes:    {kind:'float',count:16, color:'#d8c9a6', alpha:.14, size:1.4, speed:4},
  spores:   {kind:'float',count:14, color:'#b7d2c6', alpha:.13, size:1.5, speed:3},
  spray:    {kind:'spray',count:18, color:'#dcefe6', alpha:.15, size:1.4, speed:2},
  wind:     {kind:'line', count:10, color:'#d6e0d6', alpha:.12, size:1,   speed:26},
  chaff:    {kind:'fall', count:18, color:'#ddc286', alpha:.15, size:1.3, speed:9,  fall:7},
  embers:   {kind:'rise', count:20, color:'#e5b473', alpha:.15, size:1.4, speed:10},
  drizzle:  {kind:'fall', count:16, color:'#c9dbd6', alpha:.11, size:1.2, speed:40, fall:34},
};

// Each location gets a distinct light/fog/weather signature: the prologue uses
// ash and cold bone light, the districts use lamps and river haze, the covenant
// splits wind / sea / harvest / sealed gate, fate is indigo archive dust, dawn
// warms from refuge windows to the throne, the finale is storm-white rays.
const STYLE={
  ashCity:      {seed:3,  weather:'ash',   dust:'#c9c2ac', dustA:.11, fog:'#94a093', fogA:1.00, glow:'#d0b881', glowA:.11, rays:{count:5,side:'right', color:'#ddc998', alpha:.085, tilt:.40}},
  sanctuary:    {seed:11, weather:'motes', dust:'#c6b28c', dustA:.10, fog:'#1e2c31', fogA:1.15, glow:'#c09a66', glowA:.08, rays:{count:3,side:'left',  color:'#d8b47e', alpha:.060, tilt:.28}},
  boneAbyss:    {seed:19, weather:'spores',dust:'#a9bdb4', dustA:.10, fog:'#263b42', fogA:1.20, glow:'#7fa2a0', glowA:.07, rays:{count:4,side:'top',   color:'#a8c9c4', alpha:.055, tilt:.10}},
  quarter:      {seed:29, weather:'motes', dust:'#cabd98', dustA:.12, fog:'#8e8f7c', fogA:0.90, glow:'#d3ae72', glowA:.14, rays:{count:3,side:'left',  color:'#e0c08a', alpha:.075, tilt:.30}},
  bellTower:    {seed:37, weather:'motes', dust:'#bcc3b8', dustA:.09, fog:'#93a0a4', fogA:0.90, glow:'#b8c2b4', glowA:.07, rays:{count:3,side:'top',   color:'#cfd8c8', alpha:.050, tilt:.14}},
  ferry:        {seed:43, weather:'drizzle',dust:'#b9c6bf',dustA:.09, fog:'#a3b3ad', fogA:1.00, glow:'#c4c9b0', glowA:.07, rays:{count:3,side:'right', color:'#d3d6c0', alpha:.050, tilt:.34}, sheen:true},
  nameBridge:   {seed:53, weather:'spray', dust:'#b8c8c4', dustA:.09, fog:'#9fb4b4', fogA:1.00, glow:'#bac6bd', glowA:.065,rays:{count:3,side:'right', color:'#cdd6c8', alpha:.050, tilt:.30}, sheen:true},
  supplyRoad:   {seed:61, weather:'motes', dust:'#c6bda2', dustA:.10, fog:'#6f7d70', fogA:0.95, glow:'#c9a76d', glowA:.09, rays:{count:2,side:'left',  color:'#d8bd8a', alpha:.045, tilt:.22}},
  coldArcade:   {seed:67, weather:'wind',  dust:'#aebdbb', dustA:.08, fog:'#83959a', fogA:1.05, glow:'#9fb4b2', glowA:.05, rays:{count:2,side:'top',   color:'#bccdc6', alpha:.040, tilt:.12}},
  shelter:      {seed:73, weather:'motes', dust:'#cbb894', dustA:.11, fog:'#6d7566', fogA:0.90, glow:'#d0ad72', glowA:.12, rays:{count:2,side:'left',  color:'#dcc18b', alpha:.055, tilt:.20}},
  windArchive:  {seed:83, weather:'wind',  dust:'#c2cec9', dustA:.09, fog:'#aabfba', fogA:1.05, glow:'#c3d3c4', glowA:.06, rays:{count:4,side:'top',   color:'#cfdccc', alpha:.055, tilt:.16}},
  tideHarbor:   {seed:97, weather:'spray', dust:'#c2d4ce', dustA:.09, fog:'#9dbfbb', fogA:1.10, glow:'#cfdcc9', glowA:.075,rays:{count:4,side:'right', color:'#d6e2cf', alpha:.060, tilt:.38}, sheen:true},
  harvestGranary:{seed:103,weather:'chaff',dust:'#d6c18e', dustA:.12, fog:'#b8aa80', fogA:0.95, glow:'#d9b96f', glowA:.14, rays:{count:4,side:'left',  color:'#e6c982', alpha:.075, tilt:.26}},
  sealGate:     {seed:113,weather:'motes', dust:'#aea9a0', dustA:.085,fog:'#6b6a74', fogA:1.05, glow:'#8f7a86', glowA:.06, rays:{count:3,side:'top',   color:'#a99a9c', alpha:.045, tilt:.08}},
  fateArchive:  {seed:127,weather:'motes', dust:'#b4a9b6', dustA:.10, fog:'#4a4a62', fogA:1.10, glow:'#9c8fa8', glowA:.07, rays:{count:5,side:'center',color:'#c0b2c4', alpha:.050, tilt:.10}},
  warGate:      {seed:137,weather:'ash',   dust:'#b7a99a', dustA:.10, fog:'#8a7a70', fogA:1.00, glow:'#c08a66', glowA:.075,rays:{count:3,side:'right', color:'#c9a486', alpha:.045, tilt:.30}},
  namePyre:     {seed:149,weather:'embers',dust:'#c7a678', dustA:.11, fog:'#5b4a44', fogA:1.00, glow:'#d99a5c', glowA:.13, rays:{count:3,side:'left',  color:'#d9a878', alpha:.050, tilt:.24}},
  greyRefuge:   {seed:157,weather:'ash',   dust:'#b8bcb4', dustA:.10, fog:'#8e9890', fogA:1.15, glow:'#a4aca0', glowA:.05, rays:{count:2,side:'right', color:'#b8c2b8', alpha:.035, tilt:.26}},
  refugeHall:   {seed:167,weather:'motes', dust:'#d0b98d', dustA:.12, fog:'#7d7a68', fogA:0.90, glow:'#e0b576', glowA:.15, rays:{count:3,side:'left',  color:'#e5c58c', alpha:.075, tilt:.28}},
  courtRoad:    {seed:173,weather:'drizzle',dust:'#c0c2b4',dustA:.08, fog:'#8f979a', fogA:0.95, glow:'#b9b3a2', glowA:.07, rays:{count:3,side:'top',   color:'#cdcabb', alpha:.045, tilt:.10}},
  throneCity:   {seed:181,weather:'embers',dust:'#c79f76', dustA:.11, fog:'#5e4a46', fogA:1.05, glow:'#d78f56', glowA:.15, rays:{count:4,side:'right', color:'#d99e6a', alpha:.060, tilt:.34}},
  dawnChest:    {seed:191,weather:'motes', dust:'#e1bd83', dustA:.13, fog:'#8a7260', fogA:0.95, glow:'#f0bd78', glowA:.18, rays:{count:5,side:'center',color:'#efc887', alpha:.075, tilt:.18}},
  finalGate:    {seed:199,weather:'snow',  dust:'#d6d2c0', dustA:.11, fog:'#9aa7a4', fogA:1.10, glow:'#e2dcc0', glowA:.10, rays:{count:6,side:'fan',   color:'#e6e2cc', alpha:.060, tilt:.20}},
};
const ACT_DEFAULT=['ashCity','quarter','windArchive','fateArchive','refugeHall','finalGate'];
const FALLBACK=STYLE.ashCity;

export class Atmosphere {
  constructor({reducedMotion=false}={}){
    this.reducedMotion=!!reducedMotion;
    this.gradients=new WeakMap();
    this.gradientsThisCall=0;
    this.lastBack={shafts:0,fogBands:0,gradients:0};
    this.lastFore={particles:0,silhouettes:0,gradients:0};
  }
  setReducedMotion(value){this.reducedMotion=!!value;return this;}
  style(name,chapter){
    if(STYLE[name])return STYLE[name];
    const act=Number.isFinite(chapter)?Math.max(0,Math.min(ACT_DEFAULT.length-1,Math.round(chapter))):0;
    return STYLE[ACT_DEFAULT[act]]||FALLBACK;
  }
  // Cached vertical gradient: first call per (context, size, key) creates it,
  // later frames only pay one fill. Budget is hard-capped per public call.
  gradient(c,key,x0,y0,x1,y1,stops,w,h){
    let map=this.gradients.get(c);
    if(!map){map=new Map();this.gradients.set(c,map);}
    const id=key+'|'+Math.round(w)+'x'+Math.round(h);
    const cached=map.get(id);
    if(cached)return cached;
    if(this.gradientsThisCall>=ATMOSPHERE_LIMITS.gradientsPerCall)return null;
    if(map.size>=ATMOSPHERE_LIMITS.gradientCache)map.clear();
    const gradient=c.createLinearGradient(x0,y0,x1,y1);
    for(const [offset,color] of stops)gradient.addColorStop(offset,color);
    map.set(id,gradient);this.gradientsThisCall++;
    return gradient;
  }
  drawBack(c,w,h,info={}){
    if(!c||typeof c.createLinearGradient!=='function')return;
    const W=Math.max(1,atmoFinite(w,1440)),H=Math.max(1,atmoFinite(h,810));
    const data=info||{};
    const cfg=this.style(data.name,data.chapter);
    const t=atmoFinite(data.t,0);
    const worldEnd=Math.max(1,atmoFinite(data.worldEnd,48000));
    const d=Math.max(-512,Math.min(worldEnd,atmoFinite(data.distance,0)));
    this.gradientsThisCall=0;
    c.save();
    this.glow(c,W,H,cfg);
    this.fog(c,W,H,cfg,t,d);
    const shafts=this.rays(c,W,H,cfg,t,d);
    this.sheen(c,W,H,cfg,t,d);
    this.wisps(c,W,H,cfg,t,d);
    c.restore();
    this.lastBack={shafts,fogBands:ATMOSPHERE_LIMITS.fogBands,gradients:this.gradientsThisCall};
  }
  drawFore(c,w,h,info={}){
    if(!c||typeof c.createLinearGradient!=='function')return;
    const W=Math.max(1,atmoFinite(w,1440)),H=Math.max(1,atmoFinite(h,810));
    const data=info||{};
    const cfg=this.style(data.name,data.chapter);
    const t=atmoFinite(data.t,0);
    const d=atmoFinite(data.distance,0);
    const menu=data.mode==='menu'||data.mode==='intro';
    this.gradientsThisCall=0;
    c.save();
    const dust=this.dust(c,W,H,cfg,t,menu);
    const weather=this.weather(c,W,H,cfg,t,d);
    const silhouettes=menu?0:this.fringe(c,W,H,cfg);
    c.restore();
    this.lastFore={particles:dust+weather,silhouettes,gradients:this.gradientsThisCall};
  }
  glow(c,w,h,cfg){
    const y0=Math.round(h*.24),y1=Math.round(h*.56);
    const g=this.gradient(c,'glow:'+cfg.glow,0,y0,0,y1,
      [[0,tint(cfg.glow,0)],[.46,tint(cfg.glow,cfg.glowA)],[.72,tint(cfg.glow,cfg.glowA*.55)],[1,tint(cfg.glow,0)]],w,h);
    if(!g)return;
    c.fillStyle=g;c.fillRect(0,y0,w,y1-y0);
  }
  fog(c,w,h,cfg,t,d){
    // Static tiered banks; drifting wisps below add motion without re-creating
    // any gradient. Lower bank stops above 0.72 h so road hazards stay crisp.
    for(let i=0;i<ATMOSPHERE_LIMITS.fogBands;i++){
      const [a,b,strength]=FOG_BANDS[i],y0=Math.round(h*a),y1=Math.round(h*b);
      const alpha=Math.min(.13,strength*cfg.fogA);
      const g=this.gradient(c,'fog'+i+':'+cfg.fog,0,y0,0,y1,
        [[0,tint(cfg.fog,0)],[.5,tint(cfg.fog,alpha)],[1,tint(cfg.fog,0)]],w,h);
      if(!g)continue;
      c.fillStyle=g;c.fillRect(0,y0,w,y1-y0);
    }
  }
  wisps(c,w,h,cfg,t,d){
    const phase=this.reducedMotion?0:t*(9+cfg.seed*.02)+d*.02;
    for(let i=0;i<2;i++){
      const y=h*(.46+i*.1),x0=-w*.1+wrap(phase*(i?-.7:1)+i*h*.03,w*1.2);
      c.strokeStyle=tint(cfg.fog,.075+i*.02);c.lineWidth=1;
      c.beginPath();c.moveTo(x0,y);
      c.bezierCurveTo(x0+w*.25,y-h*.02,x0+w*.55,y+h*.025,x0+w*.9,y-h*.01);
      c.stroke();
    }
  }
  rays(c,w,h,cfg,t,d){
    const spec=cfg.rays;
    if(!spec||!spec.count)return 0;
    const count=Math.min(spec.count,ATMOSPHERE_LIMITS.shafts);
    const swayD=Math.sin(d*.0007+cfg.seed)*w*.035;
    const swayT=this.reducedMotion?0:Math.sin(t*.16+cfg.seed*.7)*w*.012;
    for(let i=0;i<count;i++){
      const n1=atmoNoise(i*31.7+cfg.seed*1.9),n2=atmoNoise(i*57.1+cfg.seed*3.3);
      const topY=-h*.04,bottomY=h*(.56+n1*.08);
      let topX,bottomX;
      if(spec.side==='left'){topX=-w*.06+n1*w*.5;bottomX=topX+spec.tilt*w*(.55+n2*.6);}
      else if(spec.side==='right'){topX=w*.5+n1*w*.56;bottomX=topX-spec.tilt*w*(.55+n2*.6);}
      else if(spec.side==='center'){topX=w*.18+n1*w*.44;bottomX=w*.5+(n1-.5)*w*.95;}
      else{topX=w*.6+(n1-.5)*w*.14;bottomX=w*.6+(n1-.5)*w*1.7;}
      topX+=swayT*.4;bottomX+=swayD+swayT;
      const topW=w*(.008+n2*.012),bottomW=w*(.035+n1*.05);
      c.fillStyle=tint(spec.color,spec.alpha*(.65+n2*.7));
      c.beginPath();
      c.moveTo(topX-topW,topY);c.lineTo(topX+topW,topY);
      c.lineTo(bottomX+bottomW,bottomY);c.lineTo(bottomX-bottomW,bottomY);
      c.closePath();c.fill();
    }
    return count;
  }
  sheen(c,w,h,cfg,t,d){
    if(!cfg.sheen)return;
    const y0=Math.round(h*.55),y1=Math.round(h*.70);
    const g=this.gradient(c,'sheen:'+cfg.glow,0,y0,0,y1,
      [[0,tint('#e6f2ec',0)],[.42,tint('#e6f2ec',.075)],[1,tint('#e6f2ec',0)]],w,h);
    if(g){c.fillStyle=g;c.fillRect(0,y0,w,y1-y0);}
    // Broken thin crests, never round pickups: they stay a flat water skin.
    for(let i=0;i<4;i++){
      const n=atmoNoise(i*19.1+cfg.seed),y=h*(.57+n*.10),len=w*(.06+n*.16);
      const x=wrap(n*w+(this.reducedMotion?0:t*3)+d*.10,w+len*2)-len;
      c.strokeStyle=tint('#e6f2ec',.05+n*.05);c.lineWidth=.8;
      c.beginPath();c.moveTo(atmoFinite(x),atmoFinite(y));c.lineTo(x+len,y+n*2-1);c.stroke();
    }
  }
  dust(c,w,h,cfg,t,menu){
    const count=ATMOSPHERE_LIMITS.dust;
    const drift=this.reducedMotion?0:t*(6+cfg.dustA*30);
    const scale=menu?.7:1;
    for(let group=0;group<2;group++){
      let any=false;
      c.beginPath();
      for(let i=group;i<count;i+=2){
        const n1=atmoNoise(i*13.7+cfg.seed*3.1),n2=atmoNoise(i*29.3+cfg.seed*7.7);
        const x=wrap(n1*(w+80)+drift*(.4+n2*.5),w+80)-40;
        const y=h*(.10+n2*.62)+(this.reducedMotion?0:Math.sin(t*.5+i*1.7)*4);
        const size=1+(n1>.6?1:0)+n2*.6;
        if(!Number.isFinite(x)||!Number.isFinite(y))continue;
        c.rect(x,y,size,size);any=true;
      }
      if(any){c.fillStyle=tint(cfg.dust,cfg.dustA*scale*(group?.55:1));c.fill();}
    }
    return count;
  }
  weather(c,w,h,cfg,t,d){
    const spec=WEATHER[cfg.weather];
    if(!spec)return 0;
    const count=Math.min(spec.count,ATMOSPHERE_LIMITS.weather);
    const reduced=this.reducedMotion;
    const shift=atmoFinite(d)*.4;
    if(spec.kind==='line'){
      c.save();c.strokeStyle=tint(spec.color,spec.alpha);c.lineWidth=1;c.beginPath();
      for(let i=0;i<count;i++){
        const n=atmoNoise(i*17.1+cfg.seed),m=atmoNoise(i*41.9+cfg.seed*2);
        const y=h*(.08+m*.56);
        const x=wrap(n*w+shift-(reduced?0:t*spec.speed*(.5+n)),w+160)-80;
        const len=w*(.04+n*.10);
        c.moveTo(x,y);c.quadraticCurveTo(x+len*.55,y-(2+m*3),x+len,y+(n-.5)*3);
      }
      c.stroke();c.restore();return count;
    }
    const buckets=[[],[]];
    for(let i=0;i<count;i++){
      const n=atmoNoise(i*23.9+cfg.seed*1.3),m=atmoNoise(i*61.7+cfg.seed*5.1),k=atmoNoise(i*7.3+cfg.seed);
      let x,y;
      if(spec.kind==='rise'){
        x=wrap(n*w+(reduced?0:t*6)+shift*.4,w+60)-30;
        y=h*(.66-m*.5)-wrap(reduced?k*120:t*30+k*120,h*.5);
        if(y<0)y+=h*.5;
      }else if(spec.kind==='float'){
        x=wrap(n*(w+60)+(reduced?0:Math.sin(t*.3+i)*10)+shift*.3,w+60)-30;
        y=h*(.10+m*.58)+(reduced?0:Math.sin(t*.5+i*1.3)*5);
      }else if(spec.kind==='spray'){
        x=wrap(n*(w+80)+shift*.5,w+80)-40;
        y=h*(.52+m*.18)+(reduced?0:Math.sin(t*1.1+i)*2);
      }else{
        x=wrap(n*(w+80)-(reduced?0:t*spec.speed*(.4+m))+shift*.25,w+80)-40;
        y=wrap(m*h*FOOT_Y+(reduced?0:t*spec.fall),h*FOOT_Y);
      }
      if(!Number.isFinite(x)||!Number.isFinite(y))continue;
      buckets[i&1].push([x,y,spec.size*(.6+k*.8),spec.kind]);
    }
    for(let group=0;group<2;group++){
      if(!buckets[group].length)continue;
      c.save();c.fillStyle=tint(spec.color,spec.alpha*(group?.7:1));c.beginPath();
      for(const [x,y,size,kind] of buckets[group]){
        if(kind==='spray')c.rect(x,y,size*2.2,Math.max(.6,size*.35));
        else if(kind==='drizzle'||kind==='chaff')c.rect(x,y,Math.max(.6,size*.5),size*2.6);
        else c.rect(x,y,size,size);
      }
      c.fill();c.restore();
    }
    return count;
  }
  fringe(c,w,h,cfg){
    // Near silhouette only in the bottom corners, below 0.88 h: it frames the
    // bridge underside without entering the run line or any floor warning.
    if(h<240)return 0;
    const base=h*.885;
    const warm=(parseInt(String(cfg.glow).slice(1),16)>>16)>0x9a;
    const dark=tint(warm?'#150f0c':'#08131a',.55);
    c.fillStyle=dark;
    for(const side of [-1,1]){
      const edge=side<0?0:w,inner=side<0?w*.13:w*.87;
      c.beginPath();
      c.moveTo(edge,h);c.lineTo(edge,base+h*.03);
      c.lineTo(inner*.55+edge*.45,base+h*.01);
      c.lineTo(inner*.78+edge*.22,base-h*.015);
      c.lineTo(inner*.9+edge*.1,base+h*.035);
      c.lineTo(inner,h*.97);
      c.lineTo(inner,h);c.closePath();c.fill();
    }
    return 2;
  }
}
