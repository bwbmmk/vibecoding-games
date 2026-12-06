import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SceneArt,SCENE_PLATES} from '../src/scene-art.js';
test('six production plates have traceable files and the offline build embeds identical bytes',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../assets/art/v2/manifest.json',import.meta.url))),bundle=readFileSync(new URL('../神之殇.html',import.meta.url),'utf8');
  assert.equal(manifest.length,6);assert.equal(new Set(Object.values(SCENE_PLATES)).size,6);
  for(const entry of manifest){const data=readFileSync(new URL('../assets/art/v2/'+entry.file,import.meta.url));assert.ok(entry.width>=1600&&entry.height>=900);assert.equal(data[0],255);assert.equal(data[1],216);assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);assert.ok(bundle.includes('data:image/jpeg;base64,'+data.toString('base64')));}
  assert.ok(bundle.includes('data:font/woff2;base64,'));assert.ok(bundle.includes('SIL OPEN FONT LICENSE'));assert.ok(bundle.includes('Scott Buckley'));assert.ok(bundle.includes('CC-BY-4.0'));
});
test('image failure keeps procedural fallback; scenic drawing allocates only six images',async()=>{
  const previous=globalThis.Image;let created=0;
  try{
    globalThis.Image=class{constructor(){created++;this.complete=false;this.naturalWidth=0;}set src(value){this.url=value;this.complete=true;this.naturalWidth=1672;this.onload?.();}};
    const art=new SceneArt();await art.whenReady();assert.equal(created,6);assert.ok(art.ready('finalGate'));
    let draws=0;const gradient={addColorStop(){}};const c=new Proxy({drawImage(){draws++;},createLinearGradient:()=>gradient},{get(target,key){return key in target?target[key]:(...args)=>{for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg));};},set(target,key,value){target[key]=value;return true;}});
    for(let i=0;i<120;i++)art.draw(c,1440,810,i*200,'quarter',i/60,{reducedMotion:i%2===0});assert.equal(created,6);assert.equal(draws,120,'one original painting is drawn once per frame without a reflected duplicate');art.enabled=false;assert.equal(art.draw(c,1440,810,0,'quarter',0),false);
    art.enabled=true;art.images.get('district').naturalWidth=0;assert.equal(art.ready('quarter'),false);
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;}
});
test('new licensed recordings are nonempty, hashed and completely embedded offline',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../assets/music/score/manifest.json',import.meta.url))),bundle=readFileSync(new URL('../神之殇.html',import.meta.url),'utf8');
  assert.equal(manifest.filter(m=>m.kind==='music').length,9);assert.equal(manifest.filter(m=>m.kind==='sfx').length,4);assert.equal(manifest.filter(m=>m.kind==='ambience').length,2);
  for(const entry of manifest){const data=readFileSync(new URL('../assets/music/score/'+entry.file,import.meta.url));assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);assert.ok(data.length>1000);assert.ok(bundle.includes(data.toString('base64')));assert.ok(['CC-BY-4.0','CC0-1.0'].includes(entry.license));assert.match(entry.sourcePage,/^https:\/\//);}
});
