/* Each cleared stage owns one permanent boon slot; repeats replace that slot. */
const ROGUE_BOONS=[
 {id:'power',name:'增幅弹芯',desc:'永久伤害 +12%',mods:{power:.12}},
 {id:'haste',name:'加速回路',desc:'永久攻击间隔 -8%（总加成有上限）',mods:{haste:.08}},
 {id:'armor',name:'复合护板',desc:'永久最大装甲 +1，本次修复1格',mods:{hp:1}},
 {id:'speed',name:'轻量驱动',desc:'永久移动速度 +8%',mods:{speed:.08}},
 {id:'crit',name:'弱点分析',desc:'永久暴击率 +8%，暴击伤害150%',mods:{crit:.08}},
 {id:'energy',name:'能量回收',desc:'永久击杀额外获得4技能能量',mods:{energy:4}},
 {id:'parry',name:'弹幕电池',desc:'永久每次消弹额外获得2技能能量',mods:{parry:2}},
 {id:'repair',name:'整备补给',desc:'永久每秒恢复0.08装甲；本次修复3格并获维修包',mods:{regenArmor:.08}},
 {id:'treasure',name:'赏金协议',desc:'永久敌人金币掉落 +20%',mods:{gold:.2}},
 {id:'edge',name:'延展刀锋',desc:'永久近战范围 +5，伤害 +8%',mods:{reach:5,power:.08}},
 {id:'cache',name:'战利品箱',desc:'本次永久解锁一件随机装备，全部拥有则获80金币',mods:{}},
 {id:'charge',name:'应急电容',desc:'永久每秒恢复2技能能量',mods:{regenEnergy:2}}
];
let rogueRun={active:false,seed:0,rngState:0,floor:0,boons:[],mods:{power:0,haste:0,hp:0,speed:0,crit:0,energy:0,parry:0,gold:0,reach:0,regenEnergy:0}},rogueTransition=false,rogueChoicePending=false,rogueOffers=[],rogueModWeapon='rifle';
let rogueTimers={amp:0,slow:0,blade:0,gravity:0,decoy:0},rogueDeploys=[],rogueRegen=0,roguePhoenix=false,rogueDash=0;
function rogueRandom(){let x=rogueRun.rngState|0;x^=x<<13;x^=x>>>17;x^=x<<5;rogueRun.rngState=x>>>0;return (x>>>0)/4294967296;}
function emptyBoonStats(){return {power:0,haste:0,hp:0,speed:0,crit:0,energy:0,parry:0,gold:0,reach:0,regenEnergy:0,regenArmor:0};}
function normalizeStageBoons(value){const out={};if(!value||typeof value!=='object'||Array.isArray(value))return out;for(const [k,id]of Object.entries(value))if(/^(0|[1-9]\d*)$/.test(k)&&Number(k)<LEVELS.length&&ROGUE_BOONS.some(b=>b.id===id))out[k]=id;return out;}
function persistentBoonStats(){const mods=emptyBoonStats();for(const id of Object.values(normalizeStageBoons(save.stageBoons))){const b=ROGUE_BOONS.find(b=>b.id===id);for(const [k,n]of Object.entries(b.mods))mods[k]+=n;}return mods;}
function rebuildRunBoons(){rogueRun.boons=Object.entries(normalizeStageBoons(save.stageBoons)).sort((a,b)=>Number(a[0])-Number(b[0])).map(x=>x[1]);rogueRun.mods=persistentBoonStats();}
function startRun(seed){const n=Number(seed)||((Date.now()^Math.floor(Math.random()*2147483647))>>>0);rogueRun={active:true,seed:n>>>0,rngState:n>>>0||1,floor:selectedLevel,boons:[],mods:emptyBoonStats()};rebuildRunBoons();window.rogueRunSeed=rogueRun.seed;rogueChoicePending=false;}
const rogueDefaultsBase=defaultSave;defaultSave=function(){return {...rogueDefaultsBase(),weaponMods:{},stageBoons:{}};};save.weaponMods=save.weaponMods||{};save.stageBoons=save.stageBoons||{};
const rogueNormalizeBase=normalizeSave;normalizeSave=function(data){const out=rogueNormalizeBase(data);out.stageBoons=normalizeStageBoons(data.stageBoons);out.weaponMods={};for(const w of WEAPONS){const m=(data.weaponMods||{})[w.id];if(m)out.weaponMods[w.id]=Object.fromEntries(['power','cycle','utility'].map(k=>[k,Math.max(0,Math.min(9,Math.floor(Number(m[k])||0)))]));}return out;};
const rogueSlotBase=slotWeapon;
let meleeWeaponSnapshot=null;
function effectiveWeapon(w){const m=(save.weaponMods||{})[w.id]||{},r=rogueRun.active?rogueRun.mods:persistentBoonStats(),amp=rogueRun.active&&['playing','paused','draft'].includes(state)&&rogueTimers.amp>0?1.35:1,damageScale=generalDamageFactor()*(1+.16*(m.power||0))*(1+(r.power||0))*amp;
 return {...w,damageScale,dmg:w.dmg*damageScale,rate:Math.max(.045,w.rate*(1-.08*(m.cycle||0))*Math.max(.5,1-(r.haste||0))),speed:w.speed*(1+.1*(m.utility||0)),reach:w.slot==='melee'?w.reach+3*(m.utility||0)+(r.reach||0):w.reach,life:w.life===undefined?undefined:w.life*(1+.08*(m.utility||0)),crit:Math.min(.7,(charDef().crit||0)+(r.crit||0))};
}
slotWeapon=function(slot){return slot==='melee'&&meleeRemaining>0&&meleeWeaponSnapshot?meleeWeaponSnapshot:effectiveWeapon(rogueSlotBase(slot));};
const rogueArmorBase=maxArmor;maxArmor=function(){return rogueArmorBase()+(charDef().bonusHp||0)+(rogueRun.active?rogueRun.mods.hp:persistentBoonStats().hp);};
const rogueKillEnergyBase=killCharge;killCharge=function(){return rogueKillEnergyBase()+(rogueRun.active?rogueRun.mods.energy:0);};
const rogueCoinBase=grantCoins;grantCoins=function(n){return Math.max(1,Math.round(rogueCoinBase(n)*(1+(rogueRun.active?rogueRun.mods.gold:0))));};
const rogueBeginBase=begin;begin=function(n=selectedLevel){if(!rogueTransition){clearRogueTemporary();startRun(document.getElementById('rogue-seed').value);}const oldHp=player?player.hp:0;rogueRun.floor=n;rogueTimers={amp:0,slow:0,blade:0,gravity:0,decoy:0};rogueDeploys=[];rogueRegen=0;rogueDash=0;rogueHasteRemaining=0;rogueBeginBase(n);if(rogueTransition)player.hp=Math.max(1,Math.min(player.maxHp,oldHp));rogueTransition=false;};
function offerRogueChoices(){const pool=[...ROGUE_BOONS];rogueOffers=[];for(let i=0;i<3;i++)rogueOffers.push(pool.splice(Math.floor(rogueRandom()*pool.length),1)[0]);renderRogueChoices();}
function renderRogueChoices(){document.getElementById('rogue-choice-list').innerHTML=rogueOffers.map((b,i)=>'<button class="rogue-choice" data-boon="'+i+'"><small>关卡强化 · 永久归档</small><strong>'+b.name+'</strong><span>'+b.desc+'</span></button>').join('');const old=ROGUE_BOONS.find(b=>b.id===(save.stageBoons||{})[levelIndex]);document.getElementById('rogue-choice-note').textContent='第 '+(levelIndex+1)+' / '+LEVELS.length+' 关完成 · '+(old?'本次将替换：'+old.name:'本关尚未归档')+' · '+(levelIndex===LEVELS.length-1?'保存后完成远征':'保存后进入下一关');document.getElementById('rogue-reroll').disabled=!(save.items.reroll>0);}
function chooseRogueBoon(index){if(!rogueChoicePending||state!=='draft'||!rogueOffers[index])return false;const choice=rogueOffers[index],oldRng=rogueRun.rngState,next=normalizeSave({...save,coins:totalCoins,stageBoons:{...(save.stageBoons||{}),[levelIndex]:choice.id}});let cacheCoins=0;
 if(choice.id==='repair')next.items.medkit=Math.min(9,(next.items.medkit||0)+1);
 if(choice.id==='cache'){const pool=WEAPONS.filter(w=>!next.weapons.includes(w.id));if(pool.length)next.weapons.push(pool[Math.floor(rogueRandom()*pool.length)].id);else{cacheCoins=Math.min(80,Number.MAX_SAFE_INTEGER-next.coins);next.coins+=cacheCoins;next.stats.coinsEarned+=cacheCoins;}}
 try{writeProtectedSave(next);}catch{rogueRun.rngState=oldRng;storageAvailable=false;storageIssue=saveWriteLocked?'原存档受保护，请返回大厅的设置中恢复或导入':'强化保存失败，请允许本地存储后重新选择';walletNote();document.getElementById('rogue-choice-note').textContent=storageIssue+'；本关旧强化与奖励均未改动。';return false;}
 save=next;totalCoins=next.coins;score+=cacheCoins;storageAvailable=true;storageIssue='';walletNote();rogueChoicePending=false;rebuildRunBoons();player.maxHp=maxArmor();player.hp=Math.min(player.maxHp,player.hp+(choice.id==='repair'?3:choice.id==='armor'?1:0));closeMenu();
 if(levelIndex===LEVELS.length-1){rogueRun.active=false;clearRogueTemporary();state='won';overlay.classList.remove('hidden');document.getElementById('message').innerHTML+='<br>强化已永久保存 · 已归档 '+Object.keys(save.stageBoons).length+' / '+LEVELS.length+' 关';}
 else{rogueTransition=true;begin(levelIndex+1);}return true;
}
const rogueWinBase=winLevel;winLevel=function(){if(state!=='playing')return;rogueWinBase();if(rogueRun.active){state='draft';rogueChoicePending=true;overlay.classList.add('hidden');offerRogueChoices();openMenu('draft');document.getElementById('panel-back').textContent='选择并永久保存本关强化';}else clearRogueTemporary();};
const rogueCloseBase=closeMenu;closeMenu=function(){if(rogueChoicePending){document.getElementById('rogue-choice-note').textContent='先选择一项强化，随后进入下一关。';return;}rogueCloseBase();};
function clearRogueTemporary(){rogueTimers={amp:0,slow:0,blade:0,gravity:0,decoy:0};rogueDeploys=[];rogueDash=0;rogueHasteRemaining=0;roguePhoenix=false;rogueAttackFX=[];}
const rogueHomeBase=toLobby;toLobby=function(){rogueChoicePending=false;rogueRun.active=false;clearRogueTemporary();rogueHomeBase();};
// Sweep the entire horizontal path: endpoints alone miss thin walls during a dash.
function movePlayerHorizontal(dx){
 if(!Number.isFinite(dx)||!player||!level)return 0;
 const old=player.x;let next=Math.max(0,Math.min(level.length-player.w,old+dx));
 for(const p of platformList){if(!p.isFloor||player.y+player.h<=p.y+.001||player.y>=p.y+p.h-.001)continue;
  if(dx>0&&old+player.w<=p.x+.001&&next+player.w>p.x)next=Math.min(next,p.x-player.w);
  if(dx<0&&old>=p.x+p.w-.001&&next<p.x+p.w)next=Math.max(next,p.x+p.w);
 }
 player.x=next;return next-old;
}
function rogueMeleeDamage(base,w,target){const crit=rogueRandom()<Math.min(.7,w.crit||0);if(crit){rogueAttackFXAdd(target.x+target.w/2,target.y,'#fff08b',14,.24);burst(target.x+target.w/2,target.y,colors.gold,7);}return base*(crit?1.5:1);}
const rogueDamageBase=damage;damage=function(){if(rogueDash>0)return;if(roguePhoenix&&player.hp<=1&&!modifierGod&&player.inv<=0&&player.shield<=0&&state==='playing'){roguePhoenix=false;player.hp=Math.min(player.maxHp,3);player.inv=3;shots=[];burst(player.x+7,player.y+10,colors.gold,30);notice='不死鸟复苏';noticeTime=3;return;}rogueDamageBase();if(state==='dead'){rogueRun.active=false;rogueChoicePending=false;clearRogueTemporary();}};
function rogueHitEnemy(e,amount){if(e.dead)return;e.hp-=amount;e.flash=.12;if(e.hp<=0)dieEnemy(e);}
function rogueArea(x,y,radius,dmg,stun=0){for(const e of enemies)if(!e.dead&&Math.hypot(e.x+e.w/2-x,e.y+e.h/2-y)<radius){rogueHitEnemy(e,dmg);e.stun=Math.max(e.stun||0,stun);}if(boss.active&&!boss.dead&&Math.hypot(boss.x+22-x,boss.y+24-y)<radius){boss.hp-=archetypeIncomingBossDamage(dmg,{kind:'area'});boss.flash=.12;if(boss.hp<=0)finishBoss();}shockwaves.push({x,y,r:4,life:.6,c:charDef().accent});}
const rogueSkillNameBase=skillName;skillName=function(){return {dash:'突进',turret:'哨戒',meteor:'流星',freeze:'冰封',repair:'修复',blade:'刃阵',gravity:'引力',decoy:'诱饵',nova:'新星'}[charDef().skill]||rogueSkillNameBase();};
const rogueSkillBase=useSkill;useSkill=function(){const ch=charDef();if(['overdrive','shield','pulse'].includes(ch.skill))return rogueSkillBase();if(state!=='playing'||charge<(ch.energyCost||100))return;charge-=ch.energyCost||100;
 switch(ch.skill){case 'dash':rogueDash=.45;player.inv=Math.max(player.inv,.6);rogueArea(player.x+player.dir*55,player.y,80,5);movePlayerHorizontal(player.dir*75);break;
 case 'turret':rogueDeploys.push({kind:'turret',x:player.x,y:player.y+12,life:10,cool:0});break;
 case 'meteor':for(let i=0;i<3;i++)rogueDeploys.push({kind:'meteor',x:player.x-70+i*100,y:0,life:1+i*.3,cool:0});break;
 case 'freeze':rogueArea(player.x,player.y,260,2,3);shots=shots.filter(b=>Math.hypot(b.x-player.x,b.y-player.y)>180);break;
 case 'repair':player.hp=Math.min(player.maxHp,player.hp+4);player.shield=2;break;
 case 'blade':rogueTimers.blade=8;break;case 'gravity':rogueTimers.gravity=6;break;case 'decoy':rogueTimers.decoy=7;rogueDeploys.push({kind:'decoy',x:player.x-player.dir*55,y:player.y,life:7,cool:0});break;
 case 'nova':rogueArea(player.x,player.y,300,9);shots=[];break;default:throw Error('Unknown armor skill '+ch.skill);}
 unlockAch('overdrive');notice=skillName()+'启动';noticeTime=2;burst(player.x+7,player.y+10,ch.accent,28);
};
const rogueUseItemBase=useItem;useItem=function(id){if(['medkit','shield','bomb','cell'].includes(id))return rogueUseItemBase(id);if(id==='reroll'&&rogueChoicePending){if(!(save.items[id]>0))return;save.items[id]--;persist();offerRogueChoices();return;}if(state!=='playing'||!(save.items[id]>0))return;
 if(id==='repair_all'&&player.hp>=player.maxHp)return;save.items[id]--;switch(id){case 'repair_all':player.hp=player.maxHp;break;case 'turret_kit':rogueDeploys.push({kind:'turret',x:player.x,y:player.y+12,life:8,cool:0});break;case 'slow_clock':rogueTimers.slow=7;break;case 'amp':rogueTimers.amp=9;break;case 'loot_crate':addCoins(35+Math.floor(rogueRandom()*46));{const pool=ITEMS.filter(x=>!['loot_crate','reroll'].includes(x.id)),it=pool[Math.floor(rogueRandom()*pool.length)];save.items[it.id]=Math.min(9,(save.items[it.id]||0)+1);}break;case 'cleanse':player.inv=2;shots=shots.filter(b=>Math.hypot(b.x-player.x,b.y-player.y)>220);break;case 'phoenix':roguePhoenix=true;break;case 'reroll':notice='重掷芯片用于通关强化选择';save.items[id]++;break;default:throw Error('Unknown item '+id);}
 persist();renderMobileItems();burst(player.x+7,player.y+10,colors.teal,18);notice=ITEMS.find(i=>i.id===id).name+'已使用';noticeTime=2;
};
function rogueFrame(dt){
 particles=particles.slice(-600);shots=shots.slice(-450);
 for(const k of Object.keys(rogueTimers))rogueTimers[k]=Math.max(0,rogueTimers[k]-dt);rogueDash=Math.max(0,rogueDash-dt);
 rogueRegen+=((charDef().regen||0)+(rogueRun.active?rogueRun.mods.regenArmor||0:0))*dt;if(rogueRegen>=1){player.hp=Math.min(player.maxHp,player.hp+Math.floor(rogueRegen));rogueRegen%=1;}
 if(rogueRun.active)addCharge(rogueRun.mods.regenEnergy*dt);
 if(rogueTimers.slow>0)boss.timer+=dt*.6;
 for(const b of shots){if(rogueTimers.slow>0&&!b.clockVelocity){b.clockVelocity=[b.vx,b.vy];b.vx*=.4;b.vy*=.4;}else if(rogueTimers.slow<=0&&b.clockVelocity){[b.vx,b.vy]=b.clockVelocity;delete b.clockVelocity;}}
 if(rogueTimers.gravity>0)for(const e of enemies)if(!e.dead&&Math.abs(e.x-player.x)<210)e.x+=Math.sign(player.x-e.x)*Math.min(Math.abs(e.x-player.x),70*dt);
 if(rogueTimers.blade>0&&Math.floor(tick*8)!==Math.floor((tick-dt)*8))rogueArea(player.x+7,player.y+10,65,1.2*Math.min(2.4,armorSkillScale()));
 for(const d of rogueDeploys){d.life-=dt;d.cool-=dt;if(d.kind==='turret'&&d.cool<=0){const e=enemies.find(e=>!e.dead&&Math.abs(e.x-d.x)<350);if(e){rogueHitEnemy(e,d.damage??1.5);burst(e.x,e.y,colors.teal,4);}else if(boss.active&&!boss.dead&&Math.abs(boss.x-d.x)<350){boss.hp-=archetypeIncomingBossDamage(d.damage??1.5,{kind:'deploy'});if(boss.hp<=0)finishBoss();}d.cool=.4;}
  if(d.kind==='meteor'&&d.life<=0)rogueArea(d.x,d.targetY??220,95,d.damage??7);if(d.kind==='decoy')for(const b of shots)if(Math.hypot(b.x-d.x,b.y-d.y)<140){b.vx+=(d.x-b.x)*dt*2;b.vy+=(d.y-b.y)*dt*2;}}
 rogueDeploys=rogueDeploys.filter(d=>d.life>0).slice(-16);
}
function rogueEnemySkip(e,dt){if(rogueTimers.slow<=0)return false;e.clockAccumulator=(e.clockAccumulator||0)+dt*.45;if(e.clockAccumulator<dt)return true;e.clockAccumulator-=dt;return false;}
function drawRogueWorld(){
 for(const d of rogueDeploys){if(d.kind==='turret'){rect(d.x-5,d.y,15,9,'#527f93');rect(d.x-3,d.y-3,18,4,colors.teal);}else if(d.kind==='meteor'){const targetY=d.targetY??220,y=targetY-Math.max(0,d.life)*180;rect(d.x,y,7,17,colors.gold);text('▼',d.x,targetY-2,8,colors.red);}else{ctx.globalAlpha=.4;drawPlayer(d.x,d.y,player.dir);ctx.globalAlpha=1;}}
 if(rogueTimers.gravity>0){ctx.globalAlpha=.5;rect(player.x-30,player.y+21,74,2,colors.teal);ctx.globalAlpha=1;}
}
function drawRogueHud(){text('强化 '+rogueRun.boons.length+' · 种子 '+rogueRun.seed,12,78,5.5,colors.gold);const aim=meleeRemaining>0?meleeAim:aimDirection();if(aim)text(aim>0?'↓ 向下攻击 · 触屏射击 / E挥击':'↑ 向上攻击 · 触屏射击 / E挥击',260,78,5.5,colors.cream);}
function weaponModCost(id,type){return 40+(((save.weaponMods||{})[id]||{})[type]||0)*65;}
function buyWeaponMod(id,type){if(state!=='title'||!save.weapons.includes(id)||!['power','cycle','utility'].includes(type))return false;const m=(save.weaponMods[id]||{power:0,cycle:0,utility:0}),lvl=m[type];if(lvl>=9||!spendCoins(weaponModCost(id,type)))return false;save.weaponMods[id]=m;m[type]++;persist();renderWeaponMods();return true;}
function renderWeaponMods(){const panel=document.getElementById('weapon-mods');if(!save.weapons.includes(rogueModWeapon))rogueModWeapon=save.weapon;const w=WEAPONS.find(w=>w.id===rogueModWeapon)||WEAPONS[0],effective=effectiveWeapon(w),m=save.weaponMods[w.id]||{power:0,cycle:0,utility:0};
 panel.innerHTML='<h3>专属武器改装</h3><label>选择已拥有武器<select id="weapon-mod-select">'+WEAPONS.filter(w=>save.weapons.includes(w.id)).map(x=>'<option value="'+x.id+'" '+(x.id===w.id?'selected':'')+'>'+SLOT_NAMES[x.slot]+' · '+x.name+'</option>').join('')+'</select></label><div class="weapon-mod-preview">'+weaponPreviewSVG(w.id)+'<p>'+w.name+' · '+w.desc+'<br>基础伤害 '+w.dmg.toFixed(2)+' → '+effective.dmg.toFixed(2)+'（含通用/专属改造及当前增伤） · 间隔 '+w.rate.toFixed(2)+' → '+effective.rate.toFixed(2)+(w.reach?' · 范围 '+w.reach+' → '+effective.reach:'')+'</p></div>'+[['power','强化核心','伤害每级 +16%，与通用每级 +20% 相乘'],['cycle','动作回路','攻击间隔每级 -8% · 装填 -3%/级（均有下限）'],['utility',w.slot==='melee'?'延展刀身':'弹道导轨',w.slot==='melee'?'范围每级 +3':'弹速 +10%、寿命 +8% / 级']].map(([id,name,desc])=>'<div class="mod-line"><span>'+name+' '+m[id]+'/9 · '+desc+'</span><button data-wmod="'+id+'" data-wid="'+w.id+'" '+(m[id]>=9||totalCoins<weaponModCost(w.id,id)?'disabled':'')+'>'+(m[id]>=9?'已满级':weaponModCost(w.id,id)+' 金币')+'</button></div>').join('');
 document.getElementById('weapon-mod-select').onchange=e=>{rogueModWeapon=e.target.value;renderWeaponMods();};}
