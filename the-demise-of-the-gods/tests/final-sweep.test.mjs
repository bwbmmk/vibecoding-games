import test from 'node:test';
import assert from 'node:assert/strict';
import {Runner} from '../src/physics.js';
import {FINAL_BOSS_PRACTICE} from '../src/level-finale.js';
import {FINAL_PLAYER_HALF_WIDTH} from '../src/final-boss.js';

function arena(sequence=0,hits=8,x){
  const g=new Runner(FINAL_BOSS_PRACTICE),d=g.finalDuel;
  g.x=g.prevX=x??d.arena;g.y=g.prevY=606;
  d.sequence=sequence;d.hits=hits;d.stage=Math.floor(hits/3);d.startAttack(g,'sweepfire');
  g.drainEvents();return g;
}
function finish(g,input=()=>{}){
  for(let i=0;i<120*6&&['aim','attack'].includes(g.finalDuel.phase);i++){input();g.update(1/120);}
  assert.equal(g.finalDuel.phase,'recall');
}

test('all displayed sweep centre bands fit the real player, at either direction and fastest pressure',()=>{
  for(const hits of [0,8])for(const sequence of [0,1]){
    const sample=arena(sequence,hits),d=sample.finalDuel,view=d.sweepState();
    assert.equal(view.safeBands.length,6);assert.equal(view.columns.length,5);
    for(const band of view.safeBands){
      for(const x of [band.from,band.to,(band.from+band.to)/2]){
        const g=arena(sequence,hits,x);finish(g);
        assert.equal(g.health,3,`safe centre ${x}, sequence ${sequence}, hits ${hits}`);
        assert.equal(g.invulnerable,0,'route never uses hit immunity');assert.equal(g.respawns,0);
      }
    }
    const columns=[...view.columns].sort((a,b)=>a.x-b.x);
    for(let i=0;i<columns.length-1;i++){
      const usable=columns[i+1].x-columns[i].x-(columns[i].width+columns[i+1].width)/2-FINAL_PLAYER_HALF_WIDTH*2;
      assert.ok(usable>=30,'standing is more forgiving than the retired eight pixel margin');
    }
  }
});

test('stepping outside a displayed band toward a flame really hurts',()=>{
  for(const sequence of [0,1]){
    const sample=arena(sequence),col=sample.finalDuel.sweepState().columns.find(e=>e.order===1);
    for(const side of [-1,1]){
      const x=col.x+side*(col.width/2+FINAL_PLAYER_HALF_WIDTH-.5),g=arena(sequence,8,x);
      finish(g);assert.equal(g.health,2);assert.equal(g.respawns,0);
    }
  }
});

test('completed columns stay in the five-step cue, and reading cues never mutates the simulation',()=>{
  const g=arena(1),d=g.finalDuel;g.x=g.prevX=d.left;
  const before=JSON.stringify(d),initial=d.sweepState();d.sweepState();assert.equal(JSON.stringify(d),before);
  assert.equal(initial.nextOrder,1);assert.ok(initial.columns.every(e=>e.status==='queued'));
  while(!d.sweepState().columns.some(e=>e.status==='spent'))g.update(1/120);
  const later=d.sweepState();assert.equal(later.columns.length,5);assert.equal(later.columns.find(e=>e.order===1).status,'spent');
  assert.equal(d.entities.some(e=>e.order===1),false);assert.deepEqual(later.safeBands,initial.safeBands);
  const boundary=JSON.stringify(g);for(let i=0;i<120;i++)d.sweepState();assert.equal(JSON.stringify(g),boundary,'rendering cannot advance time or damage');
});

test('ordinary left/right movement can follow extinguished columns without damage or immunity',()=>{
  for(const sequence of [0,1]){
    const g=arena(sequence),d=g.finalDuel,initial=d.sweepState();g.x=g.prevX=initial.direction===1?d.left:d.right;
    const start=g.x;
    finish(g,()=>{
      const spent=d.sweepState().columns.filter(e=>e.status==='spent').sort((a,b)=>b.order-a.order);
      const goal=spent[0]?.x??start;d.setMove(Math.abs(goal-g.x)>1.3?Math.sign(goal-g.x):0);
    });
    assert.equal(g.health,3);assert.equal(g.invulnerable,0);assert.equal(g.respawns,0);
    assert.ok(Math.abs(g.x-start)>260,'traversed the cleared columns instead of standing in one gap');
  }
});

test('five ignition beats occur once in order; another cast and a retry remove the sweep overlay',()=>{
  const g=arena(),d=g.finalDuel;g.x=g.prevX=d.left;const beats=[];
  finish(g,()=>{for(const event of g.drainEvents())if(event.type==='final-sweep-ignite')beats.push(event.order);});
  for(const event of g.drainEvents())if(event.type==='final-sweep-ignite')beats.push(event.order);
  assert.deepEqual(beats,[1,2,3,4,5]);assert.equal(d.sweepState(),null);
  d.startAttack(g,'edict');assert.equal(d.sweepState(),null);assert.equal(d.sweep,null);
  g.reset();assert.equal(g.finalDuel.sweep,null);
});
