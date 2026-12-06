// New illustrations + animated compositing + original-speed licensed music.
// These are motion-storyboard CGs, not model-generated continuous character video.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {FINAL_ENDINGS} from '../src/story-finale.js';
const root=path.resolve(import.meta.dirname,'..');process.chdir(root);mkdirSync('.verify/cg-v2',{recursive:true});
const only=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7);
const ids=['throne','night','embers'].filter(id=>!only||id===only);if(!ids.length)throw Error('Unknown ending');
const bodySentence=(id,index,text)=>FINAL_ENDINGS[id][index].body.split('。').find(s=>s.includes(text))+'。';
const plans={
 throne:{title:'余晖王座',music:'the-long-dark',start:45,track:'The Long Dark',cues:[[0,7.8,FINAL_ENDINGS.throne[1].quote],[8,15.8,FINAL_ENDINGS.throne[0].quote],[16,22,bodySentence('throne',1,'献出')]]},
 night:{title:'无神长夜',music:'reverie',start:28,track:'Reverie',cues:[[0,7.8,FINAL_ENDINGS.night[0].quote],[8,11.8,bodySentence('night',1,'回路')],[12,15.8,bodySentence('night',1,'粮食')],[16,22,FINAL_ENDINGS.night[1].quote]]},
 embers:{title:'万家微火',music:'last-and-first-light',start:50,track:'Last and First Light',cues:[[0,7.8,FINAL_ENDINGS.embers[2].quote],[8,10.4,bodySentence('embers',3,'名字终于')],[10.4,12.6,bodySentence('embers',3,'想活')],[12.6,17.6,bodySentence('embers',6,'献祭自身')],[17.6,20,bodySentence('embers',7,'最初的冬天')],[20,22,FINAL_ENDINGS.embers[6].quote]]},
};
for(const id of Object.keys(plans))if(!ids.includes(id))delete plans[id];
const assets=ids.map(id=>'data:image/jpeg;base64,'+readFileSync(`assets/ending/${id}-v2.jpg`).toString('base64'));
const font='data:font/woff2;base64,'+readFileSync('assets/art/v2/display.woff2').toString('base64');
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+path.resolve('.verify/cg-profile-'+process.pid),'about:blank'],{stdio:['ignore','ignore','pipe'],windowsHide:true});
let stderr='',ws;chrome.stderr.on('data',b=>stderr+=b);
try{
 const wait=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<100&&!stderr.includes('DevTools listening on');i++)await wait(100);
 const port=stderr.match(/DevTools listening on ws:\/\/127.0.0.1:(\d+)/)?.[1];if(!port)throw Error('Chrome recorder not ready');
 const tabs=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let seq=0;const pending=new Map();ws.onmessage=e=>{const d=JSON.parse(e.data);pending.get(d.id)?.(d);pending.delete(d.id);};
 const call=(method,params={})=>new Promise(r=>{const id=++seq;pending.set(id,r);ws.send(JSON.stringify({id,method,params}));});
 const render=function(assets,font,plans){return (async()=>{
  const face=new FontFace('CG Serif',`url(${font})`,{weight:'700'});await face.load();document.fonts.add(face);
  const images=await Promise.all(assets.map(src=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=src;})));
  const W=1280,H=720,clamp=v=>Math.max(0,Math.min(1,v));
  const items=Object.keys(plans).map((id,i)=>{const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;document.body.append(canvas);return{id,plan:plans[id],image:images[i],canvas,c:canvas.getContext('2d'),parts:[],frames:0};});
  const glow=(c,x,y,r,alpha=1)=>{c.save();c.globalAlpha*=alpha;const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff4c8');g.addColorStop(.1,'#f5cc7fd0');g.addColorStop(.4,'#b27f3d50');g.addColorStop(1,'#c08d4400');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();};
  const particles=(c,t,mode,strength=1,centerX=.5)=>{
   const snow=mode==='snow',memory=mode==='memory';c.save();
   for(let i=0;i<85;i++){const speed=12+(i%9)*3;let x=(i*151.79+t*(snow?12:21))%W,y=snow?(i*81.13+t*speed)%H:H-(i*81.13+t*speed)%H;
    if(memory){x=W*centerX+Math.cos(i*2.4)*(t%8)*33*(1+i%4);y=H*.46+Math.sin(i*2.4)*(t%8)*25;}
    c.globalAlpha=(.12+(i%7)*.045)*strength;c.fillStyle=snow?'#c9d3d8':memory?'#f9ebc5':'#efc087';c.beginPath();c.ellipse(x,y,.8+i%3*.45,snow?1.1:1.8,0,0,Math.PI*2);c.fill();
   }c.restore();
  };
  const shot=(item,index,t,alpha=1)=>{
   const {c,image,id}=item,local=clamp(t/8),sw=image.naturalWidth,sh=image.naturalHeight/3;
   c.save();c.globalAlpha*=alpha;c.beginPath();c.rect(0,40,W,640);c.clip();c.translate(W/2,H/2);
   const zoom=1.02+local*.055;c.scale(zoom,zoom);const crop=3;
   const drift=(local-.5)*(index%2?22:-22);
   c.drawImage(image,0,index*sh+crop,sw,sh-crop*2,-W/2+drift,-320,W,640);
   if(id==='embers'&&index===1){
    // Illustration compositing: the silhouette gradually becomes warm light and
    // drifting shards. No copied scenery is patched over the human figure.
    const dissolve=clamp((t-4.6)/2.8);
    if(dissolve>0){c.save();c.globalCompositeOperation='screen';
     // Overlapping soft volumes follow head, chest and cape. A hard polygon matte
     // reads as a paper cutout, so all light edges dissipate smoothly into air.
     glow(c,-W*.17+drift,-115,48+dissolve*85,dissolve*.9);
     glow(c,-W*.18+drift,55,80+dissolve*155,dissolve*1.25);
     glow(c,-W*.31+drift,125,60+dissolve*145,dissolve*.65);c.restore();
     c.save();c.globalCompositeOperation='screen';for(let i=0;i<95;i++){const seed=(i*73%97)/97,q=clamp(dissolve-seed*.5),x=W*(.04+(i*31%47)/100)+drift-W/2+q*(140+i%5*32),y=-320+640*(.25+(i*41%67)/100)-q*(20+i%4*26);c.globalAlpha=alpha*Math.sin(q*Math.PI)*.8;c.fillStyle=i%3?'#eccd82':'#fff2cb';c.fillRect(x,y,1.4+i%3,1.4+i%2);}c.restore();
    }
   }
   c.restore();
   c.save();c.globalAlpha*=alpha;
   if(id==='throne'){
    particles(c,t+index*8,'ash',.5);if(index===0){const seam=glow;c.save();c.globalCompositeOperation='screen';seam(c,W*.5,H*.48,45*(1-local*.86),.5);c.restore();}
    if(index===1)glow(c,W*.335,H*.53,42+Math.sin(t*7)*4,.5);
    if(index===2){const q=(t%4)/4;glow(c,W*(.6+q*.16),H*(.5-q*.025),12,Math.sin(q*Math.PI));}
   }else if(id==='night'){
    if(index===0){particles(c,t,'memory',.7);for(let i=0;i<7;i++)glow(c,W*(.23+i*.09),H*(.23+Math.sin(i)*.03),15,clamp(1-local*1.5+i*.05));}
    else{particles(c,t,'snow',.5+local*.5);c.fillStyle=`rgba(9,25,43,${local*.18})`;c.fillRect(0,40,W,640);
     c.strokeStyle=`rgba(208,227,230,${local*.35})`;c.lineWidth=.7;for(let i=0;i<28;i++){const x=(i*149)%W,y=60+(i*79)%530;c.beginPath();c.moveTo(x,y);c.lineTo(x+local*25,y+local*43);c.lineTo(x+local*10,y+local*56);c.stroke();}
     if(index===2){c.fillStyle=`rgba(171,194,202,${local*.12})`;c.fillRect(0,640-local*16,W,local*16);}
    }
   }else{
    if(index===0){const q=clamp((t-1)/5);glow(c,W*(.49+q*.1),H*(.5-Math.sin(q*Math.PI)*.035),27+Math.sin(t*4)*3,.9);particles(c,t,'ember',.32);}
    if(index===1){glow(c,W*.35,H*.52,28+local*85,.35+local*.3);particles(c,t*1.6,'memory',.3+local,.35);if(local>.65)glow(c,W*.32,H*.54,85+(local-.65)*340,(local-.65)*1.8);}
    if(index===2){particles(c,t,'snow',.18);for(let i=0;i<12;i++)glow(c,W*(.1+(i*71%106)/130),H*(.45+(i%3)*.09),17,.14+local*.18);}
   }
   c.restore();
  };
  const wrap=(c,text,max)=>{const lines=[];let line='';for(const char of text){if(c.measureText(line+char).width>max){lines.push(line);line=char;}else line+=char;}if(line)lines.push(line);return lines;};
  function frame(item,t){
   const {c,plan}=item;c.globalAlpha=1;c.fillStyle='#081219';c.fillRect(0,0,W,H);
   const index=Math.min(2,Math.floor(t/8)),local=t-index*8;shot(item,index,local);
   if(local<.8&&index>0)shot(item,index-1,7.8,1-local/.8);
   const shade=c.createLinearGradient(0,475,0,H);shade.addColorStop(0,'#07121800');shade.addColorStop(1,'#071218fa');c.fillStyle=shade;c.fillRect(0,475,W,H-475);
   c.fillStyle='#081219';c.fillRect(0,0,W,40);c.fillRect(0,H-40,W,40);
   c.textAlign='left';c.fillStyle='#c1aa7c';c.font='15px serif';c.fillText('REQUIEM OF GODS  /  '+plan.title,42,27);
   c.textAlign='right';c.font='14px serif';c.fillStyle='#c1aa7c';c.fillText(item.id==='night'&&index>0?(index===1?'此后的冬天':'一个又一个寒冬'):item.id==='embers'&&index===2?'最初的冬天之后':'',W-42,27);
   const cue=plan.cues.find(([a,b])=>t>=a&&t<b);if(cue){const [a,b,text]=cue;c.save();c.globalAlpha=clamp(Math.min((t-a)/.28,(b-t)/.28));c.font='700 29px "CG Serif",serif';c.textAlign='center';c.fillStyle='#f0e3cb';c.shadowColor='#000';c.shadowBlur=7;const lines=wrap(c,text,W-160);lines.forEach((s,i)=>c.fillText(s,W/2,632-(lines.length-1-i)*40));c.restore();}
   if(t>22){c.fillStyle=`rgba(8,18,25,${clamp((t-22)/1.3)*.88})`;c.fillRect(0,40,W,640);c.textAlign='center';c.fillStyle='#dcc69c';c.font='700 36px "CG Serif",serif';c.fillText(plan.title,W/2,300);c.font='16px serif';c.fillStyle='#b7c6c3';c.fillText(plan.track+' — Scott Buckley',W/2,355);c.fillText('CC BY 4.0 · Edited excerpt · scottbuckley.com.au',W/2,383);}
   const fade=clamp(Math.min(t/.7,(24-t)/.6));if(fade<1){c.fillStyle=`rgba(8,18,25,${1-fade})`;c.fillRect(0,0,W,H);}
   item.frames++;
  }
  const finished=items.map(item=>new Promise(resolve=>{const recorder=new MediaRecorder(item.canvas.captureStream(24),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:1300000});item.recorder=recorder;recorder.ondataavailable=e=>{if(e.data.size)item.parts.push(e.data);};recorder.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve({id:item.id,frames:item.frames,base64:reader.result.split(',')[1]});reader.readAsDataURL(new Blob(item.parts,{type:'video/webm'}));};frame(item,0);recorder.start(1000);}));
  const start=performance.now();await new Promise(resolve=>{const step=()=>{const t=Math.min(23.999,(performance.now()-start)/1000);items.forEach(item=>frame(item,t));if(performance.now()-start<24000)setTimeout(step,1000/24);else{items.forEach(item=>item.recorder.stop());resolve();}};setTimeout(step,40);});
  return Promise.all(finished);
 })();};
 const response=await call('Runtime.evaluate',{awaitPromise:true,returnByValue:true,expression:`(${render.toString()})(${JSON.stringify(assets)},${JSON.stringify(font)},${JSON.stringify(plans)})`});
 if(response.result.exceptionDetails)throw Error(JSON.stringify(response.result.exceptionDetails));
 const recordings=response.result.result.value;if(!recordings?.length)throw Error('No recordings');
 const ff=path.resolve('.verify/media-tools/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe');
 let manifest=[];try{manifest=JSON.parse(readFileSync('assets/ending/v2/manifest.json','utf8')).filter(entry=>!ids.includes(entry.id));}catch{}
 for(const r of recordings){
  const raw=`.verify/cg-v2/${r.id}-silent.webm`;writeFileSync(raw,Buffer.from(r.base64,'base64'));
  const plan=plans[r.id],source=`.verify/music-source/${plan.music}.mp3`,out=`assets/ending/${r.id}-v2.webm`;
  const args=['-hide_banner','-loglevel','error','-y','-i',raw,'-ss',String(plan.start),'-i',source,'-filter_complex','[1:a]atrim=duration=22,asetpts=PTS-STARTPTS,loudnorm=I=-20:TP=-2:LRA=10,afade=t=in:d=0.6,afade=t=out:st=20.4:d=1.6,apad=whole_dur=24[a]','-map','0:v:0','-map','[a]','-t','24','-r','24','-c:v','libvpx-vp9','-b:v','0','-crf','34','-deadline','good','-cpu-used','4','-row-mt','1','-c:a','libopus','-b:a','96k',out];
  const encoded=spawnSync(ff,args,{encoding:'utf8',maxBuffer:4*1024*1024});if(encoded.status!==0)throw Error(encoded.stderr);
  const data=readFileSync(out);manifest.push({id:r.id,file:path.basename(out),poster:`${r.id}-v2.jpg`,title:plan.title,seconds:24,width:1280,height:720,fps:24,codec:'VP9 / Opus',method:'Generated illustrated storyboard, procedural light/particles/weather, camera edits, shared-source captions, original-speed licensed music',sourceArtwork:'v2/'+r.id+'-atlas.png',music:{title:plan.track,artist:'Scott Buckley',startSeconds:plan.start,seconds:22,license:'CC-BY-4.0',sourcePage:'https://www.scottbuckley.com.au/library/'+plan.music+'/',modification:'Original-speed excerpt; loudness processing and fades; Opus encoding'},captionCues:plan.cues,recordedFrames:r.frames,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});console.log(r.id,data.length,r.frames);
 }
 writeFileSync('assets/ending/v2/manifest.json',JSON.stringify(manifest,null,2)+'\n');
}finally{if(ws?.readyState===1){ws.send(JSON.stringify({id:99999,method:'Browser.close'}));ws.close();}chrome.kill();}
