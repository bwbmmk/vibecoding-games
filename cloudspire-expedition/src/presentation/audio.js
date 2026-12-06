/* Cloudspire audio studio — original procedural score and synthesis, no assets or network. */
(function (root) {
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
 const midi=n=>440*Math.pow(2,(n-69)/12);
 const THEMES={
  factory:{bpm:108,root:45,chords:[0,5,3,7],melody:[12,19,15,22,19,15,10,17,12,19,24,22,19,15,17,10],color:1800},
  lava:{bpm:98,root:38,chords:[0,1,5,3],melody:[12,15,19,13,12,10,7,10,12,19,20,19,15,13,10,7],color:1150},
  sky:{bpm:118,root:50,chords:[0,7,5,3],melody:[19,24,22,19,15,17,22,19,24,26,22,19,17,15,14,17],color:2700}
 };
 const state={context:null,volume:.7,sfxLevel:.8,musicLevel:.7,muted:false,music:true,paused:false,hidden:!!root.document?.hidden,
  scene:'factory',mode:'explore',intensity:0,musicWanted:false,step:0,next:0,timer:null,voices:0,events:0,dropped:0};
 const nodes={},active=new Set(),last=new Map();
 let noiseBuffer=null,randomSeed=348701;
 function random(){randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296;}
 function smooth(param,value,time=.035){const c=state.context;if(!param||!c)return;param.cancelScheduledValues(c.currentTime);param.setTargetAtTime(value,c.currentTime,time);}
 function audible(){return state.context&&!state.muted&&!state.paused&&!state.hidden&&state.volume>0;}
 function makeGain(value=1){const n=state.context.createGain();n.gain.value=value;return n;}
 function build(){
  const c=state.context;
  nodes.master=makeGain(0);nodes.sfx=makeGain(.72);nodes.music=makeGain(0);nodes.duck=makeGain(1);
  nodes.compressor=c.createDynamicsCompressor();Object.assign(nodes.compressor.threshold,{value:-17});
  nodes.compressor.knee.value=20;nodes.compressor.ratio.value=5;nodes.compressor.attack.value=.004;nodes.compressor.release.value=.18;
  nodes.highpass=c.createBiquadFilter();nodes.highpass.type='highpass';nodes.highpass.frequency.value=32;
  nodes.sfx.connect(nodes.highpass);nodes.music.connect(nodes.duck);nodes.duck.connect(nodes.highpass);
  nodes.highpass.connect(nodes.compressor);nodes.compressor.connect(nodes.master);nodes.master.connect(c.destination);
  // A quiet short diffusion tail gives the score space without washing out combat cues.
  nodes.reverb=c.createConvolver();const ir=c.createBuffer(2,Math.ceil(c.sampleRate*.64),c.sampleRate);
  for(let ch=0;ch<2;ch++){const data=ir.getChannelData(ch);for(let i=0;i<data.length;i++)data[i]=(random()*2-1)*Math.pow(1-i/data.length,3.4)*.24;}
  nodes.reverb.buffer=ir;nodes.wet=makeGain(.13);nodes.music.connect(nodes.reverb);nodes.reverb.connect(nodes.wet);nodes.wet.connect(nodes.highpass);
  noiseBuffer=c.createBuffer(1,c.sampleRate,c.sampleRate);const data=noiseBuffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=random()*2-1;
  applyMix();
 }
 function applyMix(){
  if(!state.context)return;
  smooth(nodes.master.gain,audible()?state.volume*.72:0,.025);
  smooth(nodes.sfx.gain,state.sfxLevel*.85);
  smooth(nodes.music.gain,state.music&&state.musicWanted?state.musicLevel*.5:0,.16);
 }
 function unlock(){
  try{if(!state.context){const Constructor=root.AudioContext||root.webkitAudioContext;if(!Constructor)return null;state.context=new Constructor();build();}
   if(!state.hidden&&state.context.state==='suspended')Promise.resolve(state.context.resume()).catch(()=>{});
   applyMix();if(state.musicWanted)ensureTimer();return state.context;
  }catch{return null;}
 }
 function voice(kind,freq,duration,volume,options={}){
  const c=state.context;if(!c||state.voices>=64){state.dropped++;return;}
  const when=Math.max(c.currentTime,options.when||c.currentTime),dur=clamp(duration,.01,4),gain=makeGain(0);
  let source,filter,panner;
  if(kind==='noise'){source=c.createBufferSource();source.buffer=noiseBuffer;source.loop=true;filter=c.createBiquadFilter();filter.type=options.filter||'bandpass';filter.frequency.value=freq;filter.Q.value=options.q||.75;source.connect(filter);filter.connect(gain);}
  else{source=c.createOscillator();source.type=kind;source.frequency.setValueAtTime(Math.max(20,freq),when);
   if(options.end)source.frequency.exponentialRampToValueAtTime(Math.max(20,options.end),when+dur);source.detune.value=options.detune||0;source.connect(gain);}
  const peak=clamp(volume,0,.4),attack=Math.min(dur*.25,options.attack||.003);
  gain.gain.setValueAtTime(.00001,when);gain.gain.exponentialRampToValueAtTime(Math.max(.00002,peak),when+attack);
  gain.gain.exponentialRampToValueAtTime(.00001,when+dur);
  if(c.createStereoPanner){panner=c.createStereoPanner();panner.pan.value=clamp(options.pan||0,-.8,.8);gain.connect(panner);panner.connect(options.music?nodes.music:nodes.sfx);}
  else gain.connect(options.music?nodes.music:nodes.sfx);
  const entry={source,gain,filter,panner,music:!!options.music};active.add(entry);state.voices++;
  source.onended=()=>{if(!active.delete(entry))return;state.voices--;for(const n of [source,gain,filter,panner])if(n)try{n.disconnect();}catch{}};
  source.start(when);source.stop(when+dur+.018);
 }
 function tone(freq,dur=.08,type='triangle',vol=.035,end=0){if(audible())voice(type,freq,dur,clamp(vol*1.65,0,.18),{end});}
 function stopVoices(musicOnly=false){for(const v of active){if(musicOnly&&!v.music)continue;try{v.gain.gain.cancelScheduledValues(state.context.currentTime);v.gain.gain.setTargetAtTime(.00001,state.context.currentTime,.009);v.source.stop(state.context.currentTime+.045);}catch{}}}
 function duck(amount=.72){const c=state.context;if(!c)return;nodes.duck.gain.cancelScheduledValues(c.currentTime);nodes.duck.gain.setTargetAtTime(amount,c.currentTime,.008);nodes.duck.gain.setTargetAtTime(1,c.currentTime+.09,.12);}
 function play(event,options={}){
  if(!audible())return false;
  const c=state.context,now=c.currentTime;
  const cooldown={weapon:.035,impact:.045,kill:.055,pickup:.065,warning:.23,land:.14,jump:.1,melee:.09,explosion:.12}[event]||.07;
  const key=event==='weapon'?event+':'+(options.weapon||'rifle'):event;
  if(now-(last.get(key)??-Infinity)<cooldown||state.voices>52){state.dropped++;return false;}
  last.set(key,now);state.events++;
  const pan=clamp(options.pan||0,-.8,.8),base={pan};
  const t=(f,d,v=.08,type='triangle',end=0,delay=0)=>voice(type,f,d,v,{...base,end,when:now+delay});
  const n=(f,d,v=.1,filter='bandpass',delay=0)=>voice('noise',f,d,v,{...base,filter,when:now+delay});
  switch(event){
   case 'weapon':{
    const w=String(options.weapon||'rifle'),pattern=String(options.pattern||'');
    if(/rail|beam|charge|laser/.test(w+' '+pattern)){t(960,.14,.075,'sine',120);t(1800,.045,.035,'triangle',240);n(4200,.035,.04);}
    else if(/shotgun|revolver|explosive|launcher|spread/.test(w+' '+pattern)){t(150,.15,.17,'triangle',38);n(1050,.13,.16,'lowpass');n(4100,.024,.07);}
    else if(/micro|smg|burst|pulse/.test(w)){t(410,.052,.065,'triangle',120);n(2300,.037,.075);t(95,.06,.05,'sine',48);}
    else{n(2500,.052,.1);t(185,.075,.09,'triangle',55);t(870,.024,.027,'square',260);}
    duck(.79);break;}
   case 'impact':n(options.heavy?900:2900,options.heavy?.09:.04,options.heavy?.12:.055);t(options.heavy?130:620,.055,.045,'triangle',80);break;
   case 'melee':n(1500,.13,.1);t(options.weapon==='baton'?690:240,.12,.055,'sine',options.weapon==='baton'?130:65);break;
   case 'jump':t(190,.12,.055,'sine',470);n(2200,.045,.022);break;
   case 'land':n(600,.08,.065,'lowpass');t(95,.07,.06,'sine',45);break;
   case 'dash':n(2600,.15,.085);t(300,.13,.04,'sine',850);break;
   case 'riposte':
    duck(.54);n(3400,.085,.095);t(148,.17,.105,'triangle',47);
    t(740,.16,.075,'sine',990,.015);t(1480,.29,.042,'sine',0,.063);break;
   case 'swap':n(3400,.025,.05);t(300,.055,.035,'triangle',490);break;
   case 'reload':n(1700,.045,.07);n(2900,.035,.045,'bandpass',.13);t(210,.035,.035);break;
   case 'reloadDone':n(2300,.04,.065);t(710,.065,.045,'sine',1050);break;
   case 'hurt':t(135,.23,.14,'sawtooth',42);n(750,.14,.13,'lowpass');duck(.42);break;
   case 'kill':t(175,.11,.09,'triangle',47);n(1700,.08,.055);break;
   case 'explosion':n(450,.45,.2,'lowpass');t(100,.38,.19,'sine',25);n(3100,.08,.08);duck(.42);break;
   case 'warning':t(790,.1,.065,'sine',640);t(790,.1,.05,'sine',640,.16);break;
   case 'checkpoint':[0,4,7,12].forEach((x,i)=>t(midi(67+x),.38,.06,'sine',0,i*.075));break;
   case 'pickup':t(990,.1,.04,'sine');t(1480,.13,.03,'sine',0,.045);break;
   case 'skill':[0,7,12,19].forEach((x,i)=>t(midi(50+x),.32,.065,'triangle',0,i*.045));n(2400,.23,.05);duck(.65);break;
   case 'victory':[0,4,7,12,7,16].forEach((x,i)=>t(midi(60+x),.58,.075,'triangle',0,i*.14));break;
   case 'defeat':[0,-3,-7,-12].forEach((x,i)=>t(midi(57+x),.56,.075,'triangle',0,i*.19));break;
   default:t(600,.06,.035,'sine',800);
  }
  return true;
 }
 function scoreStep(step,when){
  const theme=THEMES[state.scene]||THEMES.factory,bar=Math.floor(step/16)%8,s=step%16;
  const chord=theme.chords[Math.floor(bar/2)],base=theme.root+chord;
  const intensity=state.mode==='boss'?Math.max(.8,state.intensity):state.mode==='combat'?Math.max(.4,state.intensity):state.intensity*.65;
  const beat=60/theme.bpm,notes=(f,d,v,type='sine',pan=0)=>voice(type,f,d,v,{when,music:true,pan,attack:.012});
  // Eight-bar composition: sustained minor/add9 pads, syncopated bass, answering motifs.
  if(s===0){[0,7,15,26].forEach((offset,i)=>notes(midi(base+12+offset),beat*3.7,.024,i%2?'triangle':'sine',(i-1.5)*.28));}
  if(s%4===0||intensity>.35&&s%4===3){notes(midi(base+(s===12?7:0)),beat*(s%4===3?.22:.6),.12,'triangle',-.08);}
  const leadStep=(s+bar*2)%16;
  if(s%2===0&&(bar%2===0||s<12)){const note=theme.root+theme.melody[leadStep]+(bar>=4?12:0);notes(midi(note),beat*.56,.042,'sine',.3);notes(midi(note+12),beat*.36,.009,'triangle',-.35);}
  // Leave space between lead phrases for each region's answering instrument.
  if(bar%2===1){
   if(state.scene==='sky'&&(s===9||s===14)){
    const bell=midi(base+(s===9?26:31));
    notes(bell,beat*1.4,.052,'sine',-.38);notes(bell*2.01,beat*.42,.015,'sine',-.23);
   }
   if(state.scene==='factory'&&[3,10,14].includes(s)){
    const mallet=midi(base+(s===10?19:12));
    notes(mallet,beat*.48,.054,'triangle',-.25);notes(mallet*2.73,beat*.19,.013,'sine',.14);
   }
   if(state.scene==='lava'&&(s===2||s===11)){
    notes(midi(base+(s===2?7:3)),beat*1.6,.071,'sine',-.2);
    notes(midi(base+(s===2?19:15)),beat*1.1,.026,'triangle',.22);
   }
  }
  if(state.mode==='boss'&&bar%2===1&&s>=12){
   const pitch=midi(base+[7,10,12,7][s-12]);
   voice('triangle',pitch*2,beat*.25,.06,{when,music:true,end:pitch,pan:-.15});
  }
  if(intensity>.18){
   if(s%4===0||intensity>.7&&s===10)voice('sine',115,.17,.15,{when,music:true,end:39});
   if(s===4||s===12){voice('noise',1800,.095,.067,{when,music:true,pan:.12});voice('triangle',180,.075,.045,{when,music:true,end:75});}
   if(s%2===0||intensity>.7)voice('noise',theme.color+3600,.025,s%4===2?.027:.016,{when,music:true,filter:'highpass',pan:s%4===0?-.35:.35});
  }
  if(intensity>.65&&s%2===1)notes(midi(base+24+[0,7,12,15][Math.floor(s/2)%4]),beat*.2,.024,'triangle',s%4===1?-.5:.5);
 }
 function schedule(){
  const c=state.context;if(!c||!audible()||!state.music||!state.musicWanted||c.state!=='running')return;
  // Reset after an interrupted clock: never catch up a backlog of missed notes.
  if(state.next<c.currentTime-.1)state.next=c.currentTime+.045;
  let count=0;while(state.next<c.currentTime+.16&&count++<8){scoreStep(state.step,state.next);state.step=(state.step+1)%128;state.next+=60/THEMES[state.scene].bpm/4;}
 }
 function ensureTimer(){if(!state.context||state.timer||!state.musicWanted||!state.music||state.paused||state.hidden||state.muted)return;state.next=state.context.currentTime+.04;state.timer=root.setInterval(schedule,55);schedule();}
 function clearTimer(){if(state.timer!==null){root.clearInterval(state.timer);state.timer=null;}}
 function startMusic(){state.musicWanted=true;applyMix();ensureTimer();}
 function stopMusic(){state.musicWanted=false;clearTimer();if(state.context){applyMix();stopVoices(true);}}
 function configure(options={}){
  if('muted'in options)state.muted=!!options.muted;
  if('music'in options)state.music=!!options.music;
  if('volume'in options)state.volume=clamp(options.volume,0,1);
  if('sfxLevel'in options)state.sfxLevel=clamp(options.sfxLevel,0,1);
  if('musicLevel'in options)state.musicLevel=clamp(options.musicLevel,0,1);
  applyMix();if(state.muted||!state.music){clearTimer();if(state.context)stopVoices(!state.muted);}else ensureTimer();
 }
 function setPaused(value){state.paused=!!value;applyMix();if(state.paused){clearTimer();if(state.context)stopVoices();}else ensureTimer();}
 function setScene(scene,mode='explore'){
  const next=THEMES[scene]?scene:'factory';if(state.scene!==next){state.scene=next;state.step=0;if(state.context)stopVoices(true);}
  state.mode=['explore','combat','boss'].includes(mode)?mode:'explore';
 }
 function setIntensity(value){state.intensity=clamp(value,0,1);}
 function visibility(){state.hidden=!!root.document.hidden;applyMix();if(state.hidden){clearTimer();if(state.context){stopVoices();Promise.resolve(state.context.suspend()).catch(()=>{});}}else if(state.context&&!state.paused){Promise.resolve(state.context.resume()).then(()=>ensureTimer()).catch(()=>{});}}
 if(root.document)root.document.addEventListener('visibilitychange',visibility);
 if(root.addEventListener)root.addEventListener('pagehide',()=>{clearTimer();if(state.context)stopVoices();});
 root.CloudAudio=Object.freeze({unlock,configure,setScene,setIntensity,startMusic,stopMusic,setPaused,play,legacyTone:tone,
  inspect:()=>({available:!!(root.AudioContext||root.webkitAudioContext),unlocked:!!state.context,contextState:state.context?.state||'locked',voices:state.voices,events:state.events,dropped:state.dropped,scene:state.scene,mode:state.mode,music:state.music,musicWanted:state.musicWanted,muted:state.muted,paused:state.paused,hidden:state.hidden,volume:state.volume,sfxLevel:state.sfxLevel,musicLevel:state.musicLevel,scheduled:state.step,timer:state.timer!==null})});
})(typeof window!=='undefined'?window:globalThis);
