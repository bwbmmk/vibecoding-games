/* Independent, optional action guide. Never writes the battle save. */
const TUTORIAL_KEY='untitled_pixel_shooter_tutorial_v1';
const TUTORIAL_STEPS=['move','jump','fire','swap','melee','skill'];
let tutorial={version:1,completed:[],dismissed:false},tutorialNote='',tutorialDistance=0,tutorialMarkup='',tutorialSwapTarget=null;
function tutorialLoad(){try{const raw=localStorage.getItem(TUTORIAL_KEY);if(raw){const data=JSON.parse(raw);if(data.version!==1||!Array.isArray(data.completed)||typeof data.dismissed!=='boolean')throw Error('format');let length=0;while(length<TUTORIAL_STEPS.length&&data.completed[length]===TUTORIAL_STEPS[length])length++;tutorial={version:1,completed:TUTORIAL_STEPS.slice(0,length),dismissed:data.dismissed};}}catch{tutorialNote='引导记录读取失败，使用默认步骤；不影响游戏存档。';}}
function tutorialWrite(){try{localStorage.setItem(TUTORIAL_KEY,JSON.stringify(tutorial));tutorialNote='';}catch{tutorialNote='引导保存失败：本次会话有效。';}}
function tutorialCurrent(){return TUTORIAL_STEPS[tutorial.completed.length]||null;}
function tutorialCanAdvance(){return state==='playing'&&!menuOpen&&!tutorial.dismissed&&!!tutorialCurrent();}
function tutorialRecord(id){if(!tutorialCanAdvance()||tutorialCurrent()!==id)return false;tutorial.completed.push(id);tutorialDistance=0;tutorialWrite();tutorialRender();return true;}
function tutorialDismiss(){tutorial.dismissed=true;tutorialWrite();tutorialRender();}
function tutorialResume(){tutorial.dismissed=false;tutorialWrite();tutorialRender();}
function tutorialReset(){tutorial={version:1,completed:[],dismissed:false};tutorialDistance=0;tutorialSwapTarget=null;tutorialWrite();tutorialRender();}
function tutorialCopy(id){const k=controlLabel;return ({move:k('left')+' / '+k('right')+' 移动一小段；触屏点左右按钮',jump:k('jump')+' 跳跃，松开控制高度；触屏点跳跃',fire:'鼠标瞄准，左键发射；触屏点射击。'+k('reload')+' 换弹',swap:k('swap')+' 切换主副武器；等待收枪抬枪完成',melee:k('melee')+' 挥击，可消普通弹幕；'+k('aimDown')+' 向下 / '+k('aimUp')+' 向上',skill:k('skill')+' 释放技能；击杀与拾取积累能量，满100可用'})[id]||'基础操作已完成，可在设置中回看。';}
function tutorialRender(){
 if(typeof document.createElement!=='function')return;
 const meleeGuide=document.querySelector('#page-guide [data-control-label="melee"]')?.nextElementSibling;if(meleeGuide)meleeGuide.textContent=controlLabel('melee')+' 沿鼠标方向挥击；'+controlLabel('aimDown')+' 向下、'+controlLabel('aimUp')+' 向上，上下同按平击；松开恢复鼠标瞄准，起手锁定方向。';
 const rail=document.querySelector('.combat-item-rail');let bar=document.getElementById('tutorial-bar');
 if(rail&&!bar){bar=document.createElement('section');bar.id='tutorial-bar';bar.setAttribute('aria-label','可选操作引导');rail.prepend(bar);}
 const current=tutorialCurrent(),show=!!current&&!tutorial.dismissed&&['playing','paused'].includes(state)&&!menuOpen;
 if(bar){bar.hidden=!show;const markup='<b>操作 '+(tutorial.completed.length+1)+' / '+TUTORIAL_STEPS.length+'</b><span>'+tutorialCopy(current)+'</span><button type="button" id="tutorial-dismiss" aria-label="关闭操作引导">×</button>'+(tutorialNote?'<small>'+tutorialNote+'</small>':'');if(markup!==tutorialMarkup){tutorialMarkup=markup;bar.innerHTML=markup;bar.querySelector('button').onclick=tutorialDismiss;}}
 const page=document.getElementById('page-settings');let settings=document.getElementById('tutorial-settings');
 if(page&&!settings){settings=document.createElement('section');settings.id='tutorial-settings';page.append(settings);}
 if(settings){const markup='<h3>操作引导 '+tutorial.completed.length+' / '+TUTORIAL_STEPS.length+'</h3><p>可随时关闭。按实际动作完成，不暂停战斗；不改变装备、能量和奖励。</p><ol>'+TUTORIAL_STEPS.map(id=>'<li>'+(tutorial.completed.includes(id)?'✓ ':'○ ')+tutorialCopy(id)+'</li>').join('')+'</ol><button id="tutorial-resume">继续显示引导</button> <button id="tutorial-reset">重新开始引导</button><p role="status">'+tutorialNote+'</p>';if(settings.innerHTML!==markup){settings.innerHTML=markup;settings.querySelector('#tutorial-resume').onclick=tutorialResume;settings.querySelector('#tutorial-reset').onclick=tutorialReset;}}
}
const tutorialMoveBase=movePlayerStable;movePlayerStable=function(dt){const beforeX=player.x,canJump=(player.ground||player.coyote>0)&&(player.jumpBuffer>0||pressed.has('Space')),axis=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),active=tutorialCanAdvance();const result=tutorialMoveBase(dt);if(active){if(tutorialCurrent()==='move'&&axis&&Math.sign(player.x-beforeX)===axis){tutorialDistance+=Math.min(Math.abs(player.x-beforeX),120*dt);if(tutorialDistance>=32)tutorialRecord('move');}else if(canJump&&player.vy<0&&!player.ground)tutorialRecord('jump');}return result;};
const tutorialFireBase=fireBullet;fireBullet=function(...args){const active=tutorialCanAdvance(),before=new Set(bullets),result=tutorialFireBase(...args);if(active&&bullets.some(b=>!before.has(b)))tutorialRecord('fire');return result;};
const tutorialMeleeBase=beginMelee;beginMelee=function(...args){const active=tutorialCanAdvance(),result=tutorialMeleeBase(...args);if(active&&result===true)tutorialRecord('melee');return result;};
const tutorialSkillBase=useSkill;useSkill=function(...args){const active=tutorialCanAdvance(),before=charge,result=tutorialSkillBase(...args);if(active&&charge<before)tutorialRecord('skill');return result;};
function tutorialFinishSwap(){if(tutorialCanAdvance()&&tutorialSwapTarget!==null&&swapRemaining===0&&combatSlot===tutorialSwapTarget){tutorialSwapTarget=null;tutorialRecord('swap');}}
const tutorialSwapBase=switchWeapon;switchWeapon=function(...args){tutorialFinishSwap();const active=tutorialCanAdvance(),result=tutorialSwapBase(...args);if(active&&tutorialCurrent()==='swap'&&result===true)tutorialSwapTarget=swapTarget;return result;};
const tutorialCombatBase=updateCombat;updateCombat=function(...args){const active=tutorialCanAdvance(),result=tutorialCombatBase(...args);if(active)tutorialFinishSwap();return result;};
const tutorialHudBase=combatHudSync;combatHudSync=function(...args){const result=tutorialHudBase(...args);tutorialRender();return result;};
const tutorialMenuBase=openMenu;openMenu=function(...args){const result=tutorialMenuBase(...args);tutorialRender();return result;};
const tutorialCloseBase=closeMenu;closeMenu=function(...args){const result=tutorialCloseBase(...args);tutorialRender();return result;};
const tutorialBeginBase=begin;begin=function(...args){tutorialDistance=0;tutorialSwapTarget=null;return tutorialBeginBase(...args);};
const tutorialLobbyBase=refreshLobby;refreshLobby=function(...args){const result=tutorialLobbyBase(...args),desc=document.getElementById('launch-desc');if(desc)desc.textContent=selectedLevel===0?'沿路线练习移动、跳跃和射击，激活检查点后挑战守卫。金币与装备自动保存。':'前进并激活检查点，观察新敌人的攻击。接近关底时查看Boss预警。';return result;};
tutorialLoad();tutorialRender();refreshLobby();