function renderStageBoons(){const el=document.getElementById('stage-boons');el.innerHTML='<h3>关卡强化档案 · '+Object.keys(normalizeStageBoons(save.stageBoons)).length+' / '+LEVELS.length+'</h3><p>每关保留最新一次选择。回大厅、死亡、刷新均保留；重打本关确认后只替换这一关。</p><div class="stage-boon-grid">'+LEVELS.map((l,i)=>{const b=ROGUE_BOONS.find(b=>b.id===(save.stageBoons||{})[i]);return '<div class="stage-boon '+(b?'saved':'')+'"><small>'+String(i+1).padStart(2,'0')+' · '+l.name+'</small><strong>'+(b?b.name:'尚未归档')+'</strong></div>';}).join('')+'</div>';}
const rogueUpgradeBase=renderUpgrade;renderUpgrade=function(...a){rogueUpgradeBase(...a);renderWeaponMods();renderStageBoons();};
document.getElementById('weapon-mods').addEventListener('click',e=>{const b=e.target.closest('[data-wmod]');if(b)buyWeaponMod(b.dataset.wid,b.dataset.wmod);});
document.getElementById('rogue-choice-list').addEventListener('click',e=>{const b=e.target.closest('[data-boon]');if(b)chooseRogueBoon(Number(b.dataset.boon));});
document.getElementById('rogue-reroll').onclick=()=>useItem('reroll');
const rogueMobileBase=renderMobileItems;renderMobileItems=function(){rogueMobileBase();document.getElementById('rogue-item-bar').innerHTML=ITEMS.slice(4).filter(it=>save.items[it.id]>0).map(it=>'<button data-ruse="'+it.id+'">'+it.icon+' '+it.name+' ×'+save.items[it.id]+'</button>').join('');};
document.getElementById('rogue-item-bar').addEventListener('click',e=>{const b=e.target.closest('[data-ruse]');if(b)useItem(b.dataset.ruse);});
MENU_NAMES.draft='远征强化 · 三选一';
const rogueLobbyInfoBase=refreshLobby;refreshLobby=function(...a){const result=rogueLobbyInfoBase(...a);if(state==='title')document.getElementById('sum-enemies').textContent='随机';return result;};



