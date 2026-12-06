/* Cloudspire presentation: Canvas 2D only, logical viewport coordinates.
 * No gameplay state, random calls, external images, timers or persistent particles.
 * Backdrop/atmosphere use screen coordinates; platforms/player use world coordinates.
 */
(function (root) {
  'use strict';
  const palettes = [
    {sky:['#071321','#17364a','#506570'],far:'#1a3447',mid:'#172d3e',near:'#101f30',edge:'#638086',light:'#c4e2d5',metal:'#29434e',bronze:'#b68b56',glow:'#82e4d1',mist:'rgba(112,170,177,.1)'},
    {sky:['#110f1d','#302333','#655054'],far:'#342a39',mid:'#2c2331',near:'#1b1925',edge:'#725768',light:'#e6cbb3',metal:'#473640',bronze:'#bc8057',glow:'#e7a66e',mist:'rgba(165,129,124,.09)'},
    {sky:['#230f1b','#592a32','#a15642'],far:'#63313c',mid:'#45232e',near:'#261c29',edge:'#9a6157',light:'#ffe0a2',metal:'#603c3d',bronze:'#e1a466',glow:'#ffc276',mist:'rgba(244,153,89,.085)'}
  ];
  const cache = new WeakMap();
  const mod = (x,n) => ((x%n)+n)%n;
  const hash = n => {const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  function chapter(o){return Number.isFinite(o.chapter)?Math.max(0,Math.min(2,Math.floor(o.chapter))):mod(Math.floor((o.stage||0)/3),3);}
  function box(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));}
  function line(c,x,y,x2,y2,color,w=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
  function poly(c,points,color){c.fillStyle=color;c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);c.closePath();c.fill();}
  function paints(c,id,w,h){
    let entries=cache.get(c);if(!entries){entries=new Map();cache.set(c,entries);}
    const key=id+':'+w+':'+h;if(entries.has(key))return entries.get(key);
    const p=palettes[id],sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,p.sky[0]);sky.addColorStop(.58,p.sky[1]);sky.addColorStop(1,p.sky[2]);
    const glow=c.createRadialGradient(w*.72,h*.35,3,w*.72,h*.35,w*.43);
    glow.addColorStop(0,id===2?'rgba(255,193,110,.3)':'rgba(166,209,199,.16)');glow.addColorStop(1,'rgba(100,150,160,0)');
    const ground=c.createLinearGradient(0,h*.65,0,h);ground.addColorStop(0,'rgba(10,20,30,0)');ground.addColorStop(1,'rgba(6,12,22,.56)');
    const fog=c.createLinearGradient(0,h*.5,0,h*.9);fog.addColorStop(0,'rgba(170,190,190,0)');fog.addColorStop(.5,p.mist);fog.addColorStop(1,'rgba(170,190,190,0)');
    const result={sky,glow,ground,fog};entries.set(key,result);return result;
  }
  function harbor(c,x,y,n,p){
    const tall=38+hash(n+3)*51;
    box(c,x,y-tall,46,tall+30,p.far);box(c,x-3,y-tall,51,3,p.edge);
    for(let q=0;q<4;q++){
      box(c,x+7+q*9,y-tall+9,2,5,p.edge);
      box(c,x+7+q*9,y-tall+21,2,3,p.mid);
      if(hash(n*7+q)>.4)box(c,x+7+q*9,y-tall+28,2,2,p.bronze);
    }
    if(mod(n,3)===0){
      // A maintenance bay breaks up the line of cranes along the dock.
      const roof=y-tall*.77;
      poly(c,[x+44,roof+12,x+64,roof,x+107,roof,x+127,roof+12,x+127,y+12,x+44,y+12],p.mid);
      line(c,x+48,roof+11,x+65,roof+2,p.edge);
      box(c,x+48,roof+17,69,2,p.far);
      for(let i=0;i<5;i++)box(c,x+52+i*13,roof+23,7,4,i%3?p.far:p.bronze);
      line(c,x+40,y-tall+2,x+91,roof-14,p.edge);
      box(c,x+90,roof-16,2,16,p.mid);
      return;
    }
    // Cantilever cranes, suspended cargo and unmistakable harbor rigging.
    box(c,x+51,y-125,7,151,p.mid);box(c,x+48,y-128,14,5,p.edge);
    poly(c,[x+54,y-123,x+54,y-153,x+123,y-123],p.mid);
    line(c,x+55,y-149,x+116,y-124,p.edge);box(c,x+35,y-124,92,4,p.mid);
    line(c,x+112,y-122,x+112,y-75,p.edge);box(c,x+103,y-75,19,14,p.mid);box(c,x+103,y-75,19,1,p.bronze);
    line(c,x+54,y-119,x+20,y-15,p.mid,2);box(c,x+47,y+12,23,4,p.bronze);
    for(let q=0;q<4;q++)line(c,x+54+q*11,y-124,x+61+q*11,y-147+q*5,p.far);
    for(let q=0;q<3;q++)box(c,x+105+q*5,y-73,1,10,p.far);
  }
  function ironworks(c,x,y,n,p,time){
    const high=71+hash(n)*39;
    poly(c,[x,y-high+17,x+21,y-high,x+43,y-high+17,x+64,y-high,x+85,y-high+17,x+99,y-high+17,x+99,y+40,x,y+40],p.mid);
    box(c,x+7,y-high+26,85,2,p.edge);
    for(let k=0;k<5;k++)box(c,x+9+k*17,y-high+34,9,12,k%3===0?p.bronze:p.far);
    box(c,x+61,y-high-46,13,64,p.far);box(c,x+58,y-high-47,19,5,p.edge);
    box(c,x+80,y-high-26,9,44,p.far);box(c,x+78,y-high-27,13,3,p.edge);
    // Quantized smoke stays behind the combat plane, never reading as a hazard.
    c.save();c.globalAlpha=.17;c.fillStyle=p.edge;
    for(let q=0;q<4;q++){const drift=mod(time*5+q*16,68);c.fillRect(Math.round(x+63+Math.sin(time*.35+q)*9-drift*.12),Math.round(y-high-45-drift),18+q*5,5+q*2);}c.restore();
    box(c,x-7,y-24,113,5,p.far);for(let k=0;k<5;k++)line(c,x+k*24,y-23,x+k*24+19,y-4,p.edge);
  }
  function molten(c,x,y,n,p,time){
    const high=89+hash(n)*32;
    poly(c,[x,y+30,x+13,y-high+22,x+23,y-high+22,x+23,y-high-15,x+32,y-high-24,x+41,y-high-15,x+41,y-high+22,x+50,y-high+22,x+65,y+30],p.mid);
    box(c,x+29,y-high-10,6,70,p.bronze);box(c,x+31,y-high-9,2,67,p.light);
    for(let r=0;r<3;r++){box(c,x+12-r*3,y-high+24+r*23,41+r*6,4,p.edge);box(c,x+16-r*3,y-high+28+r*23,33+r*6,1,p.bronze);}
    // Broad receding arch; a recognisable core-temple silhouette.
    c.strokeStyle=p.far;c.lineWidth=13;c.beginPath();c.arc(x+112,y-23,57,Math.PI,Math.PI*2);c.stroke();
    box(c,x+50,y-23,12,65,p.far);box(c,x+163,y-23,12,65,p.far);
    c.save();c.globalAlpha=.4+.06*Math.sin(time*.9+n);box(c,x+99,y-42,25,3,p.glow);box(c,x+105,y-48,13,15,p.bronze);c.restore();
  }
  // One distant landmark per skyline span. Its slow motion stays above the combat plane.
  function drawLandmark(c,id,p,w,cam,t) {
    const x=mod(w*.55-cam*.08+110,w+220)-110;
    c.save();c.translate(Math.round(x),84);c.globalAlpha=.74;
    if(id===0) {
      poly(c,[-12,98,-3,-22,3,-22,15,98],p.far);
      for(let y=0;y<82;y+=14)line(c,-4-y*.06,y,5+y*.06,y+13,p.edge);
      c.save();c.translate(0,-22);c.rotate(t*.19);
      for(let i=0;i<3;i++){
        c.rotate(Math.PI*2/3);
        poly(c,[0,0,3,-15,9,-50,4,-49,-2,-13],p.edge);
        line(c,2,-13,6,-44,p.light);
      }
      c.restore();box(c,-3,-25,6,6,p.bronze);
    } else if(id===1) {
      for(let i=-1;i<=1;i++){
        const pole=i*100;
        poly(c,[pole-7,102,pole-2,-36,pole+2,-36,pole+7,102],p.far);
        line(c,pole-8,-35,pole+9,-35,p.edge,2);
      }
      line(c,-145,-31,145,-31,p.edge);
      for(let i=0;i<3;i++){
        const car=mod(t*5+i*92,276)-138;
        line(c,car,-30,car,-23,p.edge);
        poly(c,[car-10,-23,car+11,-23,car+8,-10,car-8,-10],p.mid);
        box(c,car-8,-22,16,2,p.bronze);
      }
    } else {
      poly(c,[-26,109,-6,2,6,2,26,109],p.mid);
      c.lineWidth=3;c.strokeStyle=p.edge;
      c.beginPath();c.arc(0,-12,34,0,2*Math.PI);c.stroke();
      c.save();c.translate(0,-12);c.rotate(-.45);
      c.beginPath();c.ellipse(0,0,15+5*Math.sin(t*.19),43,0,0,2*Math.PI);c.stroke();
      for(let i=0;i<12;i++){c.rotate(Math.PI/6);box(c,-1,-34,2,4,p.bronze);}
      c.restore();poly(c,[0,-25,7,-12,0,1,-7,-12],p.bronze);
    }
    c.restore();
  }
  // District inks are shared by the distant wash and the solid foreground.
  const districtInk=[
    ['#536c73','#654d3e','#cfaa75','timber'],['#46636a','#335551','#9cbdac','pipe'],
    ['#705655','#624039','#e7b383','stone'],['#617e83','#566555','#ddd2a7','stone'],
    ['#59576d','#4a4156','#c5b0ba','stone'],['#576b69','#454f4e','#d4ba89','truss'],
    ['#596d80','#445366','#c2d6d2','truss'],['#636765','#515249','#ddbe92','stone'],
    ['#57516a','#50454f','#e5c790','pipe']
  ];
  function gradeBackdrop(image,key){
    const plate=document.createElement('canvas');
    plate.width=image.naturalWidth;plate.height=image.naturalHeight;
    const g=plate.getContext('2d'),ink=districtInk[key]?.[0]||'#364b50';
    // Keep large architectural silhouettes; reserve high-frequency edges for actors and floors.
    const wash=document.createElement('canvas');wash.width=480;wash.height=Math.round(192*plate.height/plate.width);
    const wc=wash.getContext('2d');wc.filter='saturate(.45)';wc.drawImage(image,0,0,wash.width,wash.height);
    g.fillStyle=ink;g.fillRect(0,0,plate.width,plate.height);
    g.globalAlpha=.38;g.imageSmoothingQuality='high';g.drawImage(wash,0,0,plate.width,plate.height);
    g.globalAlpha=.31;g.filter='saturate(.6)';g.drawImage(image,0,0);g.globalAlpha=1;g.filter='none';
    const veil=g.createLinearGradient(0,0,0,plate.height);
    veil.addColorStop(0,'rgba(24,40,51,.05)');veil.addColorStop(.45,'rgba(24,40,51,.27)');veil.addColorStop(1,'rgba(20,34,45,.44)');
    g.fillStyle=veil;g.fillRect(0,0,plate.width,plate.height);return plate;
  }
  const backdrops=new Map();
  function panorama(c,key,w,h,camera){
    if(typeof Image==='undefined'||typeof getComputedStyle==='undefined')return false;
    let img=backdrops.get(key);
    if(!img){
      const value=getComputedStyle(document.documentElement).getPropertyValue('--panorama-'+key).trim();
      if(!value.startsWith('url('))return false;
      img=new Image();img.src=value.slice(4,-1).replace(/^["']|["']$/g,'');backdrops.set(key,img);
      if(backdrops.size>3)backdrops.delete(backdrops.keys().next().value);
    }
    if(!img.complete||!img.naturalWidth)return false;
    const sw=Math.min(img.naturalWidth*.976,img.naturalHeight*w/h),sh=sw*h/w;
    const sx=(img.naturalWidth-sw)*(.5+.48*Math.sin(camera/1400));
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    if(!img.gradedPlate)img.gradedPlate=gradeBackdrop(img,key);
    c.drawImage(img.gradedPlate,sx,(img.naturalHeight-sh)/2,sw,sh,0,0,w,h);return true;
  }
  function drawDistrict(c,o,w,h,paint){
    if(!Number.isInteger(o.district)||!panorama(c,o.district,w,h,o.camera))return false;
    c.fillStyle='rgba(12,21,34,.16)';c.fillRect(0,0,w,h);c.fillStyle=paint.ground;c.fillRect(0,0,w,h);return true;
  }
  function drawBackdrop(c,o={}){
    const w=o.width||480,h=o.height||270,t=o.time||0,cam=o.camera||0,id=chapter(o),p=palettes[id],paint=paints(c,id,w,h);
    c.save();c.fillStyle=paint.sky;c.fillRect(0,0,w,h);c.fillStyle=paint.glow;c.fillRect(0,0,w,h);
    if(drawDistrict(c,o,w,h,paint)){c.restore();return;}
    // One quiet focal disc, deliberately above the firing corridor.
    c.fillStyle=id===2?'#e6a06c':'#94b7b5';c.globalAlpha=id===1?.24:.46;c.beginPath();c.arc(w*.72,h*.31,id===2?28:20,0,Math.PI*2);c.fill();c.globalAlpha=1;
    // Stratified cloud banks shift against the skyline at their own speeds.
    const terrain=o.stage||0;
    for(let n=0;n<15;n++){
      const seed=n+terrain*31,depth=n%3;
      const x=mod(hash(seed+64)*(w+210)-cam*(.018+depth*.013)+t*.8,w+210)-130;
      const y=19+hash(seed-29)*129, span=40+hash(seed+91)*100;
      c.globalAlpha=.13+depth*.035;
      const cloud=depth===2?p.edge:p.mid;
      box(c,x,y+6,span,8,cloud);
      box(c,x+span*.12,y+2,span*.66,5,cloud);
      box(c,x+span*.28,y-2,span*.38,5,cloud);
      if(depth===2){c.globalAlpha=.1;box(c,x+span*.12,y+5,span*.52,1,p.light);}
    }
    // Five speeds create actual spatial depth, with bounded visible object counts.
    for(let layer=0;layer<2;layer++){
      const step=118+layer*35,offset=cam*(.035+layer*.025),start=Math.floor(offset/step)-1;
      c.globalAlpha=layer===0?.38:.55;
      for(let n=start;n<start+Math.ceil(w/step)+3;n++){const x=n*step-offset,y=h*.76,peak=h*(.28+hash(n+id*11+layer+terrain*15)*.23);poly(c,[x-20,y,x+step*.08,peak+52,x+step*.23,peak+21,x+step*.42,peak,x+step*.6,peak+21,x+step*.7,peak+26,x+step+18,y],layer?p.mid:p.far);}
    }
    c.globalAlpha=1;
    drawLandmark(c,id,p,w,cam,t);
    const step=id===2?213:164,offset=cam*.14,start=Math.floor(offset/step)-1;
    for(let n=start;n<start+Math.ceil(w/step)+3;n++){const x=n*step-offset,y=h*.79;(id===0?harbor:id===1?ironworks:molten)(c,x,y,n,p,t);}
    // Far transport lane. Ship motion is intentionally slow, with no collision-like outline.
    if(id===0){const sx=mod(w*.4-cam*.045+t*1.2,w+180)-100,sy=h*.3+Math.sin(t*.18)*2;c.globalAlpha=.6;poly(c,[sx,sy,sx+71,sy,sx+60,sy+12,sx+15,sy+12],p.mid);box(c,sx+21,sy-6,33,6,p.mid);line(c,sx+29,sy+12,sx+27,sy+27,p.edge);box(c,sx+24,sy+27,7,4,p.bronze);c.globalAlpha=1;}
    if(id===1){for(let n=0;n<4;n++){const x=mod(n*139+t*8-cam*.2,w+60)-30,y=37+Math.sin(t*1.3+n)*7;c.strokeStyle=p.near;c.lineWidth=1.5;c.beginPath();c.moveTo(x-4,y+Math.sin(t*5+n)*2);c.lineTo(x,y+2);c.lineTo(x+5,y-1);c.stroke();}}
    c.fillStyle=paint.fog;c.fillRect(0,0,w,h);
    // Close structures are dark and low contrast, never in the jump/aim corridor.
    const near=cam*.32,first=Math.floor(near/114)-1;
    for(let n=first;n<first+Math.ceil(w/114)+3;n++){const x=n*114-near,y=h*.87;box(c,x,y,33,45,p.near);box(c,x+2,y,29,2,p.edge);box(c,x+8,y+6,17,4,p.mid);line(c,x+33,y+12,x+105,y+12,p.near,3);}
    c.fillStyle=paint.ground;c.fillRect(0,0,w,h);c.restore();
  }
  function drawDistrictDeck(c,p,index){
    const [,body,cap,material]=districtInk[index],x=p.x,y=p.y,w=p.w,h=p.h;
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    box(c,x,y,w,h,'#192a32');box(c,x+1,y+2,w-2,h-4,body);
    const step=material==='timber'?39:material==='stone'?34:48;
    for(let j=0;j<h-3;j+=12){
      for(let i=(j%24?-step/2:0);i<w;i+=step){
        const a=x+i,b=y+j;
        if(material==='stone'){
          line(c,a,b+3,a+1,b+12,'#25333a');line(c,a,b+12,a+step,b+12,'#2d373b');
          line(c,a+3,b+4,a+step*.52,b+3,'rgba(235,209,163,.20)');
        }else if(material==='timber'){
          line(c,a+1,b+2,a,b+11,'#322e2f');line(c,a+4,b+6,a+step-6,b+7,'#81664d');
          box(c,a+2,b+4,2,3,'#aea389');
        }else{
          box(c,a,b+2,4,10,'#26373d');box(c,a+1,b+3,1,7,cap);
          if(material==='pipe')line(c,a+5,b+6,a+step-1,b+6,'#778a77',1.3);
          else line(c,a+5,b+11,a+step-3,b+3,'#788171',2);
        }
      }
    }
    box(c,x,y,w,1,'#121f29');box(c,x,y+1,w,1.6,cap);box(c,x,y+h-2,w,2,'#172732');
    c.restore();
  }
  function drawPlatform(c,p,o={}){
    if(!p||!(p.w>0&&p.h>0))return;
    if(Number.isInteger(o.district)){drawDistrictDeck(c,p,o.district);return;}
    const id=chapter(o),pal=palettes[id],cam=o.camera||0;
    c.save();box(c,p.x+2,p.y+p.h,Math.max(1,p.w-4),3,'rgba(0,6,14,.5)');
    box(c,p.x,p.y,p.w,p.h,'#111e2a');box(c,p.x+1,p.y+2,p.w-2,p.h-4,pal.metal);
    // The collision top is the brightest continuous edge; never lift it visually.
    box(c,p.x,p.y,p.w,1,pal.light);box(c,p.x,p.y+1,p.w,2,pal.edge);box(c,p.x,p.y+p.h-3,p.w,3,pal.near);
    c.beginPath();c.rect(p.x+2,p.y+4,Math.max(0,p.w-4),Math.max(0,p.h-7));c.clip();
    const start=p.x+Math.max(0,Math.floor((cam-p.x)/32))*32,end=Math.min(p.x+p.w,cam+(o.width||480)+32);
    for(let x=start;x<end;x+=32){
      box(c,x+2,p.y+5,27,Math.max(3,p.h-10),pal.near);box(c,x+3,p.y+5,25,1,pal.edge);
      box(c,x+5,p.y+7,1,1,pal.light);box(c,x+25,p.y+7,1,1,pal.bronze);
      if(id===0){box(c,x+8,p.y+10,15,2,pal.metal);box(c,x+12,p.y+12,6,1,pal.bronze);}
      else if(id===1){for(let i=0;i<4;i++)box(c,x+8+i*4,p.y+10,2,Math.min(7,p.h-13),pal.metal);}
      else {box(c,x+10,p.y+10,11,3,pal.bronze);box(c,x+13,p.y+10,5,1,pal.light);}
      if(p.h>=22){
        const cell=Math.round((x-p.x)/32);
        if(cell%4===0){
          for(let slat=0;slat<4;slat++)line(c,x+6+slat*4,p.y+18,x+9+slat*4,p.y+14,pal.metal,2);
          box(c,x+4,p.y+21,22,1,pal.metal);
        }else{
          line(c,x+4,p.y+12,x+15,p.y+22,pal.metal,2);
          line(c,x+15,p.y+22,x+26,p.y+12,pal.metal,2);
        }
      }
    }
    c.restore();
    if(!p.isFloor&&p.w>=36){
      for(const endX of [p.x+2,p.x+p.w-10]){
        box(c,endX,p.y+2,8,2,pal.bronze);
        poly(c,[endX,p.y+p.h,endX+8,p.y+p.h,endX+4,p.y+p.h+3],pal.near);
      }
    }
    if(p.move){c.save();c.globalAlpha=.55;box(c,p.x+3,p.y+3,Math.max(0,p.w-6),1,pal.glow);c.restore();}
  }
  function drawAtmosphere(c,o={}){
    const id=chapter(o),w=o.width||480,h=o.height||270,t=o.time||0,cam=o.camera||0,p=palettes[id];
    c.save();
    if(id===0){
      c.strokeStyle='#b2d0cc';c.lineWidth=.65;c.globalAlpha=.13;c.beginPath();
      for(let n=0;n<30;n++){const x=mod(n*67-t*29-cam*.08,w+20)-10,y=mod(n*43+t*92,h+18)-9;c.moveTo(x,y);c.lineTo(x-3,y+8);}c.stroke();
    }else{
      for(let n=0;n<23;n++){const x=mod(n*73+t*(id===2?7:3)-cam*.12,w+20)-10,y=mod(n*47-t*(id===2?13:4),h+16)-8;c.globalAlpha=(id===2?.28:.14)+hash(n)*.2;box(c,x,y,1,n%7===0?2:1,id===2?p.glow:'#b6a9b4');}
    }
    // Foreground framing is confined to the lower corners, below traversal.
    c.globalAlpha=.75;poly(c,[0,h,0,h-17,9,h-17,13,h-8,27,h-8,31,h],p.near);poly(c,[w,h,w,h-24,w-7,h-24,w-11,h-13,w-25,h-13,w-29,h],p.near);
    c.restore();
  }
  function drawPlayerAccent(c,p,o={}){
    if(!p)return;const t=o.time||0,dir=p.dir<0?-1:1,col=o.accent||palettes[chapter(o)].glow,vx=p.vx||0,run=Math.min(1,Math.abs(vx)/95),w=p.w||14,h=p.h||24;
    c.save();c.translate(Math.round(p.x+w*.5),Math.round(p.y));
    // A restrained, directional fabric tail expands the silhouette without masking the gun.
    const tail=5+run*5,flutter=Math.sin(t*(5+run*9))*1.3;
    poly(c,[-dir*3,6,-dir*(tail+3),8+flutter,-dir*(tail+1),12+flutter,-dir*2,10],'#142a39');
    line(c,-dir*3,6,-dir*(tail+2),8+flutter,col,.8);
    if(p.ground&&run>.3){c.globalAlpha=.22;box(c,-dir*10,h-1,5,1,col);}
    if(o.skill){c.globalAlpha=.3+.1*Math.sin(t*8);c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.ellipse(0,h*.55,w*.85,h*.58,Math.sin(t)*.07,Math.PI*.65,Math.PI*1.8);c.stroke();}
    c.restore();
  }
  root.CloudScene=Object.freeze({panorama,drawBackdrop,drawPlatform,drawAtmosphere,drawPlayerAccent,palettes});
})(typeof window!=='undefined'?window:globalThis);
