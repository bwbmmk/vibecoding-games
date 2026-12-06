import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Atmosphere,ATMOSPHERE_LIMITS} from '../src/atmosphere.js';
import {SCENE_PLATES} from '../src/scene-art.js';

const SCENES=[...new Set(Object.keys(SCENE_PLATES))];
const INFO=Object.freeze({distance:12345,t:7.5,chapter:2,worldEnd:48000,mode:'running'});
const DRAW_OPS=new Set(['fill','stroke','fillRect','drawImage','strokeRect','putImageData']);

function checkArgs(args){
  for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg),'canvas argument must be finite: '+String(arg));
}
// Empty drawing context that records every call and checks numeric coordinates.
function counterCtx(){
  const calls=[],gradient={addColorStop(offset,color){assert.equal(typeof offset,'number');calls.push(['addColorStop',offset,color]);}};
  const target={calls,globalAlpha:1,lineWidth:1,fillStyle:'#000',strokeStyle:'#000'};
  return new Proxy(target,{
    get(object,key){
      if(key in object)return object[key];
      if(key==='createLinearGradient')return (...args)=>{checkArgs(args);calls.push(['createLinearGradient']);return gradient;};
      if(key==='createRadialGradient')return (...args)=>{checkArgs(args);calls.push(['createRadialGradient']);return gradient;};
      return (...args)=>{checkArgs(args);calls.push([String(key),...args]);};
    },
    set(object,key,value){object[key]=value;return true;},
  });
}
function countOps(calls,names=DRAW_OPS){return calls.filter(([name])=>names.has(name)).length;}
function countGradients(calls){return calls.filter(([name])=>name==='createLinearGradient'||name==='createRadialGradient').length;}

