const qaSecondaryButton=document.createElement('button');qaSecondaryButton.textContent='副武器阶段作战';
qaSecondaryButton.onclick=()=>{
 const backup={raw:localStorage.getItem(SAVE_KEY),save:JSON.stringify(save),coins:totalCoins,selected:selectedLevel};
 const gallery=document.createElement('section');gallery.id='qa-secondary-gallery';gallery.style.cssText='position:fixed;inset:0;z-index:3000;background:#102034;color:#e7e5cb;overflow:auto;padding:16px;font:13px system-ui';
 const close=document.createElement('button');close.textContent='关闭副武器作战总览';close.onclick=()=>gallery.remove();gallery.append(close);
 const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px';gallery.append(grid);
 const results=[];
 for(const [id,time,label]of [['backup_scatter',.04,'第二拍待发'],['backup_scatter',.32,'第二拍飞行'],['flashcap',.08,'增幅 + 缓时 · 蓄能'],['flashcap',.3,'增幅 + 缓时 · 重瞄释放'],['discgun',.12,'炮台支援 · 飞盘出程'],['discgun',.52,'炮台支援 · 飞盘回程']]){
  toLobby();save.secondary=id;begin(9);combatSlot='secondary';enemies=[];hazards=[];pickups=[];checkpoints=[];rogueDirector.waves=[];rogueDirector.warnings=[];boss.dead=true;boss.active=false;modifierGod=true;
  const ground=archetypeArena().p;player.x=ground.x+90;player.y=ground.y-player.h;player.ground=true;player.stand=ground;cam=player.x-100;
  const victim=spawnEnemy('elite',player.x+80,player.y,0);victim.hp=victim.maxHp=10000;victim.stun=999;
  if(id==='flashcap'){save.items.amp=1;save.items.slow_clock=1;useItem('amp');useItem('slow_clock');shots=[{x:player.x+230,y:player.y+8,w:4,h:4,vx:-80,vy:0,life:10}];}
  if(id==='discgun'){save.items.turret_kit=1;useItem('turret_kit');}
  mouseAim.active=true;mouseAim.sx=victim.x+victim.w/2-cam;mouseAim.sy=victim.y+victim.h/2;updateMouseFacing();mouseAim.held=false;fireBullet(aimDirection(),true);
  for(let n=0;n<Math.round(time*100);n++){impactStop=0;update(.01);}state='paused';draw();
  const result={id,time,label,damage:10000-victim.hp,phases:bullets.map(b=>secondaryPhaseCue(b)?.kind||'flying'),ammo:ammoFor().rounds};results.push(result);
  const card=document.createElement('article'),caption=document.createElement('p');caption.textContent=label+' · '+time+'秒 · 伤害 '+result.damage.toFixed(2)+' · 弹匣 '+result.ammo+' · '+result.phases.join('/');const shot=document.createElement('canvas');shot.width=canvas.width;shot.height=canvas.height;shot.style.width='100%';shot.getContext('2d').drawImage(canvas,0,0);card.append(caption,shot);grid.append(card);
 }
 toLobby();save=JSON.parse(backup.save);totalCoins=backup.coins;selectedLevel=backup.selected;if(backup.raw===null)localStorage.removeItem(SAVE_KEY);else localStorage.setItem(SAVE_KEY,backup.raw);refreshLobby();
 const note=document.createElement('p');note.textContent='QA离散update定格 · 高血量静止目标/无敌观察 · 原存档已恢复；不代表普通难度通关或实时帧率。';gallery.append(note);document.body.append(gallery);document.getElementById('qa-report').textContent=JSON.stringify(results);
};
document.getElementById('qa-report').before(qaSecondaryButton);
