/* Read-only DOM HUD; canvas keeps world-space telegraphs, crosshair and hit edges. */
let combatHudDOM=null,combatHudFields={},combatHudCache=new Map();
function hudNumber(value){return Number.isFinite(value)?Math.max(0,value):0;}
function hudCount(value){return Math.floor(hudNumber(value)).toLocaleString('zh-CN');}
function combatHudReadModel(){
 if(!player)return{visible:false};const w=weaponDef(),handling=gunHandling(w),ammo=weaponAmmo[w.id];
 const hp=hudNumber(player.hp),max=Math.max(1,hudNumber(player.maxHp)),cost=armorSkillCost(),active=combatHudSkillRemaining(),reload=!!ammo&&ammo.remaining>0;
 const reserve=slotWeapon(combatSlot==='primary'?'secondary':'primary'),blade=slotWeapon('melee');
 return {visible:['playing','paused'].includes(state)&&!menuOpen,armor:charDef().name,accent:charDef().accent,hp:Number(hp.toFixed(1))+' / '+max,hpRatio:hudRatio(hp,max),shield:player.shield>0?'护盾 '+player.shield.toFixed(1)+'s':'',
  wallet:'金币 '+hudCount(totalCoins)+'  +'+hudCount(score),save:(storageAvailable?'已保存':'会话存档')+' · 强化 '+rogueRun.boons.length,
  stage:String(levelIndex+1).padStart(2,'0')+' / '+LEVELS.length+' · '+level.name,progress:hudRatio(player.x,level.length),
  boss:!!boss&&boss.active&&!boss.dead,bossName:level.bossName||'关卡守卫',bossRatio:boss?hudRatio(boss.hp,boss.max):0,
  weapon:(combatSlot==='primary'?'主':'副')+' · '+w.name,ammo:hudCount(ammo?ammo.rounds:handling.capacity)+' / '+handling.capacity,reload,
  reloadStatus:reload?'装填 '+ammo.remaining.toFixed(1)+'s':combatHudKey('reload','R')+' 换弹',reloadRatio:reload?1-hudRatio(ammo.remaining,ammo.duration):1,
  reserve:combatHudKey('swap','Q')+' '+reserve.name,melee:combatHudKey('melee','E')+' '+blade.name,compactReserve:combatHudKey('swap','Q')+' 切枪 · '+combatHudKey('melee','E')+' 近战',
  skill:combatHudKey('skill','F')+' · '+skillName(),skillStatus:active>0?'生效 '+active.toFixed(1)+'s':charge>=cost?'已就绪':hudCount(hudRatio(charge,cost)*100)+'%',skillRatio:hudRatio(charge,cost),
  items:ITEMS.slice(0,4).map((it,i)=>({label:combatHudKey('item'+(i+1),String(i+1))+' '+it.short+' ×'+hudCount(save.items[it.id]||0),title:combatHudKey('item'+(i+1),String(i+1))+' · '+it.name})),
  notice:noticeTime>0&&state==='playing'?notice:'',god:!!modifierGod};
}
function combatHudMount(){if(combatHudDOM||typeof document.createElement!=='function')return;
 const stage=document.getElementById('stage'),shell=document.createElement('div'),viewport=document.createElement('div'),hud=document.createElement('div');
 shell.className='hud-shell';viewport.className='hud-viewport';hud.className='combat-hud';hud.id='combat-hud';hud.hidden=true;hud.setAttribute('aria-label','战斗状态');
 hud.innerHTML='<div class="hud-top"><div class="hud-wallet"><b data-hud="wallet"></b><small data-hud="save"></small></div><div class="hud-stage"><b data-hud="stage"></b><i class="hud-track"><i data-hud-bar="progress"></i></i></div><div class="hud-boss" data-hud-box="boss"><b data-hud="bossName"></b><i class="hud-track"><i data-hud-bar="bossRatio"></i></i></div></div><div class="hud-notice" data-hud="notice"></div><div class="hud-bottom"><section class="hud-health"><small data-hud="armor"></small><b data-hud="hp"></b><i class="hud-track"><i data-hud-bar="hpRatio"></i></i><span data-hud="shield"></span></section><section class="hud-skill"><small data-hud="skill"></small><b data-hud="skillStatus"></b><i class="hud-track"><i data-hud-bar="skillRatio"></i></i></section><section class="hud-gun"><small data-hud="weapon"></small><b data-hud="ammo"></b><span data-hud="reloadStatus"></span><i class="hud-track"><i data-hud-bar="reloadRatio"></i></i></section><div class="hud-items">'+[0,1,2,3].map(i=>'<span data-hud-item="'+i+'"></span>').join('')+'</div><div class="hud-reserve"><span data-hud="reserve"></span><span data-hud="melee"></span><span class="hud-compact-reserve" data-hud="compactReserve"></span></div><div class="hud-compact-meta"><span data-hud-copy="stage"></span><span data-hud-copy="wallet"></span></div></div><div class="hud-god" data-hud-box="god">QA 无敌</div>';
 stage.insertBefore(shell,canvas);shell.appendChild(viewport);viewport.append(canvas,labelCanvas);shell.appendChild(hud);stage.classList.add('has-dom-hud');
 combatHudDOM=hud;for(const el of hud.querySelectorAll('[data-hud],[data-hud-copy],[data-hud-bar],[data-hud-box],[data-hud-item]')){const type=el.hasAttribute('data-hud')?'text':el.hasAttribute('data-hud-copy')?'copy':el.hasAttribute('data-hud-bar')?'bar':el.hasAttribute('data-hud-box')?'box':'item';const key=el.getAttribute('data-hud')||el.getAttribute('data-hud-copy')||el.getAttribute('data-hud-bar')||el.getAttribute('data-hud-box')||el.getAttribute('data-hud-item');(combatHudFields[key]??=[]).push({el,type});}
 fitLabels();
}
function combatHudSync(){combatHudMount();if(!combatHudDOM)return;const model=combatHudReadModel();combatHudDOM.hidden=!model.visible;if(!model.visible)return;
 if(combatHudCache.get('accent')!==model.accent){combatHudDOM.style.setProperty('--hud-accent',model.accent);combatHudCache.set('accent',model.accent);}
 for(const [key,list]of Object.entries(combatHudFields)){for(const {el,type}of list){const value=type==='item'?model.items[Number(key)]:model[key];const cacheKey=type+key;if(type==='item'){const next=value.label+'|'+value.title;if(combatHudCache.get(cacheKey)===next)continue;el.textContent=value.label;el.title=value.title;combatHudCache.set(cacheKey,next);}else{if(combatHudCache.get(cacheKey)===value)continue;if(type==='box')el.hidden=!value;else if(type==='bar')el.style.width=(hudRatio(value,1)*100).toFixed(2)+'%';else{el.textContent=value;el.title=value;}combatHudCache.set(cacheKey,value);}}}
 combatHudDOM.classList.toggle('reloading',model.reload);combatHudDOM.classList.toggle('low-health',model.hpRatio<.3);
}
const domHudCanvasBase=drawHud,domEquipmentCanvasBase=drawEquipmentHud,domRogueCanvasBase=drawRogueHud;
drawHud=function(){if(combatHudDOM)combatHudSync();else domHudCanvasBase();};drawEquipmentHud=function(){if(!combatHudDOM)domEquipmentCanvasBase();};
drawRogueHud=function(){if(!combatHudDOM)return domRogueCanvasBase();if(mouseAim.active&&state==='playing'){ctx.save();ctx.strokeStyle='#fff1bf';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(mouseAim.sx,mouseAim.sy,4,0,Math.PI*2);for(const dir of [-1,1]){ctx.moveTo(mouseAim.sx+dir*3,mouseAim.sy);ctx.lineTo(mouseAim.sx+dir*7,mouseAim.sy);ctx.moveTo(mouseAim.sx,mouseAim.sy+dir*3);ctx.lineTo(mouseAim.sx,mouseAim.sy+dir*7);}ctx.stroke();ctx.restore();}if(playerHurtFlash>0||shieldFlash>0){ctx.save();ctx.globalAlpha=Math.min(.5,(playerHurtFlash||shieldFlash)*1.5);const c=playerHurtFlash>0?'#ff735f':'#91ebfa';rect(0,0,W,3,c);rect(0,H-3,W,3,c);rect(0,0,3,H,c);rect(W-3,0,3,H,c);ctx.restore();}};
for(const name of ['resize','fullscreenchange'])window.addEventListener(name,()=>combatHudSync());
const domHudUpdateBase=update;update=function(...args){const result=domHudUpdateBase(...args);combatHudSync();return result;};
const domHudBeginBase=begin;begin=function(...args){const result=domHudBeginBase(...args);combatHudSync();return result;};
const domHudHomeBase=toLobby;toLobby=function(...args){const result=domHudHomeBase(...args);combatHudSync();return result;};
const domHudShowBase=show;show=function(...args){const result=domHudShowBase(...args);combatHudSync();return result;};
const domHudOpenBase=openMenu;openMenu=function(...args){const result=domHudOpenBase(...args);combatHudSync();return result;};
const domHudCloseBase=closeMenu;closeMenu=function(...args){const result=domHudCloseBase(...args);combatHudSync();return result;};
combatHudMount();
