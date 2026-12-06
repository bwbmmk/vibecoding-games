/* Fit the world to the space remaining after real HUD and controls, never crop it. */
let combatFitQueued=false,combatFitObserver=null,combatLayoutMounted=false;
function combatFitLayout(){
 combatFitQueued=false;if(!document.body||!document.body.classList.contains('in-combat'))return;
 const stage=document.getElementById('stage'),viewport=stage?.querySelector('.hud-viewport'),hud=document.getElementById('combat-hud'),controls=stage?.querySelector('.combat-controls');if(!viewport||!hud||!controls)return;
 const full=document.fullscreenElement===stage,short=window.innerWidth>=650&&window.innerHeight<=540;
 const top=full?0:stage.getBoundingClientRect().top+window.scrollY;
 const available=Math.max(80,window.innerHeight-top-controls.getBoundingClientRect().height-(full?6:16));
 const width=stage.clientWidth-(short?190:0),height=short?available:available-hud.getBoundingClientRect().height;
 const world=Math.max(80,Math.floor(Math.min(width,Math.max(45,height)*16/9)));
 const value=world+'px',changed=stage.style.getPropertyValue('--combat-world-width')!==value;if(changed)stage.style.setProperty('--combat-world-width',value);
 stage.dataset.fitViewport=window.innerWidth+'x'+window.innerHeight;
 if(changed&&typeof fitLabels==='function')fitLabels();
}
function queueCombatFit(){if(combatFitQueued||typeof document.createElement!=='function')return;combatFitQueued=true;requestAnimationFrame(combatFitLayout);}
function mountCombatLayout(){
 if(combatLayoutMounted||typeof document.createElement!=='function')return;combatHudMount();
 const stage=document.getElementById('stage');if(!stage?.querySelector('.hud-shell'))return;combatLayoutMounted=true;
 const controls=document.createElement('div'),quick=document.createElement('div'),rail=document.createElement('div');controls.className='combat-controls';quick.className='combat-quick';rail.className='combat-item-rail';rail.setAttribute('aria-label','消耗品，可横向滚动');
 for(const [label,action]of [['暂停',()=>pause()],['操作',()=>openMenu('guide')]]){const button=document.createElement('button');button.textContent=label;button.onclick=action;quick.append(button);}
 const mobile=document.querySelector('.mobile');if(mobile)controls.append(mobile);
 for(const id of ['mobile-items','rogue-item-bar']){const row=document.getElementById(id);if(row)rail.append(row);}controls.append(quick,rail);stage.append(controls);
 if(typeof ResizeObserver==='function'){combatFitObserver=new ResizeObserver(queueCombatFit);for(const el of [stage,document.getElementById('combat-hud'),controls,document.querySelector('header')])if(el)combatFitObserver.observe(el);}
}
const viewportHudSyncBase=combatHudSync;combatHudSync=function(){viewportHudSyncBase();mountCombatLayout();if(!document.body)return;const active=state!=='title',changed=document.body.classList.contains('in-combat')!==active;document.body.classList.toggle('in-combat',active);if(changed){if(active)window.scrollTo({top:0});queueCombatFit();}};
for(const event of ['resize','fullscreenchange'])window.addEventListener(event,queueCombatFit);
combatHudSync();
