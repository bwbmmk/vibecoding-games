// The offline builder injects the same locally edited files used in development.
export const EMBEDDED_SCORE = null;
export const SCORE_TRACKS = {
  ash:{file:'ash.mp3',title:'The Long Dark',artist:'Scott Buckley',gain:.82},
  village:{file:'village.mp3',title:'Undertow',artist:'Scott Buckley',gain:.82},
  domains:{file:'domains.mp3',title:'Titan',artist:'Scott Buckley',gain:.82},
  memory:{file:'memory.mp3',title:'Reverie',artist:'Scott Buckley',gain:.82},
  pursuit:{file:'pursuit.mp3',title:'Juggernaut',artist:'Scott Buckley',gain:.82},
  king1:{file:'king1.mp3',title:'Juggernaut · 王战第一阶段',artist:'Scott Buckley',gain:.82},
  king2:{file:'king2.mp3',title:'Legionnaire · 王战第二阶段',artist:'Scott Buckley',gain:.86},
  king3:{file:'king3.mp3',title:'Legionnaire · 王战第三阶段',artist:'Scott Buckley',gain:.9},
  embers:{file:'embers.mp3',title:'Last and First Light',artist:'Scott Buckley',gain:.8},
  'sfx-stone':{file:'sfx-stone.ogg',kind:'sfx',gain:.36},
  'sfx-metal':{file:'sfx-metal.ogg',kind:'sfx',gain:.32},
  'sfx-glass':{file:'sfx-glass.ogg',kind:'sfx',gain:.3},
  'sfx-cloth':{file:'sfx-cloth.ogg',kind:'sfx',gain:.42},
  'ambience-wind':{file:'ambience-wind.ogg',kind:'ambience',gain:.085},
  'ambience-sea':{file:'ambience-sea.ogg',kind:'ambience',gain:.11},
};

export function sceneScore({levelId='prologue',mode='running',bossStage=null,ending=false,battle=false}={}){
  if(ending)return 'embers';
  if(mode==='menu')return 'ash';
  if(bossStage!==null)return ['king1','king2','king3'][Math.max(0,Math.min(2,bossStage))];
  if(battle||['boss-practice','covenant-boss-practice','dawn-boss-practice'].includes(levelId))return 'king1';
  if(levelId==='dawn')return 'pursuit';
  return {prologue:'ash',district:'village',covenant:'domains',fate:'memory',finale:'pursuit'}[levelId]||'ash';
}

export function sceneAmbience({levelId='prologue',chapter=0,sceneName=''}={}){
  return ['ferry','tideHarbor'].includes(sceneName)||(levelId==='district'&&chapter===2)||(levelId==='covenant'&&chapter===1)?'ambience-sea':'ambience-wind';
}

// MP3 decode is serialized: fast scene changes cannot start an unbounded number
// of expensive decodes. Ready PCM is LRU bounded by count AND actual byte size.
export class ScoreBufferCache {
  constructor(maxEntries=4,maxBytes=80*1024*1024){this.maxEntries=maxEntries;this.maxBytes=maxBytes;this.ready=new Map();this.pending=new Map();this.bytes=0;this.decodeQueue=Promise.resolve();}
  async get(ctx,id,signal){
    if(signal?.aborted)throw new Error('Score request cancelled');
    if(this.ready.has(id)){const hit=this.ready.get(id);this.ready.delete(id);this.ready.set(id,hit);return hit.buffer;}
    const old=this.pending.get(id);if(old&&!old.signal?.aborted)return old.promise;
    const entry={signal};
    entry.promise=this.load(ctx,id,signal).then(buffer=>{
      if(signal?.aborted)throw new Error('Score request cancelled');
      const bytes=(buffer.length||Math.ceil(buffer.duration*(buffer.sampleRate||44100)))*(buffer.numberOfChannels||2)*4;
      if(bytes<=this.maxBytes){this.ready.set(id,{buffer,bytes});this.bytes+=bytes;while(this.ready.size>this.maxEntries||this.bytes>this.maxBytes){const key=this.ready.keys().next().value;this.bytes-=this.ready.get(key).bytes;this.ready.delete(key);}}
      return buffer;
    }).finally(()=>{if(this.pending.get(id)===entry)this.pending.delete(id);});
    this.pending.set(id,entry);return entry.promise;
  }
  async load(ctx,id,signal){
    const spec=SCORE_TRACKS[id];if(!spec)throw new Error('Unknown score asset');
    let data;
    if(EMBEDDED_SCORE?.[id]){const raw=atob(EMBEDDED_SCORE[id]),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);data=bytes.buffer;}
    else{const response=await fetch(new URL(`../assets/music/score/${spec.file}`,import.meta.url),{signal});if(!response.ok)throw new Error('Score asset unavailable');data=await response.arrayBuffer();}
    const decode=this.decodeQueue.catch(()=>{}).then(()=>{if(signal?.aborted)throw new Error('Score request cancelled');return ctx.decodeAudioData(data);});
    this.decodeQueue=decode.then(()=>undefined,()=>undefined);return decode;
  }
}

