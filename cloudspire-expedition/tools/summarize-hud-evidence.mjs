// Summarize persisted browser observations; never manufacture missing samples.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const rawPath='review/hud-observations-in-progress.json';
const raw=fs.readFileSync(rawPath), observations=JSON.parse(raw);
const get=name=>{const v=observations.find(x=>x.scenario===name);assert(v,`Missing ${name}`);return v;};
const checks=[];
const check=(name,ok)=>{checks.push({name,ok:!!ok});assert(ok,name);};
const desktop=get('final1366');
check('1366 world at least 1100x620',desktop.world.w>=1100&&desktop.world.h>=620);
check('1366 world preserves 16:9',Math.abs(desktop.world.w/desktop.world.h-16/9)<.001);
check('combat header hidden and tutorial has its own controls row',desktop.header.display==='none'&&desktop.tutorial.parent==='combat-controls');
for(const name of ['combat812','combat375']){
 const v=get(name);
 check(`${name}: all ten touch buttons at least 44px`,v.touch.length===10&&v.touch.every(b=>b.w>=44&&b.h>=44));
 const directions=v.touch.filter(b=>['KeyA','KeyD','KeyW','KeyS'].includes(b.key));
 check(`${name}: four directions at least 56px`,directions.length===4&&directions.every(b=>b.w>=56&&b.h>=56));
 check(`${name}: controls fit viewport`,v.controls.y+v.controls.h<=v.viewport[1]+1);
 check(`${name}: HUD outside world`,v.hud.x>=v.world.x+v.world.w||v.hud.y>=v.world.y+v.world.h);
}
for(const [name,width,height] of [['pause375',375,812],['death812',812,375],['death375',375,812],['win812',812,375],['win375',375,812]]){
 const v=get(name);check(`${name}: visible CTAs at least 44px`,v.buttons.length>0&&v.buttons.every(b=>b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.x+b.w<=width&&b.bottom<=height));
}
for(const name of ['native4kVerified','native1920Verified']){
 const v=get(name);check(`${name}: CSS fullscreen pseudo-class confirms native stage`,v.mode.stageNative===true&&v.mode.fullscreenStack.includes('stage'));
 check(`${name}: HUD font within 14-34px`,parseFloat(v.hud.font)>=14&&parseFloat(v.hud.font)<=34);
}
check('nested native fullscreen exits fully',get('exitAllNativeFullscreen').fullscreenStack.length===0);
const fire=get('mouseFire1366');check('native mouse hold consumes ammunition',parseInt(fire.after)<parseInt(fire.before));
const manifest=JSON.parse(fs.readFileSync('outputs/横版射击Demo.html.build.json'));
const regression=JSON.parse(fs.readFileSync('review/hud-verify.json'));
assert.equal(regression.artifactSha256,manifest.artifactSha256);
const evidence={date:'2026-10-28',artifactSha256:manifest.artifactSha256,
 provenance:'Persisted browser observations collected during the HUD batch before the final overlay-host fix. The final artifact has matching engineering/full regression evidence; do not treat every screenshot as a fresh replay of that final hash.',
 rawPath,rawSha256:crypto.createHash('sha256').update(raw).digest('hex'),checks,
 observations,
 excludedScenarios:['fullscreen1920','4kFullscreenFallback','4kExpandedLayout','4kExpandedAfterSyntheticRefusal'],
 exclusionReason:'Exploratory clicks or an unreliable document.fullscreenElement observation; use native CSS pseudo-class samples instead.',
 limitations:['Emulated browser viewports, not physical 4K/mobile devices.','No multi-touch or two-hour human playtest.','QA Boss/death/final-win fixtures are not natural nine-stage completion.','Final native death overlay-host test was observed in the previous runtime, but its raw measurements were not persisted before runtime loss; its screenshot alone is insufficient for a geometry assertion.','Native screenshot raster dimensions can differ from the emulated viewport; numerical claims use DOM measurements.']};
fs.mkdirSync('review/legacy-reports',{recursive:true});fs.writeFileSync('review/legacy-reports/hud-browser-evidence.json',JSON.stringify(evidence,null,2)+'\n');
console.log(`${checks.length} persisted browser geometry checks passed; ${regression.passed}/${regression.total} suites; SHA ${manifest.artifactSha256}`);
