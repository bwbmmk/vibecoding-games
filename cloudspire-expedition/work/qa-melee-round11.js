const qaMeleeButton=document.createElement('button');qaMeleeButton.textContent='近战防护作战';
qaMeleeButton.onclick=()=>{
 const backup={raw:localStorage.getItem(SAVE_KEY),save:JSON.stringify(save),coins:totalCoins,selected:selectedLevel};
 const gallery=document.createElement('section');gallery.id='qa-melee-gallery';gallery.style.cssText='position:fixed;inset:0;z-index:3000;background:#102034;color:#e7e5cb;overflow:auto;padding:16px;font:13px system-ui';
 const close=document.createElement('button');close.textContent='关闭近战作战总览';close.onclick=()=>gallery.remove();gallery.append(close);const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px';gallery.append(grid);
 const results=[];
 for(const [id,time,label]of [['rushblade',.01,'突刺起手'],['rushblade',.09,'突刺平滑位移'],['aegis_blade',.05,'盾卫短保护'],['aegis_blade',.25,'盾卫防护空档'],['mirrorblade',.07,'反射弹与不可格挡弹'],['knife',.07,'普通刀刃消弹']]){
  toLobby();save.melee=id;save.weaponMods[id]={...(save.weaponMods[id]||{}),cycle:9};begin(9);enemies=[];hazards=[];pickups=[];checkpoints=[];rogueDirector.waves=[];rogueDirector.warnings=[];boss.dead=true;boss.active=false;modifierGod=false;
  const ground=archetypeArena().p;player.x=ground.x+90;player.y=ground.y-player.h;player.ground=true;player.stand=ground;player.inv=0;player.shield=0;player.hp=20;cam=player.x-110;mouseAim.active=false;keys.clear();player.dir=1;
  const x=player.x;beginMelee();
  for(let n=0;n<Math.round(time*100);n++){
   if(n===6&&['knife','mirrorblade'].includes(id)){const blade=meleeSegmentWorld(player.x,player.y,meleeFacing);const sx=blade.ax+(blade.bx-blade.ax)*.4,sy=blade.ay+(blade.by-blade.ay)*.4;shots=[{x:sx,y:sy,w:4,h:4,vx:-120,vy:0,life:3},{x:sx+2,y:sy,w:4,h:4,vx:-20,vy:0,life:3,unparryable:true}];}
   impactStop=0;update(.01);
  }
  state='paused';draw();const result={id,time,label,dx:player.x-x,shield:player.shield,inv:player.inv,guardCD:meleeShieldCD,cues:meleeCues.map(c=>c.kind),reflected:bullets.length,remainingHostile:shots.length};results.push(result);
  const card=document.createElement('article'),caption=document.createElement('p');caption.textContent=label+' · '+time+'秒 · 位移'+result.dx.toFixed(1)+' · 盾'+result.shield.toFixed(2)+' · '+result.cues.join('/');const image=document.createElement('canvas');image.width=canvas.width;image.height=canvas.height;image.style.width='100%';image.getContext('2d').drawImage(canvas,0,0);card.append(caption,image);grid.append(card);
 }
 toLobby();save=JSON.parse(backup.save);totalCoins=backup.coins;selectedLevel=backup.selected;if(backup.raw===null)localStorage.removeItem(SAVE_KEY);else localStorage.setItem(SAVE_KEY,backup.raw);refreshLobby();const note=document.createElement('p');note.textContent='QA真实update定格 · 非普通流程通关 · 原存档已恢复；近战防护与攻速分离，未添加垂直位移。';gallery.append(note);document.body.append(gallery);document.getElementById('qa-report').textContent=JSON.stringify(results);
};
document.getElementById('qa-report').before(qaMeleeButton);