export function loadScoreAsset(ctx,id,cache,signal){return cache.get(ctx,id,signal);}

// A quiet, independent effects layer. It never changes or masks the selected
// music cue, and failures are deliberately silent. Native looping saves nodes.
export class AmbientPlayer {
  constructor(ctx,bus,{cache=new ScoreBufferCache(2,16*1024*1024)}={}){
    this.ctx=ctx;this.bus=bus;this.cache=cache;this.nodes=new Set();this.generation=0;this.id=null;this.buffer=null;this.current=null;this.offset=0;this.enabled=true;this.paused=false;this.battle=false;
  }
  async select(id){
    if(id===this.id&&(this.buffer||this.loading))return;
    this.abort?.abort();this.abort=new AbortController();const generation=++this.generation;this.id=id;this.buffer=null;this.offset=0;this.loading=true;
    try{const buffer=await loadScoreAsset(this.ctx,id,this.cache,this.abort.signal);if(generation!==this.generation||!this.enabled)return;this.buffer=buffer;if(!this.paused)this.start();}
    catch{if(generation===this.generation)this.clear(.3);}
    finally{if(generation===this.generation)this.loading=false;}
  }
  retire(node,fade=.35){if(!node)return;const now=this.ctx.currentTime;node.gain.gain.cancelScheduledValues(now);node.gain.gain.setTargetAtTime(0,now,Math.max(.005,fade/3));try{node.source.stop(now+fade);}catch{}}
  clear(fade=.05){for(const node of this.nodes)this.retire(node,fade);this.current=null;}
  start(){
    if(!this.buffer||!this.enabled||this.paused)return;
    for(const node of this.nodes)if(node!==this.current){try{node.source.stop();}catch{}node.source.disconnect();node.gain.disconnect();this.nodes.delete(node);}
    this.retire(this.current);
    const source=this.ctx.createBufferSource(),gain=this.ctx.createGain(),node={source,gain,id:this.id,at:this.ctx.currentTime,offset:this.offset,buffer:this.buffer};
    source.buffer=this.buffer;source.loop=true;source.playbackRate.value=1;gain.gain.value=0;source.connect(gain);gain.connect(this.bus);this.nodes.add(node);this.current=node;
    this.mix(this.battle);source.onended=()=>{source.disconnect();gain.disconnect();this.nodes.delete(node);if(this.current===node)this.current=null;};source.start(0,this.offset%this.buffer.duration);
  }
  mix(battle){this.battle=!!battle;if(this.current)this.current.gain.gain.setTargetAtTime(SCORE_TRACKS[this.current.id].gain*(battle?.28:1),this.ctx.currentTime,.25);}
  pause(paused){if(this.paused===paused)return;this.paused=paused;if(paused){const node=this.current;if(node&&node.id===this.id)this.offset=(node.offset+Math.max(0,this.ctx.currentTime-node.at))%node.buffer.duration;this.clear();}else this.start();}
  stop(){this.enabled=false;this.abort?.abort();this.generation++;this.loading=false;this.clear(.04);}
}

