const fs=require('fs'),assert=require('assert');
let src=fs.readFileSync(require.resolve('./harness-v050.cjs'),'utf8').replaceAll('addEventListener:(e,f)=>events[e]=f','addEventListener:(e,f)=>{(events[e]??=[]).push(f)}');
const mod={exports:{}};new Function('require','module','exports','__dirname',src)(require,mod,mod.exports,__dirname);
let checks=0;
function game(){const g=mod.exports.makeGame();g.run("begin();enemies=[];hazards=[];boss.active=false;platformList=[];menuOpen=null;player.x=200;player.y=60;player.inv=99;cam=0;mouseAim.active=true;mouseAim.sx=400;mouseAim.sy=0;mouseAim.held=true");return g;}
function key(g,type,code,target={closest:()=>null}){const e={type,code,target,preventDefault(){},stopImmediatePropagation(){this.stop=true}};for(const fn of g.events[type]||[]){fn(e);if(e.stop)break;}}
for(const code of ['KeyS','ArrowDown','KeyW','ArrowUp'])for(const slot of ['primary','secondary']){
 const g=game(),down=['KeyS','ArrowDown'].includes(code);g.run(`combatSlot='${slot}'`);key(g,'keydown',code);g.run('update(.016)');assert.ok(g.run(`bullets.some(b=>b.vy${down?'>':'<'}0)`));assert.equal(g.run('aimDirection()'),down?1:-1);const m=g.run('gunMuzzleWorld(player.x,player.y,player.dir,aimDirection())');assert.ok(down?m.y>g.run('player.y+12'):m.y<g.run('player.y+12'));key(g,'keyup',code);assert.ok(g.run('aimDirection()<0'));checks++;
}
{const g=game();key(g,'keydown','KeyS');key(g,'keydown','KeyW');assert.equal(g.run('aimDirection()'),0);g.run('update(.016)');assert.ok(g.run('bullets.some(b=>Math.abs(b.vy)<.001)'));checks++;}
for(const facing of [-1,1]){
 const g=game();g.run(`player.dir=${facing};mouseAim.held=false;save.melee='knife'`);key(g,'keydown','KeyS');key(g,'keydown','KeyE');g.run('update(.001)');assert.equal(g.run('meleeAim'),1);g.run('meleeRemaining=meleeSwingDuration*.5');const blade=g.run('meleeSegmentWorld(player.x,player.y,meleeFacing)');assert.ok(blade.by>blade.ay);key(g,'keyup','KeyS');g.run('mouseAim.sy=0;mouseAim.sx=0');assert.deepEqual(g.run('meleeSegmentWorld(player.x,player.y,meleeFacing)'),blade);g.run(`spawnEnemy('elite',${(blade.ax+blade.bx)/2-4},${(blade.ay+blade.by)/2-4},0);enemies[0].w=8;enemies[0].h=8;enemies[0].hp=100;updateCombat(.001)`);assert.ok(g.run('enemies[0].hp<100'));checks++;
}
{const g=game();g.run("setControlBinding('aimDown','KeyZ')");key(g,'keydown','KeyZ');g.run('update(.016)');assert.ok(g.run('bullets.some(b=>b.vy>0)'));key(g,'keyup','KeyZ');assert.ok(g.run('aimDirection()<0'));checks++;}
{const g=game();key(g,'keydown','KeyS',{closest:()=>({})});assert.equal(g.run("keys.has('KeyS')"),false);checks++;}
{const g=game();g.run("save.weapon='burst'");key(g,'keydown','KeyS');for(let n=0;n<12;n++)g.run('update(.016)');assert.ok(g.run('bullets.length>=3&&bullets.every(b=>b.vy>0)'));checks++;}
{const g=game();g.run("save.weapon='shotgun';mouseAim.sx=400;mouseAim.sy=72;keys.add('KeyS');var beforeX=player.x;fireBullet(aimDirection())");assert.ok(Math.abs(g.run('player.x-beforeX'))<1e-6);assert.ok(g.run('bullets.every(b=>b.vy>0)'));checks++;}
console.log(checks+' directional override / real input-update / melee hit checks passed');
