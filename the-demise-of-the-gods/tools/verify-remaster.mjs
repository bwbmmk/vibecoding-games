import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.verify');mkdirSync(dir,{recursive:true});
let html=readFileSync(path.join(root,'神之殇.html'),'utf8').replace('<head>','<head><script>requestAnimationFrame=()=>0;window.mediaErrors=[];addEventListener("error",e=>mediaErrors.push(e.message));addEventListener("unhandledrejection",e=>mediaErrors.push(String(e.reason)));</script>');
const probe=String.raw`
const mediaChecks=[],decoded=[];
const check=(v,name)=>{if(!v)throw Error(name);mediaChecks.push(name);};
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(test){for(let i=0;i<300;i++){if(test())return;await wait(25);}throw Error('Audio readiness timeout');}
async function remasterMain(){
 await renderer.sceneArt.whenReady();await document.fonts.ready;
 check(Object.keys(SCENE_PLATES).every(name=>renderer.sceneArt.ready(name)),'所有幕的绘景实际加载，无回退');
 check([...document.fonts].some(f=>f.family==='Requiem Display'&&f.status==='loaded'),'离线标题字体实际加载');
 const renderMeasurements=[];
 for(const enabled of [false,true]){
  renderer.sceneArt.enabled=enabled;for(let i=0;i<15;i++)renderer.render(1/60,game,'menu',1);
  const times=[];for(let i=0;i<120;i++){const at=performance.now();renderer.render(1/60,game,'menu',1);times.push(performance.now()-at);}
  times.sort((a,b)=>a-b);renderMeasurements.push({paintedBackdrop:enabled,logicalWidth:renderer.width,logicalHeight:renderer.height,medianMs:times[60],p95Ms:times[114]});
 }
 const ctx=new AudioContext({sampleRate:32000}),cache=new ScoreBufferCache(1,32*1024*1024);
 for(const id of Object.keys(SCORE_TRACKS)){
  const buffer=await cache.get(ctx,id);check(buffer.duration>.1&&buffer.numberOfChannels>=1,id+' 浏览器实际解码');
  const data=buffer.getChannelData(0);let peak=0;for(let i=0;i<data.length;i++)peak=Math.max(peak,Math.abs(data[i]));
  check(peak>0&&peak<1,id+' 非空且解码样本未削顶');decoded.push({id,seconds:buffer.duration,channels:buffer.numberOfChannels,peak});
 }
 await ctx.close();
 const sound=new Soundscape();await sound.setEnabled(true);await until(()=>sound.orchestra.status==='ready'&&sound.ambient.current);
 check(sound.orchestra.current.source.playbackRate.value===1,'实际原速管弦音源启动');
 sound.setScene({levelId:'covenant',chapter:1,mode:'running',bossStage:null});await until(()=>sound.orchestra.current?.id==='domains'&&sound.ambient.current?.id==='ambience-sea');
 check(true,'海域实际切换音乐与海浪');
 for(const stage of [0,1,2]){sound.setScene({levelId:'finale',chapter:0,bossStage:stage,battle:true});await until(()=>sound.orchestra.current?.id==='king'+(stage+1));check(sound.orchestra.nodes.size<=2,'终战第'+(stage+1)+'阶段实切换，最多双音源');}
 sound.pause(true);check(sound.orchestra.paused&&sound.ambient.paused&&!sound.orchestra.current&&!sound.ambient.current,'暂停同时停止音乐和环境声');
 sound.pause(false);check(!!sound.orchestra.current&&!!sound.ambient.current,'继续恢复实际音源');
 sound.setVolume(.23);sound.setEffectsVolume(.41);check(sound.volume===.23&&sound.effectsVolume===.41,'两条音量总线独立');
 sound.orchestra.cache={get:async()=>{throw Error('intentional recorded score failure');}};await sound.orchestra.select('memory');
 check(sound.orchestra.status==='failed','真实播放路径可回退合成配乐');
 sound.setVolume(0);sound.setEffectsVolume(0);const analyser=sound.ctx.createAnalyser();analyser.fftSize=2048;sound.master.connect(analyser);await wait(2300);
 const samples=new Float32Array(analyser.fftSize);let silencePeak=0;for(let i=0;i<12;i++){analyser.getFloatTimeDomainData(samples);for(const sample of samples)silencePeak=Math.max(silencePeak,Math.abs(sample));await wait(40);}
 check(silencePeak<.00001,'音乐归零时备用配乐干湿声均无泄漏');analyser.disconnect();
 await sound.setEnabled(false);check(!sound.orchestra.enabled&&!sound.ambient.enabled&&!sound.timer,'静音停止源与调度');await sound.ctx.close();
 $('help-open').click();$('credits-open').click();check($('credits-dialog').open&&!$('help-dialog').open,'帮助进入素材署名页');
 check($('credits-dialog').textContent.includes('Scott Buckley')&&$('credits-dialog').textContent.includes('SIL OPEN FONT LICENSE'),'离线署名与字体全文可见');
 $('credits-dialog').querySelector('.dialog-close').click();await until(()=>!$('credits-dialog').open);check(true,'署名页可返回');
 check(mediaErrors.length===0,'真实媒体与弹窗无页面异常');
 return {ok:true,assertions:mediaChecks.length,checks:mediaChecks,decoded,renderMeasurements,errors:mediaErrors};
}
remasterMain().then(report=>{const out=document.createElement('pre');out.textContent='@@MEDIA@@'+JSON.stringify(report)+'@@ENDMEDIA@@';document.body.append(out);}).catch(error=>{const out=document.createElement('pre');out.textContent='@@MEDIA@@'+JSON.stringify({ok:false,error:error.message,stack:error.stack,checks:mediaChecks,errors:mediaErrors})+'@@ENDMEDIA@@';document.body.append(out);});
`;
const end=html.lastIndexOf('</script>');html=html.slice(0,end)+probe+html.slice(end);const file=path.join(dir,'remaster-media.html');writeFileSync(file,html);
// Real wall-clock CDP wait: virtual-time --dump-dom can finish before MP3
// decoding on Chrome's worker thread, producing a false incomplete result.
const chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--window-size=1440,900','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+path.join(dir,'media-cdp-'+process.pid),pathToFileURL(file).href],{stdio:['ignore','ignore','pipe'],windowsHide:true});
let stderr='';chrome.stderr.on('data',chunk=>stderr+=chunk);let ws,dom;
try{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<100&&!stderr.includes('DevTools listening on');i++)await sleep(100);
 const port=stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)?.[1];if(!port)throw Error('Chrome CDP未就绪');
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();const tab=tabs.find(t=>t.type==='page');
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
 const pending=new Map();let serial=0;
 ws.onmessage=e=>{const data=JSON.parse(e.data);if(data.id){pending.get(data.id)?.(data);pending.delete(data.id);}};
 const call=(method,params={})=>new Promise(resolve=>{const id=++serial;pending.set(id,resolve);ws.send(JSON.stringify({id,method,params}));});
 for(let i=0;i<600;i++){
  const response=await call('Runtime.evaluate',{expression:'document.body.innerText.includes("@@MEDIA@@")?document.documentElement.outerHTML:null',returnByValue:true});
  if(response.result?.result?.value){dom=response.result.result.value;break;}await sleep(100);
 }
 if(!dom)throw Error('真实音频校验60秒未结束');
}finally{if(ws?.readyState===1){ws.send(JSON.stringify({id:99999,method:'Browser.close'}));ws.close();}chrome.kill();}
const match=dom.match(/@@MEDIA@@({[\s\S]*?})@@ENDMEDIA@@/);if(!match)throw Error('媒体校验未结束');
const result=JSON.parse(match[1].replaceAll('&quot;','"').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>'));writeFileSync(path.join(root,'docs/remaster-browser-audit-1.2.json'),JSON.stringify(result,null,2));console.log(result);if(!result.ok)process.exit(1);