export class OrchestralPlayer {
  constructor(ctx,bus,{cache=new ScoreBufferCache(),onStatus=()=>{},fade=1.6}={}){
    this.ctx=ctx;this.bus=bus;this.cache=cache;this.onStatus=onStatus;this.fade=fade;
    this.nodes=new Set();this.generation=0;this.id=null;this.buffer=null;this.current=null;this.offset=0;this.paused=false;this.enabled=true;this.status='idle';
  }
  async select(id,{restart=false}={}){
    if(!restart&&id===this.id&&(this.buffer||this.status==='loading'))return;
    this.abort?.abort();this.abort=new AbortController();const generation=++this.generation;
    this.id=id;this.buffer=null;this.offset=0;this.status='loading';this.onStatus(id,'loading');
    try{
      const buffer=await loadScoreAsset(this.ctx,id,this.cache,this.abort.signal);
      if(generation!==this.generation||!this.enabled)return;
      if(!(buffer.duration>this.fade*2))throw new Error('Score clip is too short');
      this.buffer=buffer;this.status='ready';
      if(!this.paused)this.start(0);
      this.onStatus(id,'ready');
    }catch(error){
      if(generation!==this.generation||!this.enabled)return;
      this.status='failed';this.fadeAll(.35);this.onStatus(id,'failed');
    }
  }
  ramp(param,value,at,duration){param.cancelScheduledValues(at);param.setValueAtTime(param.value,at);if(param.linearRampToValueAtTime)param.linearRampToValueAtTime(value,at+duration);else param.setTargetAtTime(value,at,duration/3);}
  fadeNode(node,at,duration){
    if(!node)return;node.stopping=true;this.ramp(node.gain.gain,0,at,duration);try{node.source.stop(at+duration+.02);}catch{}
  }
  fadeAll(duration=0){const now=this.ctx.currentTime;for(const node of this.nodes)this.fadeNode(node,now,duration);this.current=null;}
  start(offset=0,at=this.ctx.currentTime+.02){
    if(!this.buffer||!this.enabled||this.paused)return;
    // A rapid sequence of chapter changes retains only the incoming/outgoing
    // pair. Already-fading tracks are silenced immediately before a new pair.
    for(const node of this.nodes)if(node!==this.current){try{node.source.stop();}catch{}node.source.disconnect();node.gain.disconnect();this.nodes.delete(node);}
    const source=this.ctx.createBufferSource(),gain=this.ctx.createGain(),buffer=this.buffer;
    source.buffer=buffer;source.playbackRate.value=1;source.connect(gain);gain.connect(this.bus);
    const fade=Math.min(this.fade,(buffer.duration-offset)/2),node={source,gain,id:this.id,buffer,at,offset,fade,end:at+buffer.duration-offset,stopping:false};
    gain.gain.setValueAtTime(0,at);if(gain.gain.linearRampToValueAtTime)gain.gain.linearRampToValueAtTime(SCORE_TRACKS[this.id].gain,at+fade);else gain.gain.setTargetAtTime(SCORE_TRACKS[this.id].gain,at,fade/3);
    this.fadeNode(this.current,at,fade);this.nodes.add(node);this.current=node;
    source.onended=()=>{source.disconnect();gain.disconnect();this.nodes.delete(node);if(this.current===node)this.current=null;};
    source.start(at,offset);return node;
  }
  tick(){
    if(this.paused||!this.enabled||!this.current||!this.buffer||this.current.id!==this.id)return;
    const seam=this.current.end-this.current.fade;
    if(this.ctx.currentTime+.25>=seam)this.start(0,Math.max(this.ctx.currentTime+.01,seam));
  }
  pause(paused){
    if(this.paused===paused)return;this.paused=paused;
    if(paused){const now=this.ctx.currentTime,n=[...this.nodes].filter(node=>node.id===this.id&&node.at<=now&&node.end>now).sort((a,b)=>b.at-a.at)[0]||this.current;if(n&&n.id===this.id)this.offset=Math.min(n.buffer.duration-.01,n.offset+Math.max(0,now-n.at));this.fadeAll(.035);}
    else if(this.enabled&&this.buffer)this.start(this.offset);
  }
  stop(){this.enabled=false;this.abort?.abort();this.generation++;this.fadeAll(.08);this.status='idle';}
}
