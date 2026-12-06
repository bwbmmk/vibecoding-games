import test from 'node:test';
import assert from 'node:assert/strict';
import {MaterialArt,materialCells} from '../src/material-art.js';
import {runnerPose} from '../src/animation.js';

function materialContext(){
  const calls=[],gradient={addColorStop(){}};
  const c=new Proxy({calls,globalAlpha:1},{get(o,key){
    if(key in o)return o[key];
    if(key==='createLinearGradient'||key==='createRadialGradient')return (...args)=>{assert.ok(args.every(Number.isFinite),key);return gradient;};
    return (...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),String(key)+' has finite geometry');calls.push([key,...args]);};
  }});
  return c;
}

test('material drawing follows every existing joint pose without mutating it',()=>{
  const art=new MaterialArt(),c=materialContext();
  for(const p of [{grounded:true},{grounded:true,slideTime:.3},{grounded:false,vy:-450,airSpin:.3},{grounded:false,vy:300},{grounded:true,collapse:.7}]){
    for(let frame=0;frame<24;frame++){
      const pose=runnerPose(p,frame/24),before=JSON.stringify(pose);
      art.hero(c,pose,frame/24);art.hero(c,pose,frame/24,true);
      assert.equal(JSON.stringify(pose),before,'surface details may not alter the tested animation');
    }
  }
});

test('world material cells retain identical wear when the camera scrolls',()=>{
  const a=materialCells(40000,40600),b=materialCells(40016,40616);
  const common=a.filter(cell=>b.some(next=>next.index===cell.index));
  assert.ok(common.length>5);
  for(const cell of common)assert.deepEqual(cell,b.find(next=>next.index===cell.index));
});

test('all boss surfaces are finite; etching storage stays fixed across chapters',()=>{
  const art=new MaterialArt(),c=materialContext(),storage=art.etching;
  for(let i=0;i<20;i++){
    art.officer(c,i*.1);art.colossus(c,i%2===0);art.king(c,i*.1,false);art.king(c,i*.1,true);
    art.runeRim(c,0,-72,57,91);
    art.npc(c,['healer','bell','ferry','elder','child','father'][i%6],i*.03);
    art.shelter(c,100,606,i%2===0);art.gateDetails(c,900,606,i%2===0);
    art.stone(c,[[0,0],[90,0],[90,150],[0,150]],0,0,90,150,i%18);
  }
  assert.equal(art.etching,storage);assert.equal(storage.length,18);assert.ok(Object.isFrozen(storage));
});

test('road details clip below floor and use a bounded amount of geometry',()=>{
  const art=new MaterialArt(),c=materialContext();
  art.road(c,0,1440,606,40000);
  assert.deepEqual(c.calls.find(call=>call[0]==='rect'),['rect',0,609,1440,201]);
  assert.ok(c.calls.length<3000,'no per-pixel texture generation in the render loop');
  art.road(materialContext(),0,1440,606,40000,true);
  const empty=materialContext();art.road(empty,20,10,606,40000);assert.equal(empty.calls.length,0);
});
