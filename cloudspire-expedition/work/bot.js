// Developer-only replay: controls keys, never alters player or enemy state.
function controlBot(){
 keys.clear();keys.add('KeyJ');
 if(state!=='playing')return;
 const ahead=enemies.find(e=>!e.dead&&e.type==='walker'&&e.x>player.x+18&&e.x<player.x+190&&Math.abs(e.y-player.y)<15);
 let moving=!ahead;
 const overhead=enemies.find(e=>!e.dead&&e.type==='drone'&&Math.abs(e.x-player.x)<12);
 if(overhead){moving=false;keys.add('KeyW')}
 if(boss.active&&!boss.dead&&player.x>=3230){moving=false;keys.delete('KeyW')}
 if(moving)keys.add('KeyD');
 const edge=platforms.find(p=>p.h===40&&player.x+p.w>=p.x&&player.x>=p.x&&player.x<p.x+p.w);
 const gap=edge&&edge.x+edge.w<LENGTH&&edge.x+edge.w-player.x<26;
 const danger=shots.some(s=>s.vx<0&&s.x>player.x&&s.x-player.x<65&&Math.abs(s.y-player.y-11)<24);
 if(player.ground&&(gap||danger))pressed.add('Space');
}
