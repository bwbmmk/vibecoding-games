import test from 'node:test';
import assert from 'node:assert/strict';
import {SceneArt,sceneRoutePan,sceneParallaxTiles,SCENE_LAYER_RATES,SCENE_PLATES} from '../src/scene-art.js';
import {WORLD} from '../src/level.js';
import {DISTRICT} from '../src/level-district.js';
import {LANTERN} from '../src/level-lantern.js';
import {COVENANT} from '../src/level-covenant.js';
import {FATE} from '../src/level-fate.js';
import {DAWN} from '../src/level-dawn.js';
import {FINALE} from '../src/level-finale.js';
const routeEnds=[WORLD.end,...[DISTRICT,LANTERN,COVENANT,FATE,DAWN,FINALE].map(l=>l.world.end)];

function sceneContext(){
  const calls=[],gradient={addColorStop(){}};
  return new Proxy({calls,globalAlpha:1,createLinearGradient:()=>gradient},{get(o,key){if(key in o)return o[key];return (...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),String(key));calls.push([key,...args]);};}});
}
function loadedScene(){const art=new SceneArt();for(const family of new Set(Object.values(SCENE_PLATES)))art.images.set(family,{complete:true,naturalWidth:1672,naturalHeight:941});return art;}

test('world parallax is directional, reversible and stationary at a stop',()=>{
  for(const end of routeEnds)for(const d of [-80,0,end*.5,end]){
    const at=x=>sceneRoutePan(x,1440,810,1672,941,end),a=at(d);
    assert.ok(at(d+16).x<a.x);assert.ok(at(d-16).x>a.x);
    assert.ok(Math.abs(a.x-at(d+16).x-16*a.rate)<1e-9);assert.deepEqual(a,at(d+16-16));
  }
  for(const d of [-80,0,3700,40000])for(const rate of [SCENE_LAYER_RATES.landmarks,SCENE_LAYER_RATES.relics]){
    const tile=sceneParallaxTiles(d,rate,1500,1440).at(-1),sameAt=x=>sceneParallaxTiles(x,rate,1500,1440).find(t=>t.index===tile.index);
    assert.ok(sameAt(d+16).x<tile.x,'forward travel moves the same world tile left');
    assert.ok(sameAt(d-16).x>tile.x,'reverse travel moves it right');
    assert.ok(Math.abs((tile.x-sameAt(d+16).x)-16*rate)<1e-9);
    assert.deepEqual(sceneParallaxTiles(d,rate,1500,1440),sceneParallaxTiles(d,rate,1500,1440));
  }
});

test('painting, carved relics and place details use distinct world speeds',()=>{
  const speed={};for(const [name,rate] of Object.entries(SCENE_LAYER_RATES)){
    const a=sceneParallaxTiles(1600,rate,1500,1440)[0],b=sceneParallaxTiles(1700,rate,1500,1440).find(t=>t.index===a.index);speed[name]=a.x-b.x;
  }
  assert.ok(Math.abs(speed.painting-1.6)<1e-9);assert.equal(speed.landmarks,12);assert.equal(speed.relics,15);
  assert.ok(speed.painting<speed.landmarks&&speed.landmarks<speed.relics);
});

test('one original painting covers every actual route without reflection or exposed edges',()=>{
  for(const worldEnd of routeEnds)for(const width of [480,960,1440,2560])for(const d of [-512,0,worldEnd*.25,worldEnd*.5,worldEnd,worldEnd+1024]){
    const frame=sceneRoutePan(d,width,810,1672,941,worldEnd);
    assert.ok(frame.x<=0);assert.ok(frame.x+frame.width>=width-1e-8);
    assert.ok(frame.y<=0);assert.ok(frame.y+frame.height>=810);
    assert.ok(frame.rate<=.016);assert.ok(Math.abs(frame.width/frame.height-1672/941)<1e-12);
    const c=sceneContext(),art=loadedScene();art.draw(c,width,810,d,'tideHarbor',0,{reducedMotion:true,worldEnd});
    assert.equal(c.calls.filter(call=>call[0]==='drawImage').length,1,'the scenery painting has no duplicate');
    assert.ok(!c.calls.some(call=>call[0]==='scale'&&call[1]<0),'the original painting is never reflected');
  }
});

test('transparent relic canvases are cached once per family with bounded memory',()=>{
  const previous=globalThis.OffscreenCanvas;let allocated=0;
  globalThis.OffscreenCanvas=class{constructor(w,h){allocated++;this.width=w;this.height=h;this.ctx=sceneContext();}getContext(){return this.ctx;}};
  try{
    const art=loadedScene(),c=sceneContext();
    for(const name of Object.keys(SCENE_PLATES))for(let i=0;i<5;i++)art.draw(c,1440,810,i*7600,name,20,{reducedMotion:true});
    assert.equal(allocated,6);assert.equal(art.relicTiles.size,6);
    for(const image of art.relicTiles.values()){assert.equal(image.width,1024);assert.equal(image.height,600);}
    assert.equal(art.relicTile('unknown'),null);assert.equal(allocated,6);
  }finally{if(previous===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=previous;}
});

test('reduced motion freezes decoration but retains necessary travel parallax',()=>{
  const art=loadedScene();
  for(const name of ['windArchive','tideHarbor','harvestGranary','sealGate']){
    const capture=(d,t)=>{const c=sceneContext();art.draw(c,1440,810,d,name,t,{reducedMotion:true});return c.calls;};
    assert.deepEqual(capture(16500,0),capture(16500,99),name+' remains stable while standing');
    assert.notDeepEqual(capture(16500,0),capture(16600,0),name+' still follows camera movement');
  }
});

test('the painting keeps its aspect ratio and fills full height through bridge gaps',()=>{
  const art=loadedScene();for(const width of [480,1440,2560]){
    const c=sceneContext();art.draw(c,width,810,5000,'quarter',0,{reducedMotion:true});
    const image=c.calls.find(call=>call[0]==='drawImage'),paintW=image[4],paintH=image[5];
    assert.ok(paintH>810);assert.ok(paintW>=width);assert.ok(Math.abs(paintW/paintH-1672/941)<1e-12);
  }
});
