/* ---------- 三槽战斗与稳定平台 ---------- */
const SWAP_DURATION=.28,MELEE_DURATION=.28;
let combatSlot='primary',swapRemaining=0,swapTarget='secondary',swapCommitted=false,meleeRemaining=0,meleeCooldown=0,meleeAim=0,meleeFacing=1,meleeHits=new Set();
function slotWeapon(slot){const id=slot==='primary'?save.weapon:slot==='secondary'?save.secondary:save.melee;return WEAPONS.find(w=>w.id===id&&w.slot===slot)||WEAPONS.find(w=>w.slot===slot);}
function aimDirection(){const up=keys.has('KeyW')||keys.has('ArrowUp'),down=keys.has('KeyS')||keys.has('ArrowDown');return up===down?0:up?-1:1;}
function resetCombat(){combatSlot='primary';swapRemaining=0;swapCommitted=false;swapTarget='secondary';meleeRemaining=0;meleeCooldown=0;meleeHits=new Set();}
function switchWeapon(){
 if(state!=='playing'||swapRemaining>0||meleeRemaining>0)return false;
 swapTarget=combatSlot==='primary'?'secondary':'primary';swapRemaining=SWAP_DURATION;swapCommitted=false;
 burstLeft=0;burstTimer=0;player.cool=Math.max(player.cool,SWAP_DURATION);sound(270,.08,'triangle',.02,420);return true;
}
function beginMelee(){
 if(state!=='playing'||meleeCooldown>0||swapRemaining>0)return false;
 const w=slotWeapon('melee');meleeRemaining=MELEE_DURATION;meleeCooldown=w.rate;meleeAim=aimDirection();meleeFacing=player.dir;meleeHits=new Set();burstLeft=0;
 player.cool=Math.max(player.cool,MELEE_DURATION);sound(180,.1,'triangle',.03,70);return true;
}
function meleeBox(){const r=slotWeapon('melee').reach;if(meleeAim<0)return{x:player.x-7,y:player.y-r,w:28,h:r+8};if(meleeAim>0)return{x:player.x-7,y:player.y+12,w:28,h:r+10};return{x:meleeFacing>0?player.x+7:player.x-r,y:player.y-4,w:r+7,h:30};}
function segmentHitsBox(segment,box,pad=3){
 const dx=segment.bx-segment.ax,dy=segment.by-segment.ay;let lo=0,hi=1;
 for(const [p,q] of [[-dx,segment.ax-box.x+pad],[dx,box.x+box.w+pad-segment.ax],[-dy,segment.ay-box.y+pad],[dy,box.y+box.h+pad-segment.ay]]){if(Math.abs(p)<1e-10){if(q<0)return false;}else{const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;}}
 return true;
}
function finishBoss(){
 if(boss.dead)return;boss.dead=true;bossDefeated=true;kills++;save.stats.kills++;
 addCoins(grantCoins([25,35,45][levelIndex]));shots=[];shake=8;burst(boss.x+22,boss.y+24,colors.gold,60);sound(65,.5,'sawtooth',.06,20);notice='Boss 已击败 · 前往右侧出口';noticeTime=4;
}
function updateCombat(dt){
 const oldSwap=swapRemaining;swapRemaining=Math.max(0,swapRemaining-dt);meleeCooldown=Math.max(0,meleeCooldown-dt);meleeRemaining=Math.max(0,meleeRemaining-dt);
 if(oldSwap>0&&!swapCommitted&&swapRemaining<=SWAP_DURATION/2){combatSlot=swapTarget;swapCommitted=true;}
 if(pressed.has('KeyQ'))switchWeapon();if(pressed.has('KeyE'))beginMelee();
 const age=MELEE_DURATION-meleeRemaining;
 if(meleeRemaining>0&&age>=.05&&age<=.21){
  const blade=meleeSegmentWorld(player.x,player.y,meleeFacing),w=slotWeapon('melee'),dmg=w.dmg+save.upgrades.power;
  for(const e of enemies)if(!e.dead&&!meleeHits.has(e.id)&&segmentHitsBox(blade,e)){meleeHits.add(e.id);e.hp-=dmg;e.flash=.12;if(w.stun)e.stun=Math.max(e.stun||0,w.stun);burst(e.x+e.w/2,e.y+8,colors.cream,5);if(e.hp<=0)dieEnemy(e);}
  if(boss.active&&!boss.dead&&!meleeHits.has('boss')&&segmentHitsBox(blade,boss)){meleeHits.add('boss');boss.hp-=dmg;boss.flash=.12;addCharge(2);if(boss.hp<=0)finishBoss();}
 }
}
function advancePlatforms(){
 for(const p of platformList){p.prevX=p.x;p.prevY=p.y;}
 for(const p of movers){const off=Math.sin(tick*p.move.speed+p.phase)*p.move.range;if(p.move.axis==='y')p.y=p.baseY+off;else p.x=p.baseX+off;p.dx=p.x-p.prevX;p.dy=p.y-p.prevY;
  if(player.stand===p&&Math.abs(player.y+player.h-p.prevY)<1&&player.vy>=0){player.x+=p.dx;player.y+=p.dy;}}
}
function movePlayerStable(dt){
 const axis=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
 player.vx=axis*120;if(axis&&meleeRemaining<=0)player.dir=axis;if(pressed.has('Space'))player.jumpBuffer=.13;
 player.coyote=player.ground?.1:Math.max(0,player.coyote-dt);
 if(player.jumpBuffer>0&&player.coyote>0){player.vy=-270;player.ground=false;player.stand=null;player.coyote=0;player.jumpBuffer=0;sound(220,.12,'square',.025,520);}
 const support=player.stand,oldX=player.x;player.x=Math.max(0,Math.min(level.length-player.w,player.x+player.vx*dt));
 for(const p of platformList)if(p.isFloor&&hit(player,p)){if(oldX+player.w<=p.x+.5)player.x=p.x-player.w;else if(oldX>=p.x+p.w-.5)player.x=p.x+p.w;}
 const oldY=player.y,oldFoot=oldY+player.h;player.vy=Math.min(410,player.vy+650*dt);player.y+=player.vy*dt;player.ground=false;player.stand=null;
 let landing=null,landingT=Infinity;
 for(const p of platformList){
  const prevY=p.prevY??p.y,dy=(player.y+player.h-oldFoot)-(p.y-prevY);
  if(support===p&&Math.abs(oldFoot-p.y)<1&&player.vy>=0&&player.x+player.w>p.x&&player.x<p.x+p.w){landing=p;landingT=0;continue;}
  if(dy>0&&oldFoot<=prevY+.01&&player.y+player.h>=p.y){const t=Math.max(0,Math.min(1,(prevY-oldFoot)/dy)),px=oldX+(player.x-oldX)*t,tx=(p.prevX??p.x)+(p.x-(p.prevX??p.x))*t;
   if(t<landingT&&px+player.w>tx&&px<tx+p.w&&player.x+player.w>p.x&&player.x<p.x+p.w){landing=p;landingT=t;}}
  if(p.isFloor&&player.vy<0&&oldY>=prevY+p.h-.01&&hit(player,p)){player.y=p.y+p.h;player.vy=0;}
 }
 if(landing){player.y=landing.y-player.h;player.vy=0;player.ground=true;player.stand=landing;}
}
function equipWeapon(id){
 if(state!=='title')return;const w=WEAPONS.find(w=>w.id===id);if(!w)return;const field=w.slot==='primary'?'weapon':w.slot;
 if(!save.weapons.includes(id)){if(w.price>totalCoins||!spendCoins(w.price))return;save.weapons.push(id);recordPurchase();}
 save[field]=id;persist();refreshLobby();renderShop();sound(520,.08,'triangle',.04,760);shopFlash('已装备到'+SLOT_NAMES[w.slot]+' · '+w.name);
}
const SLOT_NAMES={primary:'主武器',secondary:'副武器',melee:'近战武器'};
function equipmentCards(){return ['primary','secondary','melee'].map(slot=>{const w=slotWeapon(slot);return '<div class="equipment-card"><small>'+SLOT_NAMES[slot]+'</small>'+weaponPreviewSVG(w.id)+'<b>'+w.name+'</b></div>';}).join('');}
function renderShopV080(){
 const list=document.getElementById('shop-list');if(!list)return;const tab=shopTab==='weapon'?'primary':shopTab;
 document.querySelectorAll('#shop-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
 document.getElementById('shop-note').textContent=tab==='character'?'角色具有独立轮廓、技能和被动，购买后换装。':tab==='item'?'消耗品库存最多9个，战斗按1–4使用。':'每种类别携带一把；Q切换主副枪，E使用近战。';
 if(['primary','secondary','melee'].includes(tab))list.innerHTML=WEAPONS.filter(w=>w.slot===tab).map(w=>{const field=w.slot==='primary'?'weapon':w.slot,owned=save.weapons.includes(w.id),equipped=save[field]===w.id;return `<div class="shop-item ${equipped?'equipped':''}"><div class="shop-model">${weaponPreviewSVG(w.id)}</div><div class="shop-main"><strong>${w.name}<span class="shop-tag">${SLOT_NAMES[w.slot]}</span></strong><p>${w.desc}</p><span class="shop-spec">${w.slot==='melee'?'伤害 '+w.dmg+' · 范围 '+w.reach+' · 冷却 '+w.rate+'s':weaponSpec(w)}</span></div><div class="shop-buy"><small>${equipped?'使用中':owned?'已解锁':''}</small><b>${owned?'—':w.price+' 金币'}</b><button data-weapon="${w.id}" ${equipped||(!owned&&totalCoins<w.price)?'disabled':''}>${equipped?'已装备':owned?'装备':'购买'}</button></div></div>`;}).join('');
 else if(tab==='character')list.innerHTML=CHARACTERS.map(ch=>{const owned=save.characters.includes(ch.id),equipped=save.character===ch.id;return `<div class="shop-item ${equipped?'equipped':''}"><div class="shop-model character-mini">${characterPreviewSVG(ch.id)}</div><div class="shop-main"><strong>${ch.name}<span class="shop-tag">${ch.tag}</span></strong><p>${ch.desc}</p></div><div class="shop-buy"><b>${owned?'—':ch.price+' 金币'}</b><button data-char="${ch.id}" ${equipped||(!owned&&totalCoins<ch.price)?'disabled':''}>${equipped?'已装备':owned?'装备':'购买'}</button></div></div>`;}).join('');
 else list.innerHTML=ITEMS.map(it=>`<div class="shop-item"><div class="shop-icon">${it.icon}</div><div class="shop-main"><strong>${it.name}</strong><p>${it.desc}</p><span>库存 ${save.items[it.id]||0} / 9</span></div><div class="shop-buy"><b>${it.price} 金币</b><button data-item="${it.id}" ${(save.items[it.id]||0)>=9||totalCoins<it.price?'disabled':''}>${(save.items[it.id]||0)>=9?'已满':'购买'}</button></div></div>`).join('');
}
function drawEquipmentHud(){
 const names=['primary','secondary','melee'];for(let i=0;i<3;i++){const slot=names[i],w=slotWeapon(slot),active=slot===combatSlot||slot==='melee'&&meleeRemaining>0;
  hudPanel(256+i*72,69,70,23);rect(256+i*72,69,70,1,active?colors.gold:colors.edge);text((slot==='primary'?'主':slot==='secondary'?'副':'近')+' '+w.name,260+i*72,78,5.5,active?colors.gold:colors.cream);text(slot==='melee'?'E 近战':swapRemaining>0&&slot===swapTarget?'切换中':slot===combatSlot?'当前 · Q切换':'Q 切换',260+i*72,88,5,colors.edge);
 }
}
