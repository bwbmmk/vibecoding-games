/* Input adapter: builder must call controlCodeForEvent from the existing
 * keydown AND keyup handlers. No synthetic events or parallel gameplay handler. */
const CONTROL_BINDINGS_KEY='untitled_pixel_shooter_keybindings_v1';
const CONTROL_ACTIONS=[
 ['left','向左','KeyA','KeyA'],['right','向右','KeyD','KeyD'],['aimUp','向上瞄准','KeyW','KeyW'],['aimDown','向下瞄准','KeyS','KeyS'],
 ['jump','跳跃','Space','Space'],['swap','切换主副武器','KeyQ','KeyQ'],['melee','近战','KeyE','KeyE'],
 ['skill','角色技能','KeyF','KeyK'],['reload','换弹','KeyR','KeyR'],['pause','暂停 / 继续','Escape','Escape'],
 ['item1','使用维修包','Digit1','Digit1'],['item2','使用护盾电池','Digit2','Digit2'],['item3','使用震荡弹','Digit3','Digit3'],['item4','使用能量胶囊','Digit4','Digit4']
];
const CONTROL_DEFAULTS=Object.fromEntries(CONTROL_ACTIONS.map(([id,,code])=>[id,code]));
let controlBindings={...CONTROL_DEFAULTS},controlCapture=null,controlHeldPhysical=new Map(),controlBindingNote='技能默认 F；鼠标左键射击保持不变。';
function validControlCode(code){return typeof code==='string'&&/^(Key[A-Z]|Digit[0-9]|ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Space|Escape|ShiftLeft|ShiftRight|BracketLeft|BracketRight|Semicolon|Quote|Comma|Period|Slash|Backslash|Minus|Equal)$/.test(code);}
function validateControlBindings(input){
 if(!input||typeof input!=='object'||Array.isArray(input))return{ok:false,error:'键位数据格式无效。'};
 const next={},used=new Map();
 for(const [id,name] of CONTROL_ACTIONS){const code=input[id]===undefined?CONTROL_DEFAULTS[id]:input[id];if(!validControlCode(code))return{ok:false,error:name+'：该按键不支持绑定。'};if(used.has(code))return{ok:false,error:name+'与'+used.get(code)+'使用了相同按键，请先调整其中一项。'};used.set(code,name);next[id]=code;}
 return{ok:true,bindings:next};
}
function controlCodeLabel(code){if(/^Key[A-Z]$/.test(code))return code.slice(3);if(/^Digit/.test(code))return code.slice(5);return({Space:'空格',Escape:'Esc',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',ShiftLeft:'左 Shift',ShiftRight:'右 Shift',ControlLeft:'左 Ctrl',ControlRight:'右 Ctrl',AltLeft:'左 Alt',AltRight:'右 Alt',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',Minus:'-',Equal:'='})[code]||code;}
function controlLabel(action){return controlCodeLabel(controlBindings[action]||CONTROL_DEFAULTS[action]||action);}
function controlBindingStatus(text){controlBindingNote=text;const el=document.getElementById('keybinding-note');if(el)el.textContent=text;}
function controlInputTarget(target){return !!(target&&(target.isContentEditable||target.closest?.('input,textarea,select,[contenteditable="true"],[role="textbox"]')));}
function controlCodeForEvent(event){
 const code=event.code,isUp=event.type==='keyup';
 // Keyup must release the original canonical action even after focus changed.
 if(isUp&&controlHeldPhysical.has(code)){const old=controlHeldPhysical.get(code);controlHeldPhysical.delete(code);return [...controlHeldPhysical.values()].includes(old)?null:old;}
 if(controlCapture||controlInputTarget(event.target)||event.isComposing||event.metaKey||event.ctrlKey||event.altKey)return null;
 if(code!=='Escape'&&event.target?.closest?.('button,a,[role="button"]'))return null;
 if(typeof menuOpen!=='undefined'&&menuOpen)return code==='Escape'?'Escape':null;
 if(typeof state!=='undefined'&&state==='title')return code==='Escape'?'Escape':null;
 if(event.repeat&&!isUp)return null;
 let action=CONTROL_ACTIONS.find(([id])=>controlBindings[id]===code);
 // Preserve legacy arrow/P alternatives only while that action is at default,
 // and never steal an alias that the player assigned to another action.
 if(!action){const alias={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'aimUp',ArrowDown:'aimDown',KeyP:'pause'}[code];if(alias&&controlBindings[alias]===CONTROL_DEFAULTS[alias]&&!Object.values(controlBindings).includes(code))action=CONTROL_ACTIONS.find(([id])=>id===alias);}
 if(!action)return null;const canonical=action[3];if(!isUp)controlHeldPhysical.set(code,canonical);return canonical;
}
function renderControlBindings(){
 const pane=document.getElementById('keybinding-list');if(!pane)return;
 pane.innerHTML=CONTROL_ACTIONS.map(([id,name])=>'<div class="setting-row"><div><strong>'+name+'</strong></div><button type="button" data-control-action="'+id+'" aria-label="修改'+name+'键位">'+(controlCapture===id?'请按新键…':controlLabel(id))+'</button></div>').join('');
 controlBindingStatus(controlBindingNote);
 const skill=document.getElementById('mobile-skill');if(skill)skill.setAttribute('aria-label','角色技能，键盘 '+controlLabel('skill'));
}
function applyControlBindings(next){
 const result=validateControlBindings(next);if(!result.ok){controlBindingStatus(result.error);return false;}
 try{localStorage.setItem(CONTROL_BINDINGS_KEY,JSON.stringify({version:1,bindings:result.bindings}));}
 catch{controlBindingStatus('键位保存失败，原设置保持不变。请允许浏览器本地存储后重试。');return false;}
 controlBindings=result.bindings;controlCapture=null;controlHeldPhysical.clear();keys.clear();pressed.clear();controlBindingStatus('键位已保存。鼠标左键射击保持不变。');renderControlBindings();return true;
}
function setControlBinding(action,code){if(!CONTROL_ACTIONS.some(([id])=>id===action)){controlBindingStatus('未知操作，未修改键位。');return false;}return applyControlBindings({...controlBindings,[action]:code});}
function resetControlBindings(){return applyControlBindings({...CONTROL_DEFAULTS});}
function loadControlBindings(){
 try{const raw=localStorage.getItem(CONTROL_BINDINGS_KEY);if(raw!==null){const data=JSON.parse(raw),checked=data.version===1?validateControlBindings(data.bindings):{ok:false};if(checked.ok)controlBindings=checked.bindings;else{controlBindings={...CONTROL_DEFAULTS};controlBindingStatus('保存的键位无效，已使用默认键位；可在此重新设置。');}}}
 catch{controlBindings={...CONTROL_DEFAULTS};controlBindingStatus('键位读取失败，当前使用默认键位。');}
 renderControlBindings();
}
function beginControlCapture(action){if(!CONTROL_ACTIONS.some(([id])=>id===action))return false;controlCapture=action;keys.clear();pressed.clear();controlHeldPhysical.clear();controlBindingStatus('请按新键；Esc 取消。Tab、Enter及系统快捷键不允许绑定。');renderControlBindings();return true;}
function controlCaptureKeydown(event){
 if(!controlCapture)return;
 if(controlInputTarget(event.target)){controlCapture=null;renderControlBindings();return;}
 event.preventDefault();event.stopImmediatePropagation();
 if(event.repeat||event.isComposing)return;
 if(event.code==='Escape'){controlCapture=null;controlBindingStatus('已取消，键位未改变。');renderControlBindings();return;}
 if(event.metaKey||event.ctrlKey||event.altKey){controlBindingStatus('不支持组合快捷键，请使用一个独立按键。');return;}
 setControlBinding(controlCapture,event.code);
}
function mountControlBindings(){
 if(typeof document.createElement!=='function')return;
 const page=document.getElementById('page-settings');if(!page)return;
 let block=document.getElementById('keybinding-settings');if(!block){block=document.createElement('section');block.id='keybinding-settings';block.innerHTML='<h3>自定义键位</h3><p>点击操作右侧按钮，再按下新键。鼠标左键始终射击。</p><div id="keybinding-list"></div><button type="button" id="keybinding-reset">恢复默认键位</button><p id="keybinding-note" role="status" aria-live="polite"></p>';page.appendChild(block);}
 block.addEventListener('click',event=>{const action=event.target.closest?.('[data-control-action]');if(action)beginControlCapture(action.dataset.controlAction);if(event.target.closest?.('#keybinding-reset'))resetControlBindings();});
 renderControlBindings();
}
window.addEventListener('keydown',controlCaptureKeydown,true);
window.addEventListener('blur',()=>{controlHeldPhysical.clear();controlCapture=null;renderControlBindings();});
const controlCloseMenuBase=closeMenu;closeMenu=function(...args){controlCapture=null;controlHeldPhysical.clear();const result=controlCloseMenuBase(...args);renderControlBindings();return result;};
const controlOpenMenuBase=openMenu;openMenu=function(...args){controlCapture=null;controlHeldPhysical.clear();const result=controlOpenMenuBase(...args);renderControlBindings();return result;};
const controlLoadSettingsBase=loadSettings;loadSettings=function(...args){const result=controlLoadSettingsBase(...args);loadControlBindings();return result;};
mountControlBindings();loadControlBindings();
