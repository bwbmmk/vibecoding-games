/* Deterministic Web Audio contract tests; browser listening remains separate. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/presentation/audio.js'),'utf8');
let created=0,started=0,intervals=new Map(),listeners={},nextTimer=1,pending=[];
const param=()=>({value:0,setValueAtTime(v){assert(Number.isFinite(v));},exponentialRampToValueAtTime(v){assert(v>0&&Number.isFinite(v));},cancelScheduledValues(){},setTargetAtTime(v){assert(Number.isFinite(v));}});
function node(){created++;return{gain:param(),frequency:param(),detune:param(),pan:param(),Q:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),connect(){},disconnect(){},start(){started++;},stop(time){pending.push({node:this,time});}};}
class Context{
 constructor(){this.currentTime=0;this.sampleRate=8000;this.state='suspended';this.destination=node();}
 createGain(){return node();}createOscillator(){return node();}createBufferSource(){return node();}createBiquadFilter(){return node();}createStereoPanner(){return node();}createDynamicsCompressor(){return node();}createConvolver(){return node();}
 createBuffer(ch,length){const arrays=Array.from({length:ch},()=>new Float32Array(length));return{getChannelData:i=>arrays[i]};}
 resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}
}
const document={hidden:false,addEventListener:(name,fn)=>listeners[name]=fn};
const sandbox={AudioContext:Context,document,addEventListener:(name,fn)=>listeners[name]=fn,setInterval:(fn)=>{const id=nextTimer++;intervals.set(id,fn);return id;},clearInterval:id=>intervals.delete(id)};
vm.runInNewContext(source,sandbox);const audio=sandbox.CloudAudio;
assert.equal(audio.inspect().unlocked,false);audio.play('weapon');assert.equal(created,0,'no nodes before user unlock');
audio.configure({volume:.6});const context=audio.unlock();assert(context);assert.equal(context.state,'running');
audio.startMusic();assert.equal(intervals.size,1);audio.startMusic();assert.equal(intervals.size,1,'one scheduler only');
assert.equal(audio.play('weapon',{weapon:'rifle'}),true);assert.equal(audio.play('weapon',{weapon:'rifle'}),false,'burst rate limiting');
function advance(){context.currentTime+=2;const ended=pending.filter(p=>p.time<=context.currentTime);pending=pending.filter(p=>p.time>context.currentTime);for(const p of ended)p.node.onended?.();}
for(const event of ['impact','melee','jump','land','dash','swap','reload','reloadDone','hurt','kill','explosion','warning','checkpoint','pickup','skill','victory','defeat']){advance();assert.equal(audio.play(event,{heavy:true}),true,event);}
for(const weapon of ['rail','shotgun','micro','rifle']){advance();assert.equal(audio.play('weapon',{weapon}),true,weapon);}
advance();for(let i=0;i<100;i++)audio.legacyTone(440,.1);assert.equal(audio.inspect().voices,64,'hard voice budget');
advance();assert.equal(audio.inspect().voices,0,'ended voices disconnect and release budget');assert(started>100);
for(const scene of ['factory','lava','sky'])for(const mode of ['explore','combat','boss']){
 audio.setScene(scene,mode);audio.setIntensity(.9);
 for(let i=0;i<128;i++){advance();for(const tick of intervals.values())tick();assert(audio.inspect().voices<=64);}
}
audio.configure({muted:true});assert.equal(intervals.size,0);assert.equal(audio.play('weapon'),false);
audio.configure({muted:false});assert.equal(intervals.size,1);
audio.setPaused(true);assert.equal(intervals.size,0);audio.setPaused(false);assert.equal(intervals.size,1);
audio.setScene('lava','boss');audio.setIntensity(2);assert.equal(audio.inspect().scene,'lava');assert.equal(audio.inspect().mode,'boss');
audio.setScene('unknown');assert.equal(audio.inspect().scene,'factory');
document.hidden=true;listeners.visibilitychange();assert.equal(intervals.size,0);assert.equal(context.state,'suspended');assert.equal(audio.play('jump'),false);
document.hidden=false;listeners.visibilitychange();
setImmediate(()=>{
 assert.equal(context.state,'running');assert.equal(intervals.size,1);audio.configure({music:false});assert.equal(intervals.size,0);
 audio.stopMusic();audio.configure({music:true});assert.equal(intervals.size,0,'music disable/enable respects explicit stop');
 const silent={document:{addEventListener(){}},setInterval(){throw Error('unexpected timer');}};vm.runInNewContext(source,silent);assert.equal(silent.CloudAudio.unlock(),null);silent.CloudAudio.play('jump');
 console.log(`PASS: unlock, ${started} scheduled voices, caps, cooldowns, single scheduler, scenes, mute, pause, visibility, unavailable AudioContext`);
});
