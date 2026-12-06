import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {FINAL_ENDINGS} from '../src/story-finale.js';

test('three separate CG files and posters are hashed and embedded exactly once offline',()=>{
 const read=file=>readFileSync(new URL('../'+file,import.meta.url));
 const manifest=JSON.parse(read('assets/ending/v2/manifest.json')),bundle=read('神之殇.html').toString();
 assert.deepEqual(new Set(manifest.map(m=>m.id)),new Set(['throne','night','embers']));
 for(const m of manifest){
  const data=read('assets/ending/'+m.file),base64=data.toString('base64');
  assert.deepEqual([...data.subarray(0,4)],[0x1a,0x45,0xdf,0xa3]);
  assert.equal(createHash('sha256').update(data).digest('hex'),m.sha256);
  const first=bundle.indexOf(base64);assert.ok(first>=0);assert.equal(bundle.indexOf(base64,first+base64.length),-1);
  assert.ok(bundle.includes(read('assets/ending/'+m.poster).toString('base64')));
  assert.equal(m.width,1280);assert.equal(m.height,720);assert.equal(m.seconds,24);
  assert.equal(m.music.license,'CC-BY-4.0');assert.match(m.music.sourcePage,/scottbuckley\.com\.au/);
  const canonical=FINAL_ENDINGS[m.id].map(p=>p.title+'\n'+p.body+'\n'+p.quote).join('\n');
  for(const [start,end,text] of m.captionCues){assert.ok(start>=0&&end<=24&&end>start);assert.ok(canonical.includes(text),text);}
 }
 assert.ok(manifest.find(m=>m.id==='embers').captionCues.some(c=>c[2].includes('献祭自身')));
});
