import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {spawn} from 'node:child_process';
const filmQaRoot=path.resolve(import.meta.dirname,'..'),filmQaDir=path.join(filmQaRoot,'.verify');mkdirSync(filmQaDir,{recursive:true});
const filmQaBundle=readFileSync(path.join(filmQaRoot,'神之殇.html'),'utf8').replace('<head>','<head><script>window.requestAnimationFrame=()=>0;window.__filmErrors=[];addEventListener("error",e=>__filmErrors.push(e.message));addEventListener("unhandledrejection",e=>__filmErrors.push(String(e.reason)));</script>');
const filmQaProbe=String.raw`
const filmChecks=[],filmActualPlayback=[],filmTrace=[],filmAudioMixMeasurements=[];
const filmDebug=()=>({id:endingFilmSession.film?.id,state:endingFilmSession.state,generation:endingFilmSession.generation,active:endingFilmSession.active,isolated:endingFilmSession.isolated,dialog:filmDialog.open,readyState:filmPlayer.readyState,networkState:filmPlayer.networkState,paused:filmPlayer.paused,ended:filmPlayer.ended,currentTime:filmPlayer.currentTime,duration:Number.isFinite(filmPlayer.duration)?filmPlayer.duration:null,playbackRate:filmPlayer.playbackRate,srcLength:filmPlayer.getAttribute('src')?.length||0,error:filmPlayer.error?{code:filmPlayer.error.code,message:filmPlayer.error.message}:null,audioTime:audio.ctx?.currentTime,audioState:audio.ctx?.state,gains:Object.fromEntries(['music','effects','master'].map(name=>[name,audio[name]?.gain.value]))});
const filmLog=event=>{filmTrace.push({event,at:Math.round(performance.now()),...filmDebug()});if(filmTrace.length>150)filmTrace.shift();};
for(const type of ['loadstart','abort','emptied','loadedmetadata','loadeddata','canplay','play','playing','pause','ended','error'])filmPlayer.addEventListener(type,()=>filmLog(type));
for(const type of ['close','cancel'])filmDialog.addEventListener(type,()=>filmLog('dialog-'+type));
const filmQaOriginalState=endingFilmSession.onState;endingFilmSession.onState=(state,film)=>{filmLog('session-'+state);filmQaOriginalState(state,film);};
const filmQaOriginalPlay=filmPlayer.play.bind(filmPlayer);filmPlayer.play=()=>{filmLog('play-request');return filmQaOriginalPlay().then(value=>{filmLog('play-resolved');return value;},error=>{filmLog('play-rejected-'+error.name);throw error;});};
const filmAssert=(ok,label)=>{if(!ok)throw Error(label);filmChecks.push(label);};
const filmSnapshot=()=>JSON.stringify({x:game.x,y:game.y,health:game.health,time:game.elapsed,checkpoint:game.checkpoint,choice:game.finalChoice,unlocked:[...narrative.unlocked],storage:Object.fromEntries(Object.keys(localStorage).map(key=>[key,localStorage.getItem(key)]))});
const filmTask=()=>new Promise(resolve=>setTimeout(resolve,0));
const filmDecoded=()=>new Promise((resolve,reject)=>{
  if(filmPlayer.readyState>=2&&filmPlayer.videoWidth)return resolve();
  const done=error=>{clearTimeout(timer);filmPlayer.removeEventListener('loadeddata',loaded);filmPlayer.removeEventListener('error',failed);error?reject(error):resolve();};
  const loaded=()=>done(),failed=()=>done(Error('CG decode error'));
  const timer=setTimeout(()=>done(Error('CG decode timeout / '+filmDialog.dataset.ending+' / '+JSON.stringify(filmDebug()))),15000);
  filmPlayer.addEventListener('loadeddata',loaded);filmPlayer.addEventListener('error',failed);
});
// Actual media playback crosses the complete timeline at 8x. This verifies
// natural completion and browser decoding, not human listening or 1x pacing.
function filmNaturalEnd(id){return new Promise((resolve,reject)=>{
  const began=performance.now(),rate=8;
  const done=error=>{clearTimeout(timer);filmPlayer.removeEventListener('ended',ended);filmPlayer.removeEventListener('error',failed);error?reject(error):resolve();};
  const ended=event=>{
    if(!event.isTrusted||!filmPlayer.ended||filmPlayer.currentTime<filmPlayer.duration-.25)return done(Error('CG did not finish naturally / '+id));
    const quality=filmPlayer.getVideoPlaybackQuality?.();filmActualPlayback.push({id,rate,duration:filmPlayer.duration,finalTime:filmPlayer.currentTime,wallClockMs:Math.round(performance.now()-began),trustedEnded:event.isTrusted,totalVideoFrames:quality?.totalVideoFrames??null,droppedVideoFrames:quality?.droppedVideoFrames??null});done();
  };
  const failed=()=>done(Error('CG error during full playback / '+id)),timer=setTimeout(()=>done(Error('CG natural ended timeout / '+id)),15000);
  filmPlayer.addEventListener('ended',ended);filmPlayer.addEventListener('error',failed);filmPlayer.playbackRate=rate;
});}
function filmMainPage(id){creatorMode=false;loadLevel(FINALE);game.finalChoice=id;storyPhase='ending';storyPanels=FINAL_ENDINGS[id];setMode('intro');showStory(storyPanels.length-1);}
async function filmQaMain(){
  preferences.value={...preferences.value,muted:false,musicVolume:.37,reducedMotion:false};applyPreferences();await audio.setEnabled(true);
  for(const id of ['throne','night','embers']){
    filmMainPage(id);filmAssert(!endingFilm.hidden&&endingFilm.dataset.ending===id,'main final-page entry / '+id);
    const before=filmSnapshot(),oldPause=audio.paused,oldJournal=audio.journalOpen;endingFilm.click();await filmDecoded();
    filmAssert(filmDialog.open&&filmPlayer.src===endingAsset('film-'+id),'correct embedded branch / '+id);
    filmAssert(filmPlayer.videoWidth===1280&&filmPlayer.videoHeight===720,'1280 x 720 actual decoder / '+id);
    filmAssert(filmPlayer.duration>=23&&filmPlayer.duration<=25,'24 second film duration / '+id);
    filmAssert(filmPlayer.playbackRate===1&&filmPlayer.defaultPlaybackRate===1,'new branch starts at original speed / '+id);
    filmAssert(filmPlayer.muted===false&&Math.abs(filmPlayer.volume-.37)<.001,'music volume and enabled sound / '+id);
    filmAssert(endingFilmSession.isolated&&audio.orchestra.paused&&audio.ambient.paused,'score and environment paused / '+id);
    filmAssert(filmSnapshot()===before,'play preserves game and archive / '+id);
    await filmNaturalEnd(id);filmAssert(filmPlayer.ended&&filmDialog.dataset.state==='ended','actual 8x playback reaches trusted natural ended / '+id);
    filmAssert(!endingFilmSession.isolated&&audio.paused===oldPause&&audio.journalOpen===oldJournal,'natural ended restores original audio / '+id);
    filmAssert(filmSnapshot()===before,'ending event does not settle again / '+id);
    if(id==='embers'){
      filmPlayer.playbackRate=1;await filmPlayer.play();await new Promise(resolve=>setTimeout(resolve,220));
      filmAssert(!filmPlayer.paused&&filmPlayer.currentTime>0&&endingFilmSession.isolated&&filmDialog.dataset.state==='playing','native video play after ended replays and re-isolates');
      filmAssert(audio.orchestra.paused&&audio.ambient.paused&&!audio.orchestra.current&&!audio.ambient.current,'native replay pauses score and ambience sources');
      filmLog('native-replay-buses-sample');
      // Chrome may retain a cached AudioParam.value on an inactive branch with
      // no source. Measure rendered master samples instead of mistaking that
      // getter for a live signal. This probe creates no source or audible signal.
      const filmMixStart=filmDebug(),filmMixAnalyser=audio.ctx.createAnalyser();filmMixAnalyser.fftSize=2048;audio.master.connect(filmMixAnalyser);
      const filmMixSamples=new Float32Array(filmMixAnalyser.fftSize);let filmMixPeak=0;
      try{for(let i=0;i<6;i++){await new Promise(resolve=>setTimeout(resolve,40));filmMixAnalyser.getFloatTimeDomainData(filmMixSamples);for(const sample of filmMixSamples)filmMixPeak=Math.max(filmMixPeak,Math.abs(sample));}}
      finally{audio.master.disconnect(filmMixAnalyser);filmMixAnalyser.disconnect();}
      filmAudioMixMeasurements.push({scenario:'native replay after actual ended',start:filmMixStart,end:filmDebug(),sampleWindows:6,samplesPerWindow:2048,originalMasterPeak:filmMixPeak,limit:.00001});
      filmAssert(filmMixPeak<.00001&&audio.master.gain.value<.001,'native replay rendered original audio output is silent');
      filmAssert(filmSnapshot()===before,'native replay leaves simulation and archive unchanged');
    }
    filmClose.click();await filmTask();filmAssert(filmPlayer.paused&&!filmPlayer.hasAttribute('src'),'close releases source / '+id);
    if(id==='embers')filmAssert(!endingFilmSession.isolated&&audio.paused===oldPause&&audio.journalOpen===oldJournal&&!audio.orchestra.paused&&!audio.ambient.paused,'close after native replay restores original sound');
  }
  filmAssert(endingAsset('epilogue')===endingAsset('film-embers'),'legacy epilogue uses same 720p embers bytes');
  filmMainPage('embers');endingFilm.click();filmDialog.dispatchEvent(new Event('close'));filmAssert(endingFilmSession.active&&filmDialog.open&&filmPlayer.hasAttribute('src'),'delayed prior close event cannot release reopened film');filmPlayer.dispatchEvent(new Event('ended'));
  filmAssert(filmDialog.dataset.state==='ended'&&!endingFilmSession.isolated,'synthetic ended event verifies UI restoration only');filmClose.click();await filmTask();
  const finaleReel=STORY_REELS.find(reel=>reel.id==='finale');
  for(const id of ['throne','night','embers']){
    creatorMode=false;storyPhase='theater';storyPanels=finaleReel.pages;setMode('intro');const index=storyPanels.findLastIndex(panel=>panel.picture.phase===id&&panel.picture.index===ENDING_FILMS[id].pages-1);showStory(index);
    filmAssert(!endingFilm.hidden&&endingFilm.dataset.ending===id,'theater final-page entry / '+id);
    creatorMode=true;showStory(index);filmAssert(endingFilm.hidden&&endingFilm.disabled,'creator disables CG / '+id);endingFilm.click();filmAssert(!filmDialog.open,'creator cannot launch media / '+id);
  }
  filmMainPage('night');preferences.value={...preferences.value,muted:true,musicVolume:0};applyPreferences();endingFilm.click();await filmDecoded();filmAssert(filmPlayer.muted&&filmPlayer.volume===0,'global mute and zero music volume reach CG');
  filmSkip.click();await filmTask();filmAssert(!filmDialog.open&&!endingFilmSession.isolated,'skip closes and restores sound');
  filmMainPage('throne');endingFilm.click();filmPlayer.dispatchEvent(new Event('error'));filmAssert(filmDialog.dataset.state==='error'&&filmStatus.textContent.includes('静态分镜')&&!endingFilmSession.isolated,'failure is readable with storyboard fallback');filmClose.click();await filmTask();
  preferences.value={...preferences.value,muted:false,musicVolume:.25,reducedMotion:true};applyPreferences();filmMainPage('embers');const before=filmSnapshot();endingFilm.click();
  filmAssert(filmDialog.dataset.state==='poster'&&!filmPlayer.hasAttribute('src')&&!filmPoster.hidden&&filmTranscript.open&&!endingFilmSession.isolated,'reduced motion opens static storyboard without autoplay');
  filmReplay.click();await filmDecoded();filmAssert(endingFilmSession.isolated,'reduced motion explicit play is allowed');filmDialog.dispatchEvent(new Event('cancel',{cancelable:true}));await filmTask();
  filmAssert(!filmDialog.open&&!endingFilmSession.isolated&&filmSnapshot()===before,'Escape closes with no simulation writes');
  return {ok:true,assertions:filmChecks.length,checks:filmChecks,actualPlayback:filmActualPlayback,audioMixMeasurements:filmAudioMixMeasurements,trace:filmTrace,playbackBoundary:'All three videos played through their complete timeline to trusted native ended events at 8x. This is accelerated decoder and lifecycle verification, not a human audio or original-speed pacing assessment. Original-audio isolation is verified from rendered master samples; inactive source-free branches may expose cached AudioParam gain values.',errors:window.__filmErrors};
}
filmQaMain().then(result=>{const pre=document.createElement('pre');pre.textContent='@@FILMS@@'+JSON.stringify(result)+'@@ENDFILMS@@';document.body.append(pre);}).catch(error=>{const pre=document.createElement('pre');pre.textContent='@@FILMS@@'+JSON.stringify({ok:false,error:error.message,stack:error.stack,checks:filmChecks,actualPlayback:filmActualPlayback,audioMixMeasurements:filmAudioMixMeasurements,diagnostic:filmDebug(),trace:filmTrace,errors:window.__filmErrors})+'@@ENDFILMS@@';document.body.append(pre);});
`;
const filmQaEnd=filmQaBundle.lastIndexOf('</script>'),filmQaPath=path.join(filmQaDir,'ending-films.html');writeFileSync(filmQaPath,filmQaBundle.slice(0,filmQaEnd)+filmQaProbe+filmQaBundle.slice(filmQaEnd));
console.log('CG专项校验页：'+filmQaPath);if(process.argv.includes('--prepare'))process.exit(0);
// Wall-clock CDP wait: virtual time can expire while a real media worker is
// still decoding, which would incorrectly report a failed/incomplete film.
const filmQaChrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--window-size=1440,900','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+path.join(filmQaDir,'ending-films-cdp-'+process.pid),pathToFileURL(filmQaPath).href],{stdio:['ignore','ignore','pipe'],windowsHide:true});
let filmQaStderr='',filmQaWs,filmQaDom,filmQaSpawnError;filmQaChrome.stderr.on('data',chunk=>filmQaStderr+=chunk);filmQaChrome.on('error',error=>filmQaSpawnError=error);
try{
  const filmQaSleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  for(let i=0;i<100&&!filmQaStderr.includes('DevTools listening on');i++){if(filmQaSpawnError)throw filmQaSpawnError;await filmQaSleep(100);}
  const filmQaPort=filmQaStderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)?.[1];if(!filmQaPort)throw Error('CG Chrome CDP未就绪');
  const filmQaTabs=await(await fetch('http://127.0.0.1:'+filmQaPort+'/json/list')).json(),filmQaTab=filmQaTabs.find(tab=>tab.type==='page');if(!filmQaTab)throw Error('CG Chrome页面未就绪');
  filmQaWs=new WebSocket(filmQaTab.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{filmQaWs.onopen=resolve;filmQaWs.onerror=reject;});
  const filmQaPending=new Map();let filmQaSerial=0;
  filmQaWs.onmessage=event=>{const response=JSON.parse(event.data);if(response.id){filmQaPending.get(response.id)?.(response);filmQaPending.delete(response.id);}};
  const filmQaCall=(method,params={})=>new Promise((resolve,reject)=>{const id=++filmQaSerial,timer=setTimeout(()=>{filmQaPending.delete(id);reject(Error('CG CDP response timeout'));},5000);filmQaPending.set(id,response=>{clearTimeout(timer);resolve(response);});filmQaWs.send(JSON.stringify({id,method,params}));});
  const filmQaDeadline=Date.now()+60000;
  while(Date.now()<filmQaDeadline){
    const filmQaResponse=await filmQaCall('Runtime.evaluate',{expression:'document.body?.innerText.includes("@@FILMS@@")?document.documentElement.outerHTML:null',returnByValue:true});
    if(filmQaResponse.result?.result?.value){filmQaDom=filmQaResponse.result.result.value;break;}await filmQaSleep(100);
  }
  if(!filmQaDom)throw Error('CG真实媒体校验60秒未结束');
}finally{if(filmQaWs?.readyState===1){filmQaWs.send(JSON.stringify({id:99999,method:'Browser.close'}));filmQaWs.close();}filmQaChrome.kill();}
const filmQaMatch=filmQaDom.match(/@@FILMS@@({[\s\S]*?})@@ENDFILMS@@/);if(!filmQaMatch){console.error('CG校验未完成');process.exit(1);}
const filmQaReport=JSON.parse(filmQaMatch[1].replaceAll('&quot;','"').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>'));writeFileSync(path.join(filmQaDir,'ending-films-report.json'),JSON.stringify(filmQaReport,null,2));console.log(filmQaReport);if(!filmQaReport.ok||filmQaReport.errors.length)process.exit(1);