test('atmosphere module is DOM-free and safe to import in Node',()=>{
  const source=readFileSync(new URL('../src/atmosphere.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/\bdocument\b/);
  assert.doesNotMatch(source,/\bwindow\b/);
  assert.doesNotMatch(source,/createElement|querySelector|new Image\(|addEventListener|requestAnimationFrame/);
  assert.ok(Object.isFrozen(ATMOSPHERE_LIMITS));
  assert.equal(ATMOSPHERE_LIMITS.particles,ATMOSPHERE_LIMITS.dust+ATMOSPHERE_LIMITS.weather);
});

test('every scene draws finite geometry on a fake context without throwing',()=>{
  for(const name of [...SCENES,'unknownScene']){
    for(const [w,h] of [[1440,810],[960,600],[480,270]]){
      const atmosphere=new Atmosphere();
      assert.doesNotThrow(()=>{
        atmosphere.drawBack(counterCtx(),w,h,{...INFO,name});
        atmosphere.drawFore(counterCtx(),w,h,{...INFO,name});
      },name+' '+w+'x'+h);
    }
  }
});

test('missing or unknown info falls back by chapter and never throws',()=>{
  const atmosphere=new Atmosphere();
  assert.doesNotThrow(()=>atmosphere.drawBack(counterCtx(),1440,810));
  assert.doesNotThrow(()=>atmosphere.drawFore(counterCtx(),1440,810));
  assert.doesNotThrow(()=>atmosphere.drawBack(counterCtx(),NaN,NaN,{name:'unknown',distance:NaN,t:NaN,chapter:NaN,worldEnd:NaN}));
  assert.doesNotThrow(()=>atmosphere.drawFore(counterCtx(),NaN,NaN,{name:'unknown',distance:NaN,t:NaN,chapter:NaN,worldEnd:NaN}));
  for(const chapter of [0,1,2,3,4,5])assert.doesNotThrow(()=>atmosphere.drawBack(counterCtx(),1440,810,{name:'nope',chapter,t:3,distance:9000}));
  assert.equal(atmosphere.setReducedMotion(true),atmosphere);
  assert.equal(atmosphere.reducedMotion,true);
  assert.equal(new Atmosphere({reducedMotion:true}).reducedMotion,true);
});

test('per-call draw calls, shafts, fog bands, particles and gradients stay bounded',()=>{
  for(const name of SCENES){
    const atmosphere=new Atmosphere();
    const back=counterCtx();
    atmosphere.drawBack(back,1440,810,{...INFO,name});
    assert.ok(atmosphere.lastBack.shafts<=ATMOSPHERE_LIMITS.shafts,name+' shafts');
    assert.ok(atmosphere.lastBack.fogBands<=ATMOSPHERE_LIMITS.fogBands,name+' fog bands');
    assert.ok(countOps(back.calls)<=ATMOSPHERE_LIMITS.backDraws,name+' back draw calls '+countOps(back.calls));
    assert.ok(countGradients(back.calls)<=ATMOSPHERE_LIMITS.gradientsPerCall,name+' back gradients');

    const fore=counterCtx();
    atmosphere.drawFore(fore,1440,810,{...INFO,name});
    assert.ok(atmosphere.lastFore.particles<=ATMOSPHERE_LIMITS.particles,name+' particles '+atmosphere.lastFore.particles);
    assert.ok(countOps(fore.calls)<=ATMOSPHERE_LIMITS.foreDraws,name+' fore draw calls '+countOps(fore.calls));
    assert.equal(countGradients(fore.calls),0,name+' fore gradients');
  }
});

test('gradients are cached: the second identical call creates none',()=>{
  for(const name of SCENES){
    const atmosphere=new Atmosphere(),ctx=counterCtx();
    atmosphere.drawBack(ctx,1440,810,{...INFO,name});
    atmosphere.drawFore(ctx,1440,810,{...INFO,name});
    const created=countGradients(ctx.calls);
    const before=ctx.calls.length;
    atmosphere.drawBack(ctx,1440,810,{...INFO,name});
    atmosphere.drawFore(ctx,1440,810,{...INFO,name});
    const added=ctx.calls.slice(before);
    assert.equal(countGradients(added),0,name+' reused cached gradients');
    assert.ok(created>0,'cached gradients are still created once');
    assert.equal(countOps(added),countOps(ctx.calls.slice(0,before)),name+' same draw cost on a cache hit');
  }
});

test('reduced motion freezes drift while travel parallax still moves the scene',()=>{
  for(const name of ['ashCity','sanctuary','boneAbyss','quarter','windArchive','tideHarbor','harvestGranary','fateArchive','warGate','refugeHall','throneCity','dawnChest','finalGate']){
    const atmosphere=new Atmosphere({reducedMotion:true});
    const capture=(distance,t)=>{const c=counterCtx();atmosphere.drawBack(c,1440,810,{name,distance,t,chapter:2,worldEnd:48000});return c.calls;};
    assert.deepEqual(capture(16500,0),capture(16500,99),name+' back stays still while standing');
    assert.notDeepEqual(capture(16500,0),capture(17000,0),name+' back still follows world travel');
    const captureFore=(distance,t)=>{const c=counterCtx();atmosphere.drawFore(c,1440,810,{name,distance,t,chapter:2,worldEnd:48000});return c.calls;};
    assert.deepEqual(captureFore(16500,0),captureFore(16500,99),name+' fore stays still while standing');
    assert.notDeepEqual(captureFore(16500,0),captureFore(17400,0),name+' fore dust still follows world travel');
  }
});

test('dynamic atmosphere actually drifts when motion is allowed',()=>{
  const atmosphere=new Atmosphere();
  for(const name of ['ashCity','windArchive','tideHarbor','harvestGranary','throneCity','finalGate']){
    const capture=(fn,t)=>{const c=counterCtx();fn(c);return c.calls;};
    const backA=capture(c=>atmosphere.drawBack(c,1440,810,{name,distance:8000,t:0,chapter:2,worldEnd:48000}),0);
    const backB=capture(c=>atmosphere.drawBack(c,1440,810,{name,distance:8000,t:2.6,chapter:2,worldEnd:48000}),2.6);
    assert.notDeepEqual(backA,backB,name+' light shafts drift with time');
    const foreA=capture(c=>atmosphere.drawFore(c,1440,810,{name,distance:8000,t:0,chapter:2,worldEnd:48000}),0);
    const foreB=capture(c=>atmosphere.drawFore(c,1440,810,{name,distance:8000,t:2.6,chapter:2,worldEnd:48000}),2.6);
    assert.notDeepEqual(foreA,foreB,name+' air/weather drifts with time');
  }
});

test('drawBack keeps fog and glow above the hazard band, leaving the floor clean',()=>{
  for(const name of SCENES){
    const atmosphere=new Atmosphere(),ctx=counterCtx();
    atmosphere.drawBack(ctx,1440,810,{...INFO,name});
    const fills=ctx.calls.filter(([op])=>op==='fillRect');
    assert.ok(fills.length>0,name+' has fog/glow fills');
    for(const [,x,y,w,h] of fills){
      assert.ok(y>=0&&y+h<=810*.72+2,`${name} fill ${[x,y,w,h]} must stop above the 0.72 h hazard band`);
    }
  }
});

test('each location has its own readable atmosphere signature',()=>{
  const signatures=new Set();
  for(const name of SCENES){
    const backCtx=counterCtx(),foreCtx=counterCtx(),atmosphere=new Atmosphere();
    atmosphere.drawBack(backCtx,1440,810,{...INFO,name});
    atmosphere.drawFore(foreCtx,1440,810,{...INFO,name});
    signatures.add(JSON.stringify([backCtx.calls,foreCtx.calls]));
  }
  assert.equal(signatures.size,SCENES.length,'all '+SCENES.length+' locations differ by light/fog/weather');
});

test('menu mode softens the near layer but keeps background atmosphere',()=>{
  const atmosphere=new Atmosphere();
  const back=()=>{const c=counterCtx();atmosphere.drawBack(c,1440,810,{...INFO,mode:'menu'});return c.calls;};
  assert.deepEqual(back(),back(),'menu background is deterministic');
  const runFore=()=>{const c=counterCtx();atmosphere.drawFore(c,1440,810,{...INFO,mode:'running',name:'quarter'});return c.calls;};
  const menuFore=()=>{const c=counterCtx();atmosphere.drawFore(c,1440,810,{...INFO,mode:'menu',name:'quarter'});return c.calls;};
  assert.notDeepEqual(runFore(),menuFore(),'menu drops the near silhouette and softens dust');
});
