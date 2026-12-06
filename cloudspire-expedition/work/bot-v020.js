function controlBot(){
keys.clear();keys.add('KeyJ');if(state!=='playing')return;
const ahead=enemies.find(e=>!e.dead&&e.type==='walker'&&e.x>player.x+18&&e.x<player.x+190&&Math.abs(e.y-player.y)<15);
let moving=!ahead;
const overhead=enemies.find(e=>!e.dead&&e.type==='drone'&&e.x<=player.x+12&&e.x+e.w>=player.x+12&&e.y+e.h<player.y);
if(overhead&&!ahead){keys.add('KeyW')}
if(boss.active&&!boss.dead&&player.x>=BOSS_X-120){moving=false;keys.delete('KeyW')}
if(moving)keys.add('KeyD');
const floor=platforms.find(p=>p.isFloor&&player.x>=p.x&&player.x<p.x+p.w);
const gap=floor&&floor.x+floor.w<LENGTH&&floor.x+floor.w-player.x<20;
const nearStep=platforms.some(p=>p.isFloor&&p.x>player.x&&p.x-player.x<55&&p.y<player.y+player.h-2);
const danger=shots.some(s=>{const eta=(player.x+7-s.x)/(s.vx||.001);if(eta<0||eta>.6)return false;const impactY=s.y+s.vy*eta+(s.gravity||0)*eta*eta/2;return impactY>player.y-8&&impactY<player.y+player.h+8;});
if(player.ground&&(gap||nearStep||danger))pressed.add('Space');
}


