
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
const W=480,H=270,ART_SCALE=2;
const keys=new Set(),pressed=new Set();
const labelCanvas=document.getElementById('labels'),labelCtx=labelCanvas.getContext('2d');
let textQueue=[];
function fitLabels(){const bounds=canvas.getBoundingClientRect();const dpr=Math.max(1,window.devicePixelRatio||1);labelCanvas.width=Math.max(1,Math.round(bounds.width*dpr));labelCanvas.height=Math.max(1,Math.round(bounds.height*dpr));}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(fitLabels).observe(canvas);
window.addEventListener('resize',fitLabels);document.addEventListener('fullscreenchange',fitLabels);fitLabels();

/* ---------- 存档 ---------- */
const SAVE_KEY='untitled_pixel_shooter_save_v3';
const OLD_SAVE_KEY='untitled_pixel_shooter_save_v2';
const LEGACY_WALLET_KEY='untitled_pixel_shooter_wallet_v1';
const settingsKey='untitled_pixel_shooter_settings_v1';
const UPGRADES=[
 {id:'armor',name:'装甲扩容',icon:'✚',desc:'每级最大装甲 +1 格。',max:3,prices:[60,140,240]},
 {id:'power',name:'火力校准',icon:'✦',desc:'武器伤害每级 +20%。',max:3,prices:[80,180,300]},
 {id:'rate',name:'冷却回路',icon:'⟳',desc:'每级射速提升 15%。',max:3,prices:[70,160,280]},
 {id:'magnet',name:'磁力回收',icon:'◎',desc:'每级扩大金币与道具的吸附范围。',max:2,prices:[50,120]},
 {id:'bonus',name:'金币增幅',icon:'●',desc:'每级金币收益提高 25%。',max:2,prices:[100,220]}
];
const WEAPONS=[
 {id:'rifle',name:'基础步枪',icon:'▬',tag:'均衡',desc:'单发中速，射程与伤害均衡。',price:0,dmg:1,rate:.16,speed:340,pellets:1,spread:0,life:1.5,pierce:false},
 {id:'shotgun',name:'散射霰弹',icon:'⋔',tag:'近距离爆发',desc:'一次射出 5 枚弹丸，近距离伤害高，远距离衰减明显。',price:260,dmg:1,rate:.5,speed:300,pellets:5,spread:.2,life:.5,pierce:false},
 {id:'rail',name:'磁轨长枪',icon:'═',tag:'穿透',desc:'高伤害穿透弹，射速慢，可贯穿成排敌人。',price:320,dmg:4,rate:.55,speed:620,pellets:1,spread:0,life:1.2,pierce:true,size:11},
 {id:'burst',name:'脉冲三连',icon:'⁝',tag:'连发',desc:'一次扣扳机连发三颗脉冲弹，中距离压制力强。',price:280,dmg:1,rate:.5,speed:380,pellets:1,spread:.02,life:1.2,pierce:false,burst:3}
];
WEAPONS.forEach(w=>w.slot='primary');
WEAPONS.push(
 {id:'pistol',slot:'secondary',name:'制式手枪',icon:'⌐',tag:'均衡副武器',desc:'轻便备用枪，默认拥有，稳定单发。',price:0,dmg:1,rate:.24,speed:360,pellets:1,spread:0,life:1.25},
 {id:'revolver',slot:'secondary',name:'重型左轮',icon:'⊙',tag:'高伤害',desc:'长枪管与外露弹巢，射击缓慢但单发威力高。',price:200,dmg:3,rate:.65,speed:420,pellets:1,spread:0,life:1.3},
 {id:'micro',slot:'secondary',name:'微型冲锋枪',icon:'┐',tag:'近距速射',desc:'紧凑机匣与长弹匣，射速快、近距离有散布。',price:240,dmg:1,rate:.11,speed:320,pellets:1,spread:.09,life:.7},
 {id:'knife',slot:'melee',name:'战术短刀',icon:'╱',tag:'快速挥击',desc:'默认拥有的轻型短刀，攻击快、距离较短。',price:0,dmg:3,rate:.42,reach:27,speed:1},
 {id:'baton',slot:'melee',name:'电击警棍',icon:'─',tag:'短暂眩晕',desc:'发光电极棍头，命中普通敌人造成短暂眩晕。',price:180,dmg:2,rate:.6,reach:34,stun:.65,speed:1},
 {id:'saber',slot:'melee',name:'合金长刃',icon:'⟋',tag:'长距重击',desc:'弧形刀尖与护手，范围和伤害更高，恢复较慢。',price:300,dmg:5,rate:.85,reach:44,speed:1}
);
const CHARACTERS=[
 {id:'assault',name:'突击装甲',icon:'✹',tag:'爆发',desc:'K：过载 7 秒，射速与伤害提升并穿透。被动：击杀获得 12 能量。',price:0,skill:'overdrive',passive:'击杀能量 12',accent:'#51d4bc',armor:'#efaa4f',shade:'#ac713e',light:'#ffe099'},
 {id:'guard',name:'护卫装甲',icon:'⬡',tag:'生存',desc:'K：护盾 5 秒，免疫伤害。被动：最大装甲 +1 格。',price:420,skill:'shield',passive:'最大装甲 +1',accent:'#ffc55a',armor:'#d9e2e8',shade:'#8796a8',light:'#ffffff'},
 {id:'disruptor',name:'干扰装甲',icon:'✦',tag:'控制',desc:'K：脉冲清除敌方弹幕并眩晕附近敌人 2.5 秒。被动：能量核心效果 +50%。',price:480,skill:'pulse',passive:'能量核心 +50%',accent:'#c58bff',armor:'#b48ad6',shade:'#75538f',light:'#e6ccff'}
];
const ITEMS=[
 {id:'medkit',name:'维修包',short:'修',icon:'✚',key:'1',price:30,desc:'立即修复 3 格装甲。'},
 {id:'shield',name:'护盾电池',short:'盾',icon:'⬡',key:'2',price:40,desc:'获得 5 秒无敌护盾。'},
 {id:'bomb',name:'震荡弹',short:'震',icon:'✹',key:'3',price:45,desc:'清除全部敌方弹幕，并对屏幕内敌人造成 3 点伤害。'},
 {id:'cell',name:'能量胶囊',short:'能',icon:'⚡',key:'4',price:25,desc:'立即获得 50 点能量。'}
];
const ACHIEVEMENTS=[
 {id:'first_run',name:'初次出击',desc:'开始一局闯关。'},
 {id:'clear_1',name:'突破外围',desc:'通关云上工厂。'},
 {id:'clear_2',name:'深入管线',desc:'通关熔岩管线。'},
 {id:'clear_3',name:'抵达要塞',desc:'通关天际要塞。'},
 {id:'all_clear',name:'全境通关',desc:'完成全部十二张关卡。'},
 {id:'kills_100',name:'百人斩',desc:'累计击败 100 个敌人。'},
 {id:'rich_500',name:'富甲一方',desc:'持有金币达到 500。'},
 {id:'no_damage',name:'毫发无伤',desc:'单关不受伤通关。'},
 {id:'shopper',name:'装备爱好者',desc:'累计购买 5 次商品或改造。'},
 {id:'overdrive',name:'技能时刻',desc:'首次释放角色技能。'},
 {id:'rogue_win',name:'远征归来',desc:'完成一次 9 关肉鸽远征。'},
 {id:'rogue_boss3',name:'三王猎手',desc:'单局击败 3 个 Boss。'},
 {id:'rogue_boons10',name:'构筑成型',desc:'单局获得 10 个词条。'},
 {id:'rogue_scrap300',name:'废料大亨',desc:'单局持有 300 废料。'},
 {id:'rogue_act1',name:'第一幕',desc:'通过第 1 幕。'},
 {id:'rogue_act2',name:'第二幕',desc:'通过第 2 幕。'},
 {id:'rogue_act3',name:'第三幕',desc:'通过第 3 幕。'},
 {id:'rogue_no_hit',name:'无伤区域',desc:'单关不受伤完成。'},
 {id:'rogue_challenge',name:'挑战者',desc:'在挑战难度完成远征。'},
 {id:'rogue_revive',name:'涅槃',desc:'触发一次涅槃协议。'},
 {id:'rogue_weapon20',name:'军火商',desc:'解锁 20 件武器。'}
];
const ENEMY_CODEX=[
 {type:'walker',name:'巡逻兵',glyph:'▮',tag:'地面 · 远程',desc:'沿固定区间来回巡逻，看到玩家会停下平射。血量低，优先清理可减少走位压力。'},
 {type:'elite',name:'重装兵',glyph:'▰',tag:'地面 · 三连射',desc:'移动更慢、护甲更厚，会连续打出三发水平弹。利用平台高低差绕开弹道。'},
 {type:'drone',name:'浮游机',glyph:'◇',tag:'空中 · 瞄准',desc:'按正弦轨迹悬停，向玩家位置发射单发瞄准弹。跳跃时注意它的提前量。'},
 {type:'turret',name:'固定炮台',glyph:'▲',tag:'固定 · 扇形',desc:'架在平台上不会移动，定时打出三发扇形弹。贴近时反而更容易被覆盖，保持中距离。'},
 {type:'charger',name:'突进兽',glyph:'➤',tag:'地面 · 冲锋',desc:'平时缓慢巡逻，进入范围后短暂蓄力并高速冲撞。跳起或换层可以躲开。'},
 {type:'bomber',name:'自爆虫',glyph:'◎',tag:'空中 · 爆炸',desc:'缓慢飘向玩家，被击毁或贴近时炸出环形弹幕。尽量在远处解决它。'}
];
function defaultSave(){return {version:3,coins:0,upgrades:{armor:0,power:0,rate:0,magnet:0,bonus:0},unlocked:1,achievements:[],stats:{kills:0,deaths:0,runs:0,clears:0,coinsEarned:0,noDamageClears:0,purchases:0,rogueStages:0,rogueWins:0,bossKills:0,bestRunTime:0,bestTimes:{}},weapons:['rifle','pistol','knife'],weapon:'rifle',secondary:'pistol',melee:'knife',characters:['assault'],character:'assault',items:{medkit:0,shield:0,bomb:0,cell:0}};}
let save=defaultSave(),storageAvailable=true,storageIssue='',totalCoins=0;
function validSave(d){return d&&(d.version===3||d.version===4)&&Number.isSafeInteger(d.coins)&&d.coins>=0&&d.upgrades&&Number.isInteger(d.unlocked)&&d.unlocked>=1&&d.unlocked<=LEVELS.length&&Array.isArray(d.achievements)&&d.stats&&Array.isArray(d.weapons)&&Array.isArray(d.characters)&&d.items;}
function validV2(d){return d&&d.version===2&&Number.isSafeInteger(d.coins)&&d.coins>=0&&d.upgrades&&Number.isInteger(d.unlocked)&&d.unlocked>=1&&d.unlocked<=LEVELS.length&&Array.isArray(d.achievements)&&d.stats;}
function normalizeSave(data){
 const base=defaultSave(),out=Object.assign({},base,data);
 out.upgrades=Object.assign(defaultSave().upgrades,data.upgrades||{});
 out.stats=Object.assign(defaultSave().stats,data.stats||{});
 out.items=Object.assign(defaultSave().items,data.items||{});
 for(const item of UPGRADES)out.upgrades[item.id]=Math.max(0,Math.min(item.max,Number(out.upgrades[item.id])||0));
 out.weapons=[...new Set(['rifle','pistol','knife',...(out.weapons||[]).filter(id=>WEAPONS.some(w=>w.id===id))])];
 out.characters=['assault',...new Set((out.characters||[]).filter(id=>id!=='assault'&&CHARACTERS.some(c=>c.id===id)))];
 for(const [field,slot,fallback] of [['weapon','primary','rifle'],['secondary','secondary','pistol'],['melee','melee','knife']])if(!out.weapons.includes(out[field])||!WEAPONS.some(w=>w.id===out[field]&&w.slot===slot))out[field]=fallback;
 if(!out.characters.includes(out.character))out.character='assault';
 for(const item of ITEMS)out.items[item.id]=Math.max(0,Math.min(9,Number(out.items[item.id])||0));
 return out;
}
function migrateV2(data){const base=defaultSave();base.coins=data.coins;base.upgrades=Object.assign(base.upgrades,data.upgrades);base.unlocked=data.unlocked;base.achievements=data.achievements;base.stats=Object.assign(base.stats,data.stats);return normalizeSave(base);}
function decodeLegacy(raw){if(raw===null)return 0;try{const data=JSON.parse(raw);if(data&&data.version===1&&Number.isSafeInteger(data.coins)&&data.coins>=0)return data.coins;}catch{}return 0;}
function loadSave(){
 try{
  const raw=localStorage.getItem(SAVE_KEY);
  if(raw!==null){
   const data=JSON.parse(raw);if(!validSave(data))throw Error('Invalid save');save=normalizeSave(data);
  }else{
   const oldRaw=localStorage.getItem(OLD_SAVE_KEY);
   if(oldRaw!==null){const old=JSON.parse(oldRaw);if(!validV2(old))throw Error('Invalid save');save=migrateV2(old);}
   else save.coins=decodeLegacy(localStorage.getItem(LEGACY_WALLET_KEY));
  }
  totalCoins=save.coins;persist();
 }catch{storageAvailable=false;storageIssue='存档无法读取或保存，暂存于本次会话';totalCoins=save.coins;}
 walletNote();refreshLobby();
}
function persist(){
 save.coins=totalCoins;
 try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));storageAvailable=true;storageIssue='';}
 catch{storageAvailable=false;storageIssue='仅本次会话，浏览器不允许保存';}
 walletNote();
}
function walletNote(){const el=document.getElementById('wallet-note');if(!el)return;el.textContent=storageAvailable?'总金币 '+totalCoins.toLocaleString('zh-CN')+' · 本地自动保存':'总金币 '+totalCoins.toLocaleString('zh-CN')+' · '+(storageIssue||'仅本次会话，浏览器不允许保存');el.classList.toggle('warning',!storageAvailable);document.querySelectorAll('[data-wallet]').forEach(node=>node.textContent=totalCoins.toLocaleString('zh-CN'));const saveNote=document.getElementById('lobby-save-note');if(saveNote)saveNote.textContent=storageAvailable?'本地自动保存':'仅本次会话 · 无法保存';}
function addCoins(amount){if(!Number.isSafeInteger(amount)||amount<=0)return;const room=Number.MAX_SAFE_INTEGER-totalCoins;const earned=Math.min(amount,room);totalCoins+=earned;score+=earned;save.stats.coinsEarned+=earned;persist();if(totalCoins>=500)unlockAch('rich_500');}
function spendCoins(amount){if(totalCoins<amount)return false;totalCoins-=amount;persist();return true;}
function grantCoins(base){const mult=baseCoinMultiplier();return Math.max(1,Math.round(base*mult));}
function unlockAch(id){if(save.achievements.includes(id))return;save.achievements.push(id);persist();refreshAchStatus();if(state==='playing'){notice='成就解锁 · '+ACHIEVEMENTS.find(a=>a.id===id).name;noticeTime=2.5;}}
function refreshAchStatus(){const node=document.getElementById('ach-status');if(node)node.textContent=save.achievements.length+' / '+ACHIEVEMENTS.length;}
function bestTime(level){const t=save.stats.bestTimes[level];return t?formatTime(t):'--';}
function formatTime(sec){if(!sec)return '--';const m=Math.floor(sec/60),s=Math.floor(sec%60);return m+':'+String(s).padStart(2,'0');}

/* ---------- 设置 ---------- */
let muted=false,musicOn=true,volumeLevel=.7,shakeEnabled=true,preferencesSaved=true;
function sound(freq,duration=.08,type='square',volume=.035,end=0){if(muted||volumeLevel===0||!audio)return;try{const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);if(end)o.frequency.exponentialRampToValueAtTime(end,audio.currentTime+duration);g.gain.setValueAtTime(volume*volumeLevel,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);}catch{}}
function initAudio(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();}catch{}}
function syncSettings(){for(const id of ['mute','settings-mute']){const button=document.getElementById(id);if(!button)continue;button.textContent='音效：'+(muted?'关':'开');button.setAttribute('aria-pressed',String(muted));}const vol=document.getElementById('volume');if(vol){vol.value=String(Math.round(volumeLevel*100));document.getElementById('volume-value').textContent=Math.round(volumeLevel*100)+'%';}const music=document.getElementById('music-setting');if(music)music.checked=musicOn;const shake=document.getElementById('shake-setting');if(shake)shake.checked=shakeEnabled;const note=document.getElementById('settings-save-note');if(note)note.textContent=preferencesSaved?'设置在当前浏览器中保存。':'设置当前生效，本次无法保存到浏览器。';if(musicGain)musicGain.gain.value=.05*volumeLevel;}
function saveSettings(){try{localStorage.setItem(settingsKey,JSON.stringify({version:2,muted,volume:volumeLevel,shake:shakeEnabled,music:musicOn}));preferencesSaved=true;}catch{preferencesSaved=false;}syncSettings();}
function setMuted(value){muted=!!value;saveSettings();}
function setMusic(value){musicOn=!!value;saveSettings();if(!musicOn)stopMusic();else if(state==='playing')startMusic();}
function loadSettings(){try{const raw=localStorage.getItem(settingsKey);if(raw!==null){const data=JSON.parse(raw);if(typeof data.muted==='boolean')muted=data.muted;if(typeof data.shake==='boolean')shakeEnabled=data.shake;if(typeof data.music==='boolean')musicOn=data.music;if(typeof data.volume==='number'&&Number.isFinite(data.volume)&&data.volume>=0&&data.volume<=1)volumeLevel=data.volume;}}catch{preferencesSaved=false;}syncSettings();}

/* ---------- 合成背景音乐 ---------- */
let audio=null,musicTimer=null,musicGain=null,musicStep=0,musicNext=0;
const MUSIC_THEMES={
 factory:{step:.15,bass:[55,55,82,55,73,55,98,82],lead:[440,523,659,523,587,659,784,659]},
 lava:{step:.17,bass:[49,49,73,49,65,49,87,73],lead:[392,466,587,466,523,587,698,587]},
 sky:{step:.14,bass:[62,62,93,62,82,62,110,93],lead:[494,587,740,587,659,740,880,740]}
};
function startMusic(){if(!audio||!musicOn||musicTimer)return;try{musicGain=audio.createGain();musicGain.gain.value=.05*volumeLevel;musicGain.connect(audio.destination);musicStep=0;musicNext=audio.currentTime+.08;musicTimer=setInterval(scheduleMusic,110);scheduleMusic();}catch{musicTimer=null;}}
function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null;}if(musicGain){try{musicGain.disconnect();}catch{}musicGain=null;}}
function scheduleMusic(){if(!audio||!musicTimer)return;const theme=MUSIC_THEMES[level?level.theme:'factory'];while(musicNext<audio.currentTime+.25){playStep(theme,musicStep,musicNext);musicStep=(musicStep+1)%16;musicNext+=theme.step;}}
function playStep(theme,step,when){try{const lead=theme.lead[step%8],bass=theme.bass[Math.floor(step/2)%8];const mk=(freq,dur,type,vol)=>{const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,when);g.gain.setValueAtTime(.0001,when);g.gain.exponentialRampToValueAtTime(vol,when+.012);g.gain.exponentialRampToValueAtTime(.0001,when+dur);o.connect(g);g.connect(musicGain);o.start(when);o.stop(when+dur+.02);};mk(lead,.12,'square',.11);if(step%2===0)mk(bass,.2,'triangle',.2);if(step%4===2)mk(lead*2,.06,'square',.04);}catch{}}

/* ---------- 主题与文字绘制 ---------- */
const colors={dark:'#273352',metal:'#425879',edge:'#7b99ae',sky:'#86d8e4',gold:'#ffc55a',cream:'#fff1bf',teal:'#51d4bc',red:'#ff7962',purple:'#755d98'};
const THEMES={
 factory:{sky:'#86d8e4',far:'#a5e2e3',mid:'#6ab6c5',near:'#52869e',dark:'#273352',metal:'#425879',edge:'#7b99ae',accent:'#51d4bc',hazard:'#ff7962',glow:'#d2f1e9'},
 lava:{sky:'#341b33',far:'#5a2b3d',mid:'#7d3b41',near:'#3b2029',dark:'#241a2b',metal:'#5a4150',edge:'#c08a8a',accent:'#ffb347',hazard:'#ff5a3c',glow:'#ffcf8a'},
 sky:{sky:'#1b2140',far:'#333b66',mid:'#46528a',near:'#2b3358',dark:'#171c33',metal:'#3c4568',edge:'#98a3cc',accent:'#c58bff',hazard:'#ff7962',glow:'#a9c8ff'}
};
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function text(s,x,y,size=8,c=colors.cream,align='left'){const m=ctx.getTransform();if(m.a<0)s=String(s).replace('↙','↘');textQueue.push({s,x:(m.a*x+m.c*y+m.e)/ART_SCALE,y:(m.b*x+m.d*y+m.f)/ART_SCALE,size,c,align,alpha:Number.isFinite(ctx.globalAlpha)?ctx.globalAlpha:1});}
function drawLabels(){labelCtx.setTransform(1,0,0,1,0,0);labelCtx.clearRect(0,0,labelCanvas.width,labelCanvas.height);labelCtx.setTransform(labelCanvas.width/W,0,0,labelCanvas.height/H,0,0);for(const t of textQueue){labelCtx.font='600 '+t.size+'px "Microsoft YaHei",system-ui,sans-serif';labelCtx.globalAlpha=t.alpha;labelCtx.fillStyle=t.c;labelCtx.textAlign=t.align;labelCtx.fillText(t.s,t.x,t.y);}labelCtx.globalAlpha=1;labelCtx.textAlign='left';}
function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function weaponDef(){return slotWeapon(typeof combatSlot!=='undefined'&&(state==='playing'||state==='paused')?combatSlot:'primary');}
function charDef(){return CHARACTERS.find(c=>c.id===save.character)||CHARACTERS[0];}
function maxArmor(){return 5+save.upgrades.armor+(charDef().id==='guard'?1:0);}
function killCharge(){return charDef().id==='assault'?12:10;}
function pickupEnergy(){return charDef().id==='disruptor'?45:30;}

/* ---------- 关卡数据 ---------- */
const LEVELS=[
 {code:'01',name:'云上工厂',theme:'factory',length:9000,bossX:8660,bossStart:8270,exitX:8910,par:110,bossType:'guard',bossHp:40,
  desc:'起点关卡。三层平台与可选高路线，适合熟悉跳跃、射击与过载。',
  floors:[[0,230,480],[525,230,390],[960,230,420],[1425,230,570],[2040,230,490],[2575,230,675],[3310,230,330],[3700,210,380],[4140,230,600],[4800,245,320],[5180,230,400],[5640,210,360],[6060,230,440],[6560,230,550],[7180,215,350],[7590,230,360],[8010,230,990]],
  plats:[[180,190,78],[320,154,64],[610,188,80],[760,150,96],[1050,190,72],[1190,154,96],[1500,190,96],[1680,155,96],[1860,188,78],[2150,188,80],[2310,152,96],[2680,190,96],[2850,157,96],[3130,182,65],[3380,188,100],[3510,150,100],[3640,150,100],[3780,130,100],[3940,130,100],[4100,165,100],[4240,188,100],[4390,150,110],[4540,112,120],[4710,150,120],[4870,200,96],[5210,188,100],[5350,150,100],[5490,112,96],[5680,168,100],[5830,130,100],[6090,188,100],[6230,150,100],[6400,188,80],[6630,188,100],[6780,150,100],[6930,112,100],[7240,173,96],[7390,135,100],[7620,188,100],[7760,150,100],[8060,190,96],[8220,152,96],[8400,188,100],[8560,182,80],[8770,182,80]],
  movers:[],
  enemies:[['walker',640,210,80],['drone',810,130,50],['walker',1090,210,75],['drone',1230,130,45],['walker',1560,210,100],['walker',1770,210,65],['drone',1900,160,45],['walker',2210,210,85],['drone',2370,128,55],['walker',2720,210,80],['drone',2890,133,45],['walker',3480,210,65],['drone',3580,128,50],['walker',3820,190,65],['walker',3990,190,50],['drone',4060,105,50],['walker',4300,210,75],['walker',4500,210,65],['walker',4650,210,45],['drone',4600,145,60],['walker',4950,225,85],['drone',5040,175,45],['walker',5310,210,65],['walker',5480,210,55],['drone',5500,148,40],['walker',5740,190,65],['walker',5920,190,50],['drone',5870,98,45],['walker',6180,210,65],['walker',6380,210,65],['drone',6430,148,45],['walker',6690,210,60],['walker',6890,210,65],['walker',7060,210,35],['drone',6930,140,55],['walker',7310,195,70],['walker',7470,195,35],['drone',7420,95,40],['walker',7700,210,60],['walker',7880,210,45],['drone',7820,130,45],['walker',8140,210,55],['walker',8350,210,60],['drone',8280,122,45],['turret',2160,168,0],['turret',4400,130,0],['turret',6640,168,0],['charger',5000,225,70],['charger',7020,195,55],['bomber',5580,115,60],['bomber',8140,120,50],['elite',7940,210,55],['elite',8460,210,40]],
  checks:[2070,4400,6680],hearts:[1300,2460,4450,5530,6740,8140],
  hazards:[['laser',3100,0,1.6],['laser',6120,0.8,1.5],['laser',7900,0.4,1.4]]},
 {code:'02',name:'熔岩管线',theme:'lava',length:7800,bossX:7460,bossStart:7080,exitX:7710,par:120,bossType:'furnace',bossHp:52,
  desc:'地下管线。更多突击与自爆单位，激光闸门会周期性封锁通道。',
  floors:[[0,230,420],[470,230,360],[880,215,320],[1250,230,380],[1680,245,300],[2030,230,420],[2510,215,340],[2900,230,460],[3420,245,300],[3770,230,400],[4230,215,360],[4650,230,440],[5150,245,320],[5530,230,380],[5970,215,420],[6450,230,360],[6870,230,520],[7450,230,350]],
  plats:[[160,188,80],[300,150,90],[520,188,100],[660,150,96],[940,168,90],[1080,130,96],[1300,188,100],[1450,150,110],[1740,200,90],[1880,165,80],[2100,188,100],[2250,150,100],[2560,173,96],[2700,135,100],[2960,188,90],[3100,150,100],[3260,112,90],[3480,200,96],[3620,165,96],[3840,188,100],[3990,150,100],[4290,173,96],[4440,135,100],[4700,188,90],[4850,150,100],[5000,112,90],[5200,200,96],[5350,165,96],[5580,188,100],[5730,150,100],[6030,173,96],[6180,135,100],[6500,188,90],[6650,150,100],[6930,188,90],[7080,150,100],[7220,112,100],[7500,190,96],[7640,152,96]],
  movers:[{x:3390,y:200,w:80,h:12,axis:'y',range:28,speed:.9},{x:5400,y:198,w:80,h:12,axis:'y',range:32,speed:.8}],
  enemies:[['walker',300,210,70],['drone',560,120,50],['charger',700,210,90],['walker',950,195,60],['turret',1110,110,0],['drone',1320,120,45],['walker',1400,210,80],['bomber',1560,150,60],['walker',1750,225,70],['charger',1900,225,50],['turret',2130,210,0],['drone',2200,110,60],['walker',2350,210,60],['walker',2560,195,60],['turret',2730,115,0],['bomber',2820,140,50],['charger',2980,210,70],['walker',3140,210,80],['drone',3240,92,45],['walker',3430,225,50],['turret',3650,145,0],['walker',3820,210,60],['bomber',3970,130,50],['drone',4100,100,50],['walker',4300,195,60],['charger',4470,210,70],['turret',4870,130,0],['walker',4980,210,60],['drone',5090,95,45],['walker',5200,225,60],['bomber',5330,130,50],['walker',5580,210,60],['charger',5750,210,50],['drone',5880,110,45],['walker',6050,195,70],['turret',6200,115,0],['walker',6320,195,40],['bomber',6520,140,55],['walker',6600,210,50],['drone',6750,105,45],['walker',6950,210,70],['charger',7100,210,45],['bomber',7180,120,50],['walker',7500,210,50],['drone',7580,110,40],['elite',3000,210,60],['elite',6500,210,45]],
  checks:[2050,4230,6450],hearts:[1450,3100,5000,6650],
  hazards:[['laser',2480,0.3,1.5],['laser',5120,1.0,1.4],['laser',6800,0.5,1.3]]},
 {code:'03',name:'天际要塞',theme:'sky',length:8400,bossX:8060,bossStart:7680,exitX:8310,par:130,bossType:'eye',bossHp:64,
  desc:'第三关。窄平台、移动浮台与重装兵，Boss 会召唤增援并释放密集弹幕。',
  floors:[[0,230,380],[430,225,300],[780,230,340],[1170,215,300],[1520,230,360],[1930,240,260],[2240,230,340],[2630,215,320],[3000,230,300],[3350,240,280],[3680,225,360],[4090,230,300],[4440,215,340],[4830,230,300],[5180,240,320],[5550,230,340],[5940,215,300],[6290,230,380],[6720,240,300],[7070,225,360],[7480,230,320],[7850,230,550]],
  plats:[[130,188,90],[280,150,96],[470,180,80],[620,140,96],[830,188,90],[980,150,96],[1220,173,96],[1370,135,100],[1570,188,90],[1720,150,100],[1980,198,80],[2130,160,96],[2290,188,90],[2440,150,96],[2680,173,96],[2830,135,100],[3050,188,90],[3200,150,100],[3400,198,80],[3550,160,96],[3730,183,96],[3880,145,100],[4140,188,90],[4290,150,100],[4490,173,96],[4640,135,100],[4880,188,90],[5030,150,100],[5230,198,80],[5380,160,96],[5600,188,90],[5750,150,100],[5990,173,96],[6140,135,100],[6340,188,90],[6490,150,100],[6770,198,80],[6920,160,96],[7120,183,96],[7270,145,100],[7530,188,90],[7680,150,100]],
  movers:[{x:400,y:170,w:80,h:12,axis:'y',range:30,speed:.9},{x:4050,y:168,w:80,h:12,axis:'y',range:34,speed:.8},{x:7020,y:165,w:80,h:12,axis:'y',range:28,speed:1}],
  enemies:[['drone',250,120,50],['walker',520,210,60],['turret',650,120,0],['bomber',890,130,55],['drone',1010,100,60],['elite',1100,210,50],['charger',1300,210,70],['drone',1420,110,45],['walker',1600,210,60],['bomber',1750,138,50],['turret',2160,140,0],['walker',2300,210,55],['drone',2470,120,45],['charger',2560,195,60],['walker',2690,195,50],['bomber',2810,105,55],['turret',3220,130,0],['drone',3320,100,45],['walker',3440,220,45],['elite',3750,205,50],['charger',3890,205,55],['drone',4000,95,50],['bomber',4160,140,50],['walker',4300,210,55],['turret',4520,153,0],['drone',4650,110,50],['elite',4900,210,55],['charger',5050,210,45],['bomber',5250,150,55],['drone',5380,110,45],['walker',5630,210,55],['turret',5780,130,0],['elite',6010,195,50],['drone',6150,100,55],['charger',6390,210,55],['bomber',6540,130,50],['walker',6800,220,55],['drone',6940,105,45],['turret',7140,163,0],['elite',7320,205,55],['charger',7490,210,45],['bomber',7600,115,50],['drone',7730,105,45],['walker',7920,210,55],['elite',7980,210,50],['drone',8150,100,45],['turret',8250,210,0]],
  checks:[2000,4440,6720],hearts:[1600,3300,5300,7000],
  hazards:[['laser',995,0.6,1.5],['laser',4500,0.2,1.4],['laser',6360,0.9,1.3],['laser',7900,0.5,1.2]]}
];
LEVELS.forEach(l=>{l.totalEnemies=l.enemies.length+1;});

/* ---------- 关卡构建 ---------- */
let level=LEVELS[0],theme=THEMES.factory,levelIndex=0,selectedLevel=0;
let platformList=[],enemies=[],bullets=[],shots=[],particles=[],pickups=[],checkpoints=[],hazards=[],decor=[],movers=[],shockwaves=[];
function platform(x,y,w,h=12,opts={}){const p={x,y,w,h,isFloor:h>18,baseX:x,baseY:y,move:opts.move||null,phase:opts.phase||0};platformList.push(p);return p;}
function spawnEnemy(type,x,y,range=60){
 const stat={walker:[18,20,4,3],elite:[20,22,9,6],drone:[20,14,3,3],turret:[20,16,6,5],charger:[18,18,5,4],bomber:[18,16,3,4]}[type]||[18,20,4,3];
 const hp=stat[2]+levelIndex;
 enemies.push({id:++entityId,type,x,y,baseY:y,w:stat[0],h:stat[1],hp,maxHp:hp,dir:-1,min:x-range,max:x+range,cool:1.2+(x%7)*.12,flash:0,dead:false,phase:x%6.28,burst:0,wind:0,coin:stat[3],stun:0});
}
function reset(levelNumber=selectedLevel){
 modifierGod=false;resetCombat();
 levelIndex=levelNumber;level=LEVELS[levelIndex];theme=THEMES[level.theme];selectedLevel=levelIndex;
 checkpoint=70;score=0;kills=0;elapsed=0;cam=0;shake=0;tick=0;bullets=[];shots=[];particles=[];pickups=[];enemies=[];platformList=[];checkpoints=[];hazards=[];decor=[];movers=[];shockwaves=[];entityId=0;damageTaken=0;overdrive=0;charge=0;bossDefeated=false;burstLeft=0;burstTimer=0;burstUp=false;
 for(const f of level.floors)platform(f[0],f[1],f[2],270-f[1],{floor:true});
 for(const p of level.plats){const plat=platform(p[0],p[1],p[2],12);pickups.push({x:p[0]+p[2]/2-4,y:p[1]-14,w:8,h:10,type:'coin',taken:false});}
 for(const m of level.movers){const plat=platform(m.x,m.y,m.w,12,{move:m});plat.phase=movers.length*1.7;const off=Math.sin(plat.phase)*m.range;if(m.axis==='y')plat.y=plat.baseY+off;else plat.x=plat.baseX+off;plat.prevX=plat.x;plat.prevY=plat.y;movers.push(plat);}
 for(const e of level.enemies)spawnEnemy(e[0],e[1],e[2],e[3]);
 for(const h of level.hearts){const floor=platformList.find(p=>p.isFloor&&h>=p.x&&h<p.x+p.w);pickups.push({x:h,y:(floor?floor.y:230)-14,w:10,h:10,type:'heart',taken:false});}
 for(const cp of level.checks){const floor=platformList.find(p=>p.isFloor&&cp>=p.x&&cp<p.x+p.w);checkpoints.push({x:cp,y:floor?floor.y:230,active:false});}
 for(const hz of level.hazards)hazards.push({kind:hz[0]||'laser',x:hz[1],phase:hz[2],period:hz[3],on:false,warn:false});
 for(let x=140;x<level.length;x+=210)decor.push({x,seed:(x*7919)%997,type:level.theme});
 const maxHp=maxArmor();
 player={x:70,y:205,w:14,h:22,vx:0,vy:0,dir:1,hp:maxHp,maxHp,inv:0,shield:0,ground:false,coyote:0,jumpBuffer:0,cool:0,stand:null};
 boss={x:level.bossX,y:182,w:44,h:48,hp:level.bossHp,max:level.bossHp,active:false,dead:false,phase:'idle',timer:1.2,cycle:0,flash:0,dir:-1,type:level.bossType};
 notice=level.name+' · '+level.desc;noticeTime=4;
}

/* ---------- 运行状态 ---------- */
let state='title',last=0,acc=0,tick=0,cam=0,shake=0,player=null,boss=null;
let notice='',noticeTime=0,score=0,elapsed=0,kills=0,checkpoint=70,entityId=0;
let damageTaken=0,overdrive=0,charge=0,bossDefeated=false,burstLeft=0,burstTimer=0,burstUp=false;
const overlay=document.getElementById('overlay'),start=document.getElementById('start');
function show(title,message,button,eyebrow='PIXEL SHOOTER DEMO'){
 document.getElementById('title').textContent=title;
 document.getElementById('message').innerHTML=message;
 start.textContent=button;
 document.getElementById('eyebrow').textContent=eyebrow;
 document.getElementById('hint').style.display=state==='title'?'block':'none';
 document.getElementById('round-settings').hidden=state!=='paused';
 document.getElementById('round-actions').hidden=state==='title';
 overlay.classList.remove('hidden');
}
function begin(levelNumber=selectedLevel){
 document.getElementById('lobby').hidden=true;
 document.getElementById('stage').hidden=false;
 document.getElementById('pause').hidden=false;
 fitLabels();
 if(document.fullscreenElement===document.getElementById('app'))document.getElementById('stage').requestFullscreen().catch(()=>{});
 initAudio();reset(levelNumber);state='playing';keys.clear();pressed.clear();overlay.classList.add('hidden');
 renderMobileItems();
 save.stats.runs++;unlockAch('first_run');persist();startMusic();
 sound(440,.15,'triangle',.07,880);
}
function pause(){
 if(state==='playing'){state='paused';keys.clear();pressed.clear();stopMusic();show('休息一下',`${level.name} · ${formatTime(elapsed)}<br>击败 ${kills} / ${level.totalEnemies} · 本关收入 +${score} 金币`,'继续冒险 →','PAUSED');}
 else if(state==='paused'){state='playing';overlay.classList.add('hidden');startMusic();}
}
function toLobby(){
 closeMenu();state='title';keys.clear();pressed.clear();stopMusic();overlay.classList.add('hidden');renderMobileItems();
 document.getElementById('stage').hidden=true;document.getElementById('lobby').hidden=false;document.getElementById('pause').hidden=true;
 walletNote();refreshLobby();
 if(document.fullscreenElement===document.getElementById('stage'))document.exitFullscreen().catch(()=>{});
}
start.onclick=()=>{
 if(state==='paused'){state='playing';overlay.classList.add('hidden');startMusic();}
 else if(state==='won'){if(levelIndex<LEVELS.length-1)begin(levelIndex+1);else toLobby();}
 else if(state==='dead')begin(levelIndex);
 else begin(selectedLevel);
};
function damage(){
 if(modifierGod||player.inv>0||player.shield>0||state!=='playing')return;
 player.hp--;damageTaken++;player.inv=1.4;shake=5;burst(player.x+7,player.y+10,colors.red);sound(150,.18,'sawtooth',.045,45);
 if(player.hp<=0){
  state='dead';keys.clear();stopMusic();save.stats.deaths++;persist();
  show('本次挑战结束',`${level.name} · 击败 ${kills} / ${level.totalEnemies}<br>`,'重新出发 ↻','TRY AGAIN');
 }
}
function dieEnemy(e){
 if(e.dead)return;
 e.dead=true;kills++;save.stats.kills++;
 addCoins(grantCoins(e.coin));burst(e.x+e.w/2,e.y+e.h/2,colors.gold,18);sound(90,.17,'sawtooth',.03,25);
 if((e.kind||e.type)==='bomber')bomberBurst(e);
 addCharge(killCharge());
 if(save.stats.kills>=100)unlockAch('kills_100');
}
function bomberBurst(e){
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;enemyShotFrom(e,e.x+e.w/2-3,e.y+e.h/2-3,Math.cos(a)*95,Math.sin(a)*95);}
 shake=Math.max(shake,4);burst(e.x+9,e.y+8,colors.hazard,14);
}
function bomberSelf(e){
 if(e.dead)return;e.dead=true;bomberBurst(e);sound(70,.3,'sawtooth',.05,30);
}
function enemyShot(x,y,vx,vy=0,gravity=0){shots.push({x,y,w:6,h:6,vx,vy,gravity,life:5});}
function addCharge(value){charge=Math.min(100,charge+value);}
function skillName(){const s=charDef().skill;return s==='overdrive'?'过载':s==='shield'?'护盾':'脉冲';}
function useSkill(){
 if(state!=='playing'||charge<100)return;
 const ch=charDef();
 if(ch.skill==='overdrive'){
  if(overdrive>0)return;
  charge=0;overdrive=7;shake=6;burst(player.x+7,player.y+10,ch.accent,30);sound(330,.4,'triangle',.07,990);
  notice='过载启动 · 7 秒射速与穿透强化';
 }else if(ch.skill==='shield'){
  if(player.shield>0)return;
  charge=0;player.shield=5;player.inv=Math.max(player.inv,5);shake=4;burst(player.x+7,player.y+11,ch.accent,26);sound(520,.35,'triangle',.06,980);
  notice='护盾展开 · 5 秒免疫伤害';
 }else{
  charge=0;shots=[];shake=7;shockwaves.push({x:player.x+7,y:player.y+11,r:6,life:.6,c:ch.accent});
  for(const e of enemies)if(!e.dead&&Math.abs(e.x-player.x)<320)e.stun=2.5;
  burst(player.x+7,player.y+11,ch.accent,34);sound(280,.4,'sawtooth',.05,720);
  notice='脉冲释放 · 清除弹幕并眩晕附近敌人';
 }
 unlockAch('overdrive');noticeTime=3;
}
function useItem(id){
 if(state!=='playing')return;
 const item=ITEMS.find(i=>i.id===id);if(!item)return;
 if(!(save.items[id]>0)){notice='没有'+item.name;noticeTime=1.2;return;}
 if(id==='medkit'&&player.hp>=player.maxHp){notice='装甲已满';noticeTime=1.2;return;}
 save.items[id]--;persist();
 if(id==='medkit'){player.hp=Math.min(player.maxHp,player.hp+3);burst(player.x+7,player.y+11,colors.red,14);sound(520,.18,'triangle',.05,780);notice='维修包 · 装甲 +3';}
 else if(id==='shield'){player.shield=5;player.inv=Math.max(player.inv,5);burst(player.x+7,player.y+11,'#ffc55a',18);sound(440,.25,'triangle',.05,880);notice='护盾电池 · 5 秒无敌';}
 else if(id==='bomb'){
  shots=[];shake=7;
  for(const e of enemies)if(!e.dead&&e.x>cam-40&&e.x<cam+W+40){e.hp-=3;e.flash=.2;burst(e.x+e.w/2,e.y+e.h/2,'#c58bff',8);if(e.hp<=0)dieEnemy(e);}
  burst(player.x+7,player.y+11,'#c58bff',30);sound(90,.4,'sawtooth',.055,40);notice='震荡弹 · 弹幕清除';
 }else{addCharge(50);burst(player.x+7,player.y+11,colors.teal,16);sound(660,.2,'triangle',.05,1180);notice='能量胶囊 · 能量 +50';}
 noticeTime=2;renderMobileItems();
}
function fireBullet(up){
 const w=weaponDef(),dmg=w.dmg+(overdrive>0?1:0);
 const n=w.pellets||1,base=up?-Math.PI/2:(player.dir>0?0:Math.PI);
 const color={rifle:colors.cream,shotgun:'#ffd08a',rail:'#a9c8ff',burst:'#d9a6ff'}[w.id]||colors.cream;
 for(let i=0;i<n;i++){
  let off=0;
  if(n>1)off=((i/(n-1))-.5)*2*w.spread;
  else if(w.spread)off=(Math.random()-.5)*2*w.spread;
  const ang=base+off,vx=Math.cos(ang)*w.speed,vy=Math.sin(ang)*w.speed;
  let bw=up?3:7+(w.size||0),bh=up?7+(w.size||0):3;
  if(n>1){bw=3;bh=3;}
  bullets.push({x:player.x+(up?(player.dir>0?11:1):player.dir>0?18:-7),y:player.y+(up?-9:12),w:bw,h:bh,vx,vy,life:w.life,pierce:!!w.pierce||overdrive>0,hitSet:new Set(),dmg,trail:overdrive>0||!!w.pierce,color});
 }
 sound(w.id==='rail'?300:w.id==='shotgun'?240:780,.04,'square',.018,w.id==='rail'?90:180);
 burst(player.x+(up?(player.dir>0?12:2):player.dir>0?18:-3),player.y+(up?-7:12),color,2);
}

/* ---------- 主循环逻辑 ---------- */
function update(dt){
 if(state!=='playing'){if(state==='title')tick+=dt;pressed.clear();return;}
 tick+=dt;
 elapsed+=dt;noticeTime-=dt;shake=Math.max(0,shake-dt*24);
 player.inv=Math.max(0,player.inv-dt);player.shield=Math.max(0,player.shield-dt);player.cool-=dt;overdrive=Math.max(0,overdrive-dt);player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);
 updateMouseFacing();advancePlatforms();updateCombat(dt);movePlayerStable(dt);rogueFrame(dt);directorUpdate(dt*(rogueTimers.slow>0?.4:1));
 if(player.y>310){player.inv=0;damage(damageSource('fall'));if(state==='playing'){restoreCheckpointPosition()}}
 if(pressed.has('KeyK'))useSkill();
 for(const it of ITEMS)if(pressed.has('Digit'+it.key))useItem(it.id);
 if(burstLeft>0&&swapRemaining<=0&&meleeRemaining<=0){
  burstTimer-=dt;
  if(burstTimer<=0){fireBullet(burstUp);burstLeft=Math.max(0,burstLeft-1);burstTimer=.06;}
 }
 if((mouseAim.held||(mouseAim.touch&&keys.has('KeyJ')))&&player.cool<=0&&burstLeft<=0&&swapRemaining<=0&&meleeRemaining<=0){
  const up=aimDirection();
  const w=weaponDef();
  if(w.burst){burstLeft=w.burst-1;burstTimer=.06;burstUp=up;}
  fireBullet(up,true);
  player.cool=effectiveFireInterval(w,overdrive>0);
 }
 for(const cp of checkpoints)if(!cp.active&&player.x>=cp.x&&player.ground){
  cp.active=true;checkpoint=cp.x;player.hp=player.maxHp;player.inv=Math.max(player.inv,1);
  notice='检查点 '+(checkpoints.indexOf(cp)+1)+'/'+checkpoints.length+' 已激活 · 装甲修复';noticeTime=3;sound(440,.15,'triangle',.055,880);
 }
 const magnet=magnetRange();
 for(const item of pickups)if(!item.taken){
  const dx=player.x+7-(item.x+4),dy=player.y+11-(item.y+5),dist=Math.hypot(dx,dy);
  if(dist<magnet&&dist>1){item.x+=dx/dist*130*dt;item.y+=dy/dist*130*dt;}
  if(hit(player,item)){
   item.taken=true;
   if(item.type==='heart'){player.hp=Math.min(player.maxHp,player.hp+2);notice='装甲 +2';noticeTime=1.2;}
   else if(item.type==='energy'){const gain=pickupEnergy();addCharge(gain);notice='能量 +'+gain;noticeTime=1.2;}
   else addCoins(grantCoins(1));
   burst(item.x,item.y,item.type==='heart'?colors.red:colors.gold,5);sound(900,.07,'triangle',.04,1400);
  }
 }
 for(const e of enemies){
  if(e.dead)continue;if(rogueEnemySkip(e,dt))continue;e.flash=Math.max(0,e.flash-dt);
  if(e.stun>0){e.stun-=dt;continue;}
  if(Math.abs(e.x-player.x)>620)continue;if(e.ecologyControlled){ecologyUpdateEnemy(e,dt);continue;}
  const dx=player.x-e.x,dy=player.y-e.y,dist=Math.hypot(dx,dy)||1;
  if(e.type==='walker'||e.type==='elite'){
   e.x+=e.dir*(e.type==='elite'?16:28)*dt;if(e.x<e.min||e.x>e.max)e.dir*=-1;e.cool-=dt;
   if(e.cool<0&&Math.abs(dx)<230&&Math.abs(dy)<44){
    e.dir=dx<0?-1:1;
    if(e.type==='walker')enemyShotFrom(e,e.x+9,e.y+8,e.dir*115);
    else{for(let i=0;i<3;i++)enemyShotFrom(e,e.x+10,e.y+4+i*5,e.dir*125,(i-1)*18);}
    e.cool=e.type==='elite'?2.8:2.2;
   }
  }else if(e.type==='drone'){
   e.x+=e.dir*23*dt;if(e.x<e.min||e.x>e.max)e.dir*=-1;e.y=e.baseY+Math.sin(tick*2+e.phase)*9;e.cool-=dt;
   if(e.cool<0&&dist<280){enemyShotFrom(e,e.x+10,e.y+7,dx/dist*95,dy/dist*95);e.cool=2.5;}
  }else if(e.type==='turret'){
   e.cool-=dt;
   if(e.cool<0&&dist<300){for(let i=-1;i<=1;i++){const a=Math.atan2(dy,dx)+i*.18;enemyShotFrom(e,e.x+10,e.y+8,Math.cos(a)*110,Math.sin(a)*110);}e.cool=2.4;}
  }else if(e.type==='charger'){
   if(e.wind>0){e.wind-=dt;e.flash=.08;if(e.wind<=0){e.burst=.55;e.dir=dx<0?-1:1;sound(120,.12,'sawtooth',.025,240);}}
   if(e.burst>0){e.burst-=dt;e.x+=e.dir*150*dt;if(e.burst<=0)e.cool=1.5;}
   else{e.cool-=dt;e.x+=e.dir*20*dt;if(e.x<e.min||e.x>e.max)e.dir*=-1;
    if(e.cool<0&&Math.abs(dx)<190&&Math.abs(dy)<44){e.wind=.45;e.cool=99;e.dir=dx<0?-1:1;}}
  }else if(e.type==='bomber'){
   e.x+=Math.sign(dx)*26*dt;e.y=e.baseY+Math.sin(tick*2.4+e.phase)*7+Math.sign(dy)*10*dt;e.cool-=dt;
   if(dist<34||e.cool<0){bomberSelf(e);continue;}
  }
  if(hit(player,e))damage(damageSource('contact',{id:e.id,enemyKind:e.kind||e.type,x:e.x+e.w/2,y:e.y+e.h/2}));
 }
 if(!boss.dead&&player.x>level.bossStart){
  if(!boss.active){boss.active=true;notice='守卫 '+({guard:'BR-07',furnace:'熔炉核心',eye:'要塞之眼'}[boss.type])+' · 观察攻击预警';noticeTime=3;}
  const targetSide=player.x+player.w/2-(boss.x+boss.w/2);if(Math.abs(targetSide)>4)boss.dir=targetSide<0?-1:1;
  boss.flash=Math.max(0,boss.flash-dt);boss.timer-=dt;
  const rage=boss.hp/boss.max<.35?.62:boss.hp/boss.max<.7?.82:1;
  if(boss.timer<=0){
   if(boss.phase==='idle'){boss.phase='warn';boss.timer=.75*rage;boss.cycle++;}
   else if(boss.phase==='warn'){boss.phase='attack';boss.timer=.55;bossFire();}
   else{boss.phase='idle';boss.timer=(boss.type==='eye'?1.25:1.5)*rage;}
  }
  if(hit(player,boss))damage(damageSource('boss-contact',{x:boss.x+boss.w/2,y:boss.y+boss.h/2}));
 }
 for(const hz of hazards){
  const t=(tick+hz.phase)%hz.period;
  if(hz.kind==='flame'){
   hz.on=t<.42;hz.warn=!hz.on&&t>hz.period-.45;
   if(hz.on&&hit(player,{x:hz.x-13,y:196,w:26,h:34}))damage(damageSource('laser',{x:hz.x,y:player.y}));
   continue;
  }
  if(hz.kind==='acid'){
   hz.on=true;hz.warn=false;
   if(hit(player,{x:hz.x-30,y:220,w:60,h:10}))damage(damageSource('laser',{x:hz.x,y:player.y}));
   continue;
  }
  hz.on=t<.6;hz.warn=!hz.on&&t>hz.period-.4;
  if(hz.on&&hit(player,{x:hz.x-2,y:88,w:6,h:142}))damage(damageSource('laser',{x:hz.x,y:player.y}));
 }
 rogueProjectileStep(dt);
 for(const b of bullets){
  b.previousX=b.x;b.previousY=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(b.rogueDormant)continue;
  resolvePlayerProjectileHits(b);
 }
 if(meleeRemaining>0&&meleeSwingDuration-meleeRemaining>=meleeSwingDuration*(.05/.28)&&meleeSwingDuration-meleeRemaining<=meleeSwingDuration*(.21/.28)){const n=rogueParry(meleeSegmentWorld(player.x,player.y,meleeFacing),slotWeapon('melee'));if(n)addCharge(n*(1+(rogueRun.active?rogueRun.mods.parry:0)));}
 for(const b of shots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=(b.gravity||0)*dt;b.life-=dt;if(hit(player,b)){damage(damageSource('projectile',{id:b.ecologyOwner??b.enemyOwner??b.archetypeOwner??null,enemyKind:b.ecologyKind||b.enemyKind,attack:b.archetypeOwner?'boss':null,x:b.x,y:b.y,vx:b.vx,vy:b.vy}));b.life=0;}}
 bullets=bullets.filter(b=>b.life>0);
 shots=shots.filter(b=>b.life>0&&b.y<300);
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=220*dt;p.life-=dt;}
 particles=particles.filter(p=>p.life>0);
 for(const s of shockwaves){s.r+=170*dt;s.life-=dt;}
 shockwaves=shockwaves.filter(s=>s.life>0);
 const target=Math.max(0,Math.min(level.length-W,player.x-155));cam+=(target-cam)*Math.min(1,dt*7);
 if(boss.dead&&player.x>level.exitX)winLevel();
 pressed.clear();
}
function bossFire(){
 const dir=boss.dir,type=boss.type,phase=boss.cycle%3;boss.flash=.12;
 if(phase===0){
  if(type==='guard'){for(let i=0;i<3;i++)enemyShot(dir<0?boss.x-8:boss.x+boss.w+2,boss.y+30-i*11,dir*120);}
  else if(type==='furnace'){for(let i=0;i<10;i++){const a=i/10*Math.PI*2;enemyShot(boss.x+20,boss.y+22,Math.cos(a)*105,Math.sin(a)*105);}}
  else{const dx=(boss.aimX??player.x)-boss.x,dy=(boss.aimY??player.y)-boss.y,d=Math.hypot(dx,dy)||1;for(let i=0;i<3;i++)enemyShot(boss.x+20,boss.y+20,dx/d*160,dy/d*160);}
 }else if(phase===1){
  if(type==='guard'){for(let i=0;i<5;i++)enemyShot(boss.x+20,boss.y+10,dir*(100-i*19),-105+Math.abs(i-2)*15,65);}
  else if(type==='furnace'){for(let i=0;i<5;i++)enemyShot(boss.x+20,boss.y+8,dir*(110-i*22),-120+Math.abs(i-2)*18,70);}
  else{for(let i=0;i<7;i++)enemyShot(boss.x+20,boss.y+12,dir*(120-i*24),-110+Math.abs(i-3)*14,60);}
 }else{
  if(type==='guard'){for(let i=0;i<8;i++){const a=i/8*Math.PI*2;enemyShot(boss.x+20,boss.y+24,Math.cos(a)*100,Math.sin(a)*100);}}
  else if(type==='furnace'){for(let i=0;i<4;i++)enemyShot(boss.x+6+i*10,boss.y+4,(i-1.5)*22,-160,95);}
  else{for(let i=0;i<2;i++){if(enemies.filter(e=>!e.dead).length<40)spawnEnemy('drone',boss.x-40-i*30,boss.y-20,50);}for(let i=0;i<3;i++)enemyShot(boss.x+22,boss.y+16,dir*150+i*8,i*18-18);}
 }
 sound(120,.2,'sawtooth',.04,60);
}
function winLevel(){
 state='won';keys.clear();stopMusic();sound(440,.2,'triangle',.065,880);setTimeout(()=>sound(880,.3,'triangle',.06,1320),160);
 const ratio=kills/level.totalEnemies;
 let rank='C';
 if(elapsed<=level.par*.75&&ratio>=.8)rank='S';
 else if(elapsed<=level.par&&ratio>=.6)rank='A';
 else if(elapsed<=level.par*1.3)rank='B';
 const prevBest=save.stats.bestTimes[levelIndex];
 if(!prevBest||elapsed<prevBest)save.stats.bestTimes[levelIndex]=Math.round(elapsed*10)/10;
 save.stats.clears++;
 if(damageTaken===0){save.stats.noDamageClears++;unlockAch('no_damage');}
 if(levelIndex===0)unlockAch('clear_1');
 if(levelIndex===1)unlockAch('clear_2');
 if(levelIndex===2)unlockAch('clear_3');
 if(levelIndex===LEVELS.length-1)unlockAch('all_clear');
 if(levelIndex<LEVELS.length-1)save.unlocked=Math.max(save.unlocked,levelIndex+2);
 if(levelIndex<LEVELS.length-1)selectedLevel=levelIndex+1;
 persist();refreshLobby();
 const next=levelIndex<LEVELS.length-1?`已解锁 ${LEVELS[levelIndex+1].name}`:'全部关卡完成';
 show('关卡完成',`<span class="rank">${rank}</span><br><span class="rank-note">评级 · ${level.name}</span><br>击败 ${kills} / ${level.totalEnemies} · 用时 ${formatTime(elapsed)}<br>${next}`,'继续冒险 →','MISSION COMPLETE');
}
function burst(x,y,c,n=12){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*120,vy:(Math.random()-.7)*140,life:.25+Math.random()*.4,c});}

/* ---------- 背景与装饰 ---------- */
function gear(x,y,r,c){rect(x-r,y-3,r*2,6,c);rect(x-3,y-r,6,r*2,c);rect(x-r+3,y-r+3,r*2-6,r*2-6,c);rect(x-3,y-3,6,6,theme.dark)}
function cloud(x,y,scale=1){const c=theme.glow;rect(x+10*scale,y,40*scale,8*scale,c);rect(x,y+8*scale,64*scale,10*scale,c);rect(x+8*scale,y+18*scale,45*scale,3*scale,c);}
function chain(x,y,h){for(let i=0;i<h;i+=7)rect(x,y+i,2,4,theme.edge);}
function drawBgFactory(){
 rect(0,0,W,H,theme.sky);rect(0,0,W,70,'#9fe4ea');rect(0,70,W,92,'#8fdde7');rect(0,162,W,108,theme.far);
 ctx.globalAlpha=.35;rect(300,18,90,90,'#d8f7f2');ctx.globalAlpha=1;
 for(let i=0;i<8;i++){const x=((i*127-cam*.18)%1050+1050)%1050-100;cloud(x,28+(i%3)*22)}
 for(let i=0;i<42;i++){const x=i*110-cam*.32;rect(x,143-(i%3)*20,68,103,theme.mid);rect(x+8,130-(i%3)*20,10,23,theme.mid);rect(x+11,125-(i%3)*20,4,5,theme.glow);for(let j=0;j<4;j++)rect(x+12+j*12,160-(i%3)*20,5,7,theme.glow);rect(x-10,211,95,4,theme.near)}
 for(let i=0;i<24;i++){const x=i*310-cam*.58;rect(x,92,7,153,theme.near);rect(x-10,91,105,7,theme.near);rect(x+74,98,3,48,theme.near);rect(x+62,141,26,9,theme.mid);rect(x+8,184,54,5,theme.near);gear(x+36,199,14,theme.mid)}
 // 远处飞艇
 for(let i=0;i<2;i++){const bx=((i*520+tick*6-cam*.12)%1100+1100)%1100-120,by=38+i*26;rect(bx,by,74,16,theme.near);rect(bx+10,by-6,54,8,theme.mid);rect(bx+70,by+6,10,5,theme.mid);rect(bx+22,by+16,5,4,theme.dark);rect(bx+48,by+16,5,4,theme.dark);rect(bx+16,by+5,8,5,theme.glow)}
}
function drawBgLava(){
 rect(0,0,W,H,theme.sky);rect(0,0,W,60,'#45203c');rect(0,60,W,70,'#3d1f38');rect(0,130,W,140,theme.far);rect(0,178,W,92,theme.mid);
 // 岩浆微光
 ctx.globalAlpha=.16;rect(0,210,W,60,'#ff7a3a');rect(60,150,140,90,'#ff9a52');ctx.globalAlpha=1;
 // 远处熔炉环
 for(let i=0;i<10;i++){const x=i*260-cam*.16;gear(x+60,150,34,'#4a2a3a');gear(x+60,150,22,'#6b3640');rect(x+52,142,16,16,'#ff9a52');ctx.globalAlpha=.25;rect(x+40,132,32,32,'#ff7a3a');ctx.globalAlpha=1;}
 // 洞顶石笋
 for(let i=0;i<30;i++){const x=i*190-cam*.42;const h=20+(i%5)*11;rect(x,0,14,h,'#6b3341');rect(x+3,0,5,h-5,'#8a4550');rect(x+5,h-6,4,6,'#9a5058');}
 for(let i=0;i<26;i++){const x=i*300-cam*.62;rect(x,70,8,160,'#4a2a38');rect(x-8,68,60,6,'#63333f');rect(x+30,74,3,40,'#63333f');rect(x+20,110,22,8,theme.metal);ctx.globalAlpha=.5;rect(x+24,112,10,4,'#ffb347');ctx.globalAlpha=1;}
 // 岩浆瀑布
 for(let i=0;i<5;i++){const x=((i*223-cam*.3)%1100+1100)%1100-100;ctx.globalAlpha=.55;rect(x,130,10,104,'#ff7a3a');ctx.globalAlpha=1;rect(x+2,132,4,98,'#ffd08a');}
 // 底部熔岩
 rect(0,250,W,20,'#ff5a2a');rect(0,248,W,4,'#ffb066');
 ctx.globalAlpha=.3;rect(0,244,W,6,'#ffcf8a');ctx.globalAlpha=1;
 for(let i=0;i<14;i++){const x=((i*61+tick*20)%W);const y=250+Math.sin(tick*2+i)*3;rect(x,y,3,3,'#ffe2a0')}
 for(let i=0;i<18;i++){const x=((i*97+tick*12-cam*.2)%W+W)%W;const y=232-((tick*16+i*23)%84);rect(x,y,2,2,i%2?'#ffb066':'#ff7a3a')}
}
function drawBgSky(){
 rect(0,0,W,H,theme.sky);
 ctx.globalAlpha=.1;rect(40,20,240,60,'#7a5fb0');rect(200,80,200,50,'#3f6fa8');ctx.globalAlpha=1;
 for(let i=0;i<70;i++){const x=(i*67+13)%W,y=(i*41+7)%150;const tw=Math.sin(tick*2+i)*.5+.5;rect(x,y,tw>.6?2:1,tw>.6?2:1,tw>.6?'#dfe8ff':'#8690b8')}
 // 月亮（圆角像素月盘 + 环形山）
 rect(334,62,18,4,'#dfe4ff');rect(330,66,26,20,'#dfe4ff');rect(334,86,18,4,'#dfe4ff');
 rect(337,67,3,3,'#b7c0e0');rect(345,72,2,2,'#b7c0e0');rect(341,80,4,3,'#c9d2ef');rect(348,66,2,2,'#eef2ff');
 // 云海
 for(let i=0;i<10;i++){const x=((i*137-cam*.14)%1200+1200)%1200-130;rect(x,198+(i%3)*10,110,12,'#3b4570');rect(x+20,192+(i%3)*10,70,8,'#465180')}
 // 远处塔楼
 for(let i=0;i<20;i++){const x=i*380-cam*.42;rect(x,120,22,150,'#242c4e');rect(x-6,112,34,10,'#2f3860');rect(x+8,100,6,14,'#2f3860');rect(x+9,94,4,6,'#a9c8ff');for(let j=0;j<3;j++)rect(x+4+j*6,140+j*20,4,3,'#7f8bb0')}
 // 探照灯
 for(let i=0;i<3;i++){const x=120+i*300-cam*.3;const a=Math.sin(tick*.4+i)*.5;ctx.save();ctx.globalAlpha=.12;ctx.fillStyle='#a9c8ff';ctx.beginPath();ctx.moveTo(x,225);ctx.lineTo(x-60+Math.sin(a)*120,60);ctx.lineTo(x+60+Math.sin(a)*120,60);ctx.closePath();ctx.fill();ctx.restore()}
 rect(0,246,W,24,'#1c2342');
 for(let i=0;i<16;i++){const x=((i*83+tick*10-cam*.18)%W+W)%W;rect(x,80+((i*37)%150),1,1,'#c9d6ff')}
}
function drawDecor(){
 for(const d of decor){
  if(d.x<cam-120||d.x>cam+W+120)continue;
  const x=d.x,y=230,s=d.seed;
  if(theme===THEMES.factory||level.theme==='factory'){
   if(s%3===0){rect(x,y-44,8,44,theme.metal);rect(x-6,y-46,20,5,theme.edge);rect(x-4,y-38,16,3,theme.metal);rect(x+2,y-52,3,6,theme.edge)}
   else if(s%3===1){rect(x,y-30,26,30,theme.dark);rect(x+2,y-27,22,24,theme.metal);rect(x+6,y-22,14,3,theme.edge);rect(x+6,y-15,14,3,theme.edge);rect(x+4,y-3,3,3,colors.gold);rect(x+19,y-3,3,3,colors.gold)}
   else{rect(x,y-20,18,20,theme.metal);rect(x+2,y-18,14,6,theme.dark);rect(x+5,y-9,8,2,theme.glow);rect(x+8,y-2,2,2,colors.gold)}
   if(s%7===0){rect(x+40,y-58,3,58,theme.dark);rect(x+34,y-62,15,6,theme.edge);rect(x+39,y-58,5,4,colors.gold)}
  }else if(level.theme==='lava'){
   if(s%3===0){chain(x,y-80,60);rect(x-2,y-22,14,22,theme.metal);rect(x,y-24,10,4,'#ff9a52')}
   else if(s%3===1){rect(x,y-54,6,54,theme.metal);rect(x-8,y-56,22,4,theme.edge);rect(x-2,y-46,14,5,'#ff7a3a');for(let i=0;i<3;i++)rect(x+18+i*8,y-50+i*8,3,3,'#ffb066')}
   else{rect(x,y-16,26,16,theme.metal);rect(x+2,y-14,22,5,theme.dark);rect(x+5,y-6,16,2,'#ff7a3a');rect(x+3,y-1,3,2,'#ffb066');rect(x+20,y-1,3,2,'#ffb066')}
  }else{
   if(s%3===0){rect(x,y-66,4,66,theme.metal);rect(x-6,y-68,16,4,theme.edge);rect(x+1,y-78,2,10,theme.edge);rect(x+1,y-80,2,2,'#ff7962')}
   else if(s%3===1){rect(x,y-24,30,24,theme.dark);rect(x+3,y-20,24,17,theme.metal);rect(x+8,y-16,1,9,theme.glow);rect(x+15,y-16,1,9,theme.glow);rect(x+22,y-16,1,9,theme.glow)}
   else{rect(x,y-38,8,38,theme.metal);rect(x-4,y-40,16,5,theme.edge);rect(x-8,y-30,24,3,theme.dark);rect(x+2,y-46,4,6,'#a9c8ff')}
  }
 }
}
function drawPlatform(p){
 rect(p.x,p.y,p.w,p.h,theme.dark);rect(p.x,p.y,p.w,4,theme.glow);rect(p.x,p.y+4,p.w,5,theme.metal);
 for(let x=p.x+3;x<p.x+p.w-3;x+=18){rect(x,p.y+11,12,3,theme.edge);rect(x+3,p.y+6,2,2,colors.cream)}
 if(p.move){rect(p.x+4,p.y+6,p.w-8,2,theme.accent);rect(p.x+p.w/2-3,p.y+1,6,2,theme.accent)}
 if(p.h>18){rect(p.x,p.y+24,p.w,3,theme.metal);for(let x=p.x+8;x<p.x+p.w-4;x+=32)rect(x,p.y+30,20,3,theme.edge)}
}

/* ---------- 角色与敌人 ---------- */
function basicRobot(x,y,dir=1,kind='player',flash=false){
 ctx.save();ctx.translate(Math.round(x+(dir<0?14:0)),Math.round(y));ctx.scale(dir,1);
 const suit=kind==='player'?colors.gold:colors.purple,edge=flash?colors.cream:theme.dark;
 rect(3,-3,2,4,edge);rect(3,-4,2,2,colors.red);rect(1,0,12,10,edge);rect(2,1,10,7,flash?colors.cream:suit);
 rect(5,3,7,4,theme.dark);rect(7,4,4,2,kind==='player'?colors.teal:colors.red);rect(2,10,10,8,edge);rect(3,11,8,5,suit);
 rect(5,12,3,3,colors.cream);rect(-2,11,4,7,theme.metal);
 const up=kind==='player'&&(keys.has('KeyW')||keys.has('ArrowUp'));
 if(up){rect(10,-5,4,16,theme.dark);rect(11,-4,2,9,theme.edge);}
 else{rect(10,10,11,4,theme.dark);rect(12,11,8,2,theme.edge);}
 const step=Math.abs(player?.vx||0)>0&&kind==='player'?Math.floor(tick*14)%2:0;rect(2,18,4,4-step,edge);rect(8,18,4,3+step,edge);
 ctx.restore();
}
function drawPlayer(x,y,dir){
 ctx.save();ctx.translate(Math.round(x+(dir<0?14:0)),Math.round(y));ctx.scale(dir*.5,.5);
 const moving=player.ground&&Math.abs(player.vx)>0,phase=Math.floor(tick*12)%4,up=keys.has('KeyW')||keys.has('ArrowUp');
 const ch=charDef(),accent=ch.accent,dark='#202c48',shadow=ch.shade,mid=ch.armor,light=ch.light,steel='#6f9bad',steelLight='#c1e3e0',visor='#143e59';
 if(overdrive>0){ctx.globalAlpha=.25+Math.sin(tick*10)*.1;rect(-8,-8,40,54,accent);ctx.globalAlpha=1;}
 if(player.shield>0){const gl=.18+Math.sin(tick*12)*.06;ctx.globalAlpha=gl;rect(-10,-10,44,58,accent);ctx.globalAlpha=.75;rect(-10,-10,44,2,accent);rect(-10,46,44,2,accent);rect(-10,-10,2,58,accent);rect(32,-10,2,58,accent);ctx.globalAlpha=1;}
 rect(-3,19,7,17,dark);rect(-2,20,4,13,steel);rect(-1,22,2,3,accent);rect(-2,31,4,3,shadow);
 rect(11,-5,3,5,dark);rect(11,-6,3,2,colors.red);
 rect(2,0,24,18,dark);rect(5,-2,17,2,dark);rect(4,1,19,3,light);rect(3,4,22,10,mid);rect(4,14,20,3,shadow);rect(3,3,3,10,shadow);
 rect(8,5,17,8,visor);rect(9,6,15,2,'#2d6c85');rect(11,7,12,2,accent);rect(21,7,3,2,'#dbfff0');rect(8,11,16,1,'#102c43');
 rect(4,7,3,5,steel);rect(5,8,1,2,steelLight);rect(16,14,7,2,steel);rect(18,14,1,2,dark);rect(21,14,1,2,dark);
 rect(3,18,21,17,dark);rect(5,19,16,10,mid);rect(5,19,16,2,light);rect(5,21,3,7,shadow);rect(11,21,8,6,steel);rect(13,22,4,3,accent);
 rect(4,30,19,4,steel);rect(10,30,5,4,dark);rect(11,31,3,2,light);
 const air=!player.ground,left=air?1:moving?(phase===0?2:phase===2?-1:0):0,right=air?-1:-left;
 for(const [lx,dy] of [[4,left],[17,right]]){rect(lx,34+dy,8,7,dark);rect(lx+1,34+dy,6,4,steel);rect(lx+2,35+dy,3,1,steelLight);rect(lx-1,40+dy,10,4,dark);rect(lx,40+dy,8,2,shadow);rect(lx+1,40+dy,6,1,mid);}
 rect(20,18,7,7,dark);rect(21,19,5,3,light);
 const gun=save.upgrades.power>=3?accent:save.upgrades.power>=1?light:steel;
 if(up){rect(22,11,5,11,steel);rect(23,10,4,3,light);rect(21,-10,7,21,dark);rect(22,-8,5,14,steel);rect(23,-7,3,4,gun);rect(24,2,2,3,accent);rect(22,7,5,4,shadow);}
 else{rect(21,23,9,5,steel);rect(26,21,10,8,dark);rect(27,22,8,3,gun);rect(29,23,5,1,steelLight);rect(28,26,3,2,accent);rect(23,26,5,3,shadow);
  if(keys.has('KeyJ')&&player.cool>.1){ctx.globalAlpha=.7;rect(36,22,5,4,colors.cream);ctx.globalAlpha=1;}}
 ctx.restore();
}
function drawEnemy(e){
 if(e.type==='walker'||e.type==='elite'){
  if(e.type==='elite'){ctx.save();ctx.translate(0,-2);}basicRobot(e.x,e.y,e.dir,'enemy',e.flash>0);
  if(e.type==='elite'){ctx.restore();rect(e.x+2,e.y-4,16,2,colors.gold);rect(e.x+16,e.y+6,3,8,colors.dark);}
  if(e.cool<.5)rect(e.x+6,e.y-8,3,5,colors.red);
 }else if(e.type==='drone'){
  rect(e.x-3,e.y-3,26,2,theme.dark);rect(e.x+6,e.y-6,8,2,theme.metal);rect(e.x,e.y,e.w,e.h,theme.dark);
  rect(e.x+2,e.y+2,16,8,e.flash>0?colors.cream:colors.purple);rect(e.x+6,e.y+4,8,3,colors.red);rect(e.x+8,e.y+12,4,3,theme.metal);
  if(e.cool<.5)rect(e.x+8,e.y-13,3,5,colors.red);
 }else if(e.type==='turret'){
  rect(e.x,e.y+8,20,8,theme.dark);rect(e.x+2,e.y+9,16,4,theme.metal);rect(e.x+6,e.y+2,9,8,e.flash>0?colors.cream:colors.purple);
  const dx=player.x-e.x,dy=player.y-e.y,ang=Math.atan2(dy,dx);const bx=e.x+10,by=e.y+6;
  for(let i=0;i<8;i++){rect(bx+Math.cos(ang)*i*1.8-1,by+Math.sin(ang)*i*1.8-1,3,3,i<6?theme.edge:colors.red)}
  if(e.cool<.5)rect(e.x+8,e.y-6,3,4,colors.red);
 }else if(e.type==='charger'){
  rect(e.x,e.y+6,18,10,theme.dark);rect(e.x+2,e.y+7,14,7,e.flash>0?colors.cream:colors.purple);rect(e.x+5,e.y+9,8,3,colors.red);
  rect(e.x+12,e.y+2,6,5,theme.dark);rect(e.x+15,e.y+1,4,3,colors.gold);rect(e.x+1,e.y+16,4,2,theme.metal);rect(e.x+7,e.y+16,4,2,theme.metal);rect(e.x+13,e.y+16,4,2,theme.metal);
  if(e.wind>0)rect(e.x+4,e.y-6,10,3,colors.gold);
 }else if(e.type==='bomber'){
  rect(e.x+2,e.y,e.w-4,e.h,theme.dark);rect(e.x+4,e.y+2,e.w-8,e.h-4,e.flash>0?colors.cream:'#b35a55');
  rect(e.x+7,e.y+5,4,4,Math.sin(tick*12)>0?colors.gold:colors.red);rect(e.x,e.y+4,3,3,theme.metal);rect(e.x+15,e.y+4,3,3,theme.metal);
  if(e.cool<.6)rect(e.x+8,e.y-5,2,3,colors.red);
 }
 if(e.stun>0){const sy=e.y-11+Math.sin(tick*10)*2;rect(e.x+e.w/2-1,sy,3,3,colors.gold);rect(e.x+e.w/2-6,sy+4,3,3,'#c58bff');rect(e.x+e.w/2+3,sy+4,3,3,'#c58bff');}
}
function drawBoss(){
 if(!boss||boss.dead)return;
 const b=boss,c=b.flash>0?colors.cream:colors.purple;
 ctx.save();ctx.translate(b.x+(b.dir>0?b.w:0),b.y);ctx.scale(b.dir>0?-1:1,1);
 if(b.type==='guard'){
  rect(4,-5,36,7,theme.dark);rect(0,0,b.w,b.h,theme.dark);rect(3,3,38,36,c);rect(8,9,28,9,theme.dark);
  rect(11,12,22,3,b.phase==='warn'?colors.gold:colors.red);rect(9,25,25,5,theme.edge);rect(6,40,10,8,theme.dark);rect(28,40,10,8,theme.dark);
  rect(-9,25,14,12,theme.dark);rect(-9,28,12,5,colors.gold);gear(39,29,8,theme.metal);
 }else if(b.type==='furnace'){
  rect(2,2,40,44,theme.dark);rect(5,5,34,38,'#5a3038');gear(22,24,17,'#7a4438');gear(22,24,10,b.phase==='warn'?colors.gold:'#ff7a3a');rect(18,20,8,8,colors.cream);
  rect(-6,8,8,12,theme.metal);rect(-6,30,8,10,theme.metal);rect(42,8,8,12,theme.metal);rect(42,30,8,10,theme.metal);
  rect(8,42,8,7,theme.dark);rect(28,42,8,7,theme.dark);
  if(b.phase==='warn'){rect(13,10,18,3,colors.gold)}
 }else{
  rect(8,2,28,44,c);rect(12,6,20,36,theme.dark);rect(15,10,14,28,colors.purple);rect(18,15,8,16,'#ffd7a0');rect(21,18,3,10,'#ff7962');
  rect(0,16,8,16,theme.metal);rect(36,16,8,16,theme.metal);rect(2,50,10,6,theme.dark);rect(32,50,10,6,theme.dark);
  rect(10,-4,6,6,theme.metal);rect(28,-4,6,6,theme.metal);
  const eyeY=18+Math.sin(tick*2)*2;rect(20,eyeY,4,4,colors.cream);
 }
 if(b.active&&b.phase==='warn'){text('!',20,-12,16,colors.gold,'center');if(b.type!=='eye'){for(let x=-150;x<0;x+=12)rect(x,28,6,1,'#ffc55a')}else{for(let i=0;i<5;i++)rect(20-i*7,10+i*8,3,3,colors.gold)}}
 ctx.restore();
}

/* v0.9.2: rendering only; save data and collision geometry are unchanged. */
function layerTiles(step,parallax,paint){const from=Math.floor(cam*parallax/step)-1;for(let i=from;i<=from+Math.ceil(W/step)+2;i++)paint(i*step-cam*parallax,i);}
function pattern(i,n){return ((i*71+37)%n+n)%n;}
function fan(x,y,r,color){gear(x,y,r,color);rect(x-r+2,y-1,r*2-4,2,theme.dark);rect(x-1,y-r+2,2,r*2-4,theme.dark);const frame=Math.floor(tick*3)%2;if(frame){for(let j=-r+3;j<r-2;j+=2){rect(x+j,y+j,2,2,color);rect(x+j,y-j,2,2,color);}}rect(x-2,y-2,4,4,theme.edge);}
function pixelMoon(x,y,r){for(let i=-r;i<r;i+=3){const span=Math.floor(Math.sqrt(r*r-i*i));rect(x-span,y+i,span*2,3,'#cbd8f0');}rect(x-8,y-7,8,5,'#9daecc');rect(x+5,y+5,6,7,'#adbbd7');rect(x-3,y+12,5,3,'#a3b3cf');}
function drawBgFactory(){
 const bands=['#68aebd','#77bdc8','#8cced5','#a9dfe0','#c4e7df'];for(let i=0;i<5;i++)rect(0,i*54,W,54,bands[i]);
 rect(343,31,38,38,'#e2edc8');rect(339,38,46,24,'#e2edc8');
 layerTiles(140,.09,(x,i)=>{const y=25+pattern(i,40);ctx.globalAlpha=.6;rect(x+14,y,42,7,'#e3f2e8');rect(x,y+7,75,10,'#e3f2e8');rect(x+9,y+17,54,3,'#d2eae1');ctx.globalAlpha=1;});
 layerTiles(87,.22,(x,i)=>{const h=47+pattern(i,56),y=195-h;rect(x,y,68,h+60,'#74aeba');rect(x+8,y-6,52,6,'#83bac1');rect(x+19,y-17,7,13,'#74aeba');for(let row=0;row<3;row++)for(let col=0;col<5;col++)rect(x+7+col*11,y+12+row*13,5,6,pattern(i+row+col,5)?'#91c7cc':'#bedfd5');});
 layerTiles(204,.42,(x,i)=>{const y=96+pattern(i,22);rect(x,y,8,155,'#507e96');rect(x+2,y,2,155,'#6d9cac');rect(x-11,y-5,118,7,'#507e96');rect(x+5,y+5,87,3,'#719eae');for(let k=0;k<4;k++){rect(x+12+k*20,y+6+k*6,3,3,'#6b98a7');}rect(x+93,y+2,2,44,'#507e96');rect(x+81,y+44,27,7,'#628d9f');rect(x+86,y+51,17,13,'#719eae');rect(x+19,198,63,16,'#6b9eac');fan(x+50,206,10,'#80b4bf');});
 const ax=((tick*5-cam*.08)%700+700)%700-100;rect(ax,43,62,12,'#739eab');rect(ax+9,38,44,5,'#91bbc3');rect(ax+6,55,49,3,'#537c90');rect(ax+19,58,6,5,'#739eab');rect(ax+43,58,6,5,'#739eab');for(let k=0;k<4;k++)rect(ax+12+k*10,46,5,3,'#d0e9df');
 rect(0,221,W,2,'#78aeb6');
}
function drawBgLava(){
 const bands=['#251b31','#2c2036','#37253c','#4c2e40','#694039'];for(let i=0;i<5;i++)rect(0,i*54,W,54,bands[i]);
 layerTiles(128,.16,(x,i)=>{const y=83+pattern(i,45);rect(x,y,76,150,'#4d303d');rect(x+7,y-8,58,8,'#573543');for(let k=0;k<4;k++){rect(x+6+k*17,y+10+k*11,12,3,'#67424b');rect(x+12+k*13,y+34,3,44,'#3f2938');}rect(x+24,y+27,18,68,'#7f413d');rect(x+28,y+29,8,64,'#b55c43');});
 layerTiles(246,.36,(x,i)=>{rect(x,0,19,270,'#3d293b');rect(x+3,0,5,270,'#67404b');rect(x-9,61,143,12,'#3d293b');rect(x-9,62,143,2,'#86504e');rect(x+112,64,8,170,'#523340');rect(x+113,69,2,156,'#8e4a46');for(let k=0;k<6;k++){rect(x+20+k*17,65,2,5,'#9c5c4c');}gear(x+40,151,32,'#5b3742');gear(x+40,151,21,'#704341');rect(x+33,144,14,14,'#b96a43');rect(x+36,147,8,8,'#e0a05f');});
 layerTiles(77,.48,(x,i)=>{const h=19+pattern(i,41);rect(x,0,13,h,'#4b2c3e');rect(x+3,0,5,h-5,'#6e414b');rect(x+5,h-5,4,7,'#70464c');});
 const t=Math.floor(tick*5);rect(0,248,W,22,'#b85232');rect(0,249,W,3,'#f2ad65');for(let i=0;i<24;i++){const x=((i*29+t*3)%W);rect(x,252+pattern(i,9),11,2,pattern(i,3)?'#f58e46':'#ffd190');}for(let i=0;i<16;i++){const y=240-((tick*11+i*17)%64);rect((i*47-cam*.1+W*10)%W,y,1,2,'#cb885c');}
}
function drawBgSky(){
 const bands=['#131d36','#19243e','#23324c','#30445b','#42596b'];for(let i=0;i<5;i++)rect(0,i*54,W,54,bands[i]);
 for(let i=0;i<60;i++){const x=((i*73-cam*.04)%W+W)%W,y=(i*41+17)%164;rect(x,y,i%11?1:2,1,i%3?'#627792':'#a8bfce');}
 pixelMoon(354,58,24);rect(325,83,64,1,'#5a6b88');
 layerTiles(180,.18,(x,i)=>{const y=137-pattern(i,45);rect(x+20,y,25,130,'#273952');rect(x+12,y+9,42,5,'#364a63');rect(x+30,y-15,4,17,'#364a63');rect(x+31,y-19,2,4,'#82a9bd');for(let r=0;r<4;r++){rect(x+24,y+22+r*17,3,5,'#5a7993');rect(x+36,y+22+r*17,3,5,'#4a6885');}});
 layerTiles(280,.4,(x,i)=>{rect(x,97,12,164,'#24364f');rect(x+2,99,3,162,'#4c6680');rect(x-10,91,129,7,'#314861');rect(x+90,91,8,155,'#314861');rect(x+92,100,2,140,'#59728a');for(let k=0;k<4;k++){rect(x+17+k*18,101+k*8,4,4,'#4a627b');}rect(x+28,122,44,27,'#263e57');rect(x+31,125,38,21,'#405a71');rect(x+35,129,28,3,'#678c9d');rect(x+35,136,17,2,'#567786');});
 layerTiles(119,.08,(x,i)=>{const y=214+pattern(i,16);rect(x,y,109,12,'#536a7e');rect(x+17,y-6,73,7,'#5c7789');rect(x+29,y-10,42,4,'#5c7789');});
}
function drawDecor(){
 ctx.save();ctx.translate(-Math.round(cam),0);
 for(const d of decor){if(d.x<cam-60||d.x>cam+W+60)continue;const f=level.floors.find(p=>d.x>=p[0]+10&&d.x<p[0]+p[2]-30);if(!f)continue;
 const x=d.x,y=f[1],s=d.seed;ctx.globalAlpha=.76;
 if(level.theme==='factory'){
  if(s%3===0){rect(x,y-32,30,32,'#33485e');rect(x+2,y-30,26,28,'#48657a');rect(x+4,y-28,22,2,'#6e8e9f');fan(x+15,y-15,10,'#7493a1');rect(x+3,y-3,3,2,'#b4bb86');}
  else if(s%3===1){rect(x,y-40,9,40,'#345369');rect(x+2,y-40,2,40,'#6f93a2');rect(x-4,y-43,18,4,'#557c8c');rect(x-4,y-21,18,3,'#7c969d');gear(x+4,y-20,5,'#ae9966');for(let k=0;k<3;k++){const rise=(tick*6+k*9)%27;ctx.globalAlpha=.22*(1-rise/27);rect(x-2+Math.sin(k+tick)*2,y-48-rise,7+Math.floor(rise/8),4,'#eef6df');}ctx.globalAlpha=.76;}
  else{rect(x,y-19,25,19,'#3a5266');rect(x+2,y-17,21,15,'#526f80');rect(x+4,y-15,17,2,'#9aa488');rect(x+6,y-11,2,6,'#304559');rect(x+17,y-11,2,6,'#304559');rect(x+9,y-10,7,2,'#769997');}
 }else if(level.theme==='lava'){
  rect(x,y-27,29,27,'#422b37');rect(x+2,y-25,25,23,'#68404a');rect(x+4,y-22,21,3,'#ae7256');for(let k=0;k<3;k++)rect(x+6+k*7,y-16,3,9,'#382733');rect(x+8,y-14,2,5,'#c7814e');rect(x+21,y-5,4,2,'#cf975e');if(s%2===0){rect(x-7,y-42,5,42,'#5f3e47');rect(x-9,y-43,10,3,'#9b695b');}
 }else{
  rect(x,y-31,29,31,'#24364c');rect(x+2,y-29,25,27,'#3b536c');rect(x+4,y-27,21,3,'#7e98a9');rect(x+6,y-21,17,13,'#263e55');rect(x+8,y-19,13,2,'#7aacc0');rect(x+8,y-15,8,1,'#517d92');rect(x+4,y-4,4,2,'#98b5aa');if(s%2===0){rect(x+13,y-49,3,17,'#425f76');rect(x+7,y-50,15,2,'#6d899d');rect(x+14,y-54,2,3,'#bd8c80');}
 }ctx.globalAlpha=1;
 }ctx.restore();
}
function drawPlatform(p){
 ctx.save();ctx.beginPath();ctx.rect(p.x,p.y,p.w,p.h);ctx.clip();
 const lava=level.theme==='lava',sky=level.theme==='sky';const face=lava?'#63404a':sky?'#3c536f':'#4d7285',edge=lava?'#bd987d':sky?'#9ac1d0':'#a6d7cb';
 rect(p.x,p.y,p.w,p.h,theme.dark);rect(p.x,p.y,p.w,2,edge);rect(p.x,p.y+2,p.w,4,face);rect(p.x,p.y+6,p.w,1,lava?'#382a35':'#223c51');
 const from=Math.max(p.x,Math.floor((cam-24-p.x)/24)*24+p.x),end=Math.min(p.x+p.w,cam+W+26);
 for(let x=from;x<end;x+=24){const tw=Math.min(22,p.x+p.w-x-1);if(tw<=0)continue;rect(x+1,p.y+8,tw,Math.min(p.h-9,8),face);rect(x+3,p.y+9,2,2,edge);if(tw>10){rect(x+8,p.y+10,Math.min(10,tw-8),2,lava?'#442f3c':'#2e4a60');}}
 rect(p.x,p.y+2,2,Math.min(p.h-2,12),edge);rect(p.x+p.w-2,p.y+2,2,Math.min(p.h-2,12),edge);
 if(p.h>18){for(let x=Math.max(p.x,Math.floor((cam-48-p.x)/48)*48+p.x);x<end;x+=48){rect(x+2,p.y+21,42,1,face);rect(x+5,p.y+24,2,Math.min(22,p.h-24),face);rect(x+8,p.y+25,29,2,lava?'#885347':'#315368');rect(x+32,p.y+30,6,2,lava?'#a36a4d':'#6a8f98');}rect(p.x,p.y+p.h-3,p.w,3,theme.dark);}
 else{rect(p.x+3,p.y+p.h-2,p.w-6,2,lava?'#ac764c':sky?'#80afc7':'#5c9e9e');}
 if(p.move){rect(p.x+6,p.y+4,p.w-12,1,theme.accent);for(let k=0;k<3;k++)rect(p.x+p.w/2-6+k*5,p.y+7,3,2,colors.gold);}
 ctx.restore();
}

const enemyArtBase=drawEnemy;
drawEnemy=function(e){enemyArtBase(e);if(e.flash>0)return;
 if(e.type==='walker'||e.type==='elite'){rect(e.x+3,e.y+12,3,2,'#a6a0b5');rect(e.x+10,e.y+13,3,4,'#514c72');rect(e.x+5,e.y+18,2,2,'#9e7e7b');rect(e.x+1,e.y+2,2,3,'#ad92ac');if(e.type==='elite'){rect(e.x-2,e.y+8,4,9,'#485b74');rect(e.x-1,e.y+9,2,2,'#c3aa72');}}
 else if(e.type==='drone'){const frame=Math.floor(tick*8)%2;rect(e.x-3,e.y-4,frame?11:7,1,'#adc0c6');rect(e.x+13,e.y-4,frame?10:7,1,'#adc0c6');rect(e.x+1,e.y+9,3,2,'#a29bb4');rect(e.x+16,e.y+9,3,2,'#a29bb4');rect(e.x+7,e.y+12,6,2,'#6b90a1');}
 else if(e.type==='turret'){rect(e.x+2,e.y+11,2,2,'#b9b4af');rect(e.x+16,e.y+11,2,2,'#b9b4af');rect(e.x+7,e.y+2,5,1,'#a696b0');}
 else if(e.type==='charger'){rect(e.x+3,e.y+8,8,1,'#b29cb1');rect(e.x+3,e.y+13,2,2,'#5b6880');rect(e.x+11,e.y+13,2,2,'#5b6880');}
 else{rect(e.x+4,e.y+2,2,2,'#df9e78');rect(e.x+13,e.y+10,2,3,'#6d5568');}
};
const bossArtBase=drawBoss;
drawBoss=function(){bossArtBase();if(!boss||boss.dead)return;const b=boss;ctx.save();ctx.translate(b.x+(b.dir>0?b.w:0),b.y);ctx.scale(b.dir>0?-1:1,1);
 if(b.type==='guard'){rect(5,5,3,2,'#bbacc0');rect(36,5,3,2,'#bbacc0');rect(6,20,32,1,'#433b59');for(let k=0;k<4;k++)rect(12+k*6,31,3,3,'#3e435d');rect(-8,27,6,1,'#fff0ba');rect(8,42,6,2,'#8398aa');rect(30,42,6,2,'#8398aa');}
 else if(b.type==='furnace'){for(let i=0;i<6;i++){const a=i*Math.PI/3;rect(22+Math.cos(a)*14,24+Math.sin(a)*14,2,2,'#e8b27b');}rect(8,8,5,2,'#ae7e62');rect(31,38,4,2,'#ae7e62');}
 else{rect(10,4,3,35,'#bca6d7');rect(31,4,3,35,'#695b9b');rect(1,18,5,2,'#98b5c7');rect(38,18,4,2,'#98b5c7');rect(18,12,9,1,'#f6dfb0');}
 ctx.restore();};
const playerArtBase=drawPlayer;
drawPlayer=function(x,y,dir){playerArtBase(x,y,dir);ctx.save();ctx.translate(Math.round(x+(dir<0?14:0)),Math.round(y));ctx.scale(dir*.5,.5);const ch=charDef();
 rect(7,1,3,2,'#fff1c9');rect(5,12,2,2,'#b6d5d4');rect(5,19,3,1,ch.light);rect(8,28,11,1,ch.shade);rect(3,31,3,2,'#d5e5df');rect(20,31,2,2,'#a4c0c8');
 if(!(keys.has('KeyW')||keys.has('ArrowUp'))){const id=weaponDef().id;if(id==='shotgun'){rect(27,24,8,1,'#d4a978');rect(27,26,8,1,'#c18e61');}else if(id==='rail'){rect(29,21,6,1,'#e2f3ff');rect(28,25,6,1,'#8ac9ed');}else if(id==='burst'){rect(27,23,2,1,'#dbb1f4');rect(31,23,2,1,'#dbb1f4');} }
 ctx.restore();};
let visualFloaters=[],lastLobbyPaint=-100;
const resetArtBase=reset;
reset=function(...args){visualFloaters=[];return resetArtBase(...args);};
const coinArtBase=addCoins;
addCoins=function(...args){const old=totalCoins;const result=coinArtBase(...args);if(state==='playing'&&player&&totalCoins>old){visualFloaters.push({x:player.x+7,y:player.y-7,t:tick,label:'+'+(totalCoins-old)});visualFloaters=visualFloaters.slice(-12);}return result;};
function drawWorldFixtures(){
 for(const cp of checkpoints){if(cp.x<cam-60||cp.x>cam+W)continue;rect(cp.x+11,cp.y-8,24,8,'#263b4c');rect(cp.x+14,cp.y-6,18,2,cp.active?colors.teal:'#8294a0');rect(cp.x+17,cp.y-48,6,12,'#31485a');rect(cp.x+19,cp.y-46,2,7,cp.active?colors.teal:colors.gold);}
 for(const hz of hazards){if(hz.x<cam-20||hz.x>cam+W)continue;rect(hz.x-7,80,14,12,'#27364c');rect(hz.x-5,82,10,4,'#8799a6');rect(hz.x-3,87,6,3,colors.red);rect(hz.x-6,224,12,6,'#536b7c');}
 const ex=level.exitX-30;if(ex>cam-80&&ex<cam+W+80){rect(ex-6,142,74,3,'#273b51');rect(ex-6,145,4,85,'#6d8798');rect(ex+64,145,4,85,'#6d8798');rect(ex+4,152,54,1,'#94a9ae');rect(ex+9,228,44,2,boss.dead?colors.teal:colors.gold);}
}
function drawVisualFloaters(){visualFloaters=visualFloaters.filter(f=>tick-f.t<.85);for(const f of visualFloaters){const age=tick-f.t;ctx.globalAlpha=Math.max(0,1-age/.85);text(f.label,f.x,f.y-age*17,7,colors.gold,'center');}ctx.globalAlpha=1;}
function hudPanel(x,y,w,h){rect(x,y,w,h,'#1c2b42');rect(x+1,y+1,w-2,1,'#526d82');rect(x,y+h-1,w,1,'#102039');rect(x,y+3,1,h-6,'#728995');}
function drawLobbyScene(t=0,force=false){
 if(!force&&t-lastLobbyPaint<.12)return;lastLobbyPaint=t;
 const el=document.getElementById('lobby-scene');if(!el)return;const c=el.getContext('2d');if(!c)return;const s=LEVELS[selectedLevel].theme;
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)};c.imageSmoothingEnabled=false;
 const palettes={factory:['#29465a','#3b7184','#6ca8b5','#b3d9d2','#79bdc2'],lava:['#302639','#704149','#b47054','#f0bc80','#d79766'],sky:['#14243e','#344b72','#7185a9','#c4d5e5','#8caed1']};const p=palettes[s];
 box(0,0,960,540,p[0]);box(170,45,650,330,p[1]);box(170,45,650,120,p[2]);
 for(let i=0;i<13;i++){const x=130+i*58-(t*2)%58,h=50+pattern(i,90);box(x,350-h,47,h,p[2]);box(x+3,350-h+3,41,3,p[3]);for(let j=0;j<4;j++)box(x+9+j*9,370-h,4,8,p[3]);}
 for(let i=0;i<7;i++){const x=100+i*150;box(x,30,13,360,p[0]);box(x+3,36,3,350,p[2]);box(x-8,70,30,6,p[2]);}
 box(0,18,960,16,'#1a2b40');box(0,34,960,3,p[3]);box(0,382,960,8,p[0]);box(0,390,960,150,'#1b2a40');
 for(let y=410;y<540;y+=30){box(0,y,960,1,'#3f576d');for(let x=0;x<960;x+=80)box(x+(y%60),y,1,30,'#3f576d');}
 box(665,383,172,14,'#17283e');box(676,383,150,3,p[4]);box(690,397,6,34,'#3e596e');box(810,397,6,34,'#3e596e');
 box(615,68,254,7,p[0]);box(620,75,246,3,p[2]);box(843,75,3,115,p[0]);box(832,185,25,12,p[2]);box(837,198,15,11,p[0]);
 for(let i=0;i<5;i++){box(635+i*42,62,6,4,p[3]);box(480+i*35,363,22,3,p[2]);}
 box(495,269,52,83,p[0]);box(499,273,44,75,p[2]);box(504,281,34,22,'#20384c');box(508,286,25,3,p[3]);for(let i=0;i<3;i++)box(505,318+i*7,30,3,p[0]);
 if(s==='lava'){for(let i=0;i<3;i++){box(225+i*190,135,9,222,'#ce8356');box(227+i*190,135,3,219,'#ebbd82');}}else if(s==='sky'){for(let i=0;i<45;i++)box((i*83)%960,48+(i*39)%95,2,2,p[3]);}
 const root=document.getElementById('lobby');if(root)root.dataset.scene=s;
}
const lobbyArtBase=refreshLobby;
refreshLobby=function(...args){const result=lobbyArtBase(...args);drawLobbyScene(tick,true);return result;};

/* ---------- 主绘制 ---------- */
function draw(){
 if(state==='title'){drawLobbyScene(tick);return;}
 textQueue=[];
 ctx.setTransform(ART_SCALE,0,0,ART_SCALE,0,0);
 ctx.save();
 drawStagePanorama();
 drawDecor();
 ctx.save();ctx.translate(-Math.round(cam)+(shakeEnabled&&shake?(Math.random()-.5)*shake:0),shakeEnabled&&shake?(Math.random()-.5)*shake:0);
 for(const p of platformList)if(p.x+p.w>cam&&p.x<cam+W)drawPlatform(p);
 drawWorldFixtures();
 for(const cp of checkpoints){
  rect(cp.x+18,cp.y-59,4,59,theme.dark);rect(cp.x+22,cp.y-57,29,18,cp.active?colors.teal:theme.edge);rect(cp.x+26,cp.y-52,15,3,colors.cream);rect(cp.x+10,cp.y-6,20,6,colors.gold);
  text('检查点',cp.x+18,cp.y-65,8,theme.dark);
 }
 const exit=level.exitX-30;
 rect(exit,145,62,85,theme.dark);rect(exit+4,149,54,77,theme.metal);rect(exit+13,162,36,48,boss.dead?colors.teal:'#283955');gear(exit+31,184,14,boss.dead?colors.gold:theme.edge);rect(exit+8,218,45,5,colors.gold);text('出口',exit+31,138,10,theme.dark,'center');
 for(const hz of hazards){
  if(hz.kind==='flame'){
   rect(hz.x-8,224,16,6,theme.metal);rect(hz.x-3,218,6,6,'#5c4536');
   if(hz.warn){ctx.globalAlpha=.4+Math.sin(tick*28)*.25;rect(hz.x-10,206,20,22,colors.gold);ctx.globalAlpha=1;}
   if(hz.on){ctx.globalAlpha=.55;rect(hz.x-10,196,20,34,'#ff8a4f');ctx.globalAlpha=.9;rect(hz.x-4,200,8,30,'#ffd188');ctx.globalAlpha=1;rect(hz.x-2,202,4,26,'#fff3c9');}
   continue;
  }
  if(hz.kind==='acid'){
   rect(hz.x-30,224,60,6,'#2f5144');rect(hz.x-28,222,56,4,'#7fd46b');ctx.globalAlpha=.45;rect(hz.x-26,223,52,2,'#b7ff9b');ctx.globalAlpha=1;
   continue;
  }
  rect(hz.x-5,86,10,5,theme.metal);rect(hz.x-4,224,8,6,theme.metal);
  if(hz.warn){ctx.globalAlpha=.35+Math.sin(tick*30)*.25;rect(hz.x-1,90,2,138,colors.gold);ctx.globalAlpha=1;text('!',hz.x+8,100,10,colors.gold);}
  if(hz.on){ctx.globalAlpha=.35;rect(hz.x-4,90,8,140,hz.x?theme.hazard:colors.red);ctx.globalAlpha=1;rect(hz.x-1,90,3,140,colors.cream);rect(hz.x-2,90,5,6,colors.red);rect(hz.x-2,224,5,6,colors.red);}
 }
 for(const i of pickups)if(!i.taken){
  const y=i.y+Math.round(Math.sin(tick*3+i.x)*2);
  if(i.type==='heart'){rect(i.x,y+2,10,6,colors.red);rect(i.x+1,y,3,2,colors.red);rect(i.x+6,y,3,2,colors.red);rect(i.x+3,y+8,4,2,colors.red)}
  else if(i.type==='energy'){rect(i.x+1,y,8,10,colors.dark);rect(i.x+2,y+1,6,8,colors.teal);rect(i.x+4,y+2,2,6,colors.cream)}
  else{rect(i.x+2,y,4,10,'#a97a35');rect(i.x,y+2,8,6,colors.gold);rect(i.x+1,y+1,6,8,colors.gold);rect(i.x+2,y+2,3,5,colors.cream);rect(i.x+5,y+3,1,4,'#d68f3a')}
 }
 for(const e of enemies)if(!e.dead&&e.x>cam-40&&e.x<cam+W+40)drawEnemy(e);
 drawBoss();drawDirectorTelegraphs();drawRogueWorld();rogueCombatFXDraw();
 for(const b of bullets){
  drawCombatProjectile(b);
 }
 for(const b of shots){rect(b.x-1,b.y-1,8,8,theme.dark);rect(b.x,b.y,6,6,colors.red);rect(b.x+2,b.y+2,2,2,colors.cream)}
 if(player&&!(player.inv>0&&Math.floor(tick*14)%2))drawPlayer(player.x,player.y,player.dir);
 for(const p of particles)rect(p.x,p.y,2,2,p.c);
 drawVisualFloaters();
 for(const s of shockwaves){ctx.globalAlpha=Math.min(1,s.life*2);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;rect(s.x+Math.cos(a)*s.r-2,s.y+Math.sin(a)*s.r-2,4,4,s.c);}ctx.globalAlpha=1;}
 if(cam<190&&levelIndex===0){
  text(controlLabel('jump'),194,173,8,theme.dark);text('左键 →',350,135,8,theme.dark);text('沿路线前进 →',65,195,8,theme.dark);
  text('鼠标瞄准 · 左键射击 · '+controlLabel('swap')+'切枪 '+controlLabel('melee')+'近战',65,207,7,theme.dark);text(controlLabel('skill')+' 技能',350,150,7,theme.dark);
 }
 ctx.restore();
 drawHud();drawEquipmentHud();drawRogueHud();
 drawLabels();
}
function drawHud(){
 if(modifierGod)text("调试 · 无敌",9,54,7,colors.gold);
 const hpW=14+player.maxHp*13;
 hudPanel(8,8,hpW,26);
 for(let i=0;i<player.maxHp;i++){const on=i<player.hp;rect(15+i*13,16,9,9,on?colors.red:'#536279');rect(17+i*13,14,5,2,on?colors.red:'#536279')}
 text('装甲',15,31,6,colors.edge);
 const coinX=hpW+14;
 hudPanel(coinX,8,190,26);text('总金币 '+totalCoins.toLocaleString('zh-CN'),coinX+8,19,9,colors.gold);text('本局 +'+score+' · '+(storageAvailable?'本地已保存':'仅本次会话'),coinX+8,29,6.5,colors.edge);
 const infoX=coinX+198;
 hudPanel(infoX,8,480-infoX-8,26);
 const zones=['外围','中段','核心','Boss 前'];const zi=player.x<level.length*.3?0:player.x<level.length*.6?1:player.x<level.bossStart?2:3;
 text('关卡 '+level.code+' · '+level.name+' · '+zones[zi],infoX+6,19,7.5,colors.cream);
 rect(infoX+6,26,480-infoX-20,3,'#4a5d72');rect(infoX+6,26,Math.min(480-infoX-20,(player.x||0)/level.length*(480-infoX-20)),3,theme.accent);
 // 技能能量槽
 const ch=charDef(),accent=ch.accent,sk=skillName(),active=overdrive>0||(ch.skill==='shield'&&player.shield>0);
 hudPanel(8,38,120,10);rect(10,40,116,6,'#3a4a64');rect(10,40,116*(charge/100),6,active?colors.cream:accent);
 const skillText=overdrive>0?sk+' '+Math.ceil(overdrive)+'s':(ch.skill==='shield'&&player.shield>0)?sk+' '+Math.ceil(player.shield)+'s':sk+' '+Math.floor(charge)+'% · K';
 text(skillText,12,47,6,active?colors.dark:colors.cream);
 // 消耗品快捷栏
 let ix=8;
 for(const it of ITEMS.slice(0,4)){const n=save.items[it.id]||0;if(!n)continue;hudPanel(ix,54,40,14);rect(ix,54,2,14,accent);text(it.key,ix+4,63,6,colors.gold);text(it.short,ix+11,63,6,colors.cream);text('×'+n,ix+24,63,5.5,colors.edge);ix+=44;}
 if(boss&&boss.active&&!boss.dead){
  hudPanel(140,38,200,14);text('Boss · '+({guard:'BR-07',furnace:'熔炉核心',eye:'要塞之眼'}[boss.type]),146,48,7,colors.cream);
  rect(146,51,188,3,'#536279');rect(146,51,188*Math.max(0,boss.hp)/boss.max,3,colors.red);
 }
 if(noticeTime>0&&state==='playing'){hudPanel(32,247,416,16);text(notice,240,258,8,colors.cream,'center')}
}

/* ---------- 循环 ---------- */
function loop(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;acc+=dt;while(acc>=1/60){update(1/60);acc-=1/60}draw();requestAnimationFrame(loop)}

/* ---------- 输入 ---------- */
const gameKeys=['KeyR','KeyQ','KeyE','KeyS','ArrowDown','KeyA','KeyD','KeyW','KeyJ','KeyK','Digit1','Digit2','Digit3','Digit4','ArrowLeft','ArrowRight','ArrowUp','Space','KeyP','Escape'];
window.addEventListener('keydown',e=>{const code=controlCodeForEvent(e);if(!code)return;
 if(!gameKeys.includes(code))return;
 if(menuOpen){if(code==='Escape'){e.preventDefault();closeMenu();}return;}
 if(state==='title'){if(code==='Escape'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});return;}
 e.preventDefault();
 if((code==='KeyP'||code==='Escape')&&!e.repeat){if(code==='Escape'&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});pause();return;}
 if(!keys.has(code))pressed.add(code);keys.add(code);
});
window.addEventListener('keyup',e=>{const code=controlCodeForEvent(e);if(!code)return;keys.delete(code);if(code==='Space'&&player&&player.vy<-95)player.vy=-95;});
window.addEventListener('blur',()=>{keys.clear();pressed.clear();if(state==='playing')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause();});
document.querySelectorAll('[data-key]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);pressed.add(b.dataset.key)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key));
});
document.getElementById('pause').onclick=pause;
document.getElementById('mute').onclick=()=>setMuted(!muted);
document.getElementById('exit-full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});};
async function toggleFullscreen(){
 const dialog=document.getElementById('menu-dialog'),restore=dialog.open;if(restore)dialog.close();
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.getElementById(state==='title'?'app':'stage').requestFullscreen();}
 catch{notice='此浏览器不支持全屏';noticeTime=2;}
 finally{if(restore&&menuOpen&&!dialog.open)dialog.showModal();}
}
document.getElementById('full').onclick=toggleFullscreen;

/* ---------- 菜单 ---------- */
let menuOpen=null,menuOrigin='lobby';
const MENU_NAMES={shop:'商店',upgrade:'改造 / 战绩',modes:'游戏模式',settings:'设置',codex:'敌人图鉴',achievements:'成就',guide:'操作指南',updates:'版本更新',modifier:'修改器'};
function openMenu(name){
 if(!MENU_NAMES[name])return;
 if(state==='playing')pause();
 menuOrigin=state==='paused'?'pause':'lobby';menuOpen=name;keys.clear();pressed.clear();
 document.querySelectorAll('.menu-page').forEach(page=>page.hidden=page.id!=='page-'+name);
 document.getElementById('panel-heading').textContent=MENU_NAMES[name];
 document.getElementById('panel-kicker').textContent=name.toUpperCase();
 document.getElementById('panel-back').textContent=menuOrigin==='pause'?'← 返回暂停菜单':'← 返回大厅';
 if(name==='modifier'){modifierUnlocked=false;renderModifier();}if(name==='shop')renderShop();if(name==='upgrade')renderUpgrade();if(name==='modes')renderModes();if(name==='codex')renderCodex();if(name==='achievements')renderAchievements();
 const dialog=document.getElementById('menu-dialog');if(!dialog.open)dialog.showModal();syncSettings();
}
function closeMenu(){modifierUnlocked=false;modifierRestoreArmed=false;document.getElementById('mod-password').value='';menuOpen=null;const dialog=document.getElementById('menu-dialog');if(dialog.open)dialog.close();keys.clear();pressed.clear();}
let shopTab='primary';
const SHOP_NOTES={
 weapon:'武器永久解锁，购买后立即装备；已拥有的武器可随时切换。',
 character:'角色永久解锁，各自拥有独立技能与被动；购买后立即换装。',
 item:'消耗品按个购买，库存可带入任意关卡，进入战斗后按 1–4 使用。'
};
function recordPurchase(){
 save.stats.purchases=(save.stats.purchases||0)+1;
 if(save.stats.purchases>=5)unlockAch('shopper');
}
function shopFlash(text){
 const note=document.getElementById('shop-note');if(!note)return;
 note.textContent=text;
 clearTimeout(shopFlash.timer);
 shopFlash.timer=setTimeout(()=>{if(menuOpen==='shop')renderShop();},1600);
}
function weaponSpec(w){
 const bits=[weaponDamageLabel(w),'间隔 '+w.rate+'s'];
 if(w.pellets>1)bits.push('弹丸 '+w.pellets);
 if(w.pierce)bits.push('穿透');
 if(w.burst)bits.push('三连发');
 return bits.join(' · ');
}
function renderShop(){
 const list=document.getElementById('shop-list');if(!list)return;
 document.querySelectorAll('#shop-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===shopTab));
 const note=document.getElementById('shop-note');if(note)note.textContent=SHOP_NOTES[shopTab];
 if(shopTab==='weapon'){
  list.innerHTML=WEAPONS.map(w=>{
   const owned=save.weapons.includes(w.id),equipped=save.weapon===w.id;
   return `<div class="shop-item ${equipped?'equipped':''}"><div class="shop-icon">${w.icon}</div><div class="shop-main"><strong>${w.name}<span class="shop-tag">${w.tag}</span></strong><p>${w.desc}</p><span class="shop-spec">${weaponSpec(w)}</span></div><div class="shop-buy"><small>${equipped?'使用中':owned?'已解锁':''}</small><b>${owned?'—':w.price+' 金币'}</b><button data-weapon="${w.id}" ${equipped||(!owned&&totalCoins<w.price)?'disabled':''}>${equipped?'已装备':owned?'装备':'购买'}</button></div></div>`;
  }).join('');
 }else if(shopTab==='character'){
  list.innerHTML=CHARACTERS.map(ch=>{
   const owned=save.characters.includes(ch.id),equipped=save.character===ch.id;
   return `<div class="shop-item ${equipped?'equipped':''}"><div class="shop-icon" style="color:${ch.accent}">${ch.icon}</div><div class="shop-main"><strong>${ch.name}<span class="shop-tag">${ch.tag}</span></strong><p>${ch.desc}</p><span class="shop-spec">被动：${ch.passive}</span></div><div class="shop-buy"><small>${equipped?'使用中':owned?'已解锁':''}</small><b>${owned?'—':ch.price+' 金币'}</b><button data-char="${ch.id}" ${equipped||(!owned&&totalCoins<ch.price)?'disabled':''}>${equipped?'已装备':owned?'装备':'购买'}</button></div></div>`;
  }).join('');
 }else{
  list.innerHTML=ITEMS.map(it=>{
   const count=save.items[it.id]||0,full=count>=9;
   return `<div class="shop-item"><div class="shop-icon">${it.icon}</div><div class="shop-main"><strong>${it.name}<span class="shop-tag">按键 ${it.key}</span></strong><p>${it.desc}</p><span class="shop-count">库存 ${count} / 9</span></div><div class="shop-buy"><small>单价</small><b>${it.price} 金币</b><button data-item="${it.id}" ${full||totalCoins<it.price?'disabled':''}>${full?'已满':'购买'}</button></div></div>`;
  }).join('');
 }
}
function chooseWeapon(id){
 const w=WEAPONS.find(i=>i.id===id);if(!w)return;
 if(!save.weapons.includes(id)){
  if(w.price>totalCoins||!spendCoins(w.price))return;
  save.weapons.push(id);save.weapon=id;recordPurchase();
  persist();sound(660,.12,'triangle',.05,990);refreshLobby();walletNote();renderShop();
  shopFlash('已解锁并装备 · '+w.name);
 }else{
  save.weapon=id;persist();sound(520,.08,'triangle',.04,760);refreshLobby();walletNote();renderShop();
  shopFlash('已装备 · '+w.name);
 }
}
function chooseCharacter(id){
 const ch=CHARACTERS.find(i=>i.id===id);if(!ch)return;
 if(!save.characters.includes(id)){
  if(ch.price>totalCoins||!spendCoins(ch.price))return;
  save.characters.push(id);save.character=id;recordPurchase();
  persist();sound(660,.12,'triangle',.05,990);refreshLobby();walletNote();renderShop();
  shopFlash('已解锁并换装 · '+ch.name);
 }else{
  save.character=id;persist();sound(520,.08,'triangle',.04,760);refreshLobby();walletNote();renderShop();
  shopFlash('已换装 · '+ch.name);
 }
}
function buyItem(id){
 const it=ITEMS.find(i=>i.id===id);if(!it)return;
 const count=save.items[id]||0;if(count>=9||it.price>totalCoins)return;
 if(!spendCoins(it.price))return;
 save.items[id]=count+1;recordPurchase();persist();sound(720,.1,'triangle',.05,1040);
 walletNote();renderShop();renderMobileItems();
 shopFlash('已购买 · '+it.name+' ×1');
}
function renderUpgrades(){
 const list=document.getElementById('upgrade-list');if(!list)return;
 list.innerHTML=UPGRADES.map(item=>{
  const lvl=save.upgrades[item.id],maxed=lvl>=item.max,price=maxed?0:item.prices[lvl];
  const pips=Array.from({length:item.max},(_,i)=>`<i class="${i<lvl?'on':''}"></i>`).join('');
  return `<div class="shop-item"><div class="shop-icon">${item.icon}</div><div class="shop-main"><strong>${item.name} · ${lvl}/${item.max}</strong><p>${item.desc}</p><div class="pips">${pips}</div></div><div class="shop-buy"><small>${maxed?'已满级':'价格'}</small><b>${maxed?'—':price+' 金币'}</b><button data-upgrade="${item.id}" ${maxed||totalCoins<price?'disabled':''}>${maxed?'已满级':'购买'}</button></div></div>`;
 }).join('');
}
function buyUpgrade(id){
 const item=UPGRADES.find(i=>i.id===id);if(!item)return;
 const lvl=save.upgrades[id];if(lvl>=item.max)return;
 const price=item.prices[lvl];if(!spendCoins(price))return;
 save.upgrades[id]=lvl+1;recordPurchase();
 if(id==='armor'&&player){player.maxHp=maxArmor();player.hp=Math.min(player.maxHp,player.hp+1);}
 persist();sound(660,.12,'triangle',.05,990);renderUpgrade();refreshLobby();walletNote();
}
function renderUpgrade(){
 renderUpgrades();
 const grid=document.getElementById('loadout');
 if(grid)grid.innerHTML=[
  ['当前角色',charDef().name],
  ['角色技能',controlLabel('skill')+' · '+skillName()],
  ['主武器',slotWeapon('primary').name],['副武器',slotWeapon('secondary').name],['近战武器',slotWeapon('melee').name],
  ['最大装甲',maxArmor()+' 格'],
  ['当前直击伤害',weaponDef().dmg.toFixed(2)],
  ['射击间隔',effectiveFireInterval(slotWeapon('primary')).toFixed(3)+'s'],
  ['吸附范围',magnetRange()+'px'],
  ['金币收益','×'+baseCoinMultiplier()]
 ].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('');
 const ut=document.getElementById('upgrade-title');if(ut)ut.textContent=charDef().name+' · '+weaponDef().name;
 paintPortrait(document.getElementById('upgrade-portrait'),charDef());
 const stats=document.getElementById('stat-grid');
 if(stats)stats.innerHTML=[
  ['总击杀',save.stats.kills,'累计'],
  ['通关次数',save.stats.clears,'12关合计'],
  ['挑战次数',save.stats.runs,'含失败'],
  ['阵亡次数',save.stats.deaths,'累计'],
  ['累计金币',save.stats.coinsEarned,'历史获得'],
  ['无伤通关',save.stats.noDamageClears||0,'单关达成']
 ].map(([k,v,s])=>`<div class="stat"><small>${k}</small><b>${v}</b><span>${s}</span></div>`).join('');
 const prog=document.getElementById('level-progress');
 if(prog)prog.innerHTML=LEVELS.map((l,i)=>{
  const cleared=(save.stats.bestTimes[i]!==undefined);
  return `<div class="loadout" style="margin:6px 0"><div><span>关卡 ${l.code} · ${l.name}</span><b>${cleared?'最佳 '+formatTime(save.stats.bestTimes[i]):(i<save.unlocked?'未通关':'未解锁')}</b></div></div>`;
 }).join('');
}
function renderModes(){
 const list=document.getElementById('level-list');if(!list)return;
 list.innerHTML=LEVELS.map((l,i)=>{
  const locked=i>=save.unlocked,cleared=save.stats.bestTimes[i]!==undefined;
  return `<button class="level-card ${i===selectedLevel?'selected':''} ${locked?'locked':''}" data-level="${i}"><span class="level-chip">${l.code}<small>关卡</small></span><div class="level-info"><strong>${l.name}${locked?' · 未解锁':cleared?' · 已通关':''}</strong><p>${l.desc}</p></div><div class="level-meta"><b>${cleared?formatTime(save.stats.bestTimes[i]):locked?'??':'--'}</b>${locked?'通关上一关解锁':'最佳用时'}<br>随机敌群 · ${l.checks.length} 检查点</div></button>`;
 }).join('');
 const note=document.getElementById('modes-note');if(note)note.textContent=save.unlocked>=LEVELS.length?'全部关卡已解锁。':'通关当前关卡后解锁下一关。';
}
function renderCodex(){
 const list=document.getElementById('codex-list');if(!list)return;
 list.innerHTML=ENEMY_CODEX.map(e=>`<div class="codex-card"><span class="glyph">${e.glyph}</span><div><span class="tagline">${e.tag}</span><strong>${e.name}</strong><p>${e.desc}</p></div></div>`).join('');
}
function renderAchievements(){
 const list=document.getElementById('ach-list');if(!list)return;
 list.innerHTML=ACHIEVEMENTS.map(a=>{const on=save.achievements.includes(a.id);return `<div class="ach ${on?'on':'locked'}"><span class="dot"></span><div><strong>${a.name}</strong><small>${a.desc}</small></div></div>`;}).join('');
 const note=document.getElementById('ach-note');if(note)note.textContent=`已解锁 ${save.achievements.length} / ${ACHIEVEMENTS.length} · 成就与存档一起保存。`;
}
function selectLevel(i){
 if(i<0||i>=LEVELS.length)return;
 if(i>=save.unlocked){const note=document.getElementById('modes-note');if(note)note.textContent='该关卡尚未解锁，请先通关上一关。';return;}
 selectedLevel=i;refreshLobby();renderModes();closeMenu();
}
function refreshLobby(){
 const l=LEVELS[selectedLevel]||LEVELS[0];
 const pill=document.getElementById('launch-pill'),title=document.getElementById('launch-title'),desc=document.getElementById('launch-desc');
 if(pill)pill.textContent='当前进度 · 关卡 '+l.code;
 if(title)title.innerHTML=l.name+'<br><em>'+(save.stats.bestTimes[selectedLevel]!==undefined?'再次挑战':'准备出发')+'</em>';
 if(desc)desc.innerHTML=l.desc+'<br>金币、装备与关卡进度自动保存。';
 const se=document.getElementById('sum-enemies');if(se)se.textContent=l.totalEnemies;
 const sc=document.getElementById('sum-checks');if(sc)sc.textContent=l.checks.length;
 const sb=document.getElementById('sum-best');if(sb)sb.textContent=bestTime(selectedLevel);
 const foot=document.getElementById('launch-foot');if(foot)foot.textContent='关卡 '+l.code+' · '+l.floors.length+' 段地形 / '+l.checks.length+' 个检查点 / 关底 Boss';
 const ch=charDef(),w=weaponDef();
 const bc=document.getElementById('bay-char');if(bc)bc.textContent=ch.name;
 const bw=document.getElementById('bay-weapon');if(bw)bw.textContent=w.name;
 paintPortrait(document.getElementById('lobby-portrait'),ch);
 const skillBtn=document.getElementById('mobile-skill');if(skillBtn){skillBtn.textContent=skillName();skillBtn.setAttribute('aria-label',skillName());}
 const ms=document.getElementById('modes-status');if(ms)ms.textContent=save.unlocked+' / '+LEVELS.length+' 解锁';
 renderMobileItems();refreshAchStatus();walletNote();
}
function paintPortrait(svg,ch){
 if(!svg||!ch)return;
 for(const p of svg.querySelectorAll('[fill]')){
  if(!p.dataset.base)p.dataset.base=p.getAttribute('fill');
  const base=p.dataset.base;
  const color={'#efaa4f':ch.armor,'#ac713e':ch.shade,'#ffe099':ch.light,'#51d4bc':ch.accent}[base];
  if(color)p.setAttribute('fill',color);
 }
}
function renderMobileItems(){
 const row=document.getElementById('mobile-items');if(!row)return;
 const active=state==='playing';
 row.innerHTML=ITEMS.slice(0,4).map(it=>{
  const count=save.items[it.id]||0;
  return `<button data-item-use="${it.id}" ${!active||count<=0?'disabled':''} aria-label="使用${it.name}">${it.short}<small>${count}</small></button>`;
 }).join('');
}
document.getElementById('mobile-items').addEventListener('click',event=>{const btn=event.target.closest('[data-item-use]');if(btn)useItem(btn.dataset.itemUse);});
document.querySelectorAll('[data-menu]').forEach(button=>button.onclick=()=>openMenu(button.dataset.menu));
document.getElementById('launch-game').onclick=()=>begin(selectedLevel);
document.getElementById('close-menu').onclick=closeMenu;
document.getElementById('panel-back').onclick=closeMenu;
document.getElementById('menu-dialog').addEventListener('cancel',event=>{event.preventDefault();closeMenu();});
document.getElementById('round-home').onclick=toLobby;
document.getElementById('round-settings').onclick=()=>openMenu('settings');
document.getElementById('settings-mute').onclick=()=>setMuted(!muted);
document.getElementById('music-setting').onchange=event=>setMusic(event.target.checked);
document.getElementById('volume').oninput=event=>{volumeLevel=Math.max(0,Math.min(1,Number(event.target.value)/100));saveSettings();};
document.getElementById('shake-setting').onchange=event=>{shakeEnabled=event.target.checked;saveSettings();};
document.getElementById('settings-full').onclick=toggleFullscreen;
document.getElementById('shop-list').addEventListener('click',event=>{
 const weapon=event.target.closest('[data-weapon]'),character=event.target.closest('[data-char]'),item=event.target.closest('[data-item]');
 if(weapon)chooseWeapon(weapon.dataset.weapon);
 else if(character)chooseCharacter(character.dataset.char);
 else if(item)buyItem(item.dataset.item);
});
document.getElementById('upgrade-list').addEventListener('click',event=>{const btn=event.target.closest('[data-upgrade]');if(btn)buyUpgrade(btn.dataset.upgrade);});
document.getElementById('shop-tabs').addEventListener('click',event=>{const btn=event.target.closest('[data-tab]');if(!btn||btn.dataset.tab===shopTab)return;shopTab=btn.dataset.tab;renderShop();});
document.getElementById('level-list').addEventListener('click',event=>{const card=event.target.closest('[data-level]');if(card)selectLevel(Number(card.dataset.level));});

/* ---------- 本地修改器 ---------- */
const MOD_BACKUP_KEY='untitled_pixel_shooter_modifier_backup_v1';
let modifierUnlocked=false,modifierGod=false,modifierRestoreArmed=false;
function modifierMessage(message){document.getElementById('mod-message').textContent=message;}
function unlockModifier(){
 const input=document.getElementById('mod-password');
 if(input.value==='76971585'){
  modifierUnlocked=true;input.value='';renderModifier();modifierMessage('已解锁。修改前请确认当前所在分组。');return true;
 }
 input.value='';modifierMessage('密码不正确，请重新输入。');return false;
}
function modifierInteger(id,label,min,max){
 const raw=String(document.getElementById(id).value).trim();const n=Number(raw);
 if(!/^\d+$/.test(raw)||!Number.isSafeInteger(n)||n<min||n>max)throw Error(label+'须为 '+min+'–'+max+' 的整数。');
 return n;
}
function modifierBackup(){
 const raw=localStorage.getItem(MOD_BACKUP_KEY);if(raw===null)return null;
 const backup=JSON.parse(raw);if(backup.version!==1||!validSave(backup.data))throw Error('备份无法读取');return backup;
}
function modifierSavedRefresh(){
 selectedLevel=Math.max(0,Math.min(selectedLevel,save.unlocked-1));walletNote();refreshLobby();renderMobileItems();
}
function renderModifier(){
 modifierRestoreArmed=false;
 document.getElementById('mod-auth').hidden=modifierUnlocked;
 document.getElementById('mod-controls').hidden=!modifierUnlocked;
 document.getElementById('mod-password').value='';
 document.getElementById('mod-restore-confirm').hidden=true;
 modifierMessage('');if(!modifierUnlocked)return;
 const lobby=state==='title',round=state==='paused';
 document.getElementById('mod-permanent').disabled=!lobby;
 document.getElementById('mod-round').disabled=!round;
 document.getElementById('mod-permanent-note').textContent=lobby?'大厅可修改，点击应用后写入当前浏览器存档。':'永久项仅在大厅可修改，请结束本局并返回大厅。';
 document.getElementById('mod-round-note').textContent=round?'仅对本局立即生效。关闭面板后保持暂停，新局自动关闭无敌。':'开始游戏并暂停后，可调整本局装甲、能量与无敌。';
 document.getElementById('mod-coins').value=totalCoins;
 document.getElementById('mod-levels').value=save.unlocked;
 document.getElementById('mod-upgrades').innerHTML=UPGRADES.map(u=>'<label>'+u.name+' <small>0–'+u.max+'</small><input id="mod-up-'+u.id+'" type="number" min="0" max="'+u.max+'" step="1" value="'+save.upgrades[u.id]+'"></label>').join('');
 document.getElementById('mod-items').innerHTML=ITEMS.map(it=>'<label>'+it.name+' <small>0–9</small><input id="mod-item-'+it.id+'" type="number" min="0" max="9" step="1" value="'+save.items[it.id]+'"></label>').join('');
 document.getElementById('mod-all-weapons').checked=save.weapons.length===WEAPONS.length;
 document.getElementById('mod-all-characters').checked=save.characters.length===CHARACTERS.length;
 document.getElementById('mod-hp').max=player?player.maxHp:5;
 document.getElementById('mod-hp').value=player?player.hp:5;
 document.getElementById('mod-energy').value=Math.floor(charge);
 document.getElementById('mod-god').checked=modifierGod;
 let backup=null;try{backup=modifierBackup();document.getElementById('mod-backup-note').textContent=backup?'已保留首次修改前备份：'+backup.data.coins+' 金币 · 解锁 '+backup.data.unlocked+' 关。':'首次应用永久修改前，会自动保存一份原始存档备份。';}
 catch{document.getElementById('mod-backup-note').textContent='备份读取失败，请检查浏览器是否允许保存。';}
 document.getElementById('mod-restore').disabled=!lobby||!backup;
}
function applyModifierSave(){
 if(!modifierUnlocked||state!=='title'){modifierMessage('请解锁修改器并返回大厅后修改永久存档。');return false;}
 try{
  const next=JSON.parse(JSON.stringify(save));
  next.coins=modifierInteger('mod-coins','金币',0,999999999);
  next.unlocked=modifierInteger('mod-levels','关卡解锁',1,LEVELS.length);
  for(const u of UPGRADES)next.upgrades[u.id]=modifierInteger('mod-up-'+u.id,u.name,0,u.max);
  for(const it of ITEMS)next.items[it.id]=modifierInteger('mod-item-'+it.id,it.name,0,9);
  if(document.getElementById('mod-all-weapons').checked)next.weapons=WEAPONS.map(w=>w.id);
  if(document.getElementById('mod-all-characters').checked)next.characters=CHARACTERS.map(c=>c.id);
  if(!modifierBackup())localStorage.setItem(MOD_BACKUP_KEY,JSON.stringify({version:1,savedAt:new Date().toISOString(),data:JSON.parse(JSON.stringify(save))}));
  writeProtectedSave(next);
  save=next;totalCoins=next.coins;storageAvailable=true;storageIssue='';modifierSavedRefresh();renderModifier();
  modifierMessage('已应用并保存。金币、改造、解锁与库存已更新；修改不计为赚取金币或购买。');return true;
 }catch(error){modifierMessage('未应用修改：'+error.message);return false;}
}
function applyModifierRound(){
 if(!modifierUnlocked||state!=='paused'){modifierMessage('本局修改只能在游戏暂停时应用。');return false;}
 try{
  const hp=modifierInteger('mod-hp','当前装甲',1,player.maxHp),energy=modifierInteger('mod-energy','能量',0,100);
  player.hp=hp;charge=energy;modifierGod=document.getElementById('mod-god').checked;
  modifierMessage('本局数值已应用；无敌'+(modifierGod?'开启':'关闭')+'，关闭后仍保持暂停。');return true;
 }catch(error){modifierMessage('未应用修改：'+error.message);return false;}
}
function prepareModifierRestore(){
 if(!modifierUnlocked||state!=='title')return false;
 try{const backup=modifierBackup();if(!backup)throw Error('尚无备份');modifierRestoreArmed=true;
  document.getElementById('mod-restore-confirm').hidden=false;
  modifierMessage('确认恢复首次修改前存档？金币将变为 '+backup.data.coins+'，解锁 '+backup.data.unlocked+' 关；装备、改造、库存、成就与战绩也将恢复。');return true;
 }catch(error){modifierMessage('无法恢复：'+error.message);return false;}
}
function confirmModifierRestore(){
 if(!modifierUnlocked||!modifierRestoreArmed||state!=='title')return false;
 try{const backup=modifierBackup();if(!backup)throw Error('尚无备份');const next=normalizeSave(backup.data);
  writeProtectedSave(next);save=next;totalCoins=next.coins;storageAvailable=true;storageIssue='';
  modifierSavedRefresh();renderModifier();modifierMessage('已恢复首次修改前存档并保存。备份仍保留，可再次恢复。');return true;
 }catch(error){modifierMessage('恢复失败，当前存档未改变：'+error.message);return false;}
}
document.getElementById('mod-auth').onsubmit=event=>{event.preventDefault();unlockModifier();};
document.getElementById('mod-apply-save').onclick=applyModifierSave;
document.getElementById('mod-apply-round').onclick=applyModifierRound;
document.getElementById('mod-restore').onclick=prepareModifierRestore;
document.getElementById('mod-restore-yes').onclick=confirmModifierRestore;
document.getElementById('mod-restore-no').onclick=()=>{modifierRestoreArmed=false;document.getElementById('mod-restore-confirm').hidden=true;modifierMessage('已取消恢复。');};

/* ---------- 三槽战斗与稳定平台 ---------- */
const SWAP_DURATION=.28,MELEE_BASE_DURATION=.28;let meleeSwingDuration=MELEE_BASE_DURATION;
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
 if(state!=='playing'||meleeCooldown>0||swapRemaining>0||meleeRemaining>0)return false;
 const w=slotWeapon('melee');meleeSwingDuration=Math.min(.28,Math.max(.12,w.rate));meleeWeaponSnapshot={...w};meleeRemaining=meleeSwingDuration;meleeCooldown=Math.max(w.rate,.12);meleeAim=aimDirection();meleeFacing=player.dir;meleeHits=new Set();burstLeft=0;rogueMeleeStart(w);
 player.cool=Math.max(player.cool,meleeSwingDuration);sound(180,.1,'triangle',.03,70);return true;
}
function meleeBox(){const r=slotWeapon('melee').reach;if(meleeAim<0)return{x:player.x-7,y:player.y-r,w:28,h:r+8};if(meleeAim>0)return{x:player.x-7,y:player.y+12,w:28,h:r+10};return{x:meleeFacing>0?player.x+7:player.x-r,y:player.y-4,w:r+7,h:30};}
function segmentHitsBox(segment,box,pad=3){
 const dx=segment.bx-segment.ax,dy=segment.by-segment.ay;let lo=0,hi=1;
 for(const [p,q] of [[-dx,segment.ax-box.x+pad],[dx,box.x+box.w+pad-segment.ax],[-dy,segment.ay-box.y+pad],[dy,box.y+box.h+pad-segment.ay]]){if(Math.abs(p)<1e-10){if(q<0)return false;}else{const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;}}
 return true;
}
function finishBoss(){
 if(boss.dead)return;boss.dead=true;bossDefeated=true;kills++;save.stats.kills++;
 addCoins(grantCoins(25+levelIndex*10));shots=[];shake=8;burst(boss.x+22,boss.y+24,colors.gold,60);sound(65,.5,'sawtooth',.06,20);notice='Boss 已击败 · 前往右侧出口';noticeTime=4;
}
function updateCombat(dt){
 const oldSwap=swapRemaining;swapRemaining=Math.max(0,swapRemaining-dt);meleeCooldown=Math.max(0,meleeCooldown-dt);meleeRemaining=Math.max(0,meleeRemaining-dt);
 if(oldSwap>0&&!swapCommitted&&swapRemaining<=SWAP_DURATION/2){combatSlot=swapTarget;swapCommitted=true;}
 if(pressed.has('KeyQ'))switchWeapon();if(pressed.has('KeyE'))beginMelee();
 const age=meleeSwingDuration-meleeRemaining;
 if(meleeRemaining>0&&age>=meleeSwingDuration*(.05/.28)&&age<=meleeSwingDuration*(.21/.28)){
  const blade=meleeSegmentWorld(player.x,player.y,meleeFacing),w=slotWeapon('melee'),dmg=w.dmg;archetypeStrikeObjects(blade,dmg);
  for(const e of enemies)if(!e.dead&&!meleeHits.has(e.id)&&segmentHitsBox(blade,e)){meleeHits.add(e.id);e.hp-=rogueMeleeDamage(dmg,w,e);e.flash=.12;rogueMeleeEffect(e,w);if(w.stun)e.stun=Math.max(e.stun||0,w.stun);burst(e.x+e.w/2,e.y+8,colors.cream,5);if(e.hp<=0)dieEnemy(e);}
  if(boss.active&&!boss.dead&&!meleeHits.has('boss')&&segmentHitsBox(blade,boss)){meleeHits.add('boss');boss.hp-=rogueMeleeDamage(dmg,w,boss);boss.flash=.12;rogueMeleeEffect(boss,w);addCharge(2);if(boss.hp<=0)finishBoss();}
 }
}
function advancePlatforms(){
 for(const p of platformList){p.prevX=p.x;p.prevY=p.y;}
 for(const p of movers){const off=Math.sin(tick*p.move.speed+p.phase)*p.move.range;if(p.move.axis==='y')p.y=p.baseY+off;else p.x=p.baseX+off;p.dx=p.x-p.prevX;p.dy=p.y-p.prevY;
  if(player.stand===p&&Math.abs(player.y+player.h-p.prevY)<1&&player.vy>=0){player.x+=p.dx;player.y+=p.dy;}}
}
function movePlayerStable(dt){
 const axis=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
 player.vx=axis*120*(1+(charDef().speedBonus||0)+(rogueRun.active?rogueRun.mods.speed:0)+(rogueHasteRemaining>0?.18:0));if(axis&&meleeRemaining<=0&&!mouseAim.active)player.dir=axis;if(pressed.has('Space'))player.jumpBuffer=.13;
 player.coyote=player.ground?.1:Math.max(0,player.coyote-dt);
 if(player.jumpBuffer>0&&player.coyote>0){player.vy=-270;player.ground=false;player.stand=null;player.coyote=0;player.jumpBuffer=0;sound(220,.12,'square',.025,520);}
 const support=player.stand,oldX=player.x;movePlayerHorizontal(player.vx*dt);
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
 if(['primary','secondary','melee'].includes(tab))list.innerHTML=WEAPONS.filter(w=>w.slot===tab).map(w=>{const field=w.slot==='primary'?'weapon':w.slot,owned=save.weapons.includes(w.id),equipped=save[field]===w.id;return `<div class="shop-item ${equipped?'equipped':''}"><div class="shop-model">${weaponPreviewSVG(w.id)}</div><div class="shop-main"><strong>${w.name}<span class="shop-tag">${SLOT_NAMES[w.slot]}</span></strong><p>${w.desc}</p><span class="shop-spec">${w.slot==='melee'?weaponDamageLabel(w)+' · 范围 '+w.reach+' · 冷却 '+w.rate+'s':weaponSpec(w)}</span></div><div class="shop-buy"><small>${equipped?'使用中':owned?'已解锁':''}</small><b>${owned?'—':w.price+' 金币'}</b><button data-weapon="${w.id}" ${equipped||(!owned&&totalCoins<w.price)?'disabled':''}>${equipped?'已装备':owned?'装备':'购买'}</button></div></div>`;}).join('');
 else if(tab==='character')list.innerHTML=CHARACTERS.map(ch=>{const owned=save.characters.includes(ch.id),equipped=save.character===ch.id;return `<div class="shop-item ${equipped?'equipped':''}"><div class="shop-model character-mini">${characterPreviewSVG(ch.id)}</div><div class="shop-main"><strong>${ch.name}<span class="shop-tag">${ch.tag}</span></strong><p>${ch.desc}</p></div><div class="shop-buy"><b>${owned?'—':ch.price+' 金币'}</b><button data-char="${ch.id}" ${equipped||(!owned&&totalCoins<ch.price)?'disabled':''}>${equipped?'已装备':owned?'装备':'购买'}</button></div></div>`;}).join('');
 else list.innerHTML=ITEMS.map(it=>`<div class="shop-item"><div class="shop-icon">${it.icon}</div><div class="shop-main"><strong>${it.name}</strong><p>${it.desc}</p><span>库存 ${save.items[it.id]||0} / 9</span></div><div class="shop-buy"><b>${it.price} 金币</b><button data-item="${it.id}" ${(save.items[it.id]||0)>=9||totalCoins<it.price?'disabled':''}>${(save.items[it.id]||0)>=9?'已满':'购买'}</button></div></div>`).join('');
}
function drawEquipmentHud(){
 const names=['primary','secondary','melee'];for(let i=0;i<3;i++){const slot=names[i],w=slotWeapon(slot),active=slot===combatSlot||slot==='melee'&&meleeRemaining>0;
  hudPanel(256+i*72,69,70,23);rect(256+i*72,69,70,1,active?colors.gold:colors.edge);text((slot==='primary'?'主':slot==='secondary'?'副':'近')+' '+w.name,260+i*72,78,5.5,active?colors.gold:colors.cream);text(slot==='melee'?'E 近战':swapRemaining>0&&slot===swapTarget?'切换中':slot===combatSlot?'当前 · Q切换':'Q 切换',260+i*72,88,5,colors.edge);
 }
}

/* v0.9.2 local pixel geometry. Canvas and SVG use these exact rectangle lists.
 * Public: drawPlayerV080, drawWeaponModel, weaponPreviewSVG, characterPreviewSVG.
 * Weapon origin is the trigger grip; models point right. Player art uses 2 art px/world px.
 */
const EQUIPMENT_ART_V080={
 ink:'#17273c',steel:'#6e8b9e',edge:'#c4dcdf',shade:'#344a62',wood:'#bc895f',cyan:'#67e7db',gold:'#ffd27c',purple:'#c09aef'
};
function weaponGeometryV080(id){
 const p=EQUIPMENT_ART_V080,a=[];const r=(x,y,w,h,c)=>a.push([x,y,w,h,p[c]||c]);
 if(id==='rifle'){
  r(-12,-5,10,7,'ink');r(-11,-4,7,4,'shade');r(-4,-7,20,8,'ink');r(-3,-6,18,3,'steel');r(5,-3,8,3,'shade');r(16,-5,12,4,'ink');r(17,-4,10,1,'edge');r(27,-6,3,6,'shade');r(-1,0,4,7,'ink');r(7,0,5,8,'ink');r(8,1,3,5,'steel');r(1,-9,5,2,'ink');r(2,-8,3,1,'cyan');
 }else if(id==='shotgun'){
  r(-14,-3,10,7,'ink');r(-13,-2,8,4,'wood');r(-5,-5,19,7,'ink');r(-4,-4,17,2,'steel');r(14,-5,20,3,'ink');r(15,-4,18,1,'edge');r(10,-1,19,3,'ink');r(11,0,16,1,'wood');r(0,1,4,6,'ink');r(1,2,2,4,'wood');r(18,-2,9,4,'wood');r(20,-2,1,4,'shade');r(24,-2,1,4,'shade');r(31,-7,2,2,'steel');
 }else if(id==='rail'){
  r(-13,-4,11,7,'ink');r(-12,-3,8,2,'steel');r(-5,-7,23,10,'ink');r(-4,-6,21,3,'steel');r(3,-2,12,3,'cyan');r(18,-6,20,3,'ink');r(18,0,20,3,'ink');r(19,-5,18,1,'edge');r(19,1,18,1,'cyan');r(35,-6,4,9,'steel');r(0,2,4,6,'ink');r(8,3,5,5,'shade');r(3,-11,10,4,'ink');r(5,-10,6,2,'cyan');
 }else if(id==='burst'){
  r(-10,-4,9,7,'ink');r(-9,-3,6,2,'purple');r(-3,-8,20,10,'ink');r(-2,-7,16,3,'steel');r(4,-3,10,3,'shade');r(17,-5,8,4,'ink');r(24,-6,4,6,'shade');r(18,-4,9,1,'edge');r(0,1,4,6,'ink');r(7,2,8,6,'ink');r(8,3,6,3,'purple');r(0,-10,10,2,'ink');r(2,-9,6,1,'purple');r(10,-5,2,2,'purple');
 }else if(id==='pistol'){
  r(-3,-7,20,7,'ink');r(-2,-6,18,3,'steel');r(15,-6,3,4,'shade');r(-2,0,6,8,'ink');r(-1,1,3,5,'wood');r(4,0,6,3,'ink');r(5,0,4,1,'edge');r(0,-9,2,2,'edge');r(14,-9,2,2,'ink');
 }else if(id==='revolver'){
  r(-4,-6,13,7,'ink');r(-2,-5,9,4,'steel');r(1,-4,5,5,'wood');r(2,-3,1,3,'gold');r(5,-3,1,3,'gold');r(9,-5,16,4,'ink');r(10,-4,14,1,'edge');r(-4,1,6,8,'ink');r(-3,2,4,5,'wood');r(2,1,7,3,'ink');r(-6,-5,2,3,'steel');r(21,-7,2,2,'ink');
 }else if(id==='micro'){
  r(-7,-7,23,9,'ink');r(-6,-6,19,3,'steel');r(16,-5,5,4,'shade');r(-3,1,5,7,'ink');r(-2,2,3,4,'purple');r(7,2,5,11,'ink');r(8,3,3,8,'steel');r(-10,-4,3,6,'ink');r(-9,-3,1,4,'edge');r(0,-10,8,3,'ink');r(1,-9,6,1,'edge');
 }else if(id==='knife'){
  r(-8,-2,10,5,'ink');r(-7,-1,7,2,'wood');r(1,-5,3,10,'ink');r(2,-4,1,8,'gold');r(4,-3,15,6,'ink');r(4,-2,13,4,'steel');r(5,-2,13,1,'edge');r(19,-2,3,4,'ink');r(18,-1,4,2,'edge');
 }else if(id==='baton'){
  r(-8,-2,14,5,'ink');r(-7,-1,11,2,'shade');r(3,-5,4,11,'ink');r(4,-4,2,9,'steel');r(7,-4,23,8,'ink');r(8,-3,21,5,'steel');r(10,-2,17,2,'cyan');r(28,-5,4,10,'ink');r(29,-4,2,8,'cyan');
 }else if(id==='saber'){
  r(-9,-2,12,5,'ink');r(-8,-1,9,2,'wood');r(2,-5,4,11,'ink');r(3,-4,2,9,'gold');r(6,-3,24,6,'ink');r(6,-2,23,4,'steel');r(7,-2,24,1,'edge');r(28,-5,5,6,'ink');r(29,-4,3,4,'edge');r(32,-6,3,4,'ink');r(32,-5,2,2,'edge');
 }else return weaponGeometryV080('rifle');
 return a;
}
function characterGeometryV080(id,step=0,air=false){
 const a=[],p=EQUIPMENT_ART_V080;let c={armor:'#607f91',light:'#b2d9d4',shade:'#365467',accent:'#67e7db'};
 if(typeof CHARACTERS!=='undefined'){const d=CHARACTERS.find(v=>v.id===id);if(d)c=d;}
 const r=(x,y,w,h,v)=>a.push([x,y,w,h,({ink:p.ink,metal:p.steel,edge:p.edge,...c})[v]||v]);
 // Backpack, legs and grounded soles are shared construction, not shared silhouettes.
 r(-3,19,8,16,'ink');r(-2,20,5,11,'shade');r(-1,22,2,5,'accent');
 const gait=air?[-2,-1]:step===1?[-2,0]:step===3?[0,-2]:[0,0];
 for(const [i,lx] of [4,17].entries()){const d=gait[i];r(lx,33+d,8,8,'ink');r(lx+1,34+d,6,4,'metal');r(lx+2,35+d,3,1,'edge');r(lx-1,40+d,10,4,'ink');r(lx,40+d,8,2,'shade');}
 if(id==='guard'){
  r(0,0,27,18,'ink');r(3,-3,21,3,'ink');r(3,0,21,3,'light');r(2,3,23,11,'armor');r(3,12,21,5,'shade');r(7,5,17,5,'ink');r(8,6,15,2,'accent');r(15,12,9,3,'metal');r(3,18,22,16,'ink');r(4,19,20,10,'armor');r(7,21,14,6,'light');r(10,22,8,4,'shade');r(12,23,4,2,'accent');r(-3,17,11,10,'ink');r(-2,18,9,6,'light');r(20,17,10,11,'ink');r(21,18,8,6,'light');r(3,29,22,5,'metal');r(11,30,6,4,'ink');
 }else if(id==='disruptor'){
  r(5,0,19,16,'ink');r(8,-3,14,3,'ink');r(6,1,17,3,'light');r(5,4,19,9,'armor');r(9,6,16,6,'ink');r(10,7,14,2,'accent');r(19,12,6,3,'shade');r(3,-10,3,14,'ink');r(4,-9,1,7,'accent');r(22,-7,2,9,'ink');r(22,-8,3,3,'accent');r(4,17,19,17,'ink');r(5,18,17,11,'shade');r(8,19,12,7,'armor');r(12,19,3,9,'accent');r(1,17,7,7,'ink');r(2,18,5,4,'metal');r(20,17,8,7,'ink');r(21,18,6,4,'armor');r(-5,24,8,9,'ink');r(-4,25,6,5,'armor');r(-3,26,4,1,'accent');r(4,30,20,4,'metal');r(10,30,5,4,'ink');
 }else{
  r(2,0,24,17,'ink');r(5,-2,17,2,'ink');r(4,1,20,3,'light');r(3,4,22,9,'armor');r(4,13,20,4,'shade');r(8,5,17,7,'ink');r(9,6,15,2,'accent');r(21,7,3,2,'edge');r(15,14,8,2,'metal');r(7,-5,9,3,'ink');r(8,-4,7,1,'accent');r(3,18,21,16,'ink');r(5,19,16,10,'armor');r(5,19,16,2,'light');r(10,22,8,5,'metal');r(12,23,4,2,'accent');r(0,17,8,8,'ink');r(1,18,6,4,'armor');r(20,18,8,7,'ink');r(21,19,6,3,'light');r(4,30,20,4,'metal');r(10,30,5,4,'ink');
 }
 return a;
}
function paintGeometryV080(parts){for(const [x,y,w,h,c] of parts){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}}
function drawWeaponModel(id,x,y,dir,scale=1,angle=0,alpha=1){
 ctx.save();ctx.translate(x,y);ctx.scale(dir*scale,scale);ctx.rotate(angle);ctx.globalAlpha*=alpha;paintGeometryV080(weaponGeometryV080(id));ctx.restore();
}
function weaponMuzzle(id){
 return ({rifle:{x:30,y:-3},shotgun:{x:34,y:-3.5},rail:{x:39,y:-1.5},burst:{x:28,y:-3},pistol:{x:18,y:-4},revolver:{x:25,y:-3},micro:{x:21,y:-3}})[id]||{x:30,y:-3};
}
// aim is -1/0/+1. Call this at fire time, after selecting the equipped slot.
// The same visual swap pose is included; callers decide whether firing is allowed.
function playerGunPose(x,y,dir,aim=0){
 const remain=typeof swapRemaining!=='undefined'?swapRemaining:0;
 const duration=typeof SWAP_DURATION!=='undefined'?SWAP_DURATION:.28;
 const fold=remain>0?Math.sin((1-remain/duration)*Math.PI):0;
 const angle=aim*Math.PI/2+fold*1.55-(gunKick||0)+(ammoFor().remaining>0?.45*Math.sin(ammoFor().remaining/ammoFor().duration*Math.PI):0);
 return {x:Math.round(x+(dir<0?14:0))+dir*((24-fold*4)*.5+Math.cos(angle)),y:Math.round(y)+(25+fold*6)*.5+Math.sin(angle),dir,scale:.36,angle};
}
function gunMuzzleWorld(x,y,dir,aim=0){
 const pose=playerGunPose(x,y,dir,aim),m=weaponMuzzle(weaponDef().id),c=Math.cos(pose.angle),s=Math.sin(pose.angle);
 return {x:pose.x+dir*pose.scale*(m.x*c-m.y*s),y:pose.y+pose.scale*(m.x*s+m.y*c),angle:pose.angle,dir};
}
function meleePoseV080(){
 const blade=typeof slotWeapon==='function'?slotWeapon('melee'):{id:'knife',reach:27};
 const duration=typeof meleeSwingDuration!=='undefined'?meleeSwingDuration:.28;
 const remaining=typeof meleeRemaining!=='undefined'?meleeRemaining:0;
 const t=Math.max(0,Math.min(1,1-remaining/duration));
 const aim=typeof meleeAim!=='undefined'?meleeAim:0,handX=23,handY=23;
 const reach=blade.reach||({knife:27,baton:34,saber:44})[blade.id]||27;
 const parts=weaponGeometryV080(blade.id),maxX=Math.max(...parts.map(r=>r[0]+r[2]));
 const tipParts=parts.filter(r=>r[0]+r[2]===maxX);
 const tipY=(Math.min(...tipParts.map(r=>r[1]))+Math.max(...tipParts.map(r=>r[1]+r[3])))/2;
 const lengthArt=aim<0?2*reach+handY-2:aim>0?2*(reach+22)-handY-2:2*(reach+14)-handX-2;
 return {id:blade.id,t,handX,handY,angle:aim*Math.PI/2-2.1+t*3.5,startAngle:aim*Math.PI/2-2.1,scaleX:lengthArt/maxX,scaleY:.92,tipX:lengthArt+2,tipY:tipY*.92,arcRadius:Math.hypot(lengthArt+2,tipY*.92)};
}
// Current-frame blade centerline, in world coordinates. The endpoint follows
// the actual outermost tip rectangle, including saber's raised curved point.
function meleeSegmentWorld(x,y,dir){
 const p=meleePoseV080(),active=typeof meleeRemaining!=='undefined'&&meleeRemaining>0;
 if(active&&typeof meleeFacing!=='undefined')dir=meleeFacing;
 const ox=Math.round(x+(dir<0?14:0)),oy=Math.round(y),c=Math.cos(p.angle),s=Math.sin(p.angle);
 const point=(lx,ly)=>({x:ox+dir*.5*(p.handX+lx*c-ly*s),y:oy+.5*(p.handY+lx*s+ly*c)});
 const a=point(2,0),b=point(p.tipX,p.tipY);
 return {ax:a.x,ay:a.y,bx:b.x,by:b.y};
}
function geometrySVGContentV080(parts){return parts.map(([x,y,w,h,c])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('');}
function weaponPreviewSVG(id){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-17 -15 61 32" shape-rendering="crispEdges" aria-hidden="true">${geometrySVGContentV080(weaponGeometryV080(id))}</svg>`;}
function characterPreviewSVG(id,weaponId='rifle'){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -13 53 60" shape-rendering="crispEdges" aria-hidden="true">${geometrySVGContentV080(characterGeometryV080(id))}<g transform="translate(24 26) scale(.44)">${geometrySVGContentV080(weaponGeometryV080(weaponId))}</g></svg>`;}
function drawPlayerV080(x,y,dir){
 const ch=charDef(),up=keys.has('KeyW')||keys.has('ArrowUp'),down=keys.has('KeyS')||keys.has('ArrowDown');
 const aim=aimDirection()*Math.PI/2;
 const swapping=typeof swapRemaining!=='undefined'?swapRemaining:0,melee=typeof meleeRemaining!=='undefined'?meleeRemaining:0;
 const swapDur=typeof SWAP_DURATION!=='undefined'?SWAP_DURATION:.28,meleeDur=typeof meleeSwingDuration!=='undefined'?meleeSwingDuration:.28;
 const slot=typeof combatSlot!=='undefined'?combatSlot:'primary';
 const equipped=s=>typeof slotWeapon==='function'?slotWeapon(s):({id:s==='primary'?'rifle':s==='secondary'?'pistol':'knife'});
 const active=equipped(slot),stowed=equipped(slot==='primary'?'secondary':'primary'),blade=equipped('melee');
 if(melee>0&&typeof meleeFacing!=='undefined')dir=meleeFacing;
 ctx.save();ctx.translate(Math.round(x+(dir<0?14:0)),Math.round(y));ctx.scale(dir*.5,.5);
 // Stowed gun and enclosed melee scabbard remain visible in every combat pose.
 drawWeaponModel(stowed.id,-1,18,1,.58,-Math.PI*.62,.95);
 ctx.save();ctx.translate(-4,18);ctx.rotate(Math.PI*.55);ctx.scale(.65,.65);ctx.fillStyle=EQUIPMENT_ART_V080.ink;ctx.fillRect(-6,-4,blade.id==='saber'?34:blade.id==='baton'?30:24,8);ctx.fillStyle=ch.shade;ctx.fillRect(-4,-2,blade.id==='saber'?30:blade.id==='baton'?26:20,4);ctx.fillStyle=ch.accent;ctx.fillRect(-4,-2,4,4);ctx.restore();
 if(typeof overdrive!=='undefined'&&overdrive>0){ctx.save();ctx.globalAlpha*=.19+Math.sin(tick*10)*.06;ctx.fillStyle=ch.accent;ctx.fillRect(-8,-12,44,58);ctx.restore();}
 paintGeometryV080(characterGeometryV080(ch.id,player.ground&&Math.abs(player.vx)>.1?Math.floor(tick*12)%4:0,!player.ground));
 let angle=aim-(gunKick||0)+(ammoFor().remaining>0?.45*Math.sin(ammoFor().remaining/ammoFor().duration*Math.PI):0),handX=24,handY=25;
 if(swapping>0){const t=1-swapping/swapDur;angle+=Math.sin(t*Math.PI)*1.55;handY+=Math.sin(t*Math.PI)*6;handX-=Math.sin(t*Math.PI)*4;}
 const meleePose=melee>0?meleePoseV080():null;
 if(meleePose){angle=meleePose.angle;handX=meleePose.handX;handY=meleePose.handY;}
 ctx.save();ctx.translate(handX,handY);ctx.rotate(angle);ctx.fillStyle=EQUIPMENT_ART_V080.ink;ctx.fillRect(-7,-4,10,8);ctx.fillStyle=ch.light;ctx.fillRect(-6,-3,6,3);ctx.fillStyle=EQUIPMENT_ART_V080.steel;ctx.fillRect(-2,-2,5,4);
 if(meleePose){ctx.save();ctx.translate(2,0);ctx.scale(meleePose.scaleX,meleePose.scaleY);drawWeaponModel(meleePose.id,0,0,1);ctx.restore();}
 else drawWeaponModel(active.id,2,0,1,.72);
 ctx.restore();
 if(meleePose){ctx.save();ctx.strokeStyle=ch.accent;ctx.globalAlpha*=Math.sin(Math.PI*meleePose.t)*.8;ctx.lineWidth=2;ctx.beginPath();if(meleePose.style==='thrust'){ctx.moveTo(meleePose.handX,meleePose.handY);ctx.lineTo(meleePose.handX+Math.cos(meleePose.angle)*meleePose.tipX,meleePose.handY+Math.sin(meleePose.angle)*meleePose.tipX);}else ctx.arc(meleePose.handX,meleePose.handY,meleePose.arcRadius,meleePose.startAngle,meleePose.angle);ctx.stroke();ctx.restore();}
 if(player.shield>0){ctx.save();ctx.globalAlpha*=.65;ctx.strokeStyle=ch.accent;ctx.lineWidth=1;ctx.strokeRect(-8,-12,44,59);ctx.globalAlpha*=.25;ctx.fillStyle=ch.accent;ctx.fillRect(-8,-12,44,59);ctx.restore();}
 ctx.restore();
}

function fireBulletV080(direction){
 const aim=typeof direction==='number'?direction:direction?-1:0,w=weaponDef(),dmg=w.dmg+(overdrive>0?1:0),n=w.pellets||1,base=aim===-1?-Math.PI/2:aim===1?Math.PI/2:player.dir>0?0:Math.PI;
 const muzzle=gunMuzzleWorld(player.x,player.y,player.dir,aim),color={rail:'#a9c8ff',burst:'#d9a6ff',revolver:'#ffd28a',micro:'#93e0db'}[w.id]||colors.cream;
 for(let i=0;i<n;i++){const off=n>1?((i/(n-1))-.5)*2*w.spread:w.spread?(Math.random()-.5)*2*w.spread:0,a=base+off,bw=n>1?3:aim?3:7+(w.size||0),bh=n>1?3:aim?7+(w.size||0):3;
 bullets.push({x:muzzle.x-bw/2,y:muzzle.y-bh/2,w:bw,h:bh,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,life:w.life,pierce:!!w.pierce||overdrive>0,hitSet:new Set(),dmg,trail:overdrive>0||!!w.pierce,color});}
 sound(w.id==='rail'?300:w.id==='shotgun'?240:780,.04,'square',.018,180);burst(muzzle.x,muzzle.y,color,2);
}
fireBullet=fireBulletV080;chooseWeapon=equipWeapon;renderShop=renderShopV080;drawPlayer=drawPlayerV080;
const refreshSlotsBase=refreshLobby;refreshLobby=function(...args){const result=refreshSlotsBase(...args);document.getElementById('lobby-model').innerHTML=characterPreviewSVG(save.character,save.weapon);document.getElementById('equipment-loadout').innerHTML=equipmentCards();return result;};
const renderSlotsBase=renderUpgrade;renderUpgrade=function(...args){const result=renderSlotsBase(...args);document.getElementById('upgrade-model').innerHTML=characterPreviewSVG(save.character,save.weapon);document.getElementById('equipment-loadout').innerHTML=equipmentCards();return result;};

/* v0.9.0 content and local pixel models. Requires the complete v0.8 art before
 * this file. Mechanics are contracts for the rogue engine, not implemented here. */
const ROGUE_CONTENT_INFO={
 version:'0.9.0',
 patterns:['straight','spread','burst','homing','explosive','beam','ricochet','orbit','mine','boomerang','chain','wave','flame','ice','poison','split','drill','charge','pulse','cluster','needle','leech','vortex'],
 effects:['plain','reflect','heal','energy','frost','burn','poison','shock','dash','pull','blast','guard','execute','chain','leech','split','quake','mark','haste','coin','bleed','range','stun'],
 contract:{pattern:'Projectile behavior selector; pellets/spread/rate/speed/life retain v080 meanings. burst is rounds per trigger.',effect:'Apply once per target per swing. Default knife plain, baton stun, saber range.',passive:'Display string; numeric data is passiveStats and mirrored top-level fields. speedBonus is additive fraction, crit probability, regen armor per second.',skills:'Nine new K skills: dash/turret/meteor/freeze/repair/blade/gravity/decoy/nova; energyCost is required energy.',items:'IDs repair_all/turret_kit/slow_clock/amp/loot_crate/cleanse/reroll/phoenix require engine dispatch.',art:'Original 10 weapons / 3 armors delegate to retained art functions. New models share Canvas and SVG geometry. Muzzle is the actual barrel end.'},
 mechanicsImplemented:false
};
// [id, name, pattern, damage, interval, speed, pellets, spread, life, description]
const ROGUE_PRIMARY_ROWS=[
 ['seeker','蜂群追猎','homing',1.3,.38,230,2,.11,2,'双发导弹缓慢追踪附近敌人。'],
 ['grenadier','榴弹投射器','explosive',3,.8,210,1,0,1.8,'低速榴弹命中引爆，覆盖小范围。'],
 ['lance','棱镜光矛','beam',2.4,.44,760,1,0,.65,'快速直线光束贯穿成排目标。'],
 ['bankshot','回弹卡宾','ricochet',1.2,.23,390,1,.02,2,'弹丸撞击地形后弹跳，适合狭长通道。'],
 ['satellite','轨道卫星枪','orbit',1,.6,180,3,.3,2.5,'释放环绕弹群，在近身范围保护使用者。'],
 ['minelayer','锚雷发射器','mine',4,.95,150,1,0,3,'投射缓行地雷，接近敌人时引爆。'],
 ['returner','回旋锯发射器','boomerang',2,.65,310,1,0,1.6,'锯刃飞出后折返，可伤害沿途敌人。'],
 ['arc_caster','电弧投射器','chain',1.6,.48,420,1,0,1.1,'命中后电弧传导至附近目标。'],
 ['tide','谐波长枪','wave',1.1,.2,330,1,0,1.6,'弹丸沿波浪路径前进，扫过不同高度。'],
 ['incinerator','熔火喷射器','flame',.65,.09,200,1,.14,.38,'持续喷射短程火焰并施加灼烧。'],
 ['glacier','冰棱步枪','ice',1.6,.32,340,1,.01,1.5,'冰棱命中减速，利于拉开距离。'],
 ['venom','毒雾发射器','poison',1,.36,260,2,.09,1.4,'毒弹命中造成持续伤害。'],
 ['fork','分岔机枪','split',1,.28,350,1,0,1.4,'主弹飞行后分裂为散射子弹。'],
 ['auger','钻头重炮','drill',3.3,.78,290,1,0,1.8,'缓慢的大型钻头贯穿多名敌人。'],
 ['capacitor','电容蓄能炮','charge',5,.98,500,1,0,1.1,'低射速释放高伤害蓄能弹。'],
 ['sonar','共振脉冲枪','pulse',1.6,.5,260,3,.16,.95,'扇形脉冲覆盖近中距离。'],
 ['cluster_rig','集束蜂巢炮','cluster',2.2,.9,240,1,.03,1.3,'弹体到期或命中后释放子弹群。'],
 ['stitcher','穿针连射器','needle',.85,.1,590,1,.025,1.2,'细针高速连发，单发伤害较低。'],
 ['bloodline','汲能步枪','leech',1.5,.38,360,1,0,1.3,'命中回复少量装甲，输出节奏较慢。'],
 ['singularity','奇点投射器','vortex',2,.85,190,1,0,2,'投射引力核心，牵引周围敌人。']
];
const ROGUE_SECONDARY_ROWS=[
 ['backup_scatter','口袋霰弹','spread',.8,.55,280,4,.21,.55,'近程四发扇形弹，射程有限。'],
 ['triad','三响手枪','burst',.9,.62,390,1,.025,1.1,'每次扳机发射三连弹。'],
 ['wisp','萤火信标','homing',1,.48,210,1,0,2.4,'单发低速弹寻找附近目标。'],
 ['flaregun','爆燃信号枪','explosive',2.3,.95,240,1,0,1.6,'信号弹命中后小范围爆炸。'],
 ['lightpen','光笔手枪','beam',1.8,.52,800,1,0,.5,'细长穿透光束，单发间隔较长。'],
 ['skipjack','跳弹手枪','ricochet',1,.3,400,1,.02,2,'紧凑回弹手枪，地形反弹延长弹道。'],
 ['halo','光环短枪','orbit',.8,.75,170,2,.4,2,'发射两枚环绕弹用于近身防御。'],
 ['seedgun','种雷短枪','mine',2.8,1.1,130,1,0,3.5,'部署单枚近接地雷，射速较慢。'],
 ['discgun','飞盘手枪','boomerang',1.5,.68,300,1,0,1.4,'小型圆刃折返，适合移动交战。'],
 ['sparkgun','电火花手枪','chain',1.2,.55,390,1,0,1.2,'电火花命中后跳向附近敌人。'],
 ['ripplegun','涟漪短枪','wave',.9,.27,300,1,0,1.4,'单发波浪弹道，用于补充火力。'],
 ['torchgun','焊炬手枪','flame',.55,.12,170,1,.12,.3,'极短程喷焰，持续灼烧敌人。'],
 ['coldshot','冷凝手枪','ice',1.2,.42,320,1,0,1.3,'冷凝弹减速目标，控制优先。'],
 ['dartgun','毒镖手枪','poison',.8,.46,340,1,0,1.6,'细小毒镖施加持续伤害。'],
 ['twingun','双生短枪','split',.9,.44,350,1,0,1.3,'单弹分裂，补足小范围覆盖。'],
 ['borer','破甲短枪','drill',2.4,.92,330,1,0,1.2,'重型穿甲钻弹，恢复较慢。'],
 ['flashcap','闪电电容枪','charge',3.8,1.15,520,1,0,.9,'慢速扳机节奏换取重型能量弹。'],
 ['clapgun','击掌脉冲枪','pulse',.9,.6,250,2,.22,.8,'双脉冲扩散，用于近距离退敌。'],
 ['pocket_cluster','袖珍集束枪','cluster',1.5,1.05,260,1,0,1.1,'袖珍弹体释放小型散射弹群。'],
 ['suture','缝合针枪','needle',.65,.13,560,1,.015,1.1,'细针快速连射，伤害较低。'],
 ['siphon','虹吸手枪','leech',1.1,.55,340,1,0,1.2,'命中获得少量维修，射速偏低。']
];
for(const [slot,rows] of [['primary',ROGUE_PRIMARY_ROWS],['secondary',ROGUE_SECONDARY_ROWS]])rows.forEach((row,i)=>{
 const [id,name,pattern,dmg,rate,speed,pellets,spread,life,desc]=row;
 WEAPONS.push({id,name,slot,pattern,behavior:pattern,tag:pattern,icon:slot==='primary'?'▰':'⌐',desc,price:170+i*22+(slot==='primary'?90:0),dmg,rate,speed,pellets,spread,life,pierce:['beam','drill','needle'].includes(pattern),...(pattern==='burst'?{burst:3}:{}),artIndex:i,artFamily:pattern});
});
for(const [id,perk,desc] of [
 ['wisp','weak_seek','优先追踪范围内剩余生命最低的敌人，适合补刀。'],
 ['skipjack','bank_seek','首次撞击地形反弹后，转向附近最近敌人，此后直飞。'],
 ['halo','orbit_release','两枚弹环绕半秒后沿切线甩出，适合近身后撤。'],
 ['discgun','return_hit','圆刃折返时恢复命中资格，同一目标去回最多各命中一次。']
])Object.assign(WEAPONS.find(w=>w.id===id),{perk,desc});
const ROGUE_MELEE_ROWS=[
 ['mirrorblade','反射短剑','reflect',3,.65,35,'命中挥击区域内的敌弹可反射。'],
 ['medicblade','维修手术刃','heal',2.4,.72,30,'命中恢复少量装甲。'],
 ['dynamo','发电战锤','energy',3,.86,36,'命中获得额外技能能量。'],
 ['frostaxe','霜冻战斧','frost',4,.9,40,'命中施加短时冰冻减速。'],
 ['emberblade','余烬弯刀','burn',3.5,.7,41,'命中施加持续灼烧。'],
 ['toxic_sickle','毒液镰刀','poison',2.8,.62,37,'命中施加持续中毒。'],
 ['tesla_fork','电磁叉','shock',3,.78,42,'命中施加电击控制。'],
 ['rushblade','突进刺剑','dash',3.2,.82,45,'挥击触发短距离向前冲刺。'],
 ['hookblade','引力钩刃','pull',2.7,.85,43,'命中将目标向使用者牵引。'],
 ['blast_hammer','爆破重锤','blast',5,1.2,38,'命中触发小范围爆破。'],
 ['aegis_blade','盾卫斩刃','guard',2.8,.9,34,'挥击提供短时防御护盾。'],
 ['executioner','处决巨刃','execute',5.2,1.25,48,'对低生命目标造成额外伤害。'],
 ['arc_whip','电弧鞭刃','chain',2.5,.8,51,'命中电弧连锁附近敌人。'],
 ['bloodfang','血牙匕首','leech',2.4,.5,29,'命中以小额汲取修复装甲。'],
 ['twinblade','分裂双刃','split',2.8,.72,38,'挥击释放短程分裂刃波。'],
 ['earthbreaker','裂地巨锤','quake',5.5,1.3,42,'击中产生地震范围伤害。'],
 ['target_spear','标记长矛','mark',3,.86,54,'命中标记目标，提高后续伤害。'],
 ['quickblade','疾风短刃','haste',2,.36,30,'命中获得短时移动加速。'],
 ['gilded_axe','镀金战斧','coin',3.7,.94,41,'命中额外获得1金币，同一敌人每2秒最多一次。'],
 ['serrated','锯齿大刀','bleed',3.8,.95,45,'命中施加持续流血。'],
 ['long_glaive','延伸长戟','range',4.3,1.08,60,'最长物理挥击距离，恢复较慢。']
];
ROGUE_MELEE_ROWS.forEach(([id,name,effect,dmg,rate,reach,desc],i)=>WEAPONS.push({id,name,slot:'melee',effect,behavior:effect,icon:'╱',tag:effect,desc,price:180+i*20,dmg,rate,reach,speed:1,artIndex:i,artFamily:effect}));
// Old entries keep IDs, prices and stats; annotate behavior without replacing them.
for(const w of WEAPONS){if(w.slot==='melee'&&!w.effect)w.effect=w.id==='baton'?'stun':w.id==='saber'?'range':'plain';if(w.slot!=='melee'&&!w.pattern)w.pattern=w.id==='shotgun'?'spread':w.id==='burst'?'burst':w.id==='rail'?'drill':'straight';if(!w.behavior)w.behavior=w.effect||w.pattern;}
for(const [id,perk,desc] of [
 ['rifle','fifth_pierce','均衡步枪，每第 5 发弹丸获得穿透。'],
 ['pistol','energy_hit','稳定单发手枪，每次命中恢复 1 点技能能量。'],
 ['revolver','armor_break','慢速高伤左轮，命中击退并标记破甲，后续命中伤害提高。'],
 ['micro','heat_ramp','近距快速连射，连续射击逐渐升温并扩大散布；停火后热量回落。']
]){const w=WEAPONS.find(v=>v.id===id);if(w){w.perk=perk;w.behavior=perk;w.desc=desc;}}
const ROGUE_ARMOR_ROWS=[
 ['runner','游隼装甲','dash','K：向面朝方向快速突进。','移动速度 +14%。',{speedBonus:.14},'#89f4df','#5eaeab','#295e6b','#c4fff2'],
 ['engineer','工程装甲','turret','K：部署临时自动炮台。','最大装甲 +1，暴击 +3%。',{bonusHp:1,crit:.03},'#ffd56f','#b48d4f','#705038','#ffe9ac'],
 ['comet','流星装甲','meteor','K：召唤流星轰击附近敌群。','暴击率 +12%。',{crit:.12},'#ff9c7c','#bd6b60','#6d3c4e','#ffd0a9'],
 ['cryonaut','极地装甲','freeze','K：冰冻附近敌人并清理近身弹幕。','最大装甲 +1。',{bonusHp:1},'#91ecff','#729ac6','#3c587d','#d5f5ff'],
 ['medic','救援装甲','repair','K：修复装甲并获得短时护盾。','每秒缓慢修复 0.035 格装甲。',{regen:.035},'#a1ffc8','#89b8a7','#477b76','#e6fff1'],
 ['duelist','剑舞装甲','blade','K：释放环绕刃阵攻击近身敌人。','移动速度 +6%，暴击 +6%。',{speedBonus:.06,crit:.06},'#fface4','#ac78b1','#69476f','#ffe0f4'],
 ['anchor','锚定装甲','gravity','K：制造引力场聚集附近敌人。','最大装甲 +2，移动速度 -5%。',{bonusHp:2,speedBonus:-.05},'#c5acff','#817caf','#49476d','#e8dcff'],
 ['phantom','幻影装甲','decoy','K：投放吸引敌人攻击的诱饵。','移动速度 +10%，暴击 +4%。',{speedBonus:.1,crit:.04},'#9ff0fa','#688c9d','#395c77','#d8faff'],
 ['reactor','新星装甲','nova','K：释放大范围新星爆炸。','最大装甲 +1，暴击 +5%。',{bonusHp:1,crit:.05},'#fff08b','#b5a85e','#68653c','#fffbd6']
];
ROGUE_ARMOR_ROWS.forEach(([id,name,skill,active,passive,stats,accent,armor,shade,light],i)=>CHARACTERS.push({id,name,skill,icon:'⬢',tag:skill,desc:active+'被动：'+passive,passive,passiveStats:stats,...stats,price:420+i*55,energyCost:100,accent,armor,shade,light,artIndex:i}));
ITEMS.push(
 {id:'repair_all',name:'完整维修箱',short:'全修',icon:'✚',price:95,desc:'立即恢复全部装甲。'},
 {id:'turret_kit',name:'便携炮台',short:'炮',icon:'⌂',price:70,desc:'在当前位置部署临时自动炮台。'},
 {id:'slow_clock',name:'缓时钟',short:'缓',icon:'◷',price:65,desc:'短时间降低敌人与敌方弹丸速度。'},
 {id:'amp',name:'火力增幅器',short:'增',icon:'▲',price:60,desc:'短时间提高武器伤害。'},
 {id:'loot_crate',name:'补给箱',short:'补',icon:'▣',price:55,desc:'打开获得一组随机金币与消耗品。'},
 {id:'cleanse',name:'净化装置',short:'净',icon:'◇',price:40,desc:'清除周围220范围内的敌弹，并获得2秒无敌。'},
 {id:'reroll',name:'重掷芯片',short:'重掷',icon:'⟳',price:50,desc:'重掷当前可选择的肉鸽强化。'},
 {id:'phoenix',name:'不死鸟核心',short:'复',icon:'✦',price:180,desc:'本局获得一次濒死复苏机会。'}
);

const rogueWeaponArtBaseV090=weaponGeometryV080,rogueCharacterArtBaseV090=characterGeometryV080,rogueMuzzleBaseV090=weaponMuzzle;
const rogueWeaponGeometryCacheV090=new Map(),rogueMuzzlesV090=new Map();
weaponGeometryV080=function(id){
 const w=WEAPONS.find(v=>v.id===id);if(!w||w.artIndex===undefined)return rogueWeaponArtBaseV090(id);
 if(rogueWeaponGeometryCacheV090.has(id))return rogueWeaponGeometryCacheV090.get(id);
 const a=[],p=EQUIPMENT_ART_V080,i=w.artIndex;const accent=['#7be4df','#efc079','#c6a0ed','#a5cfec','#f79a80'][i%5];
 const r=(x,y,b,h,c)=>a.push([x,y,b,h,p[c]||c]);
 if(w.slot==='melee'){
  const l=24+(i%7)*2;r(-9,-2,12,5,'ink');r(-8,-1,8,2,'wood');r(2,-5,3,10,'ink');r(3,-4,1,8,'gold');
  // Distinct structural families: axe, hammer, spear, fork, hook, whip, paired blade.
  if(['dynamo','blast_hammer','earthbreaker'].includes(id)){r(5,-2,l-5,4,'ink');r(6,-1,l-7,2,'steel');r(l-5,-7-(i%3),10,14+(i%3),'ink');r(l-4,-6-(i%3),8,11+(i%3),'steel');r(l-3,-5,6,2,accent);}
  else if(['frostaxe','gilded_axe'].includes(id)){r(4,-2,l-3,4,'ink');r(5,-1,l-5,2,'wood');r(l-8,-8,11,15,'ink');r(l-7,-7,9,12,'steel');r(l+2,-6,3,9,'edge');r(l-5,-5,4,3,accent);}
  else if(['target_spear','long_glaive','rushblade'].includes(id)){r(4,-2,l-3,4,'ink');r(5,-1,l-5,2,'steel');r(l,-4,8,8,'ink');r(l+1,-3,6,6,'steel');r(l+7,-1,3,2,'edge');if(id==='long_glaive'){r(l-5,-7,9,3,'ink');r(l-4,-6,7,1,'edge');}if(id==='target_spear'){r(l-7,2,3,6,'ink');r(l-6,3,1,4,accent);}}
  else if(id==='tesla_fork'){r(4,-2,l-4,4,'ink');r(l-2,-7,3,14,'steel');r(l,-7,8,3,'ink');r(l,4,8,3,'ink');r(l+1,-6,6,1,accent);r(l+1,5,6,1,accent);}
  else if(['toxic_sickle','hookblade'].includes(id)){r(4,-2,l-5,4,'ink');r(l-5,-7,10,8,'ink');r(l-4,-6,8,5,'steel');r(l+2,-1,3,8,'ink');r(l+2,0,2,6,'edge');r(l-2,-5,4,2,accent);}
  else if(id==='arc_whip'){for(let n=0;n<7;n++){r(4+n*4,-3+(n%3)*2,5,4,'ink');r(5+n*4,-2+(n%3)*2,3,2,accent);}}
  else if(id==='twinblade'){r(4,-5,l,4,'ink');r(5,-4,l-2,2,'edge');r(4,2,l-3,4,'ink');r(5,3,l-5,2,accent);}
  else {const thick=3+i%4;r(4,-thick,l,thick*2,'ink');r(5,1-thick,l-2,thick*2-2,'steel');r(6,1-thick,l-3,1,'edge');r(8,-1,6+i%3,2,accent);r(l+3,-1,3,2,'edge');if(id==='serrated')for(let n=0;n<5;n++)r(7+n*4,thick,2,2,'ink');if(id==='executioner'){r(l-2,-thick-3,6,3,'ink');r(l-1,-thick-2,4,2,'edge');}if(id==='mirrorblade'){r(9,-4,3,8,accent);}if(id==='aegis_blade'){r(1,-9,7,18,'ink');r(2,-8,5,16,'steel');}}
 }else{
  const primary=w.slot==='primary',l=(primary?27:19)+(i%5)*2,pattern=w.pattern;
  // Long arms have stocks; sidearms use a full grip and an exposed receiver.
  r(-5,-6,primary?21:15,8,'ink');r(-4,-5,primary?19:13,3,'steel');r(-2,1,5,7+i%3,'ink');r(-1,2,3,4+i%3,'wood');
  if(primary){r(-14,-4,9,7,'ink');r(-13,-3,7,2,'shade');if(i%2)r(-15,1,3,4,'ink');}
  else if(i%3===0){r(-8,-4,3,7,'ink');r(-7,-3,1,5,'edge');}
  r(primary?15:9,-4,l-(primary?15:9),4,'ink');r(primary?16:10,-3,l-(primary?16:10),1,'edge');
  r(5+i%4,2,4+i%3,4+i%5,'ink');r(6+i%4,3,2+i%3,2+i%5,accent);
  if(pattern==='homing'||pattern==='cluster'){r(0,-10,16,5,'ink');r(1,-9,14,3,'steel');for(let n=0;n<(pattern==='cluster'?4:2);n++)r(2+n*3,-8,2,2,accent);r(l-2,-6,5,7,'ink');}
  else if(pattern==='explosive'||pattern==='mine'){r(7,-8,10,12,'ink');r(8,-7,8,10,'wood');r(9,-5,6,2,accent);r(l-5,-7,7,10,'ink');r(l-4,-6,5,8,'steel');}
  else if(pattern==='beam'||pattern==='charge'){r(3,-10,10,5,'ink');r(4,-9,8,3,accent);r(12,-6,l-12,8,'ink');r(13,-5,l-14,2,accent);r(l-3,-8,5,12,'steel');r(l-2,-6,3,8,accent);}
  else if(pattern==='ricochet'||pattern==='boomerang'){r(7,-10,12,12,'ink');r(8,-9,10,10,'steel');r(10,-7,6,6,'ink');r(12,-5,2,2,accent);if(pattern==='boomerang'){r(l-3,-8,3,13,'ink');r(l,-8,4,3,'steel');r(l,2,4,3,'steel');}}
  else if(pattern==='orbit'||pattern==='vortex'){r(10,-10,4,4,'ink');r(8,-6,3,7,'ink');r(13,0,5,4,'ink');r(18,-7,3,7,'ink');r(13,-10,5,3,'ink');r(12,-6,6,5,accent);if(pattern==='vortex'){r(21,-10,2,4,'steel');r(21,1,2,5,'steel');}}
  else if(pattern==='chain'||pattern==='pulse'){for(let n=0;n<3;n++){r(12+n*4,-7,2,10,'ink');r(12+n*4,-6,1,8,accent);}r(l-1,-6,3,7,'steel');}
  else if(pattern==='wave'){r(4,-10,11,4,'ink');r(5,-9,9,2,accent);r(l-2,-8,2,4,'steel');r(l-2,0,2,5,'steel');}
  else if(pattern==='flame'||pattern==='poison'){r(-8,0,5,10,'ink');r(-7,1,3,7,accent);r(11,-7,8,10,'ink');r(12,-6,6,8,'wood');r(l-3,-6,5,8,'steel');}
  else if(pattern==='ice'){for(let n=0;n<3;n++){r(9+n*4,-9+n,3,5,'ink');r(10+n*4,-8+n,1,3,accent);}r(l-2,-6,4,8,'edge');}
  else if(pattern==='split'||pattern==='spread'){r(10,-7,l-8,3,'ink');r(10,1,l-8,3,'ink');r(11,-6,l-10,1,'edge');r(11,2,l-10,1,accent);}
  else if(pattern==='drill'){for(let n=0;n<4;n++){r(13+n*3,-7+n%2,2,9,'steel');r(13+n*3,-5,1,5,accent);}r(l,-3,4,2,'edge');}
  else if(pattern==='needle'){r(3,-9,7,3,'ink');r(4,-8,5,1,accent);r(l,-3,5,1,'edge');r(9,3,3,9,'steel');}
  else if(pattern==='leech'){r(4,-10,9,5,'ink');r(5,-9,7,3,accent);r(14,2,4,7,'ink');r(15,3,2,5,accent);}
  else if(pattern==='burst'){r(0,-10,10,3,'ink');for(let n=0;n<3;n++)r(1+n*3,-9,2,1,accent);r(l-2,-6,4,8,'steel');}
  const max=Math.max(...a.map(v=>v[0]+v[2]));
  const tips=a.filter(v=>v[0]+v[2]===max).sort((u,v)=>Math.abs(u[1]+u[3]/2+3)-Math.abs(v[1]+v[3]/2+3));
  rogueMuzzlesV090.set(id,{x:max,y:tips[0][1]+tips[0][3]/2});
 }
 rogueWeaponGeometryCacheV090.set(id,a);return a;
};
weaponMuzzle=function(id){const w=WEAPONS.find(v=>v.id===id);if(!w||w.artIndex===undefined)return rogueMuzzleBaseV090(id);weaponGeometryV080(id);return rogueMuzzlesV090.get(id)||{x:30,y:0};};
characterGeometryV080=function(id,step=0,air=false){
 const ch=CHARACTERS.find(v=>v.id===id);if(!ch||ch.artIndex===undefined)return rogueCharacterArtBaseV090(id,step,air);
 const i=ch.artIndex,a=[],p=EQUIPMENT_ART_V080;const r=(x,y,w,h,c)=>a.push([x,y,w,h,({ink:p.ink,metal:p.steel,edge:p.edge,...ch})[c]||c]);
 const left=air?-2:step===1?-2:0,right=air?-1:step===3?-2:0;
 for(const [lx,dy] of [[4,left],[17,right]]){r(lx,33+dy,7,9,'ink');r(lx+1,34+dy,5,5,'metal');r(lx-1,40+dy,10,4,'ink');r(lx,40+dy,8,2,'shade');}
 const hw=18+i%3*2,hx=4-i%3;r(hx,0,hw,17,'ink');r(hx+1,1,hw-2,3,'light');r(hx+1,4,hw-2,10,'armor');r(hx+5,6,hw-5,5,'ink');r(hx+6,7,hw-7,2,'accent');r(hx+4,14,hw-6,2,'metal');
 r(3,18,21,16,'ink');r(4,19,19,11,'armor');r(5,20,3,8,'shade');r(10,21,10,6,'metal');r(12,22,6,3,'accent');r(3,30,21,4,'metal');r(11,30,5,4,'ink');
 if(id==='runner'){r(-5,18,8,12,'ink');r(-4,19,6,8,'metal');r(-7,21,3,8,'accent');r(0,-4,7,5,'ink');r(1,-3,5,3,'accent');r(22,16,9,6,'ink');r(23,17,7,3,'light');}
 else if(id==='engineer'){r(-4,15,10,16,'ink');r(-3,16,8,12,'wood');r(-2,18,6,2,'accent');r(7,-6,15,6,'ink');r(8,-5,13,3,'light');r(18,-10,4,5,'ink');r(19,-9,2,3,'accent');r(20,17,10,9,'ink');r(21,18,8,6,'metal');}
 else if(id==='comet'){r(6,-8,7,8,'ink');r(7,-7,5,5,'accent');r(3,-5,3,5,'armor');r(13,-6,3,6,'armor');r(-5,20,7,13,'ink');r(-4,21,5,9,'accent');r(22,18,8,5,'ink');r(23,19,6,3,'light');}
 else if(id==='cryonaut'){r(-2,-4,8,8,'ink');r(-1,-3,6,6,'light');r(22,-4,6,8,'ink');r(23,-3,4,6,'accent');r(-5,18,10,11,'ink');r(-4,19,8,8,'light');r(22,18,9,11,'ink');r(23,19,7,8,'light');r(-4,30,6,7,'metal');}
 else if(id==='medic'){r(4,-4,20,4,'ink');r(5,-3,18,2,'light');r(11,-3,5,2,'accent');r(-6,19,9,15,'ink');r(-5,20,7,12,'light');r(-4,24,5,2,'accent');r(-2,22,1,6,'accent');r(22,18,7,7,'ink');r(23,19,5,4,'light');}
 else if(id==='duelist'){r(-4,14,8,9,'ink');r(-3,15,6,6,'armor');r(22,14,11,8,'ink');r(23,15,9,5,'light');r(5,-7,3,7,'ink');r(6,-6,1,4,'accent');r(18,-7,3,7,'ink');r(19,-6,1,4,'accent');r(-4,24,6,13,'ink');r(-3,25,4,10,'shade');}
 else if(id==='anchor'){r(-6,17,12,14,'ink');r(-5,18,10,10,'metal');r(21,17,12,14,'ink');r(22,18,10,10,'metal');r(8,-5,10,5,'ink');r(9,-4,8,3,'accent');r(-5,28,7,10,'ink');r(-4,29,5,7,'armor');r(6,26,16,3,'shade');}
 else if(id==='phantom'){r(-5,-8,4,17,'ink');r(-4,-7,2,14,'accent');r(24,-5,3,12,'ink');r(25,-4,1,9,'accent');r(-6,18,10,7,'ink');r(-5,19,8,4,'shade');r(22,18,10,5,'ink');r(23,19,8,2,'light');r(-6,24,6,14,'ink');r(-5,25,4,11,'armor');}
 else if(id==='reactor'){r(9,-9,9,8,'ink');r(10,-8,7,6,'accent');r(-5,16,11,10,'ink');r(-4,17,9,7,'light');r(22,16,11,10,'ink');r(23,17,9,7,'light');r(-6,26,8,12,'ink');r(-5,27,6,9,'metal');r(11,19,8,10,'ink');r(12,20,6,8,'accent');}
 return a;
};
weaponPreviewSVG=function(id){
 const parts=weaponGeometryV080(id),margin=3;
 const minX=Math.min(...parts.map(r=>r[0]))-margin,minY=Math.min(...parts.map(r=>r[1]))-margin;
 const maxX=Math.max(...parts.map(r=>r[0]+r[2]))+margin,maxY=Math.max(...parts.map(r=>r[1]+r[3]))+margin;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${minX} ${minY} ${maxX-minX} ${maxY-minY}" shape-rendering="crispEdges" aria-hidden="true">${geometrySVGContentV080(parts)}</svg>`;
};

/* v0.9 seeded encounter / stage / boss director. Inject after v0.8 definitions. */
const DIRECTOR_INFO = [];
let rogueDirector = null;
function directorHash(value) {
 let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;
}
function directorRandom(seed) {
 let a=seed>>>0;return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
function directorClamp(n,a,b){return Math.max(a,Math.min(b,n));}
// Each motif specifies floor width, floor height, gap, and upper-route pattern.
// Gaps stay <=56px; floor rises <=30px; upper routes climb in <=38px steps.
const DIRECTOR_STAGE_SPECS = [
 ['装配回廊','factory','guard',[[360,230,44,0],[240,215,48,1],[480,230,40,2],[290,240,50,0],[400,215,44,1]],3],
 ['赤炉阶梯','lava','furnace',[[250,240,44,1],[300,220,48,1],[350,200,50,2],[260,220,42,0],[420,240,44,2]],4],
 ['风切双桥','sky','eye',[[480,230,52,2],[220,215,50,0],[260,230,48,1],[500,210,52,2]],4],
 ['重锤铸造厂','factory','guard',[[560,240,38,0],[240,220,50,1],[270,200,48,2],[260,220,44,1],[420,240,40,0]],4],
 ['熔井蛇行道','lava','furnace',[[220,230,52,1],[260,245,44,0],[320,225,48,2],[240,205,52,1],[360,225,46,2],[300,245,42,0]],4],
 ['浮空阶岛','sky','eye',[[240,240,54,1],[220,220,50,1],[260,200,54,2],[240,220,50,1],[300,240,54,0]],5],
 ['机库纵深','factory','guard',[[650,230,40,2],[240,215,50,1],[230,235,48,0],[520,215,44,2]],4],
 ['地心断层','lava','furnace',[[330,245,52,2],[250,220,50,1],[280,200,48,2],[400,225,52,0],[290,245,44,1]],5],
 ['云顶王座','sky','eye',[[220,240,54,1],[260,215,52,2],[340,195,50,2],[240,220,54,1],[460,240,50,0]],5]
];
for(let s=0;s<DIRECTOR_STAGE_SPECS.length;s++){
 const [name,themeName,bossType,motif,repeats]=DIRECTOR_STAGE_SPECS[s],number=s+4;
 const floors=[[0,230,410]],plats=[[160,190,90],[300,152,90]],moving=[],checks=[],hearts=[],hazards=[];
 let x=454,serial=0;
 for(let r=0;r<repeats;r++)for(let m=0;m<motif.length;m++){
  const [width,y,gap,route]=motif[m];floors.push([x,y,width]);
  // Broad safe lower route, varied optional terraces and hanging catwalks.
  if(route===0){plats.push([x+50,y-40,100]);if(width>350)plats.push([x+width-150,y-40,100]);}
  if(route===1){plats.push([x+30,y-40,90],[x+135,y-76,90]);if(width>300)plats.push([x+width-110,y-40,90]);}
  if(route===2){plats.push([x+28,y-40,100],[x+140,y-78,110]);if(width>330)plats.push([x+270,y-110,110]);}
  if(serial%5===2&&width>=280)moving.push({x:x+width-90,y:y-72,w:80,h:12,axis:'y',range:16,speed:.65+(s%3)*.1});
  if(serial%5===0&&y>=215){checks.push(x+22);hearts.push(x+90);}
  // Fixed lasers lie on wide ground, with bypass terrace and room to wait.
  if(serial%6===4&&width>=300)hazards.push(['laser',x+width-80,(serial*.23)%1,1.9-(number-4)*.035]);
  x+=width+gap;serial++;
 }
 // The arena is uninterrupted ground and level with its entrance.
 const arenaY=230,arenaStart=x;
 floors.push([arenaStart,arenaY,800]);plats.push([arenaStart+90,arenaY-42,110],[arenaStart+260,arenaY-80,110],[arenaStart+530,arenaY-42,110]);
 checks.push(arenaStart+25);hearts.push(arenaStart+75);
 const stage={code:String(number).padStart(2,'0'),name,theme:themeName,length:arenaStart+800,bossX:arenaStart+535,bossStart:arenaStart+80,exitX:arenaStart+725,par:150+s*14,bossType,bossHp:100+s*24,
  desc:['随机编队接管生产线，先观察增援标记。','纵向阶梯与熔炉伏击，善用上层绕行。','双桥交替与空中敌群，保持移动。','宽阔火力区与短阶梯交替，防范冲刺。','高低熔井反复切换，利用检查点补给。','短岛连续攀升，提前清理对岸。','长机库交火区接窄桥，警惕夹击。','深层阶梯与密集增援，分批推进。','王座守卫采用全部机动招式。'][s],
  floors,plats,movers:moving,enemies:[],checks,hearts,hazards};
 LEVELS.push(stage);
}
for(let i=0;i<LEVELS.length;i++){
 const n=i+1,hard=n>=4;
 DIRECTOR_INFO.push({level:n,name:LEVELS[i].name,layout:hard?'motif-'+(n-4):'original-'+n,
  hpMultiplier:hard?1.25+(n-4)*.12:1+(n-1)*.035,speedMultiplier:hard?1.16+(n-4)*.035:1,
  fireMultiplier:hard?1.2+(n-4)*.065:1,localCap:hard?Math.min(23,16+n-4):12,
  waveSize:hard?4+Math.floor((n-4)/2):2,bossHp:LEVELS[i].bossHp,bossPatterns:hard?['aimed-fan','warn-dash','leap','summon','ground-wave']:['legacy','aimed-fan'],
  floorCount:LEVELS[i].floors.length,platformCount:LEVELS[i].plats.length});
 LEVELS[i].totalEnemies=LEVELS[i].enemies.length+1;
}
const directorOriginalSpawn=spawnEnemy;
spawnEnemy=function(type,x,y,range=60){
 directorOriginalSpawn(type,x,y,range);const e=enemies[enemies.length-1];
 if(!rogueDirector)return e;
 const cfg=rogueDirector.config;e.hp=e.maxHp=Math.max(1,Math.round(e.maxHp*cfg.hpMultiplier));
 e.cool=1.25+rogueDirector.random()*.9;e.directorSpeed=cfg.speedMultiplier;e.directorFire=cfg.fireMultiplier;
 return e;
};
function directorSurfaceFor(x,w=22){return platformList.filter(p=>!p.move&&x>=p.x+6&&x+w<=p.x+p.w-6).sort((a,b)=>b.y-a.y)[0];}
function directorMakeSpawn(surface,rng,type,xOverride){
 const dimensions={walker:[18,20],elite:[20,22],charger:[18,18],turret:[20,16],drone:[20,14],bomber:[18,16]},[w,h]=dimensions[type];
 const x=xOverride===undefined?surface.x+18+rng()*Math.max(1,surface.w-w-36):directorClamp(xOverride,surface.x+12,surface.x+surface.w-w-12);
 const flying=type==='drone'||type==='bomber';
 const y=surface.y-h-(flying?48+rng()*30:0),span=flying?Math.min(62,(surface.w-w)/2-12):Math.min(52,(surface.w-w)/2-12);
 return {type,x,y,w,h,range:Math.max(0,Math.min(span,x-surface.x-10,surface.x+surface.w-x-w-10)),support:surface};
}
function directorSpawn(plan){
 const e=spawnEnemy(plan.type,plan.x,plan.y,plan.range);e.directorSupport=plan.support;
 if(plan.type==='bomber')e.cool=7+rogueDirector.random()*3;
 return e;
}
const directorOriginalReset=reset;
reset=function(levelNumber=selectedLevel,seedOverride){
 const explicit=seedOverride!==undefined?seedOverride:(window.testRunSeed!==undefined?window.testRunSeed:window.rogueRunSeed);
 const seed=explicit!==undefined?((typeof explicit==='number'||/^\d+$/.test(String(explicit)))?Number(explicit)>>>0:directorHash(explicit)):directorHash(Date.now()+'-'+Math.random());
 rogueDirector=null;directorOriginalReset(levelNumber);
 const cfg=DIRECTOR_INFO[levelIndex],rng=directorRandom(directorHash(seed+':'+levelIndex));
 rogueDirector={seed,random:rng,config:cfg,waves:[],warnings:[],spawned:0,bossAction:null,bossAim:null,bossSpecialCooldown:2.8,bossStage:1,bossMoves:0};
 // Replace fixed roster; stage geometry / pickups remain authored.
 enemies=[];entityId=0;
 const hard=levelIndex>=3,types=typeof ecologyPoolForFloor==='function'?ecologyPoolForFloor(levelIndex+1):hard?['walker','elite','charger','drone','turret','bomber']:['walker','walker','drone','charger','turret'];
 const grounds=platformList.filter(p=>p.isFloor&&p.x+p.w>430&&p.x<level.bossStart-90);
 for(let j=0;j<grounds.length;j++){
  const p=grounds[j],density=hard?170-Math.min(46,(levelIndex-3)*6):260;
  const count=Math.max(1,Math.floor(p.w/density))+(hard&&rng()<.55?1:0);
  for(let k=0;k<count;k++){
   const type=types[Math.floor(rng()*types.length)],plan=directorMakeSpawn(p,rng,type,p.x+(k+1)*p.w/(count+1)+(rng()-.5)*32);
   if(plan.x<300||plan.x>level.bossStart-70)continue;directorSpawn(plan);rogueDirector.spawned++;
  }
  if(j%3===1){
   const plans=[];
   for(let k=0;k<cfg.waveSize;k++){
    const dest=grounds[Math.min(grounds.length-1,j+(k%2))];
    plans.push(directorMakeSpawn(dest,rng,types[Math.floor(rng()*types.length)]));
   }
   rogueDirector.waves.push({trigger:p.x-280,plans,armed:false,done:false});
  }
 }
 // Upper-route sentries have their feet on a real static platform.
 if(hard){const uppers=platformList.filter(p=>!p.isFloor&&!p.move&&p.x>600&&p.x<level.bossStart-100);
  for(let j=0;j<uppers.length;j+=4){directorSpawn(directorMakeSpawn(uppers[j],rng,rng()<.55?'turret':'walker'));rogueDirector.spawned++;}}
 level.totalEnemies=enemies.length+rogueDirector.waves.reduce((sum,w)=>sum+w.plans.length,0)+1;
 const ground=directorSurfaceFor(boss.x,boss.w);boss.y=(ground?ground.y:230)-boss.h;
 boss.dir=-1;boss.directorHomeY=boss.y;
 notice=level.name+' · 随机编队种子 '+seed;noticeTime=4;
 window.lastDirectorSeed=seed;
 return seed;
};
function directorQueueWarning(plan,delay=1.25){
 rogueDirector.warnings.push({kind:'spawn',x:plan.x,y:plan.support.y,w:plan.w,time:delay,plan});
}
function directorLocalAlive(){return enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).length;}
function directorBossBounds(){
 const arenaFloor=platformList.find(p=>p.isFloor&&level.bossX>=p.x&&level.bossX+boss.w<=p.x+p.w);
 // Old arenas include stepping gaps. Keep dash within its supporting floor.
 return {min:Math.max(level.bossStart,arenaFloor?arenaFloor.x+10:level.bossStart),max:Math.min(level.length-boss.w-25,arenaFloor?arenaFloor.x+arenaFloor.w-boss.w-10:level.length-boss.w-25),y:(arenaFloor?arenaFloor.y:230)-boss.h};
}
function directorBeginBossAction(kind){
 const d=rogueDirector,bounds=directorBossBounds(),stage=d.bossStage;
 const target=directorClamp(player.x+(player.dir>0?-100:100),bounds.min,bounds.max);
 d.bossAction={kind,time:0,duration:kind==='dash'?.82:kind==='leap'?1.05:.72,startX:boss.x,startY:boss.y,targetX:target,targetY:bounds.y,stage};
 if(kind==='dash')d.bossAction.targetX=directorClamp(boss.x+Math.sign(player.x-boss.x||-1)*(185+stage*20),bounds.min,bounds.max);
 boss.timer=Math.max(boss.timer,1.8);boss.phase='idle';
}
function directorBossFan(count,speed,spread=.16){
 const target=rogueDirector.bossAim||{x:player.x+7,y:player.y+11};
 const x=boss.x+boss.w/2,y=boss.y+boss.h*.48,a=Math.atan2(target.y-y,target.x-x);
 for(let k=0;k<count;k++){const angle=a+(k-(count-1)/2)*spread;enemyShot(x,y,Math.cos(angle)*speed,Math.sin(angle)*speed);}
}
const directorOriginalBossFire=bossFire;
bossFire=function(){
 if(!rogueDirector){directorOriginalBossFire();return;}
 const target=rogueDirector.bossAim||{x:player.x+7,y:player.y+11};
 boss.aimX=target.x-7;boss.aimY=target.y-11;
 boss.dir=target.x<boss.x+boss.w/2?-1:1;
 if(levelIndex<3){directorOriginalBossFire();if(boss.cycle%3===0)directorBeginBossAction(boss.type==='eye'?'leap':'dash');rogueDirector.bossAim=null;return;}
 const d=rogueDirector,stage=d.bossStage,kind=['fan','dash','leap','summon','wave'][(boss.cycle-1)%5];
 // Original state machine already supplies a .75s warning; each special adds its own direction marker.
 if(kind==='fan'){
  directorBossFan(3+stage*2,110+levelIndex*4,.14);
  if(stage>=2){enemyShot(boss.x+boss.w/2,boss.y+6,-35,-120,85);enemyShot(boss.x+boss.w/2,boss.y+6,35,-120,85);}
 }else directorBeginBossAction(kind);
 boss.flash=.12;sound(120,.2,'sawtooth',.03,70);
};
function directorUpdate(dt){
 const d=rogueDirector;if(!d||state!=='playing')return;
 dt=Math.min(dt,.05);
 const nearby=enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).sort((a,b)=>Math.abs(a.x-player.x)-Math.abs(b.x-player.x));
 // Base AI honors stun before movement/fire, so distant overflow waits until a slot opens.
 for(let n=d.config.localCap;n<nearby.length;n++)nearby[n].stun=Math.max(nearby[n].stun||0,dt+.002);
 d.activeCount=Math.min(nearby.length,d.config.localCap);
 // Enforce support bounds before the base AI takes its small next step.
 for(const e of enemies){
  if(e.dead||Math.abs(e.x-player.x)>620)continue;
  if(e.stun>0||e.ecologyControlled)continue;
  if(e.directorSupport&&e.type!=='drone'&&e.type!=='bomber'){
   const p=e.directorSupport;e.x=directorClamp(e.x,p.x+6,p.x+p.w-e.w-6);e.y=p.y-e.h;
   e.min=Math.max(e.min,p.x+8);e.max=Math.min(e.max,p.x+p.w-e.w-8);
  }
  // Base AI still owns behaviors and collisions. Extra travel and clock progress apply real scaling.
  const baseSpeed=e.type==='charger'?(e.burst>0?150:20):e.type==='elite'?16:e.type==='walker'?28:e.type==='drone'?23:e.type==='bomber'?26:0;
  if(e.type!=='turret'&&e.wind<=0)e.x+=(e.type==='bomber'?Math.sign(player.x-e.x):e.dir)*baseSpeed*(e.directorSpeed-1)*dt;
  e.cool-=dt*((e.directorFire||1)-1);
 }
 for(const wave of d.waves){
  if(!wave.armed&&player.x>wave.trigger&&player.x<level.bossStart){
   wave.armed=true;wave.remaining=wave.plans.slice();notice='敌方增援接近 · 地面标记后到场';noticeTime=2;
  }
  if(wave.armed&&!wave.done&&directorLocalAlive()+d.warnings.length<d.config.localCap){
   const plan=wave.remaining[0];
   if(!plan){wave.done=true;continue;}
   // If passed, retire unspawned reinforcements rather than teleporting them beside the player.
   if(plan.x<player.x-430){wave.remaining.shift();level.totalEnemies=Math.max(kills+1,level.totalEnemies-1);continue;}
   if(Math.abs(plan.x-player.x)>115&&Math.abs(plan.x-player.x)<610){directorQueueWarning(plan);wave.remaining.shift();}
  }
 }
 for(const warning of d.warnings){
  warning.time-=dt;
  if(warning.time<=0){
   if(Math.abs(warning.plan.x-player.x)<95){warning.time=.4;continue;}
   if(directorLocalAlive()>=d.config.localCap){warning.time=.3;continue;}
   directorSpawn(warning.plan);d.spawned++;warning.done=true;
  }
 }
 d.warnings=d.warnings.filter(w=>!w.done);
 if(!boss||boss.dead){d.bossAction=null;d.bossAim=null;return;}
 if(!boss.active)return;
 d.bossStage=boss.hp/boss.max<.32?3:boss.hp/boss.max<.68?2:1;
 boss.dir=player.x+player.w/2<boss.x+boss.w/2?-1:1;
 // Follow during the early warning, then commit for the last .22s so crossing
 // the boss remains a dodge rather than causing a last-frame reversed shot.
 if(boss.phase==='warn'&&!d.bossAction){if(!d.bossAim||!d.bossAim.locked){d.bossAim={x:player.x+7,y:player.y+11,locked:boss.timer<=.22};}}
 else if(boss.phase==='idle'&&!d.bossAction)d.bossAim=null;
 const a=d.bossAction;
 if(!a){
  if(boss.phase==='idle'){
   const bounds=directorBossBounds(),distance=player.x-boss.x;
   // Constant slow pursuit remains readable; committed dash/leap provide fast repositioning.
   if(Math.abs(distance)>108)boss.x=directorClamp(boss.x+Math.sign(distance)*(levelIndex<3?8:10+d.bossStage*5)*dt,bounds.min,bounds.max);
  }
  return;
 }
 a.time+=dt;boss.timer=Math.max(boss.timer,.3);
 if(a.time<a.duration)return;
 const progress=(a.time-a.duration)/(a.kind==='dash'?.65:a.kind==='leap'?.95:.1);
 if(a.kind==='dash'||a.kind==='leap'){
  const t=directorClamp(progress,0,1);boss.x=a.startX+(a.targetX-a.startX)*t;
  boss.y=a.kind==='leap'?a.startY+(a.targetY-a.startY)*t-Math.sin(t*Math.PI)*90:a.startY;
  if(t<1)return;
  boss.y=a.targetY;d.bossMoves++;
  if(a.kind==='leap'){
   // Slow outward waves start at landing; warning circle covered the entire destination.
   for(const dir of [-1,1]){enemyShot(boss.x+boss.w/2,boss.y+boss.h-9,dir*(78+d.bossStage*8),0);}
  }
 }else if(a.kind==='summon'){
  const surfaces=platformList.filter(p=>p.isFloor&&p.x+p.w>level.bossStart&&p.w>110);
  for(let k=0;k<Math.min(2+a.stage,4);k++){
   if(directorLocalAlive()+d.warnings.length>=d.config.localCap)break;
   const p=surfaces[k%surfaces.length];if(!p)break;
   const plan=directorMakeSpawn(p,d.random,k%2?'drone':'charger');
   if(Math.abs(plan.x-player.x)>105){directorQueueWarning(plan,1.3);level.totalEnemies++;}
  }
 }else if(a.kind==='wave'){
  const bounds=directorBossBounds();
  for(const dir of [-1,1])for(let k=0;k<a.stage;k++){
   const shotX=boss.x+boss.w/2+dir*k*20;enemyShot(shotX,bounds.y+boss.h-10,dir*(86+k*16),0);
  }
  directorBossFan(3,105,.22);
 }
 d.bossAction=null;boss.phase='idle';boss.timer=.8;
}
function drawDirectorTelegraphs(){
 const d=rogueDirector;if(!d)return;
 ctx.save();ctx.globalAlpha=.65+Math.sin(tick*12)*.2;
 for(const w of d.warnings){if(Math.abs(w.x-cam)>W+80)continue;rect(w.x-12,w.y-3,w.w+24,3,'#ffc55a');text('增援',w.x+w.w/2,w.y-28,7,'#ffc55a','center');}
 if(d.bossAim&&boss.phase==='warn'&&!d.bossAction){const aim=d.bossAim;ctx.strokeStyle=aim.locked?'#ff8c76':'#ffd27b';ctx.lineWidth=1;ctx.beginPath();ctx.arc(aim.x,aim.y,aim.locked?10:14,0,Math.PI*2);ctx.stroke();text(aim.locked?'锁定':'追踪',aim.x,aim.y-18,6,aim.locked?'#ff8c76':'#ffd27b','center');}
 const a=d.bossAction;
 if(a&&boss&&!boss.dead&&a.time<a.duration){
  const t=1-a.time/a.duration;ctx.strokeStyle='#ffb563';ctx.lineWidth=2;ctx.setLineDash([5,4]);ctx.beginPath();
  if(a.kind==='dash'){ctx.moveTo(boss.x+boss.w/2,boss.y+boss.h-5);ctx.lineTo(a.targetX+boss.w/2,boss.y+boss.h-5);ctx.stroke();}
  else if(a.kind==='leap'){ctx.ellipse(a.targetX+boss.w/2,a.targetY+boss.h,40+14*t,9,0,0,Math.PI*2);ctx.stroke();}
  else{ctx.arc(boss.x+boss.w/2,boss.y+boss.h/2,35+20*t,0,Math.PI*2);ctx.stroke();}
  text({dash:'冲刺',leap:'跃击',summon:'召唤',wave:'地面波'}[a.kind]||'警戒',boss.x+boss.w/2,boss.y-15,8,'#ffc55a','center');
 }
 ctx.restore();
}
window.DIRECTOR_INFO=DIRECTOR_INFO;
window.directorSnapshot=()=>rogueDirector?{seed:rogueDirector.seed,level:levelIndex+1,config:rogueDirector.config,spawned:rogueDirector.spawned,active:rogueDirector.activeCount||0,waves:rogueDirector.waves.length,pendingWarnings:rogueDirector.warnings.length,bossStage:rogueDirector.bossStage,bossMoves:rogueDirector.bossMoves,roster:enemies.map(e=>({type:e.kind||e.type,family:e.type,coin:e.coin,x:e.x,y:e.y,hp:e.maxHp,min:e.min,max:e.max}))}:null;

/* Projectile integration remains owned by the original update loop. */
const ATTACK_INFO={
 perks:{fifth_pierce:'rifle fifth shot pierces',energy_hit:'pistol hit restores 1 energy',armor_break:'revolver knockback and 3s +25% subsequent-hit mark',heat_ramp:'micro heat raises spread and changes tracer color; heat cools with time'},
 patterns:{straight:'single ballistic',spread:'simultaneous fan',burst:'original w.burst trigger scheduler',homing:'turn toward nearest target',explosive:'impact/expiry radial damage',beam:'long piercing fast projectile',ricochet:'reflect from platform/boundary',orbit:'circle player',mine:'decelerate/arm/proximity explosion',boomerang:'return to player',chain:'impact chains to nearby targets',wave:'sinusoidal lateral velocity',flame:'short spray and burn DOT',ice:'temporary stun and movement suppression',poison:'long DOT',split:'timed three-way split',drill:'wide piercing shot',charge:'visible charging delay then accelerated projectile',pulse:'broad pulse plus knockback',cluster:'impact/expiry radial child projectiles',needle:'fast narrow piercing shot',leech:'hit heals armor',vortex:'nearby target pull'},
 effects:{plain:'base melee hit',reflect:'parry returns enemy shots',heal:'heal .28 armor',energy:'gain 9 energy',frost:'freeze 1.2s',burn:'burn DOT',poison:'poison DOT',shock:'stun and electric splash',dash:'forward movement and brief invulnerability',pull:'pull target toward player',blast:'radial impact damage',guard:'temporary shield',execute:'bonus damage below 35% HP',chain:'jump damage to two targets',leech:'heal .15 and drain .7',split:'two blade waves',quake:'wide splash and stun',mark:'target takes extra hit damage',haste:'temporary movement buff',coin:'bonus coin once per victim per cooldown',bleed:'stacking bleed DOT',range:'catalog reach and tip blade wave',stun:'stun for weapon duration'},
 hooks:['rogueProjectileStep(dt) before original bullet integration','rogueOnProjectileHit(b,e) after base hit','rogueMeleeEffect(e,w) after base hit','rogueParry(segment,w) during swing','rogueCombatFXDraw() in world space'],limits:{fx:200,projectiles:700},mechanicsImplemented:true
};
let rogueAttackFX=[],rogueHasteRemaining=0,rogueAttackLastTick=-1,rogueRifleShots=0,rogueMicroHeat=0;
const roguePatternColors={homing:'#ffe18c',explosive:'#ffab78',beam:'#a8efff',ricochet:'#fff0b8',orbit:'#e1b2ff',mine:'#ffcb76',boomerang:'#c2f0e4',chain:'#aff7ff',wave:'#95e7ef',flame:'#ff8d5c',ice:'#9adfff',poison:'#a3e67c',split:'#d4b8ff',drill:'#c0d4ed',charge:'#fff4a6',pulse:'#b7f2dd',cluster:'#ffbd88',needle:'#e1f9ff',leech:'#ffadc5',vortex:'#bca2ff'};
function shotEffective(w){return w;}
function rogueAttackTargets(){const list=enemies.filter(e=>!e.dead);if(typeof boss!=='undefined'&&boss&&boss.active&&!boss.dead)list.push(boss);return list;}
function rogueAttackCenter(e){return{x:e.x+e.w/2,y:e.y+e.h/2};}
function rogueAttackFXAdd(x,y,color,r=8,life=.25,x2=null,y2=null){rogueAttackFX.push({x,y,color,r,life,maxLife:life,x2,y2});if(rogueAttackFX.length>200)rogueAttackFX.splice(0,rogueAttackFX.length-200);}
function rogueAttackDamage(e,amount){
 if(!e||e.dead||!Number.isFinite(amount)||amount<=0)return;
 e.hp-=e===boss?archetypeIncomingBossDamage(amount,{kind:'effect'}):amount;e.flash=.1;
 if(e.hp<=0){if(typeof boss!=='undefined'&&e===boss)finishBoss();else dieEnemy(e);}
}
function rogueAttackHeal(amount){if(!player||player.hp<=0)return;player.hp=Math.min(typeof maxArmor==='function'?maxArmor():8,player.hp+amount);}
function rogueAttackDOT(e,type,dps,duration,cap=4){if(!e||e.dead)return;e.rogueDots=e.rogueDots||{};const old=e.rogueDots[type];e.rogueDots[type]={cap:Math.max(cap,old?.cap||0),dps:type==='bleed'?Math.min(Math.max(cap,old?.cap||0),(old?.dps||0)+dps):Math.max(dps,old?.dps||0),life:Math.max(duration,old?.life||0)};}
function rogueAttackExplosion(x,y,radius,dmg,exclude=null,color='#ffc58a'){
 rogueAttackFXAdd(x,y,color,radius,.35);
 for(const e of rogueAttackTargets()){if(e===exclude)continue;const c=rogueAttackCenter(e);if(Math.hypot(c.x-x,c.y-y)<radius+Math.max(e.w,e.h)/3)rogueAttackDamage(e,dmg);}
}
function rogueAttackChain(e,dmg,count=3,radius=100){let current=e;const visited=new Set([e]);for(let n=0;n<count;n++){const a=rogueAttackCenter(current);let best=null,dist=radius;for(const t of rogueAttackTargets()){if(visited.has(t))continue;const c=rogueAttackCenter(t),d=Math.hypot(c.x-a.x,c.y-a.y);if(d<dist){dist=d;best=t;}}if(!best)break;const c=rogueAttackCenter(best);rogueAttackFXAdd(a.x,a.y,'#b5faff',4,.18,c.x,c.y);visited.add(best);rogueAttackDamage(best,dmg);current=best;}}
function rogueAttackSpawn(x,y,angle,speed,dmg,life,pattern='straight',extra={}){
 if(bullets.length>=700)return null;
 const size=pattern==='needle'?2:pattern==='drill'?7:4;
 const b={x:x-size/2,y:y-size/2,w:size,h:size,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,dmg,pierce:['beam','drill','needle','orbit','vortex'].includes(pattern),hitSet:new Set(),color:roguePatternColors[pattern]||'#fff1bf',roguePattern:pattern,rogueAge:0,rogueBaseAngle:angle,rogueSpeed:speed,trail:['beam','drill','charge','needle'].includes(pattern),...extra};bullets.push(b);return b;
}
fireBullet=function(direction=0){
 if(!player)return;const aim=typeof direction==='number'?direction:direction?-1:0,w=shotEffective(weaponDef()),pattern=w.pattern||'straight';
 const m=gunMuzzleWorld(player.x,player.y,player.dir,aim),base=attackWorldAngle(aim);
 const powered=typeof overdrive!=='undefined'&&overdrive>0,dmg=w.dmg+(powered?skillOverdriveBonus():0),n=w.pellets||1;
 const perk=w.perk||({rifle:'fifth_pierce',pistol:'energy_hit',revolver:'armor_break',micro:'heat_ramp'})[w.id]||'';
 const fifth=perk==='fifth_pierce'&&++rogueRifleShots%5===0;
 if(perk==='heat_ramp')rogueMicroHeat=Math.min(1,rogueMicroHeat+.16);
 const shotSpread=(w.spread||0)+(perk==='heat_ramp'?rogueMicroHeat*.17:0);
 for(let i=0;i<n;i++){
  const off=n>1?(i/(n-1)-.5)*2*(shotSpread||.1):(Math.random()-.5)*2*shotSpread,angle=base+off;
  const b=rogueAttackSpawn(m.x,m.y,angle,w.speed||340,dmg,w.life||1.4,pattern,{pierce:perk==='return_hit'||fifth||!!w.pierce||powered||['beam','drill','needle','orbit','vortex'].includes(pattern),roguePerk:perk,rogueDamageScale:w.damageScale||1,criticalHit:!!w.criticalHit});if(!b)break;
  if(fifth){b.color='#98fff0';b.trail=true;}
  if(perk==='heat_ramp')b.color=rogueMicroHeat>.65?'#ffc680':'#93e0db';
  if(pattern==='beam'){b.w=Math.abs(Math.cos(angle))>.5?38:3;b.h=b.w===3?38:3;b.x=m.x-b.w/2;b.y=m.y-b.h/2;}
  if(pattern==='orbit'){b.rogueOrbitAngle=i/n*Math.PI*2;b.rogueOrbitRadius=30+i*7;}
  if(pattern==='mine'){b.life=Math.max(b.life,3);b.rogueArmed=.4;}
  if(pattern==='charge'){b.rogueCharge=.22;b.vx=0;b.vy=0;b.life+=.22;rogueAttackFXAdd(m.x,m.y,b.color,12,.22);}
 }
 if(typeof sound==='function')sound(pattern==='explosive'?150:pattern==='beam'?540:760,.045,'square',.015,220);
 rogueAttackFXAdd(m.x,m.y,roguePatternColors[pattern]||'#fff1bf',4,.09);
};
function rogueAttackChildren(b,count,radial=false){
 if(b.rogueSpawned)return;b.rogueSpawned=true;const base=Math.atan2(b.vy,b.vx);
 for(let i=0;i<count;i++)rogueAttackSpawn(b.x+b.w/2,b.y+b.h/2,radial?i/count*Math.PI*2:base+(i-(count-1)/2)*.25,Math.max(160,b.rogueSpeed||280),b.dmg*.55,.75,'straight',{color:b.color});
 rogueAttackFXAdd(b.x,b.y,b.color,12,.2);
}
function rogueOnProjectileHit(b,e){
 if(!b||!e)return;const pattern=b.roguePattern||'straight',c=rogueAttackCenter(e);
 rogueAttackFXAdd(c.x,c.y,b.color||'#fff1bf',5,.13);
 if(e.rogueMarked>0)rogueAttackDamage(e,b.dmg*.25);
 if(b.roguePerk==='energy_hit')addCharge(1);
 if(b.roguePerk==='armor_break'){if(e!==boss)e.x+=Math.sign(b.vx||player.dir)*9;e.rogueMarked=Math.max(e.rogueMarked||0,3);rogueAttackFXAdd(c.x,c.y,'#ffd28a',12,.22);}
 switch(pattern){
  case 'explosive':if(!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(c.x,c.y,42,b.dmg*.8,e,b.color);}break;
  case 'mine':if(!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(c.x,c.y,48,b.dmg,e,b.color);}break;
  case 'chain':rogueAttackChain(e,b.dmg*.65,3,105);break;
  case 'flame':rogueAttackDOT(e,'burn',1.1*(b.rogueDamageScale||1),2.2);break;
  case 'ice':e.rogueFrost=Math.max(e.rogueFrost||0,1.2);e.stun=Math.max(e.stun||0,.3);break;
  case 'poison':rogueAttackDOT(e,'poison',.8*(b.rogueDamageScale||1),4);break;
  case 'leech':rogueAttackHeal(.055);break;
  case 'pulse':if(e!==boss)e.x+=Math.sign(b.vx||player.dir)*12;e.stun=Math.max(e.stun||0,.14);break;
  case 'cluster':rogueAttackChildren(b,7,true);break;
  case 'split':rogueAttackChildren(b,3);break;
  case 'drill':e.stun=Math.max(e.stun||0,.08);break;
  case 'charge':rogueAttackExplosion(c.x,c.y,24,b.dmg*.35,e,b.color);break;
  case 'vortex':e.rogueFrost=Math.max(e.rogueFrost||0,.25);break;
 }
}
function rogueProjectileStep(dt){
 if(!Number.isFinite(dt)||dt<=0)return;
 // reset() resets tick; clear transient run effects when the clock moves back.
 if(typeof tick!=='undefined'&&tick<rogueAttackLastTick){rogueAttackFX=[];rogueHasteRemaining=0;rogueRifleShots=0;rogueMicroHeat=0;}
 if(typeof tick!=='undefined')rogueAttackLastTick=tick;
 rogueAttackFX=rogueAttackFX.filter(f=>(f.life-=dt)>0);
 rogueHasteRemaining=Math.max(0,rogueHasteRemaining-dt);
 rogueMicroHeat=Math.max(0,rogueMicroHeat-dt*.7);
 const targets=rogueAttackTargets();
 for(const e of targets){
  if(e.rogueMarked>0)e.rogueMarked=Math.max(0,e.rogueMarked-dt);
  if(e.rogueFrost>0){e.rogueFrost-=dt;e.stun=Math.max(e.stun||0,.06);}
  if(e.rogueDots)for(const [type,dot] of Object.entries(e.rogueDots)){const active=Math.min(dt,dot.life);dot.life-=dt;if(active>0)rogueAttackDamage(e,dot.dps*active);if(dot.life<=0)delete e.rogueDots[type];}
 }
 const snapshot=bullets.slice();
 for(const b of snapshot){
  if(b.life<=0)continue;b.rogueAge=(b.rogueAge||0)+dt;const p=b.roguePattern;if(!p)continue;
  if(p==='charge'&&b.rogueCharge>0){b.rogueCharge-=dt;if(b.rogueCharge<=0){b.vx=Math.cos(b.rogueBaseAngle)*b.rogueSpeed*1.3;b.vy=Math.sin(b.rogueBaseAngle)*b.rogueSpeed*1.3;}continue;}
  if(p==='homing'){
   let target=null,distance=360,lowest=Infinity;for(const e of targets){const c=rogueAttackCenter(e),d=Math.hypot(c.x-b.x,c.y-b.y);if(b.roguePerk==='weak_seek'){if(d<360&&(e.hp<lowest||e.hp===lowest&&d<distance)){distance=d;lowest=e.hp;target=c;}}else if(d<distance){distance=d;target=c;}}
   if(target){const current=Math.atan2(b.vy,b.vx),goal=Math.atan2(target.y-b.y,target.x-b.x),delta=Math.atan2(Math.sin(goal-current),Math.cos(goal-current)),a=current+Math.max(-dt*3.5,Math.min(dt*3.5,delta));b.vx=Math.cos(a)*b.rogueSpeed;b.vy=Math.sin(a)*b.rogueSpeed;}
  }else if(p==='wave'){const perpendicular=Math.cos(b.rogueAge*13)*100;b.vx=Math.cos(b.rogueBaseAngle)*b.rogueSpeed-Math.sin(b.rogueBaseAngle)*perpendicular;b.vy=Math.sin(b.rogueBaseAngle)*b.rogueSpeed+Math.cos(b.rogueBaseAngle)*perpendicular;}
  else if(p==='boomerang'&&b.rogueAge>.38){if(b.roguePerk==='return_hit'&&!b.rogueReturning){b.rogueReturning=true;b.hitSet.clear();rogueAttackFXAdd(b.x,b.y,'#c2f0e4',10,.2);}const tx=player.x+7-b.x,ty=player.y+11-b.y,len=Math.hypot(tx,ty)||1;b.vx=tx/len*b.rogueSpeed;b.vy=ty/len*b.rogueSpeed;if(len<10)b.life=0;}
  else if(p==='orbit'){
   if(b.roguePerk==='orbit_release'&&b.rogueAge>=.5){b.roguePattern='straight';b.vx=-Math.sin(b.rogueOrbitAngle)*b.rogueSpeed*1.5;b.vy=Math.cos(b.rogueOrbitAngle)*b.rogueSpeed*1.5;rogueAttackFXAdd(b.x,b.y,'#e1b2ff',10,.2);continue;}
   b.rogueOrbitAngle+=dt*4;const tx=player.x+7+Math.cos(b.rogueOrbitAngle)*b.rogueOrbitRadius-b.w/2,ty=player.y+11+Math.sin(b.rogueOrbitAngle)*b.rogueOrbitRadius-b.h/2;b.vx=(tx-b.x)/dt;b.vy=(ty-b.y)/dt;
  }else if(p==='mine'){
   b.vx*=Math.exp(-dt*8);b.vy*=Math.exp(-dt*8);
   if(b.rogueAge>.4&&!b.rogueDetonated&&targets.some(e=>{const c=rogueAttackCenter(e);return Math.hypot(c.x-b.x,c.y-b.y)<29;})){b.rogueDetonated=true;rogueAttackExplosion(b.x,b.y,48,b.dmg,null,b.color);b.life=0;}
  }else if(p==='vortex'){
   for(const e of targets){if(e===boss)continue;const c=rogueAttackCenter(e),dx=b.x-c.x,dy=b.y-c.y,d=Math.hypot(dx,dy);if(d>8&&d<95){e.x+=dx/d*45*dt;e.y+=dy/d*25*dt;if(Number.isFinite(e.baseY))e.baseY+=dy/d*25*dt;}}
  }else if(p==='ricochet'){
   const nx=b.x+b.vx*dt,ny=b.y+b.vy*dt,box={x:nx,y:ny,w:b.w,h:b.h};let bounced=false;
   for(const platform of platformList){if(!hit(box,platform))continue;if(b.y+b.h<=platform.y||b.y>=platform.y+platform.h)b.vy*=-1;else b.vx*=-1;bounced=true;break;}
   const bound=typeof level!=='undefined'&&level?level.exitX+150:10000;if(nx<0||nx>bound)b.vx*=-1;if(ny<12||ny>230)b.vy*=-1;
   if(bounced){rogueAttackFXAdd(b.x,b.y,b.color,5,.12);if(b.roguePerk==='bank_seek'){let nearest=null,range=260;for(const e of targets){const c=rogueAttackCenter(e),dist=Math.hypot(c.x-b.x,c.y-b.y);if(dist<range){range=dist;nearest=c;}}if(nearest){const angle=Math.atan2(nearest.y-b.y,nearest.x-b.x);b.vx=Math.cos(angle)*b.rogueSpeed;b.vy=Math.sin(angle)*b.rogueSpeed;}b.roguePattern='straight';rogueAttackFXAdd(b.x,b.y,b.color,12,.2);}}
  }
  if(p==='split'&&b.rogueAge>.25&&!b.rogueSpawned){rogueAttackChildren(b,3);b.life=0;}
  if(b.life<=dt){if(p==='cluster')rogueAttackChildren(b,7,true);if((p==='explosive'||p==='mine')&&!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(b.x,b.y,p==='mine'?48:42,b.dmg,null,b.color);}}
 }
}
function rogueMeleeStart(w){
 if(w.effect==='dash'){movePlayerHorizontal(player.dir*13);player.inv=Math.max(player.inv||0,.22);}
 if(w.effect==='guard')player.shield=Math.max(player.shield||0,.55);
 if(w.effect==='split'){const angle=attackWorldAngle(meleeAim,meleeFacing);for(const off of [-.22,.22])rogueAttackSpawn(player.x+7,player.y+11,angle+off,240,w.dmg*.4,.4,'straight',{color:'#d6b5ff'});}
}
function rogueMeleeEffect(e,w){
 if(!e||!w)return;const effect=w.effect||'plain',c=rogueAttackCenter(e),dmg=w.dmg||3,scale=w.damageScale||1;
 rogueAttackFXAdd(c.x,c.y,roguePatternColors[effect]||'#ffe6a1',9,.2);
 if(e.rogueMarked>0)rogueAttackDamage(e,dmg*.25);
 switch(effect){
  case 'plain':break; // Base blade damage already applied by the caller.
  case 'reflect':rogueAttackFXAdd(c.x,c.y,'#dcfaff',15,.2);break; // Actual reflection is rogueParry.
  case 'heal':rogueAttackHeal(.28);break;
  case 'energy':addCharge(9);break;
  case 'frost':e.rogueFrost=Math.max(e.rogueFrost||0,1.2);e.stun=Math.max(e.stun||0,.4);break;
  case 'burn':rogueAttackDOT(e,'burn',1.5*scale,2.5);break;
  case 'poison':rogueAttackDOT(e,'poison',scale,4.5);break;
  case 'shock':e.stun=Math.max(e.stun||0,.7);rogueAttackExplosion(c.x,c.y,32,scale,e,'#b5faff');break;
  case 'dash':break; // Movement happens once at swing start, including empty swings.
  case 'pull':if(e!==boss){e.x+=(player.x-e.x)*.35;e.y+=(player.y-e.y)*.2;}break;
  case 'blast':rogueAttackExplosion(c.x,c.y,48,dmg*.55,e);break;
  case 'guard':break; // Guard starts with the swing, independent of a hit.
  case 'execute':if(e.hp<=(e.maxHp||e.hp+dmg)*.35)rogueAttackDamage(e,dmg*1.5);break;
  case 'chain':rogueAttackChain(e,dmg*.6,2,95);break;
  case 'leech':rogueAttackHeal(.15);rogueAttackDamage(e,.7*scale);break;
  case 'split':break; // Directional waves are emitted once at swing start.
  case 'quake':rogueAttackExplosion(c.x,c.y,68,dmg*.4,e,'#d3bb91');for(const t of rogueAttackTargets())if(Math.hypot(t.x-c.x,t.y-c.y)<68)t.stun=Math.max(t.stun||0,.35);break;
  case 'mark':e.rogueMarked=5;break;
  case 'haste':rogueHasteRemaining=2.5;break;
  case 'coin':if(!e.rogueCoinAt||tick-e.rogueCoinAt>2){e.rogueCoinAt=tick||.001;addCoins(1);}break;
  case 'bleed':rogueAttackDOT(e,'bleed',.65*scale,4,4*scale);break;
  case 'range':rogueAttackSpawn(c.x,c.y,attackWorldAngle(meleeAim,meleeFacing),190,dmg*.2,.22,'straight',{color:'#dbebff'});break;
  case 'stun':e.stun=Math.max(e.stun||0,w.stun||.65);break;
 }
}
function rogueParry(segment,w){
 let n=0;for(const s of shots){if(s.life<=0||s.unparryable||!segmentHitsBox(segment,s,4))continue;s.life=0;n++;const x=s.x+s.w/2,y=s.y+s.h/2;rogueAttackFXAdd(x,y,'#d5f6ff',7,.18);if(w.effect==='reflect')rogueAttackSpawn(x,y,Math.atan2(-s.vy,-s.vx),Math.max(180,Math.hypot(s.vx,s.vy)),Math.max(1,w.dmg*.5),1.3,'straight',{color:'#c6f5ff'});}shots=shots.filter(s=>s.life>0);return n;
}
function rogueCombatFXDraw(){
 ctx.save();for(const f of rogueAttackFX){ctx.globalAlpha=Math.max(0,f.life/f.maxLife)*.8;ctx.strokeStyle=f.color;ctx.lineWidth=1;
 if(f.x2!==null){ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.lineTo(f.x2,f.y2);ctx.stroke();}
 else {const r=f.r*(1-f.life/f.maxLife*.5);ctx.beginPath();if(f.r>=25){ctx.arc(f.x,f.y,r,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;rect(f.x+Math.cos(a)*r-1,f.y+Math.sin(a)*r-1,2,2,f.color);}}else if(f.r>=10){ctx.moveTo(f.x-r,f.y);ctx.lineTo(f.x,f.y-r*.6);ctx.lineTo(f.x+r,f.y);ctx.lineTo(f.x,f.y+r*.6);ctx.closePath();ctx.stroke();}else{ctx.moveTo(f.x-r,f.y-r*.5);ctx.lineTo(f.x+r,f.y+r*.5);ctx.moveTo(f.x-r*.4,f.y+r);ctx.lineTo(f.x+r*.4,f.y-r);ctx.stroke();}}}
 ctx.restore();
}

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
function drawRogueHud(){text('强化 '+rogueRun.boons.length+' · 种子 '+rogueRun.seed,12,78,5.5,colors.gold);const aim=meleeRemaining>0?meleeAim:aimDirection();if(mouseAim.active)text('鼠标瞄准 · 左键射击 / E挥击',260,78,5.5,colors.cream);else if(aim)text(aim>0?'↓ 向下攻击 · 触屏射击 / E挥击':'↑ 向上攻击 · 触屏射击 / E挥击',260,78,5.5,colors.cream);}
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




/* Mouse coordinates stay in viewport space so camera movement does not drag aim. */
let mouseAim={active:false,held:false,sx:240,sy:135,touch:false};
function clearMouseFire(){mouseAim.held=false;}
function mouseAimPoint(){return{x:mouseAim.sx+cam,y:mouseAim.sy};}
function mouseLocalAim(){const p=mouseAimPoint(),dx=p.x-(player.x+7),dy=p.y-(player.y+12);return Math.atan2(dy,Math.abs(dx)||.0001)/(Math.PI/2);}
function mouseWorldAngle(){const p=mouseAimPoint();return Math.atan2(p.y-player.y-12,p.x-player.x-7);}
function updateMouseFacing(){if(!mouseAim.active||meleeRemaining>0)return;const dx=mouseAimPoint().x-player.x-7;if(Math.abs(dx)>1)player.dir=dx<0?-1:1;}
function setMousePoint(e){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;const sx=(e.clientX-(r.left||0))*W/r.width,sy=(e.clientY-(r.top||0))*H/r.height;if(sx<0||sx>W||sy<0||sy>H)return false;mouseAim.sx=sx;mouseAim.sy=sy;mouseAim.active=true;mouseAim.touch=false;return true;}
function mouseDown(e){if(e.button!==0||e.pointerType==='touch'||state!=='playing'||menuOpen)return;if(setMousePoint(e)){mouseAim.held=true;e.preventDefault();if(canvas.setPointerCapture&&e.pointerId!==undefined)canvas.setPointerCapture(e.pointerId);}}
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&state==='playing'&&!menuOpen)setMousePoint(e);});
canvas.addEventListener('pointerdown',mouseDown);
for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,clearMouseFire);
canvas.addEventListener('pointerleave',clearMouseFire);
window.addEventListener('blur',clearMouseFire);
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){mouseAim.touch=true;mouseAim.active=false;}});
function directionalAimHeld(){return ['KeyW','ArrowUp','KeyS','ArrowDown'].some(code=>keys.has(code));}
function attackWorldAngle(aim=aimDirection(),facing=player.dir){const local=aim*Math.PI/2;return facing<0?Math.PI-local:local;}
const mouseAimBase=aimDirection;aimDirection=function(){return directionalAimHeld()?mouseAimBase():mouseAim.active?mouseLocalAim():mouseAimBase();};
const mousePauseBase=pause;pause=function(){clearMouseFire();mousePauseBase();};
const mouseBeginBase=begin;begin=function(...args){mouseAim.active=false;clearMouseFire();return mouseBeginBase(...args);};
const mouseHomeBase=toLobby;toLobby=function(){mouseAim.active=false;clearMouseFire();return mouseHomeBase();};
const mouseMenuBase=openMenu;openMenu=function(...args){clearMouseFire();return mouseMenuBase(...args);};
const mouseHudBase=drawRogueHud;drawRogueHud=function(){mouseHudBase();if(mouseAim.active&&state==='playing'){const p={x:mouseAim.sx,y:mouseAim.sy};ctx.save();ctx.strokeStyle='#fff1bf';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.moveTo(p.x-7,p.y);ctx.lineTo(p.x-3,p.y);ctx.moveTo(p.x+3,p.y);ctx.lineTo(p.x+7,p.y);ctx.moveTo(p.x,p.y-7);ctx.lineTo(p.x,p.y-3);ctx.moveTo(p.x,p.y+3);ctx.lineTo(p.x,p.y+7);ctx.stroke();ctx.restore();}};


/* Per-weapon magazines are local combat state; permanent saves stay compatible. */
let weaponAmmo={},gunKick=0,reloadPulse=0;
function gunHandling(w){const heavy=['explosive','drill','charge','cluster'].includes(w.pattern),rapid=w.rate<=.16;return{capacity:w.id==='rifle'?24:w.id==='pistol'?12:w.pattern==='spread'?6:heavy?4:w.pattern==='mine'?3:w.pattern==='orbit'?5:rapid?28:w.slot==='secondary'?9:16,reload:heavy?2.1:w.pattern==='spread'?1.85:rapid?1.5:w.slot==='secondary'?1.05:1.4,kick:heavy?.19:w.pattern==='spread'?.13:rapid?.025:.065,push:heavy?3.2:w.pattern==='spread'?2:rapid?.12:.5};}
const handlingSpecBase=weaponSpec;weaponSpec=function(w){const c=gunHandling(w);return handlingSpecBase(w)+' · 弹匣 '+c.capacity+' · 换弹 '+c.reload.toFixed(2)+'s';};
function ammoFor(w=weaponDef()){if(w.slot==='melee')return null;return weaponAmmo[w.id]||(weaponAmmo[w.id]={rounds:gunHandling(w).capacity,remaining:0,duration:0});}
function startReload(){if(state!=='playing'||swapRemaining>0||meleeRemaining>0)return false;const w=weaponDef(),a=ammoFor(w),cfg=gunHandling(w);if(a.remaining>0||a.rounds>=cfg.capacity)return false;a.remaining=a.duration=cfg.reload;burstLeft=0;burstTimer=0;reloadPulse=.16;notice=w.name+' · 换弹中';noticeTime=cfg.reload;sound(320,.07,'triangle',.025,130);return true;}
function cancelReload(){const a=ammoFor();if(a)a.remaining=0;}
function ammoFrame(dt){gunKick=Math.max(0,gunKick-dt*1.8);reloadPulse=Math.max(0,reloadPulse-dt);if(pressed.has('KeyR'))startReload();const w=weaponDef(),a=ammoFor(w);if(a.remaining>0){a.remaining=Math.max(0,a.remaining-dt);if(a.remaining===0){a.rounds=gunHandling(w).capacity;reloadPulse=.2;sound(650,.08,'triangle',.025,900);notice='装填完成';noticeTime=.7;}}}
const handlingFireBase=fireBullet;fireBullet=function(...args){const w=weaponDef(),a=ammoFor(w);if(a.remaining>0)return false;if(a.rounds<=0){startReload();return false;}handlingFireBase(...args);a.rounds--;const cfg=gunHandling(w);gunKick=Math.min(.32,gunKick+cfg.kick);const angle=attackWorldAngle(args[0]??aimDirection());movePlayerHorizontal(-Math.cos(angle)*cfg.push);shake=Math.max(shake,cfg.kick*11);if(a.rounds===0)startReload();return true;};
const handlingUpdateBase=update;update=function(dt){if(state==='playing')ammoFrame(dt);handlingUpdateBase(dt);};
const handlingSwapBase=switchWeapon;switchWeapon=function(){const outgoing=ammoFor();const ok=handlingSwapBase();if(ok){if(outgoing)outgoing.remaining=0;cancelReload();}return ok;};
const handlingMeleeBase=beginMelee;beginMelee=function(){const ok=handlingMeleeBase();if(ok)cancelReload();return ok;};
const handlingBeginBase=begin;begin=function(...args){weaponAmmo={};gunKick=0;reloadPulse=0;return handlingBeginBase(...args);};
const handlingMeleePoseBase=meleePoseV080;meleePoseV080=function(){const p=handlingMeleePoseBase();if(['knife','rushblade','target_spear','long_glaive'].includes(p.id)){const extension=.35+.65*Math.sin(Math.PI*p.t);p.style='thrust';p.angle=meleeAim*Math.PI/2;p.startAngle=p.angle;p.scaleX*=extension;p.tipX=(p.tipX-2)*extension+2;p.arcRadius=Math.hypot(p.tipX,p.tipY);}return p;};
const handlingHudBase=drawRogueHud;drawRogueHud=function(){handlingHudBase();const w=weaponDef(),a=ammoFor(w),cfg=gunHandling(w);hudPanel(12,84,132,18);text(w.name+' '+a.rounds+' / '+cfg.capacity+(a.remaining>0?' · 换弹中':' · R换弹'),16,94,6,a.remaining>0?colors.gold:colors.cream);if(a.remaining>0){rect(16,97,124,2,'#536279');rect(16,97,124*(1-a.remaining/a.duration),2,colors.gold);}};

/* Secondary weapons trade direct damage for timing, control and recovery. */
const SECONDARY_VARIANTS=[
 ['backup_scatter','two_beat','四发分两拍发射，第二拍外展，适合封住近处路线。'],
 ['triad','angle_burst','三连依次直射、偏上、偏下，扫过不同高度。'],
 ['lightpen','marked_aim','命中留下标记，下一束在准星附近小角度修正一次。'],
 ['seedgun','chase_mine','地雷武装后追向100范围内敌人，贴近才引爆。'],
 ['sparkgun','rescue_chain','电链优先跳向靠近玩家的敌人，用于解围。'],
 ['ripplegun','hesitate_wave','波浪弹飞行0.2秒后停顿0.18秒，再继续前进。'],
 ['torchgun','flame_parry','火焰能抵消一颗普通敌弹，抵消后自身消失。'],
 ['coldshot','ice_break','首发冻结，再次命中冻结目标会破冰增伤并解除冻结。'],
 ['dartgun','poison_spread','补中毒目标时，将毒传给100范围内一名未中毒敌人。'],
 ['twingun','hit_fork','首弹只在命中后分裂，向附近两名其它敌人分流。'],
 ['borer','drill_hold','首次命中后钻弹停留0.16秒压制，再继续贯穿。'],
 ['flashcap','charge_reaim','蓄能结束时朝260范围内最近敌人重瞄一次，随后直飞。'],
 ['clapgun','escape_pulse','脉冲到期展开推退圈，推开附近普通敌人以留出退路。'],
 ['pocket_cluster','fold_cluster','爆开子弹从外圈短暂收束，再向外散射。'],
 ['suture','needle_redirect','穿过首名目标后，朝180范围内另一目标转向一次。'],
 ['siphon','repair_return','命中放出维修光点，玩家接到后才恢复0.3装甲。'],
 ['flaregun','sticky_flare','命中贴附目标，0.45秒后爆炸，适合把火力带入敌群。']
];
for(const [id,perk,desc] of SECONDARY_VARIANTS){Object.assign(WEAPONS.find(w=>w.id===id),{perk,desc});ATTACK_INFO.perks[perk]=desc;}
let variantObjects=[],variantMark=null,variantTriad={tick:-99,index:0};
function variantNear(x,y,range,exclude=null,filter=()=>true){return rogueAttackTargets().filter(e=>e!==exclude&&filter(e)).map(e=>({e,c:rogueAttackCenter(e)})).filter(o=>Math.hypot(o.c.x-x,o.c.y-y)<range).sort((a,b)=>Math.hypot(a.c.x-x,a.c.y-y)-Math.hypot(b.c.x-x,b.c.y-y)).map(o=>o.e);}
function variantSetVelocity(b,angle,speed=b.rogueSpeed){b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;b.rogueBaseAngle=angle;}
function variantPush(e,amount){if(e===boss)return;const p=e.directorSupport,lo=p?p.x+6:0,hi=p?p.x+p.w-e.w-6:level.length-e.w;e.x=Math.max(lo,Math.min(hi,e.x+amount));}
function variantAdd(o){variantObjects.push(o);if(variantObjects.length>48)variantObjects.splice(0,variantObjects.length-48);}
const variantFireBase=fireBullet;fireBullet=function(...args){const w=weaponDef(),startingBurst=args[1]===true||burstLeft<=0,before=new Set(bullets);const ok=variantFireBase(...args);if(ok===false)return false;const list=bullets.filter(b=>!before.has(b));
 if(w.perk==='angle_burst'){variantTriad.index=startingBurst?0:(variantTriad.index+1)%3;variantTriad.tick=tick;}
 list.forEach((b,i)=>{b.rogueWeaponId=w.id;b.variant=w.perk;
  if(w.perk==='two_beat'){variantSetVelocity(b,b.rogueBaseAngle+(i%2?1:-1)*.08);if(i>=2){b.variantWait=.12;b.variantVelocity=[b.vx,b.vy];b.vx=b.vy=0;b.rogueDormant=true;b.life+=.12;}}
  if(w.perk==='angle_burst')variantSetVelocity(b,b.rogueBaseAngle+[0,-.3,.3][variantTriad.index]);
  if(w.perk==='marked_aim'&&variantMark&&!variantMark.dead){const c=rogueAttackCenter(variantMark),angle=Math.atan2(c.y-b.y,c.x-b.x),delta=Math.atan2(Math.sin(angle-b.rogueBaseAngle),Math.cos(angle-b.rogueBaseAngle));if(Math.abs(delta)<.55&&Math.hypot(c.x-b.x,c.y-b.y)<360)variantSetVelocity(b,angle);variantMark=null;}
  if(w.perk==='hit_fork')b.roguePattern='straight';
  if(w.perk==='chase_mine')b.rogueDormant=true; // Mines deal only their armed proximity explosion.
 });return ok;
};
const variantChildrenBase=rogueAttackChildren;rogueAttackChildren=function(b,...args){const before=new Set(bullets);variantChildrenBase(b,...args);for(const child of bullets)if(!before.has(child)){child.rogueWeaponId=b.rogueWeaponId;child.rogueDamageScale=b.rogueDamageScale||1;if(b.variant==='fold_cluster'){const a=Math.atan2(child.vy,child.vx);child.x+=Math.cos(a)*18;child.y+=Math.sin(a)*18;child.variantFold=.12;child.variantVelocity=[child.vx,child.vy];child.vx*=-.5;child.vy*=-.5;child.color='#ffbbdd';}}};
const variantHitBase=rogueOnProjectileHit;rogueOnProjectileHit=function(b,e){
 const perk=b.variant||b.roguePerk,pattern=b.roguePattern,c=rogueAttackCenter(e),frozen=(e.rogueFrost||0)>0,poisoned=!!e.rogueDots?.poison;
 // These variants replace the parent's immediate hit hook, not its base hit damage.
 if(['rescue_chain','repair_return','sticky_flare'].includes(perk)||perk==='ice_break'&&frozen)b.roguePattern='straight';
 variantHitBase(b,e);b.roguePattern=pattern;
 if(perk==='marked_aim'){variantMark=e;rogueAttackFXAdd(c.x,c.y,'#a8efff',12,.3);}
 if(perk==='rescue_chain'){let from=e,visited=new Set([e]);for(let i=0;i<3;i++){const a=rogueAttackCenter(from),pool=variantNear(a.x,a.y,105,null,t=>!visited.has(t));pool.sort((x,y)=>Math.hypot(x.x-player.x,x.y-player.y)-Math.hypot(y.x-player.x,y.y-player.y));const t=pool[0];if(!t)break;const q=rogueAttackCenter(t);rogueAttackFXAdd(a.x,a.y,'#b4faff',3,.18,q.x,q.y);rogueAttackDamage(t,b.dmg*.65);visited.add(t);from=t;}}
 if(perk==='ice_break'&&frozen){e.rogueFrost=0;e.stun=0;rogueAttackDamage(e,b.dmg);rogueAttackFXAdd(c.x,c.y,'#d3fbff',22,.3);burst(c.x,c.y,'#9adfff',12);}
 if(perk==='poison_spread'&&poisoned){const t=variantNear(c.x,c.y,100,e,t=>!t.rogueDots?.poison)[0];if(t){rogueAttackDOT(t,'poison',.8*(b.rogueDamageScale||1),4);const q=rogueAttackCenter(t);rogueAttackFXAdd(c.x,c.y,'#b0ed86',4,.25,q.x,q.y);}}
 if(perk==='hit_fork'&&!b.variantForked){b.variantForked=true;const pool=variantNear(c.x,c.y,190,e);for(let i=0;i<2;i++){const target=pool[i],q=target?rogueAttackCenter(target):null,a=q?Math.atan2(q.y-c.y,q.x-c.x):b.rogueBaseAngle+(i?1:-1)*.4;rogueAttackSpawn(c.x,c.y,a,300,b.dmg*.55,.65,'straight',{color:'#d4b8ff',rogueWeaponId:b.rogueWeaponId,hitSet:new Set([e===boss?'boss':e.id])});}b.life=0;}
 if(perk==='drill_hold'&&!b.variantHeld){b.variantHeld=true;b.variantWait=.16;b.variantVelocity=[b.vx,b.vy];b.vx=b.vy=0;e.stun=Math.max(e.stun||0,.16);}
 if(perk==='needle_redirect'&&!b.variantRedirected){b.variantRedirected=true;const t=variantNear(c.x,c.y,180,e)[0];if(t){const q=rogueAttackCenter(t);variantSetVelocity(b,Math.atan2(q.y-b.y,q.x-b.x));rogueAttackFXAdd(c.x,c.y,'#edffff',8,.18);}}
 if(perk==='repair_return')variantAdd({kind:'repair',x:c.x,y:c.y,life:2,amount:.3});
 if(perk==='sticky_flare'){variantAdd({kind:'flare',x:c.x,y:c.y,target:e,life:.45,dmg:b.dmg*.8});b.rogueDetonated=true;b.life=0;}
};
const variantStepBase=rogueProjectileStep;rogueProjectileStep=function(dt){if(!Number.isFinite(dt)||dt<=0)return;
 const mines=[];for(const b of bullets)if(b.variant==='chase_mine'){mines.push(b);b.roguePattern='straight';}
 variantStepBase(dt);
 for(const b of mines)b.roguePattern='mine';
 for(const b of bullets){if(b.life<=0)continue;const perk=b.variant||b.roguePerk;
  if(b.roguePattern==='charge')b.rogueDormant=b.rogueCharge>0;
  if(b.variantWait>0){b.variantWait=Math.max(0,b.variantWait-dt);if(b.variantWait===0){[b.vx,b.vy]=b.variantVelocity;b.rogueDormant=false;}else b.vx=b.vy=0;}
  if(b.variantFold>0){b.variantFold=Math.max(0,b.variantFold-dt);if(b.variantFold===0)[b.vx,b.vy]=b.variantVelocity;}
  if(perk==='hesitate_wave'&&b.rogueAge>=.2&&b.rogueAge<.38){b.vx=b.vy=0;}
  if(perk==='charge_reaim'&&b.rogueCharge<=0&&!b.variantReaimed){b.variantReaimed=true;const t=variantNear(b.x,b.y,260)[0];if(t){const q=rogueAttackCenter(t);variantSetVelocity(b,Math.atan2(q.y-b.y,q.x-b.x),b.rogueSpeed*1.3);}}
  if(perk==='chase_mine'){if(b.rogueAge<.4){b.vx*=Math.exp(-dt*8);b.vy*=Math.exp(-dt*8);}else{const t=variantNear(b.x,b.y,100)[0];if(t){const q=rogueAttackCenter(t),dist=Math.hypot(q.x-b.x,q.y-b.y);variantSetVelocity(b,Math.atan2(q.y-b.y,q.x-b.x),90);if(dist<18)b.life=0;}}if((b.life<=dt||b.life<=0)&&!b.rogueDetonated){b.rogueDetonated=true;rogueAttackExplosion(b.x,b.y,48,b.dmg);b.life=0;}}
  if(perk==='flame_parry'){const s=shots.find(s=>s.life>0&&!s.unparryable&&segmentHitsBox({ax:b.x,ay:b.y,bx:b.x+b.vx*dt,by:b.y+b.vy*dt},s,4));if(s){s.life=0;b.life=0;rogueAttackFXAdd(s.x,s.y,'#ffdbad',9,.18);}}
  if(perk==='escape_pulse'&&b.life<=dt&&!b.variantExpanded){b.variantExpanded=true;for(const e of variantNear(b.x,b.y,55)){variantPush(e,Math.sign(e.x-b.x||player.dir)*24);if(e!==boss)e.stun=Math.max(e.stun||0,.3);}rogueAttackFXAdd(b.x,b.y,'#b7f2dd',55,.32);}
 }
 for(const o of variantObjects){o.life-=dt;if(o.kind==='repair'){if(o.life<=0)continue;const dx=player.x+7-o.x,dy=player.y+11-o.y,dist=Math.hypot(dx,dy);if(dist<9){const hp=player.hp;rogueAttackHeal(o.amount);const healed=player.hp-hp;if(healed>0&&typeof feedbackAdd==='function')feedbackAdd({kind:'recovery',x:player.x+7,y:player.y-5,amount:healed,color:'#b0efdc',life:.6});o.life=0;rogueAttackFXAdd(o.x,o.y,'#b0efdc',9,.2);}else if(dist>0){const move=Math.min(dist,180*dt);o.x+=dx/dist*move;o.y+=dy/dist*move;}}
  else if(o.kind==='flare'){if(o.target&&!o.target.dead){const c=rogueAttackCenter(o.target);o.x=c.x;o.y=c.y;}if(o.life<=0)rogueAttackExplosion(o.x,o.y,42,o.dmg,null,'#ffad7c');}}
 variantObjects=variantObjects.filter(o=>o.life>0);shots=shots.filter(s=>s.life>0);
};
const variantDrawBase=drawRogueWorld;drawRogueWorld=function(){variantDrawBase();for(const o of variantObjects){if(o.kind==='repair'){rect(o.x-2,o.y-1,5,3,'#b0efdc');rect(o.x,o.y-3,1,7,'#e4fff4');}else{rect(o.x-2,o.y-3,5,7,'#ffad7c');text('◆',o.x,o.y-7,6,'#ffdd91','center');}}if(variantMark&&!variantMark.dead){const c=rogueAttackCenter(variantMark);ctx.save();ctx.strokeStyle='#a8efff';ctx.lineWidth=1;ctx.strokeRect(c.x-8,c.y-8,16,16);ctx.restore();}};
const variantBeginBase=begin;begin=function(...args){variantObjects=[];variantMark=null;variantTriad={tick:-99,index:0};return variantBeginBase(...args);};
const variantClearBase=clearRogueTemporary;clearRogueTemporary=function(){variantObjects=[];variantMark=null;variantTriad={tick:-99,index:0};return variantClearBase();};

/* Combat feedback is cosmetic except for a short, capped simulation hit stop. */
let combatFeedback=[],impactStop=0,impactCooldown=0,impactSoundCooldown=0,playerHurtFlash=0,shieldFlash=0;
function feedbackAdd(f){combatFeedback.push({...f,life:f.life||.3,maxLife:f.life||.3});if(combatFeedback.length>96)combatFeedback.splice(0,combatFeedback.length-96);}
function feedbackHit(e,dmg,angle,critical=false,melee=false){if(!e||!Number.isFinite(dmg)||dmg<=0)return;const c=rogueAttackCenter(e),heavy=dmg>=3||melee;
 feedbackAdd({kind:'hit',x:c.x,y:c.y,angle,dmg,critical,heavy,life:heavy?.32:.23,color:critical?'#fff3a0':melee?'#bdfaff':'#ffe7c2'});
 if(heavy&&impactCooldown<=0){impactStop=Math.max(impactStop,melee?.028:.022);impactCooldown=.11;shake=Math.max(shake,Math.min(4,dmg*.45));}
 if(impactSoundCooldown<=0){sound(heavy?150:490,heavy?.055:.025,heavy?'triangle':'square',heavy?.025:.012,heavy?65:280);impactSoundCooldown=.055;}
}
const feedbackHitBase=rogueOnProjectileHit;rogueOnProjectileHit=function(b,e){feedbackHitBase(b,e);feedbackHit(e,b.lastImpactDamage??b.dmg,Math.atan2(b.vy,b.vx),!!b.criticalHit);};
const feedbackMeleeBase=rogueMeleeDamage;rogueMeleeDamage=function(base,w,e){const raw=feedbackMeleeBase(base,w,e),amount=e===boss?archetypeIncomingBossDamage(raw,{kind:'melee'}):ecologyIncomingDamage(e,raw,{kind:'melee',x:player.x,y:player.y}),angle=attackWorldAngle(meleeAim,meleeFacing);feedbackHit(e,amount,angle,raw>base*1.01,true);return amount;};
const feedbackDieBase=dieEnemy;dieEnemy=function(e){if(!e.dead){const c=rogueAttackCenter(e);feedbackAdd({kind:'kill',x:c.x,y:c.y,color:e.type==='bomber'?'#ff966d':'#8fe9ef',life:.45});}return feedbackDieBase(e);};
const feedbackBossBase=finishBoss;finishBoss=function(){if(!boss.dead){feedbackAdd({kind:'kill',x:boss.x+boss.w/2,y:boss.y+boss.h/2,color:'#ffe49c',life:.8,boss:true});impactStop=.06;shake=Math.max(shake,8);}return feedbackBossBase();};
const feedbackDamageBase=damage;damage=function(...args){const hp=player.hp,shield=player.shield;feedbackDamageBase(...args);if(player.hp<hp)playerHurtFlash=.3;else if(shield>0&&shieldFlash<=0)shieldFlash=.15;};
const feedbackFireBase=fireBullet;fireBullet=function(...args){const w=weaponDef(),ok=feedbackFireBase(...args);if(ok===false)return false;const aim=aimDirection(),m=gunMuzzleWorld(player.x,player.y,player.dir,aim),a=attackWorldAngle(args[0]??aim);
 feedbackAdd({kind:'muzzle',x:m.x,y:m.y,angle:a,color:roguePatternColors[w.pattern]||'#ffe49d',heavy:gunHandling(w).kick>.1,life:.065});
 if(['straight','spread','burst','drill','needle'].includes(w.pattern))feedbackAdd({kind:'shell',x:player.x+7,y:player.y+10,vx:-player.dir*25,vy:-60,life:.6,color:'#d5ac63'});
 if(w.pattern==='beam'||w.pattern==='charge')sound(620,.08,'sine',.016,180);else if(['explosive','drill','cluster','spread'].includes(w.pattern))sound(105,.09,'sawtooth',.025,42);
 return ok;
};
const feedbackUpdateBase=update;update=function(dt){if(state==='playing'){
 impactCooldown=Math.max(0,impactCooldown-dt);impactSoundCooldown=Math.max(0,impactSoundCooldown-dt);playerHurtFlash=Math.max(0,playerHurtFlash-dt);shieldFlash=Math.max(0,shieldFlash-dt);
 for(const f of combatFeedback){f.life-=dt;if(f.kind==='shell'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=180*dt;}}
 combatFeedback=combatFeedback.filter(f=>f.life>0);
 if(impactStop>0){impactStop=Math.max(0,impactStop-dt);return;}
 }feedbackUpdateBase(dt);};
function drawCombatFeedback(){ctx.save();for(const f of combatFeedback){const t=1-f.life/f.maxLife;ctx.globalAlpha=Math.max(0,1-t);ctx.strokeStyle=f.color;ctx.fillStyle=f.color;ctx.lineWidth=f.heavy?1.3:.8;
 if(f.kind==='shell'){rect(f.x,f.y,2,1,f.color);continue;}
 if(f.kind==='muzzle'){const len=f.heavy?12:7;ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(len,-2);ctx.lineTo(len*.55,0);ctx.lineTo(len,2);ctx.closePath();ctx.fill();rect(-1,-1,3,2,'#fff8de');ctx.restore();continue;}
 if(f.kind==='hit'){const length=(f.heavy?17:10)*t+3;for(let i=0;i<5;i++){const a=f.angle+(i-2)*.65,r=2+t*(f.heavy?12:6);ctx.beginPath();ctx.moveTo(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r);ctx.lineTo(f.x+Math.cos(a)*(r+length*.4),f.y+Math.sin(a)*(r+length*.4));ctx.stroke();}
  ctx.beginPath();ctx.moveTo(f.x-4*(1-t),f.y);ctx.lineTo(f.x+4*(1-t),f.y);ctx.moveTo(f.x,f.y-4*(1-t));ctx.lineTo(f.x,f.y+4*(1-t));ctx.stroke();
  if(f.critical||f.heavy)text((f.critical?'暴击 ':'')+Number(f.dmg.toFixed(1)),f.x,f.y-10-t*16,f.critical?7:6,f.color,'center');
 }else if(f.kind==='kill'){const r=(f.boss?50:23)*t+3;ctx.beginPath();ctx.arc(f.x,f.y,r,0,Math.PI*2);ctx.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;rect(f.x+Math.cos(a)*r-1,f.y+Math.sin(a)*r-1,f.boss?4:2,f.boss?3:2,f.color);}}
 }ctx.restore();}
const feedbackWorldBase=drawRogueWorld;drawRogueWorld=function(){feedbackWorldBase();drawCombatFeedback();};
const feedbackHudBase=drawRogueHud;drawRogueHud=function(){feedbackHudBase();if(playerHurtFlash>0||shieldFlash>0){ctx.save();ctx.globalAlpha=Math.min(.5,(playerHurtFlash||shieldFlash)*1.5);const c=playerHurtFlash>0?'#ff735f':'#91ebfa';rect(0,0,W,3,c);rect(0,H-3,W,3,c);rect(0,0,3,H,c);rect(W-3,0,3,H,c);ctx.restore();}};
const feedbackBeginBase=begin;begin=function(...args){combatFeedback=[];impactStop=impactCooldown=impactSoundCooldown=playerHurtFlash=shieldFlash=0;return feedbackBeginBase(...args);};
function drawCombatProjectile(b){if(b.rogueDormant&&!(b.variant==='chase_mine'&&b.rogueAge>=.4)){ctx.save();ctx.globalAlpha=.45;ctx.strokeStyle=b.color||'#fff2aa';ctx.strokeRect(b.x-2,b.y-2,8,8);ctx.restore();return;}
 const x=b.x+b.w/2,y=b.y+b.h/2,a=Math.atan2(b.vy,b.vx),p=b.roguePattern||'straight',c=b.color||'#fff1bf';ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=1;
 if(['beam','needle','drill'].includes(p)){ctx.globalAlpha=.22;rect(-14,-2,p==='beam'?30:18,4,c);ctx.globalAlpha=1;rect(-8,-.5,p==='beam'?24:12,1,'#f2ffff');if(p==='drill'){ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-4);ctx.lineTo(-2,0);ctx.lineTo(-5,4);ctx.closePath();ctx.fill();}}
 else if(['boomerang','orbit','mine','cluster'].includes(p)){ctx.rotate(tick*12);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);rect(0,-1,p==='cluster'?5:4,2,c);}rect(-1,-1,2,2,'#fff9e4');if(p==='mine'){ctx.strokeRect(-4,-4,8,8);}}
 else if(p==='flame'||p==='poison'||p==='vortex'){ctx.globalAlpha=.32;ctx.beginPath();ctx.arc(-3,0,p==='vortex'?9:6,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.85;ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();rect(0,-1,2,2,'#fff4b0');}
 else if(p==='ice'||p==='charge'){ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(0,-3);ctx.lineTo(-5,0);ctx.lineTo(0,3);ctx.closePath();ctx.fill();rect(-1,-.5,4,1,'#f2ffff');}
 else if(p==='chain'||p==='wave'||p==='pulse'){ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(-4,-2);ctx.lineTo(-1,2);ctx.lineTo(4,-1);ctx.lineTo(7,0);ctx.stroke();}
 else if(p==='explosive'){rect(-4,-2,7,4,'#9c7359');rect(1,-2,4,4,c);rect(-6,-1,2,2,'#ffe49b');}
 else {ctx.globalAlpha=.35;rect(-10,-1,10,2,c);ctx.globalAlpha=1;rect(-2,-1,5,2,c);rect(2,-.5,2,1,'#fff9df');}
 ctx.restore();}
const detailEnemyBase=drawEnemy;drawEnemy=function(e){detailEnemyBase(e);ctx.save();
 if(e.type==='walker'||e.type==='elite'){rect(e.x+2,e.y+5,2,2,'#a7b8c2');rect(e.x+e.w-4,e.y+5,2,2,'#a7b8c2');rect(e.x+5,e.y+12,e.w-10,1,'#343c55');}
 else if(e.type==='drone'){rect(e.x+1,e.y+2,3,1,'#cddce1');rect(e.x+e.w-4,e.y+2,3,1,'#cddce1');rect(e.x+4,e.y+e.h,2,3+Math.sin(tick*20)*1.5,'#90e4e7');rect(e.x+e.w-6,e.y+e.h,2,3+Math.cos(tick*20)*1.5,'#90e4e7');}
 else if(e.type==='charger'){for(let i=0;i<3;i++)rect(e.x+2+i*5,e.y+e.h-2,3,2,'#9c929a');}
 else if(e.type==='turret'){rect(e.x+1,e.y+e.h-2,4,2,'#a7b8c2');rect(e.x+e.w-5,e.y+e.h-2,4,2,'#a7b8c2');}
 else{rect(e.x+3,e.y+2,2,3,'#e1b397');rect(e.x+e.w-5,e.y+e.h-5,2,3,'#e1b397');}
 if(e.hp>0&&e.hp<e.maxHp){rect(e.x,e.y-5,e.w,2,'#283148');rect(e.x,e.y-5,e.w*Math.max(0,e.hp/e.maxHp),1,e.rogueFrost>0?'#a0efff':'#e9b777');}
 if(e.rogueDots){let i=0;for(const k of Object.keys(e.rogueDots)){rect(e.x+i*4,e.y-9,3,2,k==='burn'?'#ffab72':k==='poison'?'#a1dc77':'#ec7994');i++;}}
 ctx.restore();};
const detailBossBase=drawBoss;drawBoss=function(){detailBossBase();if(!boss||boss.dead)return;const b=boss;ctx.save();ctx.translate(b.x+(b.dir>0?b.w:0),b.y);ctx.scale(b.dir>0?-1:1,1);
 if(b.type==='guard'){for(const x of [4,36])for(const y of [4,35]){rect(x,y,3,3,'#222d43');rect(x,y,2,1,'#bac6c7');}for(let i=0;i<4;i++)rect(12+i*5,27,2,2,'#37475d');rect(-10,27,4,2,'#ffe2a0');}
 else if(b.type==='furnace'){for(const x of [6,34]){rect(x,10,3,28,'#422938');rect(x+1,12,1,24,'#e5a46b');}for(let i=0;i<3;i++)rect(16+i*5,5,2,3,'#f1c78d');}
 else{for(const x of [1,37]){rect(x,18,6,2,'#a5d5da');rect(x,28,6,2,'#9baac7');}rect(19,16,5,1,'#fff3c9');}
 ctx.restore();};

/* Fixed HUD columns keep high armor values from pushing labels off screen. */
drawHud=function(){const hp=Math.max(0,player.hp),max=Math.max(1,player.maxHp),accent=charDef().accent;
 hudPanel(8,8,112,28);rect(8,8,2,28,accent);text(charDef().name,14,18,6.5,colors.cream);text('装甲 '+Number(hp.toFixed(1))+' / '+max,14,27,6,colors.edge);rect(14,31,100,2,'#3b4e62');rect(14,31,100*Math.min(1,hp/max),2,colors.red);
 hudPanel(126,8,124,28);text('金币 '+totalCoins.toLocaleString('zh-CN'),132,20,8,colors.gold);text('本局 +'+score+' · '+(storageAvailable?'已保存':'会话存档'),132,30,5.5,colors.edge);
 hudPanel(256,8,216,28);text('远征 '+(levelIndex+1)+' / '+LEVELS.length+' · '+level.name,263,20,7,colors.cream);rect(263,28,201,2,'#3b4e62');rect(263,28,201*Math.min(1,Math.max(0,player.x/level.length)),2,accent);
 hudPanel(8,40,112,14);text(skillName()+' '+Math.floor(charge)+'% · K',13,48,6,overdrive>0?colors.gold:colors.cream);rect(12,51,104,1,'#3b4e62');rect(12,51,104*Math.min(1,charge/100),1,accent);
 let ix=8;for(const it of ITEMS.slice(0,4)){const qty=save.items[it.id]||0;if(!qty)continue;hudPanel(ix,58,40,14);rect(ix,58,1,14,accent);text(it.key+' '+it.short+' ×'+qty,ix+4,67,5.5,colors.edge);ix+=44;}
 if(boss&&boss.active&&!boss.dead){hudPanel(140,40,110,25);text('守卫 · 阶段 '+(rogueDirector?.bossStage||1),146,50,6.5,colors.cream);rect(146,56,98,2,'#3b4e62');rect(146,56,98*Math.max(0,boss.hp/boss.max),2,colors.red);}
 if(modifierGod)text('调试 · 无敌',182,68,5.5,colors.gold);
 if(noticeTime>0&&state==='playing'){hudPanel(48,249,384,13);text(notice,240,258,6.5,colors.cream,'center');}
};
drawEquipmentHud=function(){for(const [i,slot] of ['primary','secondary','melee'].entries()){const w=slotWeapon(slot),active=slot===combatSlot||slot==='melee'&&meleeRemaining>0,x=256+i*72;hudPanel(x,40,70,25);rect(x,40,70,1,active?charDef().accent:colors.edge);text(w.name,x+4,50,6,active?colors.gold:colors.cream);text(slot==='melee'?'E · 近战':swapRemaining>0&&slot===swapTarget?'切换中':slot===combatSlot?'当前 · Q切换':'备用 · Q切换',x+4,60,5,colors.edge);}};

/* Keep historical costs for existing tiers; extend every workshop track to nine. */
const UPGRADE_LEVEL_CAP=9;
for(const u of UPGRADES){const prices=u.prices.slice();while(prices.length<UPGRADE_LEVEL_CAP)prices.push(Math.ceil(prices[prices.length-1]*1.55/10)*10);u.max=UPGRADE_LEVEL_CAP;u.prices=prices;}
UPGRADES.find(u=>u.id==='rate').desc='逐级缩短射击间隔，3级后收益递减；每级装填时间 -2%。';
UPGRADES.find(u=>u.id==='magnet').desc='每级吸附范围 +35，最高335。';
UPGRADES.find(u=>u.id==='power').desc='武器伤害每级 +20%，与专属强化核心相乘；包括武器持续伤害，不提高独立技能或道具伤害。';
function generalDamageFactor(){return 1+.2*Math.max(0,Math.min(9,Number(save.upgrades.power)||0));}
function weaponDamageLabel(w){const base=WEAPONS.find(x=>x.id===w.id)||w,current=effectiveWeapon(base);return '基础伤害 '+base.dmg.toFixed(2)+' → 当前 '+current.dmg.toFixed(2);}
const progressionNormalizeBase=normalizeSave;normalizeSave=function(data){const out=progressionNormalizeBase(data);for(const u of UPGRADES)out.upgrades[u.id]=Math.max(0,Math.min(9,Math.floor(Number(out.upgrades[u.id])||0)));return out;};
function generalFireFactor(){const n=Math.max(0,Math.min(9,save.upgrades.rate||0));return n<=3?1-.15*n:.55/(1+.12*(n-3));}
function effectiveFireInterval(w,boost=false){return Math.max(.045,w.rate*generalFireFactor()*(boost?.55:1));}
function magnetRange(){return 20+35*Math.max(0,Math.min(9,save.upgrades.magnet||0));}
function baseCoinMultiplier(){return 1+.25*Math.max(0,Math.min(9,save.upgrades.bonus||0));}
weaponModCost=function(id,type){const n=(((save.weaponMods||{})[id]||{})[type]||0);return n<3?40+65*n:Math.ceil(170*Math.pow(1.5,n-2)/5)*5;};
const progressionHandlingBase=gunHandling;gunHandling=function(w){const c=progressionHandlingBase(w),n=((save.weaponMods||{})[w.id]||{}).cycle||0;c.reload=Math.max(.45,c.reload*Math.max(.4,1-.03*n)*Math.max(.6,1-.02*(save.upgrades.rate||0)));return c;};

/* Twelve scene compositions. Background props never enter collision geometry. */
const STAGE_PANORAMAS=[
 {id:'loading',name:'装卸平台',sky:'#8ac6cc',low:'#b0d4ce',far:'#76a5b1',mid:'#4e8192',light:'#c5ddcc'},
 {id:'smelter',name:'冶炼管线',sky:'#332d40',low:'#8a514c',far:'#604451',mid:'#795052',light:'#d49c70'},
 {id:'relay',name:'夜空通信站',sky:'#182d48',low:'#4b6a87',far:'#344d6c',mid:'#496584',light:'#b2c7cf'},
 {id:'storage',name:'仓储峡谷',sky:'#34495a',low:'#83969a',far:'#4b6674',mid:'#5b7a86',light:'#b5c4b6'},
 {id:'drilling',name:'地下钻井',sky:'#182f36',low:'#47635e',far:'#29484d',mid:'#3d615f',light:'#9cb992'},
 {id:'rail',name:'列车调度区',sky:'#302e4e',low:'#777083',far:'#4c4b69',mid:'#5b607b',light:'#b2b4cb'},
 {id:'storm',name:'雷暴电站',sky:'#142b39',low:'#4d6c73',far:'#294a5b',mid:'#386474',light:'#87b8ba'},
 {id:'dock',name:'空中船坞',sky:'#3a344b',low:'#a08688',far:'#655b76',mid:'#786e89',light:'#c5b9b6'},
 {id:'gravity',name:'引力实验区',sky:'#222b43',low:'#626282',far:'#3d4865',mid:'#555879',light:'#b0acd0'},
 {id:'mirror',name:'镜面数据塔',sky:'#152b3e',low:'#4f7b84',far:'#294c62',mid:'#3a677b',light:'#91bac4'},
 {id:'orbit',name:'轨道运输带',sky:'#111e34',low:'#3c4d6a',far:'#293d57',mid:'#455b74',light:'#94acbd'},
 {id:'terminal',name:'终端反应堆',sky:'#171f2c',low:'#4b3e48',far:'#2e3346',mid:'#4f4553',light:'#b6a48a'}
];
for(let i=0;i<LEVELS.length;i++)LEVELS[i].biome=STAGE_PANORAMAS[i].id;
function panoBox(x,y,w,h,c){if(w>0&&h>0)rect(Math.round(x),Math.round(y),w,h,c);}
function panoLine(x1,y1,x2,y2,c,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function panoRing(x,y,r,c){ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();}
function panoWindows(x,y,w,h,c){for(let row=0;row<h;row+=14)for(let col=0;col<w;col+=13)panoBox(x+col,y+row,3,4,c);}
function drawStagePanorama(){const i=levelIndex,p=STAGE_PANORAMAS[i],dark=p.sky;
 panoBox(0,0,W,H,dark);for(let band=0;band<6;band++){ctx.globalAlpha=band*.1;panoBox(0,band*45,W,46,p.low);}ctx.globalAlpha=1;
 if(i>=2)for(let s=0;s<26+i*3;s++){const x=((s*71+13-cam*.035)%490+490)%490,y=12+(s*31)%155;panoBox(x,y,s%7===0?2:1,1,p.light);}
 const farCamera=cam*.12,farFirst=Math.floor(farCamera/180);
 for(let k=farFirst-1;k<farFirst+5;k++){const x=k*180-farCamera,h=42+pattern(k+i*7,74);panoBox(x,230-h,142,h+40,p.far);panoBox(x+9,224-h,118,6,p.mid);if(i<9)panoWindows(x+18,242-h,95,Math.min(h-12,60),p.light);}
 ctx.save();ctx.globalAlpha=.7;
 const x=290-Math.sin(cam/Math.max(1,level.length)*Math.PI)*38,y=115;
 switch(i){
 case 0:
  for(let n=0;n<5;n++){const gx=45+n*174-(cam*.17)%174;panoBox(gx,72,7,151,p.mid);panoBox(gx-12,69,126,6,p.mid);panoLine(gx+3,77,gx+94,77,p.light);panoLine(gx+83,77,gx+83,139,p.mid);panoBox(gx+75,138,18,8,p.light);for(let c=0;c<2;c++){panoBox(gx+20+c*44,182-c*13,39,24,p.far);panoBox(gx+23+c*44,185-c*13,33,2,p.light);}}
  panoBox(360,38,30,30,p.light);break;
 case 1:
  for(let n=-1;n<6;n++){const px=n*116-(cam*.1)%116;panoBox(px,24,19,198,p.far);panoBox(px+4,27,4,191,p.light);for(let q=0;q<4;q++)panoBox(px-4,50+q*44,27,4,p.mid);panoBox(px+19,116,42,9,p.mid);panoBox(px+52,116,9,90,p.mid);}
  for(let n=0;n<8;n++){const ex=(n*67+tick*5)%510,ey=245-(tick*8+n*19)%160;panoBox(ex,ey,2,3,p.light);}break;
 case 2:
  for(let n=-1;n<4;n++){const ax=n*190+50-(cam*.13)%190;panoBox(ax,119,12,110,p.mid);panoLine(ax+6,119,ax+6,60,p.light);panoLine(ax-12,80,ax+24,80,p.light);ctx.beginPath();ctx.strokeStyle=p.light;ctx.arc(ax+6,101,23,.1,Math.PI-.1);ctx.stroke();panoLine(ax+6,101,ax-13,80,p.mid,2);}
  panoRing(x+80,43,19,p.light);break;
 case 3:
  for(let row=0;row<4;row++)for(let col=0;col<6;col++){const cx=col*120-(cam*.2)%120+(row%2)*35,cy=125+row*27;panoBox(cx,cy,105,23,row%2?p.far:p.mid);for(let rib=0;rib<7;rib++)panoBox(cx+7+rib*14,cy+3,2,17,p.light);}
  for(let n=0;n<5;n++)panoLine(n*120-cam*.03%120,35,n*120+130-cam*.03%120,110,p.mid);break;
 case 4:
  panoBox(x-38,10,76,188,p.far);for(let q=0;q<6;q++){panoBox(x-45,24+q*25,90,5,p.mid);panoLine(x-34,29+q*25,x+34,49+q*25,p.light);}
  panoBox(x-10,54,20,108,p.light);for(let q=0;q<5;q++)panoBox(x-16+Math.sin(tick+q)*2,142+q*9,32-q*5,5,p.mid);panoBox(x-80,204,160,14,p.mid);break;
 case 5:
  for(let row=0;row<3;row++){const ry=126+row*37;panoLine(0,ry,W,ry,p.light);for(let n=0;n<12;n++)panoBox(n*47-cam*.24%47,ry+4,2,7,p.mid);}
  for(let n=-1;n<7;n++){const tx=n*90-(tick*22+cam*.14)%90;panoBox(tx,151,78,25,p.mid);panoBox(tx+5,154,18,8,p.light);panoBox(tx+29,154,18,8,p.light);panoBox(tx+58,154,13,8,p.light);panoBox(tx+8,176,9,3,p.far);panoBox(tx+60,176,9,3,p.far);}break;
 case 6:
  for(let n=-1;n<5;n++){const tx=n*153+15-cam*.12%153;panoBox(tx,69,10,159,p.mid);for(let c=0;c<4;c++)panoBox(tx-11,83+c*15,32,5,p.light);panoRing(tx+5,75,20,p.mid);}
  if(Math.floor(tick*2)%7===0){panoLine(88,20,108,58,p.light,2);panoLine(108,58,98,74,p.light,2);panoLine(98,74,128,112,p.light,2);}
  for(let n=0;n<30;n++){const rx=((n*53-tick*40)%490+490)%490,ry=(n*37+tick*100)%260;panoLine(rx,ry,rx-3,ry+9,p.mid);}break;
 case 7:
  for(let ship=0;ship<2;ship++){const sx=60+ship*270-Math.sin(cam/Math.max(1,level.length)*Math.PI)*35,sy=80+ship*52+Math.sin(tick*.35+ship)*4;panoBox(sx,sy,146,27,p.mid);panoBox(sx+15,sy-7,115,7,p.mid);panoBox(sx+20,sy+27,96,9,p.far);panoBox(sx+111,sy-18,16,16,p.far);for(let w=0;w<6;w++)panoBox(sx+17+w*17,sy+8,6,3,p.light);panoLine(sx+30,sy+36,sx+16,228,p.far);panoLine(sx+105,sy+36,sx+119,228,p.far);}
  break;
 case 8:
  for(let r=0;r<4;r++){panoRing(x,y,24+r*19,p.mid);for(let a=0;a<6;a++){const angle=a*Math.PI/3+tick*.15*(r%2?1:-1);panoBox(x+Math.cos(angle)*(24+r*19)-3,y+Math.sin(angle)*(24+r*19)-3,6,6,p.light);}}
  panoBox(x-3,y-3,6,6,p.light);for(let n=0;n<8;n++){const fx=(n*83+15)%480,fy=167+Math.sin(tick*.7+n)*10;panoBox(fx,fy,22,7,p.far);panoBox(fx+3,fy+7,16,4,p.mid);}break;
 case 9:
  for(let n=0;n<6;n++){const tx=n*96-cam*.16%96;panoBox(tx,25,42,203,p.far);panoBox(tx+5,32,5,190,p.mid);for(let q=0;q<9;q++){const cy=42+q*19;panoBox(tx+15,cy,20,2,p.light);panoBox(tx+15,cy+5,8+pattern(q+n,11),1,p.mid);}}
  for(let a=0;a<4;a++){const py=95+a*28;panoLine(0,py,W,py,p.mid);panoLine(0,py+1,W,py+1,p.sky);}break;
 case 10:
  ctx.globalAlpha=.65;ctx.fillStyle=p.mid;ctx.beginPath();ctx.arc(370,320,190,Math.PI,Math.PI*2);ctx.fill();ctx.globalAlpha=.7;ctx.strokeStyle=p.light;ctx.lineWidth=3;ctx.beginPath();ctx.arc(370,320,193,Math.PI,Math.PI*2);ctx.stroke();
  panoLine(-20,100,500,196,p.mid,6);panoLine(-20,106,500,202,p.light);for(let n=-1;n<7;n++){const tx=n*99-(tick*33+cam*.08)%99;panoBox(tx,112+tx*.18,66,14,p.far);panoBox(tx+5,116+tx*.18,42,2,p.light);}break;
 case 11:
  for(let r=0;r<5;r++){const radius=22+r*19;panoRing(x,y,radius,p.mid);for(let a=0;a<8;a++){const angle=a*Math.PI/4+tick*(r%2?.05:-.05);panoBox(x+Math.cos(angle)*radius-3,y+Math.sin(angle)*radius-3,7,7,p.light);}}
  ctx.globalAlpha=.3+Math.sin(tick*1.7)*.08;ctx.fillStyle=p.light;ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.fill();ctx.globalAlpha=.7;
  for(const side of [-1,1]){panoLine(x+side*30,y-19,x+side*180,30,p.mid,5);panoLine(x+side*30,y+19,x+side*180,230,p.mid,5);}break;
 }
 ctx.restore();
 // Near silhouettes become denser and larger toward the final sectors.
 const spacing=160-i*4;for(let k=-1;k<Math.ceil(W/spacing)+2;k++){const px=k*spacing-cam*.28%spacing,h=32+i*3;panoBox(px,250-h,12,h+20,p.mid);panoBox(px-7,250-h,26,4,p.light);}
 ctx.save();ctx.globalAlpha=.06;panoBox(0,195,W,75,p.light);ctx.restore();
}


/* Twenty real encounter kinds. Inject after the director and combat definitions. */
const ENEMY_ECOLOGY=[
 {id:'walker',name:'巡逻兵',family:'walker',unlockFloor:1,baseHp:4,hpGrowth:1,coin:3,role:'平射巡逻',spawnRules:'静态地面或可达平台'},
 {id:'elite',name:'重装兵',family:'elite',unlockFloor:2,baseHp:9,hpGrowth:1,coin:6,role:'三连压制',spawnRules:'静态地面'},
 {id:'drone',name:'浮游机',family:'drone',unlockFloor:1,baseHp:3,hpGrowth:1,coin:3,role:'空中瞄准',spawnRules:'真实支撑面上方48–78像素'},
 {id:'turret',name:'固定炮台',family:'turret',unlockFloor:2,baseHp:6,hpGrowth:1,coin:5,role:'扇形封锁',spawnRules:'宽度足够的静态平台'},
 {id:'charger',name:'突进兽',family:'charger',unlockFloor:2,baseHp:5,hpGrowth:1,coin:4,role:'蓄力冲锋',spawnRules:'地面巡逻范围内'},
 {id:'bomber',name:'自爆虫',family:'bomber',unlockFloor:3,baseHp:3,hpGrowth:1,coin:4,role:'近身自爆',spawnRules:'支撑面上方，保持进场距离'},
 {id:'shield_guard',name:'盾壁卫士',family:'elite',unlockFloor:4,baseHp:13,hpGrowth:1.4,coin:10,role:'正面减伤与慢推',spawnRules:'地面；背后与近战破盾'},
 {id:'mortar',name:'弧轨炮手',family:'turret',unlockFloor:4,baseHp:10,hpGrowth:1.2,coin:9,role:'锁点抛物炮',spawnRules:'静态平台；落点提前标记'},
 {id:'sniper',name:'远目狙击手',family:'walker',unlockFloor:4,baseHp:8,hpGrowth:1.1,coin:8,role:'预警锁线狙击',spawnRules:'地面或上层平台；锁定后可横移'},
 {id:'leaper',name:'跃刃猎手',family:'charger',unlockFloor:4,baseHp:9,hpGrowth:1.2,coin:8,role:'标记跳扑',spawnRules:'同一支撑面内跳跃，不跨虚空'},
 {id:'minelayer',name:'布雷工兵',family:'walker',unlockFloor:4,baseHp:10,hpGrowth:1.2,coin:9,role:'延迟触发雷区',spawnRules:'同一支撑面最多3雷；临爆先闪'},
 {id:'repairer',name:'修理蜂',family:'drone',unlockFloor:7,baseHp:12,hpGrowth:1.4,coin:12,role:'有限修复友军',spawnRules:'空中；130像素内友军，自己不回血'},
 {id:'summoner',name:'增援信标',family:'turret',unlockFloor:7,baseHp:17,hpGrowth:1.6,coin:14,role:'预警增援',spawnRules:'同面安全位置；自身最多3名存活增援'},
 {id:'tractor',name:'牵引锚机',family:'turret',unlockFloor:7,baseHp:15,hpGrowth:1.5,coin:13,role:'低速地面牵引',spawnRules:'地面；只拉地上目标，可跑离或起跳'},
 {id:'splitter',name:'裂壳机',family:'walker',unlockFloor:7,baseHp:15,hpGrowth:1.5,coin:12,role:'死亡分裂幼机',spawnRules:'死亡后同面最多2只；1秒无伤进场预警'},
 {id:'arc_node',name:'电弧节点',family:'turret',unlockFloor:7,baseHp:14,hpGrowth:1.4,coin:13,role:'短线电弧封锁',spawnRules:'连至附近友军或同面端点；先标线'},
 {id:'flanker',name:'侧翼游隼',family:'drone',unlockFloor:10,baseHp:14,hpGrowth:1.8,coin:16,role:'横掠变位与斜射',spawnRules:'支撑面上空边界内横掠'},
 {id:'counter',name:'反击执卫',family:'elite',unlockFloor:10,baseHp:23,hpGrowth:2,coin:19,role:'受击延迟反击',spawnRules:'地面；反击有冷却与0.65秒预警'},
 {id:'bombardier',name:'重载轰炸机',family:'bomber',unlockFloor:10,baseHp:14,hpGrowth:1.8,coin:17,role:'三枚重力投弹',spawnRules:'空中支撑范围；落区标记，弹体限时'},
 {id:'crusher',name:'重压践踏者',family:'elite',unlockFloor:10,baseHp:28,hpGrowth:2.2,coin:22,role:'长预警地波与近压',spawnRules:'地面；地波可跳过，冲击不越支撑边界'}
];
const ECOLOGY_BY_ID=Object.fromEntries(ENEMY_ECOLOGY.map(c=>[c.id,c]));
const ECOLOGY_NEW_IDS=ENEMY_ECOLOGY.slice(6).map(c=>c.id);
function ecologyGetKind(e){return e&&ECOLOGY_BY_ID[e.kind]?e.kind:e&&e.type;}
function ecologyPoolForFloor(floor){return ENEMY_ECOLOGY.filter(c=>c.unlockFloor<=floor).map(c=>c.id);}
function ecologyClamp(x,a,b){return Math.max(a,Math.min(b,x));}
function ecologySurface(e){
 if(e.directorSupport)return e.directorSupport;
 const candidates=platformList.filter(p=>!p.move&&e.x+e.w>p.x+4&&e.x<p.x+p.w-4);
 const p=candidates.sort((a,b)=>Math.abs(a.y-e.y-e.h)-Math.abs(b.y-e.y-e.h))[0];
 if(p)e.directorSupport=p;return p;
}
function ecologyFresh(e){return e.ecology||(e.ecology={age:0,phase:'idle',timer:.7+(e.id%5)*.15,guard:0,counterTimer:0,counterCooldown:0,mines:[],stats:{attacks:0,shots:0,healed:0,summons:0,pulls:0}});}
const ecologySpawnBase=spawnEnemy;
spawnEnemy=function(kind,x,y,range=60){
 const cfg=ECOLOGY_BY_ID[kind],family=cfg?cfg.family:kind;
 const result=ecologySpawnBase(family,x,y,range),e=result||enemies[enemies.length-1];if(!e)return e;
 e.kind=cfg?cfg.id:family;e.ecologyControlled=!!cfg&&ECOLOGY_NEW_IDS.includes(cfg.id);
 if(cfg){const floor=levelIndex+1;e.coin=Math.max(e.coin||0,cfg.coin+Math.floor(Math.max(0,floor-cfg.unlockFloor)/2));
  if(e.ecologyControlled){const multiplier=typeof rogueDirector!=='undefined'&&rogueDirector?rogueDirector.config.hpMultiplier:1;e.hp=e.maxHp=Math.round((cfg.baseHp+Math.max(0,floor-cfg.unlockFloor)*cfg.hpGrowth)*multiplier);ecologyFresh(e);}}
 return e;
};
const ecologyPlanBase=directorMakeSpawn;
directorMakeSpawn=function(surface,rng,kind,xOverride){
 const cfg=ECOLOGY_BY_ID[kind],plan=ecologyPlanBase(surface,rng,cfg?cfg.family:kind,xOverride);
 plan.type=cfg?cfg.id:kind;plan.kind=plan.type;plan.family=cfg?cfg.family:kind;return plan;
};
function ecologyShot(e,x,y,vx,vy=0,gravity=0,options={}){
 if(shots.length>=320||shots.filter(b=>b.ecologyOwner===e.id&&b.life>0).length>=12)return false;
 enemyShot(x,y,vx,vy,gravity);const b=shots[shots.length-1];b.ecologyOwner=e.id;b.life=Math.min(3.5,options.life||3.2);b.w=options.w||6;b.h=options.h||6;b.ecologyKind=options.kind||e.kind;
 ecologyFresh(e).stats.shots++;return true;
}
function ecologyAimed(e,count=1,speed=120,spread=.16,target){
 const ai=ecologyFresh(e),x=e.x+e.w/2,y=e.y+e.h*.45,t=target||{x:player.x+7,y:player.y+11},a=Math.atan2(t.y-y,t.x-x);
 for(let k=0;k<count;k++){const angle=a+(k-(count-1)/2)*spread;ecologyShot(e,x,y,Math.cos(angle)*speed,Math.sin(angle)*speed);}
}
function ecologyWarn(e,attack,duration,data={}){
 const ai=ecologyFresh(e);ai.phase='warn';ai.attack=attack;ai.timer=duration;ai.duration=duration;ai.target={x:player.x+7,y:player.y+11,...data};
}
function ecologyLocalCount(){return enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).length;}
function ecologyCanSummon(e){const cap=typeof rogueDirector!=='undefined'&&rogueDirector?rogueDirector.config.localCap:16;return ecologyLocalCount()<cap&&enemies.filter(n=>!n.dead).length<160&&enemies.filter(n=>!n.dead&&n.ecologyOwner===e.id).length<3;}
function ecologySummon(e,offset,fragment=false){
 if(!ecologyCanSummon(e))return null;const p=ecologySurface(e);if(!p||p.w<70)return null;
 const w=fragment?12:18,h=fragment?12:20,x=ecologyClamp(e.x+offset,p.x+12,p.x+p.w-w-12);
 if(!fragment&&Math.abs(x-player.x)<95)return null;
 const child=spawnEnemy('walker',x,p.y-20,Math.min(35,p.w/4));
 child.ecologyOwner=e.id;child.ecologyControlled=true;child.ecologyFragment=fragment;child.w=w;child.h=h;child.y=p.y-h;child.directorSupport=p;child.baseY=child.y;
 child.hp=child.maxHp=Math.max(2,Math.ceil((levelIndex+1)*.55));child.coin=fragment?2:3;
 const ai=ecologyFresh(child);ai.spawnGrace=1;ai.phase='arriving';ai.timer=1;
 child.min=Math.max(p.x+8,child.x-35);child.max=Math.min(p.x+p.w-child.w-8,child.x+35);
 ecologyFresh(e).stats.summons++;level.totalEnemies=(level.totalEnemies||1)+1;
 return child;
}
function ecologyIncomingDamage(e,amount,source={}){
 if(!Number.isFinite(amount)||amount<=0)return 0;
 if(!e||!e.ecologyControlled)return amount;
 const ai=ecologyFresh(e),kind=ecologyGetKind(e),sx=Number.isFinite(source.x)?source.x+((source.w||0)/2):player.x+7,front=(sx-(e.x+e.w/2))*e.dir>=0;
 if(kind==='shield_guard'&&ai.guard>0&&front){
  if(source.kind==='melee'){ai.guard=0;ai.timer=Math.max(ai.timer,.65);e.stun=Math.max(e.stun||0,.4);return amount*.85;}
  return amount*.3;
 }
 if(kind==='counter'&&ai.counterCooldown<=0){ai.counterTimer=.65;ai.counterCooldown=2.8;ai.counterTarget={x:player.x+7,y:player.y+11};}
 return amount;
}
function ecologyCommit(e){
 const ai=ecologyFresh(e),p=ecologySurface(e),target=ai.target;ai.stats.attacks++;ai.phase='idle';ai.timer=2.2/Math.max(1,e.directorFire||1);
 switch(e.kind){
  case 'shield_guard':ai.guard=1.45;ecologyAimed(e,2,105,.13,target);ai.timer=2.7;break;
  case 'mortar':{const t=1.1,g=165,x=e.x+e.w/2,y=e.y+3;ecologyShot(e,x,y,(target.x-x)/t,(target.y-y-.5*g*t*t)/t,g,{w:8,h:8,life:2.7});ai.timer=2.9;break;}
  case 'sniper':{const x=e.x+e.w/2,y=e.y+8,a=Math.atan2(target.y-y,target.x-x);ecologyShot(e,x,y,Math.cos(a)*245,Math.sin(a)*245,0,{w:9,h:3,life:2.4});ai.timer=3.1;break;}
  case 'leaper':ai.phase='leaping';ai.motionAge=0;ai.startX=e.x;ai.startY=e.y;ai.endX=p?ecologyClamp(target.x-e.w/2,p.x+10,p.x+p.w-e.w-10):e.x;break;
  case 'minelayer':if(p&&ai.mines.length<3)ai.mines.push({x:ecologyClamp(e.x+e.dir*30,p.x+10,p.x+p.w-10),y:p.y,life:8,arm:.8,trigger:-1});ai.timer=2.6;break;
  case 'repairer':{const ally=enemies.find(n=>n.id===target.ally&&!n.dead);if(ally&&Math.hypot(ally.x-e.x,ally.y-e.y)<150){const heal=Math.min(5,Math.ceil(ally.maxHp*.15),ally.maxHp-ally.hp);ally.hp+=heal;ai.stats.healed+=heal;burst(ally.x+ally.w/2,ally.y,'#9dffad',5);}else ecologyAimed(e,1,95,.1,target);ai.timer=3.8;break;}
  case 'summoner':ecologySummon(e,-85);ecologySummon(e,85);ai.timer=5.5;break;
  case 'tractor':ai.phase='pulling';ai.fieldTime=1.5;ecologyAimed(e,2,80,.3,target);ai.timer=3.4;break;
  case 'splitter':ecologyAimed(e,3,105,.22,target);ai.timer=2.9;break;
  case 'arc_node':ai.phase='arc';ai.arcTime=.65;ai.arcEnd={x:target.x,y:target.y};ai.timer=3.3;break;
  case 'flanker':ai.phase='flanking';ai.motionAge=0;ai.startX=e.x;ai.endX=p?ecologyClamp(target.x+(player.x>e.x?55:-55),p.x+12,p.x+p.w-e.w-12):e.x;break;
  case 'counter':ecologyAimed(e,1,112,.1,target);ai.timer=3.4;break;
  case 'bombardier':for(let k=-1;k<=1;k++)ecologyShot(e,e.x+e.w/2+k*10,e.y+e.h,(target.x-e.x)*.12+k*14,30,120,{w:7,h:9,life:2.8});ai.timer=3.1;break;
  case 'crusher':for(const dir of [-1,1])ecologyShot(e,e.x+e.w/2,e.y+e.h-6,dir*105,0,0,{w:11,h:5,life:1.5});ai.timer=3.2;break;
 }
}
function ecologyUpdateEnemy(e,dt){
 if(!e||e.dead||state!=='playing')return;const ai=ecologyFresh(e),p=ecologySurface(e);dt=Math.min(.05,Math.max(0,dt));ai.age+=dt;
 ai.guard=Math.max(0,ai.guard-dt);ai.counterCooldown=Math.max(0,ai.counterCooldown-dt);
 const flying=e.type==='drone'||e.type==='bomber',bounds=p?{min:p.x+8,max:p.x+p.w-e.w-8}:{min:e.min,max:e.max};
 if(!flying&&p&&ai.phase!=='leaping')e.y=p.y-e.h;
 if(flying)e.y=ecologyClamp(e.baseY+Math.sin(ai.age*2+e.id)*8,35,p?p.y-e.h-28:190);
 if(ai.spawnGrace>0){ai.spawnGrace-=dt;if(ai.spawnGrace<=0)ai.phase='idle';return;}
 if(ai.counterTimer>0){ai.counterTimer-=dt;if(ai.counterTimer<=0)ecologyAimed(e,3,130,.16,ai.counterTarget);}
 for(const m of ai.mines){
  m.life-=dt;m.arm-=dt;if(m.arm<=0&&m.trigger<0&&Math.abs(player.x+7-m.x)<55&&Math.abs(player.y+player.h-m.y)<38)m.trigger=.6;
  if(m.trigger>=0){m.trigger-=dt;if(m.trigger<=0){for(const vx of [-65,0,65])ecologyShot(e,m.x,m.y-9,vx,-95,65,{life:1.7});m.life=0;}}
 }
 ai.mines=ai.mines.filter(m=>m.life>0);
 if(e.ecologyFragment||e.kind==='walker'){
  e.dir=player.x<e.x?-1:1;e.x+=e.dir*(e.ecologyFragment?43:27)*dt;
  ai.timer-=dt;if(ai.phase==='warn'&&ai.timer<=0){ecologyAimed(e,1,100);ai.phase='idle';ai.timer=2.8;}
  else if(ai.phase!=='warn'&&ai.timer<=0)ecologyWarn(e,'fragment-shot',.5);
 }else if(ai.phase==='leaping'){
  ai.motionAge+=dt;const t=Math.min(1,ai.motionAge/.82);e.x=ai.startX+(ai.endX-ai.startX)*t;e.y=ai.startY-Math.sin(t*Math.PI)*48;
  if(t>=1){e.y=p?p.y-e.h:ai.startY;ai.phase='idle';ai.timer=1.8;}
 }else if(ai.phase==='flanking'){
  ai.motionAge+=dt;const t=Math.min(1,ai.motionAge/.7);e.x=ai.startX+(ai.endX-ai.startX)*t;
  if(t>=1){ecologyAimed(e,2,132,.2);ai.phase='idle';ai.timer=2.6;}
 }else if(ai.phase==='pulling'){
  ai.fieldTime-=dt;
  if(player.ground&&Math.abs(player.x-e.x)<135&&Math.abs(player.y-e.y)<28){const delta=Math.sign(e.x-player.x)*22*dt;if(typeof movePlayerHorizontal==='function')movePlayerHorizontal(delta);ai.stats.pulls+=Math.abs(delta);}
  if(ai.fieldTime<=0){ai.phase='idle';ai.timer=3.2;}
 }else if(ai.phase==='arc'){
  ai.arcTime-=dt;const s={ax:e.x+e.w/2,ay:e.y+e.h/2,bx:ai.arcEnd.x,by:ai.arcEnd.y};
  if(segmentHitsBox(s,player,2))damage(damageSource('enemy-arc',{id:e.id,enemyKind:e.kind,x:e.x,y:e.y}));if(ai.arcTime<=0){ai.phase='idle';ai.timer=3.2;}
 }else{
  ai.timer-=dt;
  if(ai.phase==='warn'&&ai.timer<=0)ecologyCommit(e);
  else if(ai.phase==='idle'){
   const speed={shield_guard:12,sniper:12,minelayer:20,splitter:21,repairer:15,counter:13,bombardier:17,crusher:12}[e.kind]||0;
   e.x+=e.dir*speed*dt*(e.directorSpeed||1);if(e.x<=bounds.min||e.x>=bounds.max)e.dir*=-1;
   if(ai.timer<=0&&Math.abs(player.x-e.x)<360){
    e.dir=player.x<e.x?-1:1;
    if(e.kind==='repairer'){const ally=enemies.filter(n=>n!==e&&!n.dead&&n.hp<n.maxHp&&Math.hypot(n.x-e.x,n.y-e.y)<130).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];ecologyWarn(e,'repair',.9,ally?{x:ally.x+ally.w/2,y:ally.y+ally.h/2,ally:ally.id}:{});}
    else if(e.kind==='arc_node'){const ally=enemies.find(n=>n!==e&&!n.dead&&Math.hypot(n.x-e.x,n.y-e.y)<125);const x=ally?ally.x+ally.w/2:ecologyClamp(e.x+e.dir*95,bounds.min,bounds.max+e.w);ecologyWarn(e,'arc',.9,{x,y:ally?ally.y+ally.h/2:e.y+e.h/2});}
    else ecologyWarn(e,e.kind,{shield_guard:.7,mortar:1,sniper:1.05,leaper:.7,minelayer:.6,summoner:1.2,tractor:1,splitter:.75,flanker:.7,counter:.65,bombardier:1,crusher:1.1}[e.kind]||.8);
   }
  }
 }
 e.x=ecologyClamp(e.x,bounds.min,bounds.max);
 if(hit(player,e))damage(damageSource('contact',{id:e.id,enemyKind:e.kind||e.type,x:e.x+e.w/2,y:e.y+e.h/2}));
}
function ecologyAfterEnemyDeath(e){
 if(!e||e.ecologyDeathHandled)return;e.ecologyDeathHandled=true;
 if(e.kind==='splitter'){ecologySummon(e,-42,true);ecologySummon(e,42,true);}
}
// Every kind has a distinct rectangle topology; colors are supplementary.
function ecologyGeometry(kind){
 const a=[],r=(x,y,w,h,c='metal')=>a.push([x,y,w,h,c]);
 switch(kind){
  case 'shield_guard':r(4,2,11,15);r(1,0,12,5,'gold');r(0,5,5,17,'cyan');r(2,8,2,9,'ink');r(7,17,4,5);r(14,14,4,8);r(15,6,7,3);break;
  case 'mortar':r(0,12,20,4);r(3,8,14,4);r(5,1,4,10);r(8,0,8,4,'gold');r(13,3,4,8,'red');r(1,15,4,2);r(16,15,4,2);break;
  case 'sniper':r(3,4,10,11);r(2,0,13,6,'cyan');r(13,5,10,2,'gold');r(10,3,4,2);r(4,15,3,5);r(11,15,3,5);r(0,8,3,6,'ink');break;
  case 'leaper':r(5,3,9,9,'red');r(8,0,6,4);r(1,10,6,5);r(12,10,6,5);r(0,15,8,3,'gold');r(12,15,8,3,'gold');r(3,5,3,4,'cyan');break;
  case 'minelayer':r(3,3,12,12);r(1,0,14,5,'gold');r(0,7,5,7,'red');r(14,6,5,8,'red');r(5,15,3,5);r(11,15,3,5);r(7,6,5,2,'ink');break;
  case 'repairer':r(6,4,8,8,'cyan');r(0,1,7,4);r(13,1,7,4);r(1,9,5,2);r(14,9,5,2);r(9,1,2,12,'gold');r(5,6,10,2,'gold');break;
  case 'summoner':r(3,11,14,5);r(6,5,8,7,'cyan');r(8,0,4,7,'gold');r(2,1,3,6);r(15,1,3,6);r(0,7,4,3,'red');r(16,7,4,3,'red');break;
  case 'tractor':r(4,9,12,7);r(7,3,6,9);r(2,0,4,9,'cyan');r(14,0,4,9,'cyan');r(2,8,7,3,'gold');r(11,8,7,3,'gold');r(0,14,20,2,'ink');break;
  case 'splitter':r(1,4,7,12,'gold');r(10,4,7,12,'gold');r(4,0,10,5);r(7,5,4,10,'red');r(2,16,5,4);r(11,16,5,4);r(8,1,2,3,'ink');break;
  case 'arc_node':r(4,12,12,4);r(8,2,4,12,'cyan');r(2,4,16,2,'gold');r(1,0,4,7);r(15,0,4,7);r(6,7,8,3,'red');r(0,15,20,1,'ink');break;
  case 'flanker':r(5,5,10,5,'cyan');r(0,0,5,9);r(15,0,5,9);r(2,9,7,3,'gold');r(11,9,7,3,'gold');r(8,2,4,4,'ink');r(9,11,2,3,'red');break;
  case 'counter':r(4,5,12,12);r(5,0,11,7,'gold');r(0,7,5,9,'red');r(15,7,5,9,'red');r(6,17,4,5);r(13,17,4,5);r(8,7,5,3,'cyan');r(1,3,3,5,'ink');break;
  case 'bombardier':r(3,4,12,7,'red');r(0,0,18,4);r(0,5,3,8);r(15,5,3,8);r(4,11,3,5,'gold');r(11,11,3,5,'gold');r(7,2,4,4,'cyan');break;
  case 'crusher':r(1,4,18,11);r(4,0,12,6,'red');r(0,13,7,9);r(13,13,7,9);r(2,18,5,4,'gold');r(13,18,5,4,'gold');r(7,7,6,5,'ink');r(8,8,4,2,'cyan');break;
 }
 return a;
}
const ecologyDrawBase=drawEnemy;
drawEnemy=function(e){
 if(!e||e.dead)return;
 if(!e.ecologyControlled){ecologyDrawBase(e);return;}
 const ai=ecologyFresh(e),kind=ecologyGetKind(e),palette={ink:'#182a36',metal:'#8faaba',gold:'#ffd07a',cyan:'#8df4d7',red:'#e78c88'};
 if(kind==='walker'&&!e.ecologyFragment)ecologyDrawBase(e);
 else{ctx.save();ctx.globalAlpha=.22;rect(e.x-1,e.y+e.h+1,e.w+2,2,'#091621');ctx.globalAlpha=1;const bob=e.type==='drone'||e.type==='bomber'?0:ai.phase==='idle'?Math.sin(ai.age*7)*.55:0;ctx.translate(e.x+(e.dir<0?e.w:0),e.y+bob);ctx.scale(e.dir<0?-1:1,1);
  if(e.ecologyFragment){rect(0,5,12,7,palette.metal);rect(3,1,6,6,palette.gold);rect(2,6,8,2,palette.red);}
  else for(const [x,y,w,h,c]of ecologyGeometry(kind)){const leg=y>=15&&h>=3&&ai.phase==='idle'?Math.sin(ai.age*8+(x<10?0:Math.PI))*.8:0;rect(x+leg,y,w,h,e.flash>0?colors.cream:palette[c]);}if(e.type==='drone'||e.type==='bomber'){ctx.globalAlpha=.55;rect(4,e.h,2,2+Math.sin(ai.age*18)*1.5,palette.cyan);rect(e.w-6,e.h,2,2+Math.cos(ai.age*18)*1.5,palette.cyan);ctx.globalAlpha=1;}
  ctx.restore();}
 if(e.hp<e.maxHp){rect(e.x,e.y-5,e.w,2,'#142b3a');rect(e.x,e.y-5,e.w*Math.max(0,e.hp/e.maxHp),2,palette.red);}
 if(ai.guard>0){rect(e.dir>0?e.x+e.w+2:e.x-4,e.y-1,2,e.h+2,'#8df4d7');}
 if(ai.spawnGrace>0){text('到场',e.x+e.w/2,e.y-7,6,'#ffd07a','center');return;}
 if(ai.phase==='warn'||ai.counterTimer>0){
  const target=ai.counterTimer>0?ai.counterTarget:ai.target;
  text(kind==='repairer'?'修复':'!',e.x+e.w/2,e.y-7,8,'#ffd07a','center');
  if(target){ctx.save();ctx.strokeStyle=kind==='repairer'?'#9dffad':'#ffc379';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(e.x+e.w/2,e.y+e.h/2);ctx.lineTo(target.x,target.y);ctx.stroke();ctx.restore();
   if(['mortar','leaper','bombardier','crusher'].includes(kind)){const p=ecologySurface(e);rect(target.x-15,(p?p.y:230)-3,30,2,'#ffd07a');}}
 }
 for(const m of ai.mines){rect(m.x-4,m.y-5,8,5,m.trigger>=0?'#ffc379':'#8faaba');if(m.arm<=0)rect(m.x-1,m.y-8,2,2,'#ff8f89');}
 if(ai.phase==='pulling'){ctx.save();ctx.strokeStyle='#8df4d7';ctx.setLineDash([4,5]);ctx.beginPath();ctx.ellipse(e.x+e.w/2,e.y+e.h,135,20,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
 if(ai.phase==='arc'){ctx.save();ctx.strokeStyle='#b6edff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x+e.w/2,e.y+e.h/2);ctx.lineTo(ai.arcEnd.x,ai.arcEnd.y);ctx.stroke();ctx.restore();}
 if(e.stun>0)text('✦',e.x+e.w/2,e.y-10,7,'#ffd07a','center');
};
const ECOLOGY_WEAKNESSES={shield_guard:'举盾时正面枪伤降为30%；绕背全伤，近战破盾并短暂眩晕。',mortar:'炮弹只瞄准预警时位置；离开落点或进入炮手侧后方。',sniper:'1.05秒锁线预警，发射后冷却较长；锁点后换位。',leaper:'0.7秒标记跳扑，同一地面内飞行0.82秒；离开落点。',minelayer:'每只最多3雷；靠近触发后0.6秒才炸，离开标记或跳过。',repairer:'修复前0.9秒绿线，限130像素、单次最多5血、不自愈；优先打断。',summoner:'1.2秒预警后增援，最多3名自身存活召唤；先击毁信标。',tractor:'1秒预警后仅牵引地上135像素内目标，速度22像素/秒；跳跃或跑出。',splitter:'本体不减伤；死亡最多分裂2幼机，幼机1秒到场期间不接触伤害。',arc_node:'0.9秒标线后电弧持续0.65秒，跳离短线或先破坏节点。',flanker:'0.7秒锁位后在支撑范围内横掠；避开横掠终点并追踪射击。',counter:'直接受击后0.65秒预警三连反击，2.8秒冷却；换位射击，未设伤害免疫。',bombardier:'1秒落区预警后投3弹，弹体有重力和寿命；提前离开投弹列。',crusher:'1.1秒预警才释放双向低地波；跳过地波，在冷却期间反击。'};
for(const cfg of ENEMY_ECOLOGY.slice(6))if(!ENEMY_CODEX.some(c=>c.type===cfg.id))ENEMY_CODEX.push({type:cfg.id,name:cfg.name,glyph:'◆',tag:'第'+cfg.unlockFloor+'关起 · '+cfg.role,desc:ECOLOGY_WEAKNESSES[cfg.id]});
window.ENEMY_ECOLOGY=ENEMY_ECOLOGY;

const ecologyDieBase=dieEnemy;dieEnemy=function(e){const alive=e&&!e.dead;const result=ecologyDieBase(e);if(alive&&e.dead)ecologyAfterEnemyDeath(e);return result;};

/* Foreground materials stay inside the authored collider; top contact edge remains explicit. */
const STAGE_MATERIALS=[
 ['#476b7b','#9ac5bf','rail'],['#69434b','#d9a06e','heat'],['#3a526e','#90b8ce','circuit'],['#4c6571','#b6b08a','crate'],['#3c5555','#9baf80','brace'],['#50546c','#c3b1a4','track'],['#315966','#91c9c1','coil'],['#635e76','#b9c7c7','rib'],['#454a6a','#b6acd7','ring'],['#30566a','#90c2cd','data'],['#444b69','#bfbdde','orbit'],['#493d59','#e5b1a2','core']
];
const scenePlatformBase=drawPlatform;
drawPlatform=function(p){scenePlatformBase(p);if(p.h<10)return;const [panel,light,motif]=STAGE_MATERIALS[levelIndex]||STAGE_MATERIALS[0];ctx.save();ctx.beginPath();ctx.rect(p.x+2,p.y+3,Math.max(0,p.w-4),Math.max(0,p.h-4));ctx.clip();const start=p.x+Math.max(0,Math.floor((cam-p.x)/40))*40;for(let x=start;x<Math.min(p.x+p.w,cam+W+42);x+=40){
 rect(x+3,p.y+8,34,Math.min(10,p.h-9),panel);rect(x+5,p.y+9,1,1,light);rect(x+34,p.y+9,1,1,light);
 switch(motif){
 case 'rail':rect(x+8,p.y+12,24,1,light);rect(x+11,p.y+14,4,2,'#263e50');break;
 case 'heat':for(let k=0;k<4;k++)rect(x+9+k*5,p.y+10,2,6,'#372d3b');rect(x+11,p.y+15,18,1,light);break;
 case 'circuit':rect(x+8,p.y+11,12,1,light);rect(x+19,p.y+11,1,5,light);rect(x+20,p.y+15,10,1,light);break;
 case 'crate':rect(x+8,p.y+10,23,1,light);rect(x+8,p.y+10,1,7,light);rect(x+30,p.y+10,1,7,light);rect(x+14,p.y+13,10,2,'#283d4b');break;
 case 'brace':for(let k=0;k<6;k++)rect(x+9+k*3,p.y+10+k,3,2,light);break;
 case 'track':rect(x+6,p.y+10,28,2,'#263349');for(let k=0;k<5;k++)rect(x+9+k*5,p.y+13,2,4,light);break;
 case 'coil':for(let k=0;k<4;k++){rect(x+10+k*5,p.y+10,2,6,light);rect(x+11+k*5,p.y+12,3,1,'#193746');}break;
 case 'rib':rect(x+7,p.y+10,26,1,light);rect(x+12,p.y+12,2,5,light);rect(x+26,p.y+12,2,5,light);break;
 case 'ring':ctx.strokeStyle=light;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x+20,p.y+13,10,3,0,0,Math.PI*2);ctx.stroke();break;
 case 'data':for(let k=0;k<5;k++)rect(x+9+k*5,p.y+10,2,2+(k%3)*2,light);break;
 case 'orbit':rect(x+7,p.y+13,27,1,light);rect(x+16,p.y+10,2,7,light);rect(x+25,p.y+11,3,3,light);break;
 case 'core':rect(x+13,p.y+10,14,7,'#29283f');rect(x+16,p.y+12,8,3,light);rect(x+8,p.y+12,3,1,light);rect(x+29,p.y+12,3,1,light);break;
 }
 }ctx.restore();};

/* Twelve authored boss mechanisms. The core owns HP, death, coins and stage completion. */
const BOSS_ARCHETYPES=[
 {id:'loader',name:'装卸巨臂',mechanic:'锁定落点重砸',warning:1,counter:'离开金色落点；重砸后2秒反击'},
 {id:'furnace_king',name:'熔炉暴君',mechanic:'低位喷焰与锁点抛物弹',warning:1.05,counter:'跳避低位喷焰，锁点后离开抛物线落区'},
 {id:'dish_array',name:'碟阵监视者',mechanic:'三碟分时锁线',warning:1.15,counter:'锁线后横移；线束依次激活'},
 {id:'stacker',name:'堆垛统领',mechanic:'可破坏实体货箱',warning:1.05,counter:'射破6血货箱或跳过；每箱限时9秒'},
 {id:'drill',name:'深井钻王',mechanic:'地下定位与延迟钻出',warning:1.1,counter:'离开定位圈；出土恢复期全额反击'},
 {id:'rail_engine',name:'调度暴走列车',mechanic:'横穿轨道与锁线信号弹',warning:1.25,counter:'跃过车身并在锁线后换位；横穿后停机'},
 {id:'electrode',name:'雷暴双极',mechanic:'可击破电极与联接电弧',warning:1.2,counter:'先打6血电极断弧，失去电极后本体更脆弱'},
 {id:'carrier',name:'云舰母巢',mechanic:'有上限的召唤与周期露核',warning:1.25,counter:'清理最多3个存活护卫；露核3秒提高伤害'},
 {id:'gravity_core',name:'引力执政官',mechanic:'预警拉推场与定点引力井',warning:1.2,counter:'起跳避开地面拉推，移动离开引力井'},
 {id:'prism',name:'棱镜伪王',mechanic:'可击破假身与真身标识',warning:1.15,counter:'真身实心白核，假身空心；打散假身减少交叉火力'},
 {id:'orbital',name:'轨道裁决者',mechanic:'三点分时轨道打击',warning:1.3,counter:'锁点后离开竖列，利用分时打击间隙反击'},
 {id:'terminal',name:'终端合议体',mechanic:'按血量切换重砸/引力轨道/列车轨道组合',warning:1.4,counter:'观察阶段：前期避落点，中期跳出拉场，后期先让横穿再避轨道'}
];
for(let i=0;i<LEVELS.length;i++){LEVELS[i].bossArchetype=BOSS_ARCHETYPES[i].id;LEVELS[i].bossName=BOSS_ARCHETYPES[i].name;LEVELS[i].desc=BOSS_ARCHETYPES[i].mechanic+'。'+BOSS_ARCHETYPES[i].counter+'。';}
let bossArchetype=null;
function archetypeClamp(v,a,b){return Math.max(a,Math.min(b,v));}
function archetypeArena(){
 const p=platformList.find(f=>f.isFloor&&!f.archetypeSolid&&level.bossX>=f.x&&level.bossX+boss.w<=f.x+f.w);
 return {p,min:Math.max(level.bossStart,p?p.x+12:level.bossStart),max:Math.min(level.length-boss.w-20,p?p.x+p.w-boss.w-12:level.length-boss.w-20),ground:p?p.y:230};
}
function archetypeRemoveObject(o){
 o.dead=true;if(o.platform){platformList=platformList.filter(p=>p!==o.platform);if(player&&player.stand===o.platform){player.stand=null;player.ground=false;}}
}
function archetypeCleanup(){
 if(!bossArchetype)return;
 for(const o of bossArchetype.objects)archetypeRemoveObject(o);
 shots=shots.filter(b=>!b.archetypeOwner);for(const e of enemies)if(e.archetypeSummon)e.dead=true;bossArchetype.objects=[];bossArchetype.hazards=[];bossArchetype.action=null;
 if(typeof rogueDirector!=='undefined'&&rogueDirector){rogueDirector.bossAction=null;rogueDirector.bossAim=null;}
}
const archetypeResetBase=reset;
reset=function(...args){archetypeCleanup();const result=archetypeResetBase(...args);
 bossArchetype={id:BOSS_ARCHETYPES[levelIndex].id,profile:BOSS_ARCHETYPES[levelIndex],cycle:0,stage:1,phase:'idle',action:null,objects:[],hazards:[],sequence:0,coreOpen:false,
  stats:{warnings:0,commits:0,shots:0,damageWindows:0,objectsBroken:0,summons:0,pulls:0,stages:[]}};
 boss.archetype=bossArchetype.id;const arena=archetypeArena();boss.x=archetypeClamp(boss.x,arena.min,arena.max);boss.y=arena.ground-boss.h;return result;
};
function archetypeShot(x,y,vx,vy=0,gravity=0,life=3){
 if(!bossArchetype||shots.length>=350||shots.filter(b=>b.archetypeOwner).length>=60)return false;
 enemyShot(x,y,vx,vy,gravity);const b=shots[shots.length-1];b.archetypeOwner=bossArchetype.id;b.life=Math.min(3.5,life);bossArchetype.stats.shots++;return true;
}
function archetypeFan(target,count=3,speed=110,spread=.2,origin){
 const x=origin?origin.x:boss.x+boss.w/2,y=origin?origin.y:boss.y+boss.h*.45,a=Math.atan2(target.y-y,target.x-x);speed=Math.max(speed,Math.min(260,Math.hypot(target.x-x,target.y-y)/2.4));
 for(let k=0;k<count;k++){const angle=a+(k-(count-1)/2)*spread;archetypeShot(x,y,Math.cos(angle)*speed,Math.sin(angle)*speed);}
}
function archetypeAddHazard(kind,rectOrLine,delay,life){
 if(bossArchetype.hazards.length>=18)return null;const h={kind,...rectOrLine,delay,life,active:false};bossArchetype.hazards.push(h);return h;
}
function archetypeAddObject(kind,x,y,w,h,hp=6,life=9){
 const a=bossArchetype;if(a.objects.filter(o=>!o.dead&&o.kind===kind).length>=(kind==='crate'?3:kind==='node'?2:2))return null;
 if(a.objects.some(o=>!o.dead&&o.kind===kind&&hit({x:x-3,y,w:w+6,h},o)))return null;
 const o={id:'arch-'+a.id+'-'+(++a.sequence),kind,x,y,w,h,hp,maxHp:hp,life,dead:false};
 if(kind==='crate'){o.platform={x,y,w,h,isFloor:true,baseX:x,baseY:y,prevX:x,prevY:y,move:null,archetypeSolid:true};platformList.push(o.platform);}
 a.objects.push(o);return o;
}
function archetypeObjectDamage(o,amount){if(o.dead||!Number.isFinite(amount)||amount<=0)return;o.hp-=amount;if(o.hp<=0){archetypeRemoveObject(o);bossArchetype.stats.objectsBroken++;burst(o.x+o.w/2,o.y+o.h/2,colors.gold,10);}}
function archetypeStrikeObjects(segment,amount){
 if(!bossArchetype)return 0;let count=0;
 for(const o of bossArchetype.objects)if(!o.dead&&!meleeHits.has(o.id)&&segmentHitsBox(segment,o)){meleeHits.add(o.id);archetypeObjectDamage(o,amount);count++;}
 return count;
}
function archetypeBulletObjects(dt){
 for(const b of bullets){if(b.life<=0||b.rogueDormant||!Number.isFinite(b.dmg))continue;
  for(const o of bossArchetype.objects){if(o.dead||(b.hitSet&&b.hitSet.has(o.id)))continue;
   const s={ax:b.x+b.w/2,ay:b.y+b.h/2,bx:b.x+b.w/2+b.vx*dt,by:b.y+b.h/2+b.vy*dt};
   if(segmentHitsBox(s,o,Math.max(b.w,b.h)/2)){const amount=primaryImpactDamage(b);if(b.hitSet)b.hitSet.add(o.id);archetypeObjectDamage(o,amount);if(!b.pierce)b.life=0;break;}
  }
 }
}
function archetypeIncomingBossDamage(amount,source={}){
 if(!Number.isFinite(amount)||amount<=0)return 0;const a=bossArchetype;if(!a)return amount;
 if(a.id==='carrier')return amount*(a.coreOpen?1.25:.35);
 if(a.id==='drill'&&a.action&&a.phase==='active'&&a.action.time<.8)return amount*.15;
 if(a.id==='electrode')return amount*(a.objects.some(o=>o.kind==='node'&&!o.dead)?.65:1.2);
 return amount*(a.phase==='recover'?1.12:1);
}
function archetypeSummon(x){
 const a=bossArchetype,bounds=archetypeArena(),p=bounds.p;if(!p)return;
 const cap=rogueDirector?rogueDirector.config.localCap:16;
 if(enemies.filter(e=>!e.dead&&e.archetypeSummon).length>=3||enemies.filter(e=>!e.dead&&Math.abs(e.x-player.x)<620).length>=cap)return;
 x=archetypeClamp(x,p.x+18,p.x+p.w-38);if(Math.abs(x-player.x)<105)return;
 const kind=a.cycle%2?'drone':'charger',plan=directorMakeSpawn(p,rogueDirector?rogueDirector.random:()=>.5,kind,x),e=directorSpawn(plan);
 e.archetypeSummon=true;e.stun=Math.max(e.stun||0,1.2);a.stats.summons++;level.totalEnemies++;return e;
}
function archetypeBeginAction(){
 const a=bossArchetype;if(!a||boss.dead)return;const bounds=archetypeArena();
 a.cycle++;a.phase='warn';a.coreOpen=false;
 const target={x:archetypeClamp(player.x+7,7,level.length-7),y:archetypeClamp(player.y+11,12,H-10)};
 a.action={kind:a.id,time:0,warn:a.profile.warning,target,dir:target.x<boss.x+boss.w/2?-1:1,startX:boss.x,startY:boss.y,bounds,
  slamX:target.x,railEnd:boss.x>(bounds.min+bounds.max)/2?bounds.min:bounds.max,stage:a.stage,locks:[],orbs:[]};
 const action=a.action;
 if(a.id==='dish_array')for(let k=0;k<3;k++)action.orbs.push({x:archetypeClamp(boss.x-65+k*70,bounds.min,bounds.max+boss.w),y:100+k%2*22});
 if(a.id==='stacker')action.locks=[target.x-95,target.x+75].map(x=>archetypeClamp(x,bounds.min+18,bounds.max-18));
 if(a.id==='electrode'&&!a.objects.some(o=>o.kind==='node'&&!o.dead))for(const side of [-1,1]){
  const x=archetypeClamp(boss.x+side*112,bounds.min+10,bounds.max);archetypeAddObject('node',x,bounds.ground-29,18,29,6,14);
 }
 if(a.id==='carrier')action.locks=[boss.x-145,boss.x+125].map(x=>archetypeClamp(x,bounds.min+15,bounds.max));
 if(a.id==='gravity_core'){action.force=a.cycle%2?1:-1;action.locks=[target.x-55,target.x+55];}
 if(a.id==='prism'){
  for(const side of [-1,1]){const x=archetypeClamp(boss.x+side*110,bounds.min,bounds.max);if(Math.abs(x-boss.x)>55)archetypeAddObject('decoy',x,boss.y,boss.w,boss.h,3,4);}
 }
 if(a.id==='orbital')action.locks=[target.x-95,target.x,target.x+95].map(x=>archetypeClamp(x,bounds.min+12,bounds.max+boss.w-12));
 if(a.id==='terminal'){
  action.locks=(a.stage===2?[target.x-65,target.x,target.x+65]:a.stage===3?[target.x]:[]).map(x=>archetypeClamp(x,bounds.min+12,bounds.max+boss.w-12));
  action.force=a.stage===2?1:0;
 }
 boss.phase='idle';boss.timer=Math.max(boss.timer,action.warn+.5);a.stats.warnings++;
}
bossFire=function(){archetypeBeginAction();};
function archetypeSlamRect(t,width=34){const y=Math.max(20,Math.min(t.bounds.ground-65,t.target.y-18));return{x:t.target.x-width/2,y,w:width,h:t.bounds.ground-y};}
function archetypeLob(t,offset=0){const flight=1.35,gravity=130,x=boss.x+boss.w/2,y=boss.y+8;return{x,y,vx:(t.target.x+offset-x)/flight,vy:(t.target.y-y-.5*gravity*flight*flight)/flight,gravity,flight};}
function archetypeCommit(){
 const a=bossArchetype,t=a.action,b=t.bounds,g=b.ground;a.phase='active';t.time=0;a.stats.commits++;
 const bodyCenter=boss.x+boss.w/2;
 switch(a.id){
  case 'loader':archetypeAddHazard('slam',archetypeSlamRect(t),.25,.24);t.duration=.75;break;
  case 'furnace_king':archetypeAddHazard('flame',{x:t.dir>0?boss.x+boss.w:boss.x-115,y:g-20,w:115,h:18},0,.95);for(const offset of [0,18]){const lob=archetypeLob(t,offset);archetypeShot(lob.x,lob.y,lob.vx,lob.vy,lob.gravity,2.8);}t.duration=1;break;
  case 'dish_array':for(let k=0;k<t.orbs.length;k++)archetypeAddHazard('line',{ax:t.orbs[k].x,ay:t.orbs[k].y,bx:t.target.x,by:t.target.y,pad:2},k*.32,.2);t.duration=1.2;break;
  case 'stacker':for(const x of t.locks)if(!hit(player,{x:x-13,y:g-38,w:26,h:38}))archetypeAddObject('crate',x-13,g-38,26,38,6,9);archetypeFan(t.target,3,105,.2);t.duration=.6;break;
  case 'drill':boss.y=g+20;t.duration=1.65;break;
  case 'rail_engine':archetypeFan(t.target,1,135,0);t.duration=1.3;break;
  case 'electrode':for(const node of a.objects.filter(o=>o.kind==='node'&&!o.dead))archetypeAddHazard('node-line',{ax:node.x+node.w/2,ay:node.y+10,bx:t.target.x,by:t.target.y,pad:3,nodeId:node.id},0,.8);t.duration=.9;break;
  case 'carrier':for(const x of t.locks)archetypeSummon(x);archetypeFan(t.target,3,95,.25);t.duration=.9;break;
  case 'gravity_core':archetypeAddHazard('well',{x:t.target.x-12,y:t.target.y-11,w:24,h:22},.2,1.1);for(const x of t.locks)archetypeAddHazard('well',{x:archetypeClamp(x,b.min,b.max),y:g-18,w:24,h:18},.2,1.1);t.duration=1.6;break;
  case 'prism':archetypeFan(t.target,3,118,.16);for(const fake of a.objects.filter(o=>o.kind==='decoy'&&!o.dead))archetypeFan(t.target,1,105,.1,{x:fake.x+fake.w/2,y:fake.y+fake.h/2});t.duration=.6;break;
  case 'orbital':for(let k=0;k<t.locks.length;k++)archetypeAddHazard('orbital',{x:t.locks[k]-9,y:25,w:18,h:g-25},k*.45,.25);t.duration=1.4;break;
  case 'terminal':
   if(t.stage===1){archetypeAddHazard('slam',archetypeSlamRect(t,38),.2,.25);archetypeFan(t.target,3,100,.24);t.duration=.9;}
   else if(t.stage===2){for(let k=0;k<t.locks.length;k++)archetypeAddHazard('orbital',{x:t.locks[k]-9,y:25,w:18,h:g-25},.35+k*.5,.24);t.duration=1.6;}
   else{archetypeAddHazard('orbital',{x:t.target.x-9,y:25,w:18,h:g-25},1.15,.22);t.duration=1.55;}
   break;
 }
}
function archetypeStepAction(dt){
 const a=bossArchetype,t=a.action;if(!t)return;
 t.time+=dt;boss.timer=Math.max(boss.timer,.3);boss.phase='idle';
 if(a.phase==='warn'){if(t.time>=t.warn)archetypeCommit();return;}
 if(a.phase==='recover'){
  if(t.time>=t.duration){a.phase='idle';a.action=null;a.coreOpen=false;boss.timer=1.2;}
  return;
 }
 if(a.id==='loader'){
  // Crane follows a readable downward stroke above the locked danger box.
  t.armY=t.bounds.ground-90+Math.min(1,t.time/.3)*50;
 }else if(a.id==='drill'){
  if(t.time>=.8){const p=Math.min(1,(t.time-.8)/.85);boss.x=archetypeClamp(t.target.x-boss.w/2,t.bounds.min,t.bounds.max);boss.y=t.bounds.ground-boss.h-Math.sin(p*Math.PI)*56;}
 }else if(a.id==='rail_engine'||(a.id==='terminal'&&t.stage===3)){
  const p=Math.min(1,t.time/1.15);boss.x=t.startX+(t.railEnd-t.startX)*p;boss.y=t.bounds.ground-boss.h;
 }else if(a.id==='gravity_core'||(a.id==='terminal'&&t.stage===2)){
  if(player.ground&&Math.abs(player.x-boss.x)<175&&Math.abs(player.y-boss.y)<55){const force=Math.sign(boss.x-player.x)*(t.force||1)*24*dt;movePlayerHorizontal(force);a.stats.pulls+=Math.abs(force);}
 }
 if(t.time>=t.duration){
  boss.y=t.bounds.ground-boss.h;a.phase='recover';a.coreOpen=a.id==='carrier';t.time=0;t.duration=a.id==='carrier'?3:a.id==='rail_engine'?2.5:2;
 }
}
function archetypeStepHazards(dt){
 const a=bossArchetype;
 for(const h of a.hazards){
  if(h.nodeId&&!a.objects.some(o=>!o.dead&&o.id===h.nodeId)){h.life=0;continue;}
  if(h.delay>0){h.delay-=dt;continue;}h.active=true;h.life-=dt;
  const touching=h.kind==='line'||h.kind==='node-line'?segmentHitsBox(h,player,h.pad||2):hit(player,h);
  if(touching){const before=player.hp;damage(damageSource('boss-zone',{attack:h.kind,x:h.x??h.ax,y:h.y??h.ay}));if(player.hp<before)a.stats.damageWindows++;}
 }
 a.hazards=a.hazards.filter(h=>h.life>0);
}
const archetypeDirectorBase=directorUpdate;
directorUpdate=function(dt){
 if(!bossArchetype){archetypeDirectorBase(dt);return;}
 if(state!=='playing'){if(state==='dead'||state==='title'||state==='won'||state==='draft')archetypeCleanup();return;}
 const wasActive=boss&&boss.active;if(boss)boss.active=false;
 archetypeDirectorBase(dt);if(boss)boss.active=wasActive;
 if(rogueDirector){rogueDirector.bossAction=null;rogueDirector.bossAim=null;}
 if(!boss||boss.dead){archetypeCleanup();return;}
 const a=bossArchetype;a.stage=boss.hp/boss.max<.32?3:boss.hp/boss.max<.68?2:1;
 if(!a.stats.stages.includes(a.stage))a.stats.stages.push(a.stage);
 dt=Math.min(.05,Math.max(0,dt));
 for(const o of a.objects){o.life-=dt;if(o.life<=0)archetypeRemoveObject(o);}a.objects=a.objects.filter(o=>!o.dead);
 archetypeBulletObjects(dt);if(boss.active){archetypeStepAction(dt);archetypeStepHazards(dt);}
};
const archetypeFinishBase=finishBoss;finishBoss=function(...args){const result=archetypeFinishBase(...args);if(boss&&boss.dead)archetypeCleanup();return result;};
const archetypeDamageBase=damage;damage=function(...args){const result=archetypeDamageBase(...args);if(state==='dead')archetypeCleanup();return result;};
const archetypeHomeBase=toLobby;toLobby=function(...args){archetypeCleanup();return archetypeHomeBase(...args);};
// Coordinates are deliberately different for every archetype, not color substitutions.
function archetypeGeometry(id){const r=[],b=(x,y,w,h,c='metal')=>r.push([x,y,w,h,c]);
 switch(id){
  case 'loader':b(4,8,28,29);b(0,2,39,7,'gold');b(32,4,9,33);b(28,32,16,8,'red');b(8,37,8,11);b(23,37,8,11);b(8,13,17,7,'ink');b(0,24,8,8);break;
  case 'furnace_king':b(2,8,40,34);b(8,2,29,8,'red');b(10,15,24,20,'ink');b(15,19,14,13,'gold');b(0,13,7,17);b(37,13,7,17);b(7,42,12,6);b(27,42,12,6);b(19,0,7,6);break;
  case 'dish_array':b(15,13,14,28);b(19,2,6,12);b(4,2,36,5,'gold');b(8,7,28,4);b(1,15,12,6);b(31,15,12,6);b(16,23,12,5,'cyan');b(9,41,27,7);b(20,16,4,5,'ink');break;
  case 'stacker':b(1,14,33,26);b(4,4,24,11,'gold');b(32,0,5,45);b(37,33,7,4);b(37,43,7,4);b(3,40,12,8);b(23,40,12,8);b(7,18,19,12,'ink');b(9,21,15,4,'cyan');break;
  case 'drill':b(7,10,30,26);b(13,3,18,9);b(19,0,6,4,'gold');b(3,32,38,8);b(0,38,44,6,'ink');b(5,43,11,5);b(28,43,11,5);b(13,17,18,5,'red');b(17,24,10,7,'cyan');break;
  case 'rail_engine':b(0,17,44,20);b(4,8,30,10);b(7,1,8,9);b(8,20,22,9,'ink');b(10,22,7,5,'cyan');b(21,22,7,5,'cyan');b(0,35,44,5,'red');b(4,40,10,8);b(30,40,10,8);b(36,10,8,8,'gold');break;
  case 'electrode':b(15,17,14,27);b(18,7,8,13,'cyan');b(0,2,11,8,'gold');b(33,2,11,8,'gold');b(3,10,5,20);b(36,10,5,20);b(7,28,30,5);b(10,43,24,5);b(18,25,8,5,'ink');break;
  case 'carrier':b(0,10,44,14);b(7,4,30,7);b(5,24,34,12);b(14,35,16,9,'gold');b(17,23,10,15,'cyan');b(0,27,7,14);b(37,27,7,14);b(2,42,10,6,'red');b(32,42,10,6,'red');b(8,14,7,4,'ink');b(29,14,7,4,'ink');break;
  case 'gravity_core':b(15,15,14,17,'cyan');b(5,7,34,5);b(5,36,34,5);b(1,12,5,24,'gold');b(38,12,5,24,'gold');b(17,0,10,7);b(17,41,10,7);b(8,17,5,14,'ink');b(31,17,5,14,'ink');break;
  case 'prism':b(17,0,10,7,'gold');b(11,7,22,7);b(5,14,34,7);b(0,21,44,7);b(5,28,34,7);b(11,35,22,7);b(17,42,10,6,'gold');b(18,17,8,16,'cyan');b(20,20,4,10,'ink');break;
  case 'orbital':b(3,12,38,25);b(9,4,26,9);b(18,0,8,4,'gold');b(0,20,8,8);b(36,20,8,8);b(9,37,8,11);b(27,37,8,11);b(11,17,22,12,'ink');b(18,18,8,10,'red');b(5,8,4,5,'cyan');b(35,8,4,5,'cyan');break;
  case 'terminal':b(0,4,10,12);b(34,4,10,12);b(0,32,10,12);b(34,32,10,12);b(10,0,24,7,'gold');b(10,41,24,7,'gold');b(6,13,32,22);b(12,8,20,32);b(15,16,14,16,'ink');b(19,20,6,8,'cyan');b(0,21,8,6,'red');b(36,21,8,6,'red');break;
 }
 return r;
}
function archetypeDrawBody(x,y,id,alpha=1){const pal={ink:'#142536',metal:'#8ca5b7',gold:'#f1ca83',cyan:'#9fe0d3',red:'#d98e88'};ctx.save();ctx.globalAlpha=alpha;for(const [rx,ry,w,h,c]of archetypeGeometry(id))rect(x+rx,y+ry,w,h,boss.flash>0?colors.cream:pal[c]);ctx.restore();}
function archetypeDrawLine(s,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(s.ax,s.ay);ctx.lineTo(s.bx,s.by);ctx.stroke();}
drawBoss=function(){
 if(!boss||boss.dead||!bossArchetype)return;const a=bossArchetype,t=a.action;ctx.save();
 for(const o of a.objects){
  if(o.dead)continue;
  if(o.kind==='decoy'){archetypeDrawBody(o.x,o.y,'prism',.35);rect(o.x+19,o.y+18,6,13,'#142536');}
  else{rect(o.x,o.y,o.w,o.h,o.kind==='crate'?'#9c805c':'#8ac8dd');rect(o.x+3,o.y+3,o.w-6,o.h-6,'#263d4c');rect(o.x+2,o.y-5,o.w*(o.hp/o.maxHp),2,'#ffd17e');if(o.kind==='crate')for(let k=0;k<3;k++)rect(o.x+5+k*7,o.y+5,2,o.h-10,'#c0a376');}
 }
 if(t&&a.phase==='warn'){
  ctx.strokeStyle='#ffca84';ctx.setLineDash([5,4]);
  text(a.profile.name+' · '+a.profile.mechanic,boss.x+boss.w/2,boss.y-14,7,'#ffca84','center');
  if(['loader','drill'].includes(a.id)||(a.id==='terminal'&&t.stage===1)){ctx.beginPath();ctx.ellipse(t.target.x,t.bounds.ground,32,8,0,0,Math.PI*2);ctx.stroke();}
  if(a.id==='furnace_king'){rect(t.dir>0?boss.x+boss.w:boss.x-115,t.bounds.ground-22,115,2,'#ffca84');for(const offset of [0,18]){const l=archetypeLob(t,offset);ctx.beginPath();ctx.moveTo(l.x,l.y);for(let k=1;k<=12;k++){const time=l.flight*k/12;ctx.lineTo(l.x+l.vx*time,l.y+l.vy*time+.5*l.gravity*time*time);}ctx.stroke();}ctx.strokeRect(t.target.x-9,t.target.y-9,36,18);}
  if(a.id==='rail_engine'||(a.id==='terminal'&&t.stage===3))archetypeDrawLine({ax:t.bounds.min,ay:t.bounds.ground-8,bx:t.bounds.max+boss.w,by:t.bounds.ground-8},'#ffca84');
  if(['loader','drill'].includes(a.id)||(a.id==='terminal'&&t.stage===1)){const slab=archetypeSlamRect(t,a.id==='terminal'?38:34);ctx.strokeRect(slab.x,slab.y,slab.w,slab.h);}
  if(['stacker','carrier','prism','rail_engine'].includes(a.id)||(a.id==='terminal'&&t.stage===1)){archetypeDrawLine({ax:boss.x+boss.w/2,ay:boss.y+boss.h*.45,bx:t.target.x,by:t.target.y},'#ffca84');}
  if(a.id==='gravity_core')ctx.strokeRect(t.target.x-12,t.target.y-11,24,22);
  if(a.id==='dish_array')for(const orb of t.orbs){rect(orb.x-6,orb.y-4,12,8,'#a9d9dd');archetypeDrawLine({ax:orb.x,ay:orb.y,bx:t.target.x,by:t.target.y},'#ffca84');}
  if(a.id==='electrode')for(const node of a.objects.filter(o=>o.kind==='node'&&!o.dead))archetypeDrawLine({ax:node.x+9,ay:node.y+10,bx:t.target.x,by:t.target.y},'#ffca84');
  for(const x of t.locks){rect(x-12,t.bounds.ground-3,24,3,'#ffca84');if(a.id==='orbital'||a.id==='terminal')archetypeDrawLine({ax:x,ay:25,bx:x,by:t.bounds.ground},'#ffca84');}
  if(a.id==='gravity_core'||(a.id==='terminal'&&t.stage===2)){ctx.beginPath();ctx.ellipse(boss.x+22,t.bounds.ground,175,18,0,0,Math.PI*2);ctx.stroke();text((t.force||1)>0?'拉力 · 跳跃脱离':'推力 · 跳跃脱离',boss.x+22,boss.y-25,6,'#ffca84','center');}
  ctx.setLineDash([]);
 }
 for(const h of a.hazards){const active=h.delay<=0;ctx.globalAlpha=active?.72:.35;
  if(h.kind==='line'||h.kind==='node-line')archetypeDrawLine(h,active?'#a9efff':'#ffca84',active?3:1);
  else{rect(h.x,h.y,h.w,h.h,active?'#ee9b73':'#eac780');if(active&&h.kind==='orbital')rect(h.x+h.w/2-2,h.y,4,h.h,'#f9eacc');}
 }ctx.globalAlpha=1;
 archetypeDrawBody(boss.x,boss.y,a.id,a.id==='drill'&&a.phase==='active'&&t&&t.time<.8?.2:1);
 if(a.id==='carrier'){rect(boss.x+16,boss.y+24,12,13,a.coreOpen?'#fff0ae':'#3c5865');text(a.coreOpen?'露核':'装甲闭合',boss.x+22,boss.y-8,6,a.coreOpen?'#ffe5a0':'#aac7ce','center');}
 if(a.id==='prism')rect(boss.x+20,boss.y+19,4,12,'#fff7d6');
 if(a.phase==='recover')drawBossRecoveryHint();
 ctx.restore();
};
window.BOSS_ARCHETYPES=BOSS_ARCHETYPES;
window.archetypeSnapshot=()=>bossArchetype?{id:bossArchetype.id,stage:bossArchetype.stage,phase:bossArchetype.phase,objects:bossArchetype.objects.filter(o=>!o.dead).map(o=>({kind:o.kind,hp:o.hp,x:o.x,y:o.y})),hazards:bossArchetype.hazards.length,stats:JSON.parse(JSON.stringify(bossArchetype.stats))}:null;

/* Interior-only equipment machining. Extrema and muzzle/tip geometry stay unchanged. */
const weaponMachiningBase=weaponGeometryV080;
function weaponDetailRegion(parts){return parts.filter(r=>r[2]>=6&&r[3]>=3).sort((a,b)=>b[2]*b[3]-a[2]*a[3])[0];}
weaponGeometryV080=function(id){const parts=weaponMachiningBase(id).map(r=>r.slice()),w=WEAPONS.find(v=>v.id===id),body=weaponDetailRegion(parts);if(!body||!w)return parts;
 const [x,y,width,height]=body,span=Math.max(1,Math.floor(width-2)),p=EQUIPMENT_ART_V080,idx=WEAPONS.indexOf(w),accent=w.slot==='melee'?'#c8e2df':['flame','explosive','cluster'].includes(w.pattern)?'#eeb583':['ice','beam','charge','chain'].includes(w.pattern)?'#a8e3e2':'#c2d0d1';
 const add=(rx,ry,rw,rh,c)=>{if(rw>0&&rh>0)parts.push([rx,ry,rw,rh,c]);};
 add(x+1,y+1,Math.max(1,Math.floor(span*.63)),1,accent);if(height>=4)add(x+1,y+height-2,Math.max(1,Math.floor(span*.48)),1,p.ink);
 add(x+width-2,y+1,1,1,p.edge);if(width>=11)add(x+3,y+height-2,1,1,p.edge);
 const bands=1+idx%3;if(width>=12&&height>=5)for(let i=0;i<bands;i++)add(x+Math.min(width-3,5+i*3),y+2,1,Math.max(1,height-4),p.ink);
 return parts;
};
const machinedWeaponDrawBase=drawWeaponModel;
drawWeaponModel=function(id,x,y,dir,scale=1,angle=0,alpha=1){machinedWeaponDrawBase(id,x,y,dir,scale,angle,alpha);const w=WEAPONS.find(v=>v.id===id);if(!w||w.slot==='melee'||typeof player==='undefined'||!player||id!==weaponDef().id)return;
 const parts=weaponMachiningBase(id),body=weaponDetailRegion(parts);if(!body)return;const [rx,ry,rw,rh]=body,a=weaponAmmo[id];ctx.save();ctx.translate(x,y);ctx.scale(dir*scale,scale);ctx.rotate(angle);ctx.globalAlpha*=alpha;
 if(gunKick>0){const slide=Math.min(2,gunKick*9);rect(rx+1+slide,ry+1,Math.max(1,Math.min(rw-4,6)),1,'#f0e1b8');}
 if(a&&a.remaining>0&&a.duration>0){const t=1-a.remaining/a.duration,dip=Math.sin(t*Math.PI)*8,mx=rx+Math.min(rw-5,Math.max(1,rw*.3));ctx.globalAlpha*=.85;rect(mx,ry+rh-1+dip,4,6,'#273d4c');rect(mx+1,ry+rh+dip,2,3,t<.5?'#899da8':'#d1b880');rect(mx,ry+rh-1+dip,4,1,'#ced9d0');}
 ctx.restore();};


/* Geometry-only armor polish. Never transforms the player canvas or equipment,
 * so muzzle, collision body and melee segment remain owned by existing code. */
const CHARACTER_POLISH_V092={version:'0.9.2',characters:12,equipmentTransforms:false,poses:['idle','walk','rise','fall','launch','land','reload']};
let characterViewV092=null,characterMotionV092={ground:null,launch:0,land:0,lastTick:-1};
const characterGeometryBaseV092=characterGeometryV080;
function characterPoseV092(){
 const p=typeof player!=='undefined'?player:null;
 if(!p)return{kind:'idle',phase:0};
 const ammo=typeof weaponAmmo!=='undefined'&&typeof weaponDef==='function'?weaponAmmo[weaponDef().id]:null;
 const reload=ammo&&ammo.remaining>0&&ammo.duration>0?1-ammo.remaining/ammo.duration:0;
 let kind=!p.ground?(p.vy<0?'rise':'fall'):Math.abs(p.vx)>.1?'walk':'idle';
 if(characterMotionV092.launch>0)kind='launch';
 if(p.ground&&characterMotionV092.land>0)kind='land';
 if(ammo&&ammo.remaining>0&&p.ground)kind='reload';
 return{kind,phase:Math.floor((typeof tick!=='undefined'?tick:0)*12)%4,reload};
}
characterGeometryV080=function(id,step=0,air=false){
 const ch=CHARACTERS.find(c=>c.id===id);if(!ch)return characterGeometryBaseV092(id,step,air);
 const pose=characterViewV092||{kind:air?'rise':step?'walk':'idle',phase:step,reload:0};
 const base=characterGeometryBaseV092(id,step,air).map(r=>r.slice());
 const a=base,p=EQUIPMENT_ART_V080;
 for(const piece of base)if(p[piece[4]])piece[4]=p[piece[4]];
 const r=(x,y,w,h,c)=>a.push([x,y,w,h,({ink:p.ink,metal:p.steel,edge:p.edge,...ch})[c]||c]);
 // Feet stay in the original grounded envelope. Movement affects armor pieces,
 // not the gun arm or the global transform used by the firing helpers.
 for(const piece of base){
  const leg=piece[1]>=33&&piece[0]>=3&&piece[0]<=25;
  if(leg&&(pose.kind==='rise'||pose.kind==='launch'))piece[1]-=piece[0]<14?2:1;
  if(leg&&pose.kind==='fall')piece[0]+=piece[0]<14?-1:1;
  if(piece[1]<30&&piece[1]>=0&&pose.kind==='land')piece[1]+=1;
 }
 // Layered hip belt, articulated knees, hinge rivets and visor seal.
 r(6,29,4,2,'ink');r(17,29,4,2,'ink');r(7,29,2,1,'light');r(18,29,2,1,'light');
 const walk=pose.kind==='walk',dy=walk&&pose.phase%2?1:0;
 const airLift=pose.kind==='rise'||pose.kind==='launch'?1:0;
 r(6,35+dy-airLift,4,3,'ink');r(7,35+dy-airLift,2,1,'light');
 r(19,35-dy-airLift,4,3,'ink');r(20,35-dy-airLift,2,1,'light');
 r(5,40-airLift,3,1,'metal');r(19,40-airLift,4,1,'metal');
 r(8,18,2,2,'ink');r(9,18,1,1,'edge');r(18,18,2,2,'ink');r(19,18,1,1,'edge');
 r(10,11,8,1,'shade');r(7,26,2,2,'metal');r(20,26,2,2,'metal');
 if(id==='assault'){r(-4,18,4,9,'ink');r(-3,19,2,5,'metal');r(1,18,4,2,'light');r(3,25,3,1,'accent');r(5,-3,4,1,'edge');r(14,2,6,1,'light');r(23,18,4,2,'accent');}
 else if(id==='guard'){r(-4,17,3,12,'ink');r(-3,18,1,8,'metal');r(27,19,3,7,'ink');r(28,20,1,5,'accent');r(8,21,2,5,'metal');r(18,21,2,5,'metal');r(4,2,3,1,'edge');r(4,30,3,2,'light');}
 else if(id==='disruptor'){r(-5,20,2,8,'accent');r(-4,19,4,2,'ink');r(-3,19,2,1,'edge');r(4,-8,1,3,'edge');r(23,-5,1,4,'light');r(7,22,3,1,'accent');r(17,27,4,2,'shade');r(18,27,2,1,'light');}
 else if(id==='runner'){r(-8,22,2,7,'ink');r(-7,23,1,4,'light');r(-3,28,4,2,'accent');r(22,19,7,1,'edge');r(1,-2,4,1,'light');r(11,26,7,1,'shade');r(9,20,2,4,'accent');}
 else if(id==='engineer'){r(-4,28,8,3,'ink');r(-3,29,2,1,'accent');r(1,29,2,1,'light');r(19,-9,1,3,'edge');r(24,18,4,2,'accent');r(24,23,3,2,'shade');r(8,23,2,5,'ink');r(9,24,1,3,'edge');}
 else if(id==='comet'){r(3,-4,1,3,'light');r(8,-6,3,2,'edge');r(-5,28,6,3,'ink');r(-4,29,4,1,'accent');r(23,20,4,1,'accent');r(11,23,2,2,'shade');r(17,23,2,2,'shade');r(9,30,2,2,'light');}
 else if(id==='cryonaut'){r(-5,18,2,9,'edge');r(29,19,2,8,'ink');r(29,20,1,5,'accent');r(0,-2,3,2,'metal');r(23,-2,3,2,'metal');r(9,23,2,5,'light');r(17,23,2,5,'light');r(9,27,10,1,'shade');}
 else if(id==='medic'){r(-5,29,7,3,'ink');r(-4,30,5,1,'accent');r(12,-2,3,1,'edge');r(12,20,5,1,'light');r(14,19,1,4,'light');r(23,21,3,1,'accent');r(7,28,4,1,'shade');r(17,28,4,1,'shade');}
 else if(id==='duelist'){r(24,16,6,1,'edge');r(-3,17,5,1,'light');r(-4,29,4,7,'ink');r(-3,30,2,4,'accent');r(7,-5,1,3,'edge');r(19,-5,1,3,'edge');r(9,23,2,4,'shade');r(20,25,3,2,'light');}
 else if(id==='anchor'){r(-5,20,2,6,'edge');r(28,20,2,6,'edge');r(-3,28,6,2,'accent');r(23,28,6,2,'accent');r(11,-3,4,1,'light');r(12,21,5,5,'ink');r(13,22,3,3,'accent');r(7,31,3,1,'light');}
 else if(id==='phantom'){r(-4,-4,1,8,'edge');r(25,-2,1,6,'light');r(-5,26,2,9,'shade');r(-4,27,1,6,'accent');r(23,19,6,1,'edge');r(9,22,2,6,'shade');r(18,22,2,6,'shade');r(13,20,3,1,'accent');}
 else if(id==='reactor'){r(10,-6,7,1,'light');r(-4,18,8,1,'edge');r(24,18,7,1,'edge');r(-5,29,6,2,'accent');r(13,21,4,6,'light');r(14,22,2,4,'accent');r(8,24,2,4,'ink');r(21,24,2,4,'ink');}
 // Reload is communicated with a lowered support-arm cuff and an open belt
 // cartridge port. The existing gun hand, angle and muzzle stay untouched.
 if(pose.kind==='reload'){
  const reach=Math.sin(Math.PI*pose.reload),handY=25+Math.round(reach*4);
  r(3,21,4,handY-19,'ink');r(4,22,2,handY-21,'armor');r(4,handY,5,3,'ink');r(5,handY,3,1,'light');r(7,29,4,3,'ink');r(8,30,2,1,'accent');
 }else if(pose.kind==='rise'||pose.kind==='launch'){r(-3,30,4,2,'accent');r(23,28,3,2,'light');}
 else if(pose.kind==='land'){r(5,31,4,2,'shade');r(18,31,4,2,'shade');}
 return a;
};
const characterDrawBaseV092=drawPlayer;
drawPlayer=function(...args){const old=characterViewV092;characterViewV092=characterPoseV092();try{return characterDrawBaseV092(...args);}finally{characterViewV092=old;}};
const characterUpdateBaseV092=update;
update=function(dt){
 const active=state==='playing',p=typeof player!=='undefined'?player:null,wasGround=p?.ground;
 const oldTick=typeof tick!=='undefined'?tick:0,result=characterUpdateBaseV092(dt);
 // Timers use actual simulation advancement, so pause and impact-stop freeze
 // poses instead of silently consuming their short animation windows.
 const advanced=typeof tick!=='undefined'?Math.max(0,tick-oldTick):0;
 if(active&&player&&advanced>0){
  if(oldTick<characterMotionV092.lastTick)characterMotionV092={ground:null,launch:0,land:0,lastTick:oldTick};
  characterMotionV092.launch=Math.max(0,characterMotionV092.launch-advanced);characterMotionV092.land=Math.max(0,characterMotionV092.land-advanced);
  if(wasGround===true&&!player.ground&&player.vy<0)characterMotionV092.launch=.12;
  if(wasGround===false&&player.ground)characterMotionV092.land=.16;
  characterMotionV092.ground=player.ground;characterMotionV092.lastTick=tick;
 }
 return result;
};
const characterBeginBaseV092=begin;
begin=function(...args){characterMotionV092={ground:null,launch:0,land:0,lastTick:-1};characterViewV092=null;return characterBeginBaseV092(...args);};

/* Shared boss detailing, with visible mechanism motion and no change to body collisions. */
const BOSS_DETAIL_PARTS={
 loader:[[10,5,24,1,'gold'],[8,11,3,8,'ink'],[12,11,15,2,'cyan'],[6,27,5,3,'gold'],[29,24,8,2,'metal'],[12,37,4,2,'ink']],
 furnace_king:[[11,10,21,2,'gold'],[13,14,2,17,'metal'],[29,14,2,17,'metal'],[18,17,8,2,'red'],[6,33,5,2,'ink'],[33,33,5,2,'ink']],
 dish_array:[[9,6,24,1,'cyan'],[13,9,18,1,'ink'],[20,16,4,4,'gold'],[17,25,10,2,'metal'],[17,38,10,2,'ink']],
 stacker:[[8,6,21,1,'gold'],[9,15,13,2,'cyan'],[9,19,7,1,'ink'],[30,9,2,21,'gold'],[7,34,22,2,'ink'],[6,40,4,2,'gold']],
 drill:[[20,3,4,2,'gold'],[15,10,14,1,'ink'],[17,15,10,2,'cyan'],[7,29,5,2,'gold'],[32,29,5,2,'gold'],[16,36,12,1,'ink']],
 rail_engine:[[8,11,25,1,'gold'],[8,14,9,1,'cyan'],[21,14,9,1,'cyan'],[11,26,20,2,'ink'],[6,30,4,2,'metal'],[34,30,4,2,'metal']],
 electrode:[[10,6,2,12,'cyan'],[32,6,2,12,'cyan'],[13,21,18,1,'gold'],[19,28,6,2,'cyan'],[19,32,6,1,'ink'],[17,40,10,1,'gold']],
 carrier:[[9,10,5,2,'gold'],[30,10,5,2,'gold'],[14,19,16,1,'metal'],[6,28,5,8,'ink'],[33,28,5,8,'ink'],[17,39,10,2,'gold']],
 gravity_core:[[18,6,8,1,'cyan'],[10,13,3,19,'gold'],[31,13,3,19,'gold'],[18,35,8,1,'cyan'],[19,19,6,1,'metal']],
 prism:[[18,7,8,1,'gold'],[8,21,4,2,'metal'],[32,21,4,2,'metal'],[19,35,6,2,'gold'],[21,17,2,15,'cyan']],
 orbital:[[17,7,10,1,'gold'],[10,15,3,14,'ink'],[31,15,3,14,'ink'],[17,18,10,2,'red'],[19,29,6,1,'cyan'],[16,38,12,1,'gold']],
 terminal:[[12,5,20,1,'cyan'],[9,16,3,16,'metal'],[32,16,3,16,'metal'],[16,12,12,2,'gold'],[17,34,10,1,'gold'],[12,42,20,1,'cyan']]
};
const bossDetailGeometryBase=archetypeGeometry;archetypeGeometry=function(id){return [...bossDetailGeometryBase(id),...(BOSS_DETAIL_PARTS[id]||[])].map(r=>r.slice());};
const bossDetailBodyBase=archetypeDrawBody;
archetypeDrawBody=function(x,y,id,alpha=1){ctx.save();ctx.globalAlpha=.22*alpha;rect(x+3,y+46,38,2,'#071421');ctx.restore();bossDetailBodyBase(x,y,id,alpha);if(boss.flash>0)return;
 const a=bossArchetype,t=a&&a.action,active=a&&a.phase==='active',p=t?Math.min(1,t.time/Math.max(.1,t.duration||1)):0;ctx.save();ctx.globalAlpha=alpha;
 // Recessed fasteners and joints give every large chassis a shared material treatment.
 for(const [rx,ry]of [[10,10],[32,10],[10,35],[32,35]]){rect(x+rx,y+ry,1,1,'#d6e1dc');rect(x+rx+1,y+ry+1,1,1,'#253f50');}
 if(id==='loader'){const lift=active?Math.sin(p*Math.PI)*5:0;rect(x+5,y+22+lift,7,3,'#b7c7cc');rect(x+29,y+22+lift,7,3,'#b7c7cc');}
 if(id==='furnace_king'){ctx.globalAlpha=alpha*(active?.9:.45+.15*Math.sin(tick*3));rect(x+19,y+20,6,9,'#ffdba0');for(let k=0;k<3;k++)rect(x+18+k*3,y+22,1,5,'#b86150');}
 if(id==='rail_engine'){for(const rx of [10,30]){ctx.strokeStyle='#d0d6cd';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x+rx,y+38,4,0,Math.PI*2);ctx.stroke();const angle=tick*(active?16:3);ctx.beginPath();ctx.moveTo(x+rx-Math.cos(angle)*3,y+38-Math.sin(angle)*3);ctx.lineTo(x+rx+Math.cos(angle)*3,y+38+Math.sin(angle)*3);ctx.stroke();}}
 if(id==='gravity_core'||id==='terminal'){ctx.strokeStyle=id==='terminal'?'#e8ba8d':'#b4cced';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x+22,y+24,13,5,tick*.65,0,Math.PI*2);ctx.stroke();if(id==='terminal'){const phase=a?a.stage:1;for(let k=0;k<phase;k++)rect(x+16+k*5,y+29,3,2,'#e8ba8d');}}
 if(id==='carrier'){for(const rx of [7,34]){const length=2+Math.sin(tick*17+rx)*1.3;rect(x+rx,y+35,2,length,'#a7e7dd');}if(a&&a.coreOpen){ctx.globalAlpha=.35*alpha;ctx.strokeStyle='#ffe3a3';ctx.beginPath();ctx.arc(x+22,y+30,9+Math.sin(tick*10),0,Math.PI*2);ctx.stroke();}}
 if(id==='prism'){ctx.globalAlpha=.5*alpha;rect(x+21,y+17,2,15,'#fff4cc');}
 ctx.restore();
};
const bossDetailDrawBase=drawBoss;drawBoss=function(){bossDetailDrawBase();if(!boss||boss.dead||!bossArchetype)return;const a=bossArchetype,t=a.action;if(!t)return;const g=t.bounds.ground;ctx.save();
 if(a.id==='loader'&&(a.phase==='warn'||a.phase==='active')){const f=a.phase==='warn'?0:Math.min(1,t.time/.3),slab=archetypeSlamRect(t),top=slab.y-28+f*(g-14-(slab.y-28));ctx.strokeStyle='#a1b9c2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(boss.x+22,boss.y+13);ctx.lineTo(t.target.x,top-5);ctx.stroke();rect(t.target.x-13,top,26,9,'#7397a6');rect(t.target.x-15,top+9,30,5,'#d4b381');rect(t.target.x-10,top+2,20,2,'#c9dad7');}
 if(a.id==='dish_array'&&a.phase!=='idle')for(const o of t.orbs){rect(o.x-8,o.y-5,16,3,'#9bbbc9');rect(o.x-5,o.y-2,10,6,'#2c4659');rect(o.x-2,o.y,4,2,a.phase==='active'?'#fff1c2':'#9ce1d5');}
 if(a.id==='drill'&&(a.phase==='warn'||(a.phase==='active'&&t.time<.8))){ctx.strokeStyle='#c7ac7e';ctx.lineWidth=1;for(let k=0;k<3;k++){const offset=(tick*17+k*11)%28;ctx.beginPath();ctx.moveTo(t.target.x-16+offset,g-2);ctx.lineTo(t.target.x-12+offset,g-6);ctx.stroke();}}
 if(a.id==='gravity_core'&&a.phase==='active'){ctx.globalAlpha=.45;const sign=t.force||1;for(let k=0;k<7;k++){const x=boss.x-150+k*48+((tick*sign*12)%20);const d=x<boss.x?sign:-sign;ctx.strokeStyle='#b7cbe7';ctx.beginPath();ctx.moveTo(x-d*3,g-13);ctx.lineTo(x,g-10);ctx.lineTo(x-d*3,g-7);ctx.stroke();}}
 for(const h of a.hazards){if(h.delay>0||h.life<=0)continue;if(h.kind==='flame'){ctx.globalAlpha=.65;for(let k=0;k<8;k++){const w=h.w/8,y=h.y+4+Math.sin(tick*21+k)*2;rect(h.x+k*w,y,w-1,7,'#ffe3a6');}}else if(h.kind==='node-line'||h.kind==='line'){ctx.globalAlpha=.8;ctx.strokeStyle='#e0fffa';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(h.ax,h.ay);ctx.lineTo(h.bx,h.by);ctx.stroke();}}
 ctx.restore();};

/* Pending selection owns the lifecycle; the dialog can always be recovered without rerolling. */
function recoverPendingDraft(explain=false){if(!rogueChoicePending||state!=='draft')return false;const dialog=document.getElementById('menu-dialog');if(!dialog.open||menuOpen!=='draft'){const note=document.getElementById('rogue-choice-note'),error=!storageAvailable&&storageIssue?note.textContent:null;renderRogueChoices();draftOpenBase('draft');if(error)note.textContent=error;document.querySelector('#rogue-choice-list button')?.focus();}document.getElementById('panel-back').textContent='请选择并保存本关强化';if(explain)document.getElementById('draft-recovery-status').textContent='本关已完成，请选择一项强化保存后继续；关闭不会跳过选择。';return true;}
const draftOpenBase=openMenu;openMenu=function(name){if(rogueChoicePending&&state==='draft'){recoverPendingDraft();return;}return draftOpenBase(name);};
const draftCloseBase=closeMenu;closeMenu=function(){if(recoverPendingDraft(true))return;return draftCloseBase();};
// The original buttons held pre-wrapper function references: explicitly rebind both.
document.getElementById('close-menu').onclick=()=>closeMenu();document.getElementById('panel-back').onclick=()=>closeMenu();
document.getElementById('menu-dialog').addEventListener('close',()=>recoverPendingDraft());
const draftUpdateBase=update;update=function(dt){recoverPendingDraft();return draftUpdateBase(dt);};

document.getElementById('menu-dialog').addEventListener('keydown',event=>{if(rogueChoicePending&&event.repeat&&(event.key==='Enter'||event.key===' '))event.preventDefault();},true);

/* Primary-specific handling. Captures shot-local data; no extra rounds are created. */
let primaryBurstClock={at:-10,index:0};
function primaryImpactDamage(b){if(b.rogueWeaponId==='shotgun')return b.dmg*(b.primaryDistance<=55?1.25:Math.max(.5,1.25-(b.primaryDistance-55)/100));if(b.rogueWeaponId==='rail')return b.dmg*Math.max(.55,Math.pow(.82,b.hitSet?.size||0));return b.dmg;}
const primaryFireBase=fireBullet;fireBullet=function(...args){const id=weaponDef().id,startingBurst=args[1]===true||burstLeft<=0,before=new Set(bullets),ok=primaryFireBase(...args);if(ok===false)return false;const fresh=bullets.filter(b=>!before.has(b));const group=new Set();if(id==='burst'){primaryBurstClock.index=startingBurst?0:(primaryBurstClock.index+1)%3;primaryBurstClock.at=tick;}for(const b of fresh){b.primaryDistance=0;b.primaryImpactGroup=group;if(id==='minelayer')b.rogueDormant=true;if(id==='burst'){const a=attackWorldAngle(args[0]??0);variantSetVelocity(b,a+[.07,-.035,0][primaryBurstClock.index]);}}return ok;};
const primaryStepBase=rogueProjectileStep;rogueProjectileStep=function(dt){primaryStepBase(dt);if(!Number.isFinite(dt)||dt<=0)return;for(const b of bullets)if(b.primaryDistance!==undefined&&!b.rogueDormant&&b.life>0)b.primaryDistance+=Math.hypot(b.vx,b.vy)*dt;};
const primaryHitBase=rogueOnProjectileHit;rogueOnProjectileHit=function(b,e){primaryHitBase(b,e);if(b.rogueWeaponId==='shotgun'&&b.primaryDistance<=55&&!b.primaryImpactGroup?.has(e)){b.primaryImpactGroup?.add(e);if(e!==boss)e.stun=Math.max(e.stun||0,.12);rogueAttackFXAdd(e.x+e.w/2,e.y+e.h/2,'#ffe4a9',12,.18);}if(b.rogueWeaponId==='rail')rogueAttackFXAdd(e.x+e.w/2,e.y+e.h/2,'#bdeaff',8,.15);};
const primaryBeginBase=begin;begin=function(...args){primaryBurstClock={at:-10,index:0};return primaryBeginBase(...args);};
WEAPONS.find(w=>w.id==='shotgun').desc='五弹片近55范围伤害125%，随后随飞行距离递减至50%；每枪对每目标仅一次短压制。';
WEAPONS.find(w=>w.id==='rail').desc='贯穿不同目标后伤害逐次保留82%，最低55%；节点和货箱计入贯穿次数。';
WEAPONS.find(w=>w.id==='burst').desc='三连依次小角度偏上/偏下/归零，逐发收束；每发跟随当前鼠标方向并消耗一发弹匣。';

/* Stage-scaled armor skills. Direct casts and tagged deploys scale; shop items retain their values. */
let skillCastScope=false,skillPulseClock=0,skillBladeParryClock=0;
function armorSkillCost(){return Math.max(1,charDef().energyCost||100);}
function armorSkillScale(){return Math.min(3.2,1+Math.max(0,levelIndex)*.2);}
function skillOverdriveBonus(){return 1+Math.min(1.32,Math.max(0,levelIndex)*.12);}
const skillAreaBase=rogueArea;rogueArea=function(x,y,radius,dmg,stun=0){return skillAreaBase(x,y,radius,dmg*(skillCastScope?armorSkillScale():1),stun);};
const skillUpgradeBase=useSkill;useSkill=function(){const before=charge,existing=new Set(rogueDeploys),kind=charDef().skill;skillCastScope=true;try{skillUpgradeBase();}finally{skillCastScope=false;}if(charge>=before)return;const scale=armorSkillScale();skillPulseClock=0;
 if(kind==='overdrive')overdrive=7+Math.min(2.5,levelIndex*.23);
 if(kind==='shield'){player.hp=Math.min(player.maxHp,player.hp+player.maxHp*.2);player.shield=Math.max(player.shield,5+Math.min(1.5,levelIndex*.14));player.inv=Math.max(player.inv,player.shield);}
 if(kind==='pulse')rogueArea(player.x+7,player.y+11,320,8*scale,0);
 if(kind==='repair'){player.hp=Math.min(player.maxHp,player.hp+Math.max(0,player.maxHp*.35-4));player.shield=Math.max(player.shield,3);}
 if(kind==='freeze')rogueTimers.slow=Math.max(rogueTimers.slow,2);
 if(kind==='dash')player.inv=Math.max(player.inv,.8);
 if(kind==='blade'){player.inv=Math.max(player.inv,.35);skillBladeParryClock=0;}
 const aim=mouseAim.active?mouseAimPoint():{x:player.x+player.dir*100,y:player.y};let meteorIndex=0;
 for(const d of rogueDeploys)if(!existing.has(d)){d.skillPowered=true;if(d.kind==='turret')d.damage=1.5*scale;if(d.kind==='meteor'){d.damage=7*scale;d.x=Math.max(20,Math.min(level.length-20,aim.x+(meteorIndex-1)*45));d.targetY=Math.max(20,Math.min(H-20,aim.y));d.life=.7+meteorIndex*.2;meteorIndex++;}}
};
const skillFrameBase=rogueFrame;rogueFrame=function(dt){skillFrameBase(dt);if(!Number.isFinite(dt)||dt<=0)return;skillPulseClock+=dt;skillBladeParryClock=Math.max(0,skillBladeParryClock-dt);
 if(rogueTimers.blade>0&&skillBladeParryClock<=0){const shot=shots.find(s=>s.life>0&&!s.unparryable&&Math.hypot(s.x+s.w/2-player.x-7,s.y+s.h/2-player.y-11)<45);if(shot){shot.life=0;shots=shots.filter(s=>s!==shot);skillBladeParryClock=.45;rogueAttackFXAdd(shot.x,shot.y,charDef().accent,11,.2);sound(900,.035,'triangle',.015,1300);}}
 if(skillPulseClock>=.8){skillPulseClock%=.8;if(rogueTimers.gravity>0){rogueArea(player.x+7,player.y+11,180,.8*armorSkillScale());let left=3;shots=shots.filter(b=>!(left>0&&Math.hypot(b.x-player.x,b.y-player.y)<80&&left--));}
 if(rogueTimers.decoy>0){const d=rogueDeploys.find(d=>d.kind==='decoy'&&d.skillPowered),target=rogueAttackTargets().filter(e=>Math.hypot(e.x-player.x,e.y-player.y)<360).sort((a,b)=>Math.abs(a.x-player.x)-Math.abs(b.x-player.x))[0];if(d&&target){const c=rogueAttackCenter(target);rogueAttackSpawn(d.x,d.y,Math.atan2(c.y-d.y,c.x-d.x),240,2*armorSkillScale(),1.5,'straight',{color:'#a8e2fa'});}}}
};
const skillFreshBase=begin;begin=function(...args){skillPulseClock=0;skillBladeParryClock=0;return skillFreshBase(...args);};

const ARMOR_SKILL_NOTES={overdrive:'过载持续7至9.5秒；额外弹伤随关卡由1增至2.32。',shield:'5至6.5秒护盾并修复最大装甲20%。',pulse:'清弹和普通敌眩晕，追加随关卡增长的范围冲击。',dash:'安全扫掠突进，0.8秒保护；冲击伤害随关卡增长。',turret:'技能炮台伤害随关卡增至3.2倍；商店炮台不变。',meteor:'三枚流星锁定释放时鼠标附近，伤害随关卡增长。',freeze:'范围冻结并清近弹，附加2秒敌弹减速；不冻结Boss本体。',repair:'修复至少4格或最大装甲35%，附加3秒护盾。',blade:'8秒刃阵，伤害最高2.4倍；每0.45秒格挡一枚近弹（不可格挡弹除外），启动保护0.35秒。',gravity:'6秒牵引普通敌人，周期范围伤害并消去近处有限弹丸。',decoy:'7秒吸引弹丸，诱饵向附近目标周期投射随关卡增强的反击弹。',nova:'大范围冲击和清弹，冲击伤害随关卡增至3.2倍。'};
const ARMOR_SKILL_TAGS={dash:'突进',turret:'部署',meteor:'轰击',freeze:'冻结',repair:'修复',blade:'刃阵',gravity:'引力',decoy:'诱饵',nova:'清场'};
for(const ch of CHARACTERS){if(ARMOR_SKILL_TAGS[ch.skill])ch.tag=ARMOR_SKILL_TAGS[ch.skill];ch.desc=ARMOR_SKILL_NOTES[ch.skill]+' 被动：'+(ch.passive||'基础战甲').replace(/[。.!]+$/,'')+'。技能能量消耗100。';}

function hudRatio(value,max){return Number.isFinite(value)&&Number.isFinite(max)&&max>0?Math.max(0,Math.min(1,value/max)):0;}
/* Shooter HUD: survival bottom-left, active weapon bottom-right, objective above. */
function combatHudShade(x,y,w,h){ctx.save();ctx.globalAlpha=.78;rect(x,y,w,h,'#102334');ctx.restore();}
function combatHudKey(action,fallback){return typeof controlLabel==='function'?controlLabel(action):fallback;}
function combatHudSkillRemaining(){const kind=charDef().skill;if(kind==='overdrive')return Math.max(0,overdrive);if(kind==='shield'||kind==='repair')return Math.max(0,player.shield||0);if(kind==='dash')return Math.max(0,rogueDash||0);if(['blade','gravity','decoy'].includes(kind))return Math.max(0,rogueTimers[kind]||0);if(kind==='freeze')return Math.max(0,rogueTimers.slow||0);if(kind==='turret'||kind==='meteor')return Math.max(0,...rogueDeploys.filter(d=>d.skillPowered&&d.kind===kind).map(d=>d.life));return 0;}
drawHud=function(){if(!player)return;const hp=Math.max(0,player.hp),max=Math.max(1,player.maxHp),accent=charDef().accent;
 combatHudShade(8,231,134,31);rect(8,231,2,31,accent);text(charDef().name,15,241,6,colors.edge);text(Number(hp.toFixed(1))+' / '+max,132,242,9,hp/max<.3?colors.red:colors.cream,'right');rect(15,249,119,5,'#334856');rect(15,249,119*Math.min(1,hp/max),5,colors.red);if(player.shield>0)rect(15,256,119*Math.min(1,player.shield/5),2,accent);
 text('金币 '+totalCoins.toLocaleString('zh-CN')+'  +'+score,10,13,6,colors.gold);text((storageAvailable?'已保存':'会话存档')+' · 强化 '+rogueRun.boons.length,10,23,5,colors.edge);
 text(String(levelIndex+1).padStart(2,'0')+' / '+LEVELS.length+'  '+level.name,470,13,6,colors.cream,'right');rect(361,19,109,2,'#334856');rect(361,19,109*Math.max(0,Math.min(1,player.x/level.length)),2,accent);
 if(boss&&boss.active&&!boss.dead){combatHudShade(140,8,200,23);text(level.bossName||'关卡守卫',240,17,6.5,colors.cream,'center');rect(148,22,184,3,'#3c4252');rect(148,22,184*hudRatio(boss.hp,boss.max),3,'#e89585');}
 if(noticeTime>0&&state==='playing'){combatHudShade(80,202,320,14);text(notice,240,211,6,colors.cream,'center');}if(modifierGod)text('QA 无敌',10,33,5,colors.gold);
};
drawEquipmentHud=function(){const w=weaponDef(),a=weaponAmmo[w.id]||{rounds:gunHandling(w).capacity,remaining:0,duration:1},reload=a&&a.remaining>0;combatHudShade(329,224,143,38);rect(470,224,2,38,charDef().accent);text((combatSlot==='primary'?'主武器':'副武器')+' · '+w.name,337,234,6,colors.cream);text(a.rounds+' / '+gunHandling(w).capacity,463,249,12,reload?colors.gold:colors.cream,'right');text(reload?'装填中':combatHudKey('reload','R')+' 装填',337,249,5.5,colors.edge);if(reload){rect(337,253,126,2,'#334856');rect(337,253,126*(1-hudRatio(a.remaining,a.duration)),2,colors.gold);}const reserve=slotWeapon(combatSlot==='primary'?'secondary':'primary');text(combatHudKey('swap','Q')+' '+reserve.name+'   '+combatHudKey('melee','E')+' '+slotWeapon('melee').name,463,260,4.5,colors.edge,'right');};
drawRogueHud=function(){const accent=charDef().accent,active=combatHudSkillRemaining();combatHudShade(151,238,58,24);text(combatHudKey('skill','F')+' '+skillName(),180,248,6,charge>=armorSkillCost()?colors.gold:colors.cream,'center');text(active>0?'生效 '+active.toFixed(1)+'s':charge>=armorSkillCost()?'已就绪':Math.floor(hudRatio(charge,armorSkillCost())*100)+'%',180,258,5.5,accent,'center');rect(151,235,58*hudRatio(charge,armorSkillCost()),2,accent);
 for(let i=0;i<4;i++){const item=ITEMS[i],qty=save.items[item.id]||0;const x=217+i*25;ctx.save();ctx.globalAlpha=qty?1:.35;text(combatHudKey('item'+(i+1),String(i+1))+' '+item.short,x,247,4.8,colors.edge);text('×'+qty,x,258,5,colors.cream);ctx.restore();}
 if(mouseAim.active&&state==='playing'){ctx.save();ctx.strokeStyle='#fff1bf';ctx.lineWidth=.7;ctx.beginPath();ctx.arc(mouseAim.sx,mouseAim.sy,4,0,Math.PI*2);for(const dir of [-1,1]){ctx.moveTo(mouseAim.sx+dir*3,mouseAim.sy);ctx.lineTo(mouseAim.sx+dir*7,mouseAim.sy);ctx.moveTo(mouseAim.sx,mouseAim.sy+dir*3);ctx.lineTo(mouseAim.sx,mouseAim.sy+dir*7);}ctx.stroke();ctx.restore();}
 if(playerHurtFlash>0||shieldFlash>0){ctx.save();ctx.globalAlpha=Math.min(.5,(playerHurtFlash||shieldFlash)*1.5);const c=playerHurtFlash>0?'#ff735f':'#91ebfa';rect(0,0,W,3,c);rect(0,H-3,W,3,c);rect(0,0,3,H,c);rect(W-3,0,3,H,c);ctx.restore();}
};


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

/* Round 04: attack cadence and authored, separately telegraphed follow-ups. */
const BOSS_PRESSURE_ROUND04=Array.from({length:12},(_,i)=>{
 const floor=i+1,tutorial=floor<=3,late=floor>=7;
 return {floor,initial:tutorial?1.1:.65,preWarn:tutorial?.46:late?.14:.2,idle:tutorial?.7:late?Math.max(.16,.30-(floor-7)*.024):.36,
  recovery:tutorial?1.55:late?Math.max(.64,.92-(floor-7)*.045):1.02,carrierRecovery:1.7,warnScale:tutorial?1:late?.84-(floor-7)*.012:.86,minWarn:tutorial?1:.78,
  secondaryWarn:late?Math.max(.66,.72-(floor-7)*.012):.76,secondaryCount:tutorial?0:1,secondaryStyle:['none','none','none','crate-nails','drill-debris','rail-signal','node-relay','carrier-broadside','polarity','prism-echo','orbital-return','terminal-combo'][i]};
});
function pressure04Disabled(){return !!window.testBossPressureBaseline;}
function pressure04State(){
 if(!bossArchetype)return null;
 return bossArchetype.pressure04||(bossArchetype.pressure04={queue:[],serial:0,config:BOSS_PRESSURE_ROUND04[levelIndex],stats:{secondaryWarnings:0,secondaryCommits:0,secondaryCancelled:0,idle:0,warn:0,active:0,recover:0,secondaryWarn:0,total:0,maxQueue:0}});
}
function pressure04Clear(){const p=bossArchetype&&bossArchetype.pressure04;if(p)p.queue=[];}
const pressure04ResetBase=reset;
reset=function(...args){const result=pressure04ResetBase(...args);if(!pressure04Disabled()){pressure04State();boss.timer=BOSS_PRESSURE_ROUND04[levelIndex].initial;}return result;};
const pressure04BeginBase=archetypeBeginAction;
archetypeBeginAction=function(...args){const result=pressure04BeginBase(...args);if(pressure04Disabled()||!bossArchetype||!bossArchetype.action)return result;
 const p=pressure04State(),t=bossArchetype.action;
 t.warn=Math.max(p.config.minWarn,t.warn*p.config.warnScale);
 t.pressure04Lock=Object.freeze({x:t.target.x,y:t.target.y});return result;
};
function pressure04Queue(t,kind,delay,ordinal=0){
 const p=pressure04State();if(!p||p.queue.length>=4)return;
 p.queue.push({id:++p.serial,kind,delay,warn:p.config.secondaryWarn,time:0,phase:'waiting',target:{x:t.pressure04Lock.x,y:t.pressure04Lock.y},bounds:t.bounds,stage:t.stage,ordinal,
  origin:{x:boss.x+boss.w/2,y:boss.y+boss.h*.45},dir:t.dir,sourceId:null});p.stats.maxQueue=Math.max(p.stats.maxQueue,p.queue.length);
}
const pressure04CommitBase=archetypeCommit;
archetypeCommit=function(...args){const result=pressure04CommitBase(...args);if(pressure04Disabled()||!bossArchetype||!bossArchetype.action)return result;
 const p=pressure04State(),t=bossArchetype.action;if(!t.pressure04Lock)t.pressure04Lock=Object.freeze({x:t.target.x,y:t.target.y});
 if(p.config.secondaryCount){pressure04Queue(t,p.config.secondaryStyle,.16,0);if(levelIndex>=6&&t.stage>=2)pressure04Queue(t,p.config.secondaryStyle,1.12,1);}
 return result;
};
const pressure04StepBase=archetypeStepAction;
archetypeStepAction=function(dt){
 if(pressure04Disabled())return pressure04StepBase(dt);
 const a=bossArchetype;if(!a)return;const phase=a.phase,action=a.action,result=pressure04StepBase(dt),p=pressure04State();
 if(phase==='active'&&a.phase==='recover'&&a.action){const phaseBonus=a.stage>=3?.1:0;a.action.duration=a.id==='carrier'?p.config.carrierRecovery:Math.max(.62,p.config.recovery-phaseBonus);}
 if(phase==='recover'&&a.phase==='idle'&&action&&!a.action)boss.timer=p.config.idle;
 return result;
};
function pressure04Arm(q){
 const a=bossArchetype,p=pressure04State();q.phase='warn';q.time=0;
 // Origins are committed once with the warning; the already locked target is never reacquired.
 if(q.kind==='crate-nails'){
  const box=a.objects.find(o=>!o.dead&&o.kind==='crate');if(box){q.sourceId=box.id;q.origin={x:box.x+box.w/2,y:box.y+5};}
 }else if(q.kind==='node-relay'){
  const nodes=a.objects.filter(o=>!o.dead&&o.kind==='node');const node=nodes[q.ordinal%Math.max(1,nodes.length)];if(!node){q.cancelled=true;p.stats.secondaryCancelled++;return;}q.sourceId=node.id;q.origin={x:node.x+node.w/2,y:node.y+10};
 }else if(q.kind==='prism-echo'){
  const fakes=a.objects.filter(o=>!o.dead&&o.kind==='decoy');const fake=fakes[q.ordinal%Math.max(1,fakes.length)];if(!fake){q.cancelled=true;p.stats.secondaryCancelled++;return;}q.sourceId=fake.id;q.origin={x:fake.x+fake.w/2,y:fake.y+fake.h/2};
 }else if(q.kind==='rail-signal'||q.kind==='terminal-combo'&&q.stage>=3){q.origin={x:q.ordinal%2?q.bounds.max+20:q.bounds.min+20,y:q.target.y-8};}
 p.stats.secondaryWarnings++;
}
function pressure04SourceAlive(q){return !q.sourceId||bossArchetype.objects.some(o=>!o.dead&&o.id===q.sourceId);}
function pressure04Fire(q){
 const a=bossArchetype,p=pressure04State();if(!pressure04SourceAlive(q)){p.stats.secondaryCancelled++;return;}
 p.stats.secondaryCommits++;
 switch(q.kind){
  case 'crate-nails':archetypeFan(q.target,2,135,.12,q.origin);break;
  case 'drill-debris':{const x=q.target.x+(q.ordinal?32:-32),y=Math.max(25,Math.min(q.bounds.ground-44,q.target.y-9));archetypeAddHazard('drill-shard',{x:x-7,y,w:14,h:q.bounds.ground-y},0,.27);break;}
  case 'rail-signal':if(Math.hypot(q.target.x-q.origin.x,q.target.y-q.origin.y)>65)archetypeFan(q.target,1,125,0,q.origin);break;
  case 'node-relay':archetypeAddHazard('node-line',{ax:q.origin.x,ay:q.origin.y,bx:q.target.x,by:q.target.y,pad:2,nodeId:q.sourceId},0,.28);break;
  case 'carrier-broadside':{const origin={x:q.origin.x+(q.ordinal?13:-13),y:q.origin.y+10};archetypeFan(q.target,2,135,.16,origin);break;}
  case 'polarity':if(a.action&&a.phase==='active')a.action.force=-(a.action.force||1);archetypeAddHazard('well',{x:q.target.x-9,y:q.target.y-10,w:18,h:20},0,.32);break;
  case 'prism-echo':archetypeFan(q.target,2,138,.1,q.origin);break;
  case 'orbital-return':archetypeAddHazard('orbital',{x:q.target.x-8,y:25,w:16,h:q.bounds.ground-25},0,.25);break;
  case 'terminal-combo':
   if(q.stage===1){const y=Math.max(20,Math.min(q.bounds.ground-50,q.target.y-12));archetypeAddHazard('slam',{x:q.target.x-12,y,w:24,h:q.bounds.ground-y},0,.25);}
   else if(q.stage===2)archetypeAddHazard('orbital',{x:q.target.x-8,y:25,w:16,h:q.bounds.ground-25},0,.25);
   else if(Math.hypot(q.target.x-q.origin.x,q.target.y-q.origin.y)>65)archetypeFan(q.target,2,160,.12,q.origin);
   break;
 }
}
function pressure04Step(dt){
 const p=pressure04State();if(!p)return;
 for(const q of p.queue){
  if(q.phase==='waiting'){q.delay-=dt;if(q.delay<=0)pressure04Arm(q);}
  else{q.time+=dt;if(!pressure04SourceAlive(q)){q.cancelled=true;p.stats.secondaryCancelled++;}else if(q.time>=q.warn){pressure04Fire(q);q.done=true;}}
 }
 p.queue=p.queue.filter(q=>!q.done&&!q.cancelled);
}
const pressure04DirectorBase=directorUpdate;
directorUpdate=function(dt){
 const result=pressure04DirectorBase(dt);if(pressure04Disabled()||!bossArchetype)return result;
 if(state!=='playing'||!boss||boss.dead){if(state!=='paused')pressure04Clear();return result;}
 if(!boss.active)return result;const p=pressure04State();dt=Math.min(.05,Math.max(0,dt));
 if(!bossArchetype.action&&boss.phase==='warn')boss.timer=Math.min(boss.timer,p.config.preWarn);
 pressure04Step(dt);const phase=['warn','active','recover'].includes(bossArchetype.phase)?bossArchetype.phase:'idle';p.stats[phase]+=dt;p.stats.total+=dt;
 if(p.queue.some(q=>q.phase==='warn'))p.stats.secondaryWarn+=dt;
 return result;
};
const pressure04CleanupBase=archetypeCleanup;
archetypeCleanup=function(...args){pressure04Clear();return pressure04CleanupBase(...args);};
const pressure04DrawBase=drawBoss;
drawBoss=function(){pressure04DrawBase();if(pressure04Disabled()||!bossArchetype||!boss||boss.dead)return;
 const p=pressure04State();ctx.save();ctx.strokeStyle='#ffd49a';ctx.lineWidth=1;ctx.setLineDash([4,4]);
 for(const q of p.queue){if(q.phase!=='warn'||!pressure04SourceAlive(q))continue;
  const x=q.target.x,y=q.target.y;let label='续击';
  if(q.kind==='drill-debris'){const dx=q.ordinal?32:-32,top=Math.max(25,Math.min(q.bounds.ground-44,y-9));ctx.strokeRect(x+dx-7,top,14,q.bounds.ground-top);label='碎屑';}
  else if(q.kind==='terminal-combo'&&q.stage===1){const top=Math.max(20,Math.min(q.bounds.ground-50,y-12));ctx.strokeRect(x-12,top,24,q.bounds.ground-top);label='重砸续击';}
  else if(q.kind==='orbital-return'||q.kind==='terminal-combo'&&q.stage===2){ctx.strokeRect(x-8,25,16,q.bounds.ground-25);label='返程锁列';}
  else if(q.kind==='polarity'){ctx.strokeRect(x-10,y-11,20,22);label='反极脉冲';}
  else{const ox=q.origin.x+(q.kind==='carrier-broadside'?(q.ordinal?13:-13):0),oy=q.origin.y+(q.kind==='carrier-broadside'?10:0);ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(x,y);ctx.stroke();label={ 'crate-nails':'货箱射钉','rail-signal':'轨道信号','node-relay':'电极再充','carrier-broadside':'舷炮','prism-echo':'假身追射','terminal-combo':'终端信号'}[q.kind]||label;}
  text(label+' '+Math.max(0,q.warn-q.time).toFixed(1),x,y-18,6,'#ffd49a','center');
 }
 ctx.restore();
};
window.BOSS_PRESSURE_ROUND04=BOSS_PRESSURE_ROUND04;
window.bossPressureSnapshot=()=>{const p=bossArchetype&&bossArchetype.pressure04;return p?{floor:levelIndex+1,phase:bossArchetype.phase,queue:p.queue.map(q=>({kind:q.kind,phase:q.phase,warn:q.warn,target:{...q.target}})),stats:{...p.stats}}:null;};

/* Equipment-ready lobby. Read-only presentation of existing save and selection. */
function lobbyRouteMarkup(){return LEVELS.map((l,i)=>'<li class="'+(i<save.unlocked?'unlocked ':'')+(i===selectedLevel?'current':'')+'" '+(i===selectedLevel?'aria-current="step"':'')+' title="第'+(i+1)+'关 '+l.name+' · '+(i<save.unlocked?'已解锁':'未解锁')+'"><span>'+String(i+1).padStart(2,'0')+'</span><i></i></li>').join('');}
function lobbyEquipmentMarkup(){const ch=charDef();return '<article><small>战甲 / ARMOR</small>'+characterPreviewSVG(ch.id,save.weapon)+'<strong>'+ch.name+'</strong><span>'+combatHudKey('skill','F')+' · '+skillName()+'</span></article>'+['primary','secondary','melee'].map(slot=>{const w=slotWeapon(slot);return '<article><small>'+SLOT_NAMES[slot]+'</small>'+weaponPreviewSVG(w.id)+'<strong>'+w.name+'</strong><span>'+(slot==='melee'?combatHudKey('melee','E')+' 近战':slot==='primary'?'主力火力':combatHudKey('swap','Q')+' 切换')+'</span></article>';}).join('');}
function refreshLobbyConsole(){if(typeof document.createElement!=='function')return;const lobby=document.getElementById('lobby');if(!lobby)return;
 let route=document.getElementById('lobby-route');if(!route){route=document.createElement('section');route.id='lobby-route';route.setAttribute('aria-label','远征进度');const top=lobby.querySelector('.lobby-top');top.after(route);}
 route.innerHTML='<div class="route-caption"><b>远征航线</b><span>已解锁 '+save.unlocked+' / '+LEVELS.length+' · 当前 '+String(selectedLevel+1).padStart(2,'0')+'</span></div><ol>'+lobbyRouteMarkup()+'</ol>';
 let rack=document.getElementById('lobby-equipment');if(!rack){rack=document.createElement('section');rack.id='lobby-equipment';rack.setAttribute('aria-label','出击装备');lobby.querySelector('.hub-grid').after(rack);}
 rack.innerHTML='<div class="rack-heading"><b>出击装备</b><span>一主武器 · 一副武器 · 一近战</span></div><div class="rack-slots">'+lobbyEquipmentMarkup()+'</div>';
 const nav=lobby.querySelector('.entry-grid');nav.setAttribute('aria-label','整备功能');for(const [i,button] of [...nav.querySelectorAll('.entry')].entries())button.dataset.consoleIndex=String(i+1).padStart(2,'0');
}
const lobbyConsoleBase=refreshLobby;refreshLobby=function(...args){const result=lobbyConsoleBase(...args);refreshLobbyConsole();return result;};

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

/* Phase cues read existing combat state; rendering never advances a timer. */
function secondaryPhaseCue(b){
 if(b.variant==='two_beat'&&b.variantWait>0)return {kind:'delay',progress:1-b.variantWait/.12,color:'#ffe3a5'};
 if(b.variant==='charge_reaim'&&b.rogueCharge>0)return {kind:'charge',progress:1-b.rogueCharge/.22,color:'#a8efff'};
 if(b.roguePattern==='boomerang')return {kind:b.rogueReturning?'return':'outward',progress:0,color:b.rogueReturning?'#b0efdc':'#ffe3a5'};
 return null;
}
const secondaryProjectileDrawBase=drawCombatProjectile;drawCombatProjectile=function(b){
 const cue=secondaryPhaseCue(b);if(!cue)return secondaryProjectileDrawBase(b);
 if(cue.kind==='outward'||cue.kind==='return')secondaryProjectileDrawBase(b);
 ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);ctx.strokeStyle=cue.color;ctx.lineWidth=.9;
 if(cue.kind==='charge'||cue.kind==='delay'){
  const p=Math.max(0,Math.min(1,cue.progress)),r=cue.kind==='charge'?7:5;
  ctx.globalAlpha=.3;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,-Math.PI/2+p*Math.PI*2);ctx.stroke();
  rect(-1,-1,2,2,'#f4ffef');if(cue.kind==='delay'){rect(-2,-3,1,2,cue.color);rect(1,-3,1,2,cue.color);}
 }else{
  ctx.rotate(Math.atan2(b.vy,b.vx));ctx.beginPath();ctx.moveTo(-7,-3);ctx.lineTo(-4,0);ctx.lineTo(-7,3);ctx.stroke();
  if(cue.kind==='return'){ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.stroke();}
 }
 ctx.restore();
};
const secondaryWorldDrawBase=drawRogueWorld;drawRogueWorld=function(){secondaryWorldDrawBase();ctx.save();ctx.lineWidth=.8;
 for(const o of variantObjects){
  if(o.kind==='flare'){const p=Math.max(0,Math.min(1,1-o.life/.45));ctx.strokeStyle='#ffe3a5';ctx.beginPath();ctx.arc(o.x,o.y,7,-Math.PI/2,-Math.PI/2+p*Math.PI*2);ctx.stroke();}
  else if(o.kind==='repair'){ctx.strokeStyle='#b0efdc';ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(o.x-5,o.y);ctx.lineTo(o.x-9,o.y);ctx.stroke();ctx.globalAlpha=1;}
 }
 for(const f of combatFeedback)if(f.kind==='recovery'){ctx.globalAlpha=Math.max(0,f.life/f.maxLife);text('+'+Number(f.amount.toFixed(2)),f.x,f.y-(1-f.life/f.maxLife)*12,6,f.color,'center');}
 ctx.restore();
};

/* Defense recovery is separate from attack speed. All blade cues use the real segment. */
let meleeDashMotion=null,meleeDashGuardCD=0,meleeShieldCD=0,meleeSwingSerial=0,meleeCues=[],meleeTrail=[];
function meleeCue(c){meleeCues.push({...c,life:c.life||.22,maxLife:c.life||.22});if(meleeCues.length>32)meleeCues.splice(0,meleeCues.length-32);}
const meleeStartFeelBase=rogueMeleeStart;rogueMeleeStart=function(w){
 meleeSwingSerial++;
 meleeStartFeelBase(['dash','guard'].includes(w.effect)?{...w,effect:'plain'}:w);
 if(w.effect==='dash'){
  const duration=Math.min(.1,meleeSwingDuration*.6),angle=attackWorldAngle(meleeAim,meleeFacing);
  meleeDashMotion={remaining:duration,duration,dx:22*Math.cos(angle)};
  if(meleeDashGuardCD<=0){player.inv=Math.max(player.inv||0,.09);meleeDashGuardCD=.65;meleeCue({kind:'dashGuard',x:player.x+7,y:player.y+11,color:'#b2f3e5',life:.09});}
 }
 if(w.effect==='guard'&&meleeShieldCD<=0){player.shield=Math.max(player.shield||0,.16);meleeShieldCD=.9;meleeCue({kind:'shield',x:player.x+7,y:player.y+11,color:'#a8e7ff',life:.16});}
};
const meleeCombatFeelBase=updateCombat;updateCombat=function(dt){
 if(state==='playing'&&Number.isFinite(dt)&&dt>=0){
  meleeDashGuardCD=Math.max(0,meleeDashGuardCD-dt);meleeShieldCD=Math.max(0,meleeShieldCD-dt);
  if(meleeDashMotion){const step=Math.min(dt,meleeDashMotion.remaining);movePlayerHorizontal(meleeDashMotion.dx*step/meleeDashMotion.duration);meleeDashMotion.remaining-=step;if(meleeDashMotion.remaining<=1e-8)meleeDashMotion=null;}
  for(const c of meleeCues)c.life-=dt;meleeCues=meleeCues.filter(c=>c.life>0);
  for(const c of meleeTrail)c.life-=dt;meleeTrail=meleeTrail.filter(c=>c.life>0);
 }
 meleeCombatFeelBase(dt);
 if(state==='playing'&&meleeRemaining>0&&meleeRemaining<meleeSwingDuration*.82&&meleeRemaining>meleeSwingDuration*.25){
  meleeTrail.push({...meleeSegmentWorld(player.x,player.y,meleeFacing),life:.07});if(meleeTrail.length>6)meleeTrail.shift();
 }
};
const meleeParryFeelBase=rogueParry;rogueParry=function(segment,w){
 const candidates=shots.filter(s=>s.life>0&&segmentHitsBox(segment,s,4));
 const n=meleeParryFeelBase(segment,w);
 let warning=false;
 for(const s of candidates){
  if(s.unparryable){if(s.meleeWarnSerial!==meleeSwingSerial){s.meleeWarnSerial=meleeSwingSerial;warning=true;meleeCue({kind:'blocked',x:s.x+s.w/2,y:s.y+s.h/2,color:'#ff927e',life:.16});}continue;}
  if(s.life<=0)meleeCue({kind:w.effect==='reflect'?'reflect':'parry',x:s.x+s.w/2,y:s.y+s.h/2,angle:Math.atan2(-s.vy,-s.vx),color:w.effect==='reflect'?'#b0f9e4':'#fff0b5'});
 }
 if(n>0){sound(w.effect==='reflect'?880:640,.04,'triangle',.018,420);impactStop=Math.max(impactStop,.018);}
 else if(warning)sound(120,.025,'triangle',.01,90);
 return n;
};
function clearMeleeFeel(){meleeDashMotion=null;meleeDashGuardCD=0;meleeShieldCD=0;meleeCues=[];meleeTrail=[];}
const meleeResetFeelBase=resetCombat;resetCombat=function(){clearMeleeFeel();return meleeResetFeelBase();};
const meleeClearFeelBase=clearRogueTemporary;clearRogueTemporary=function(){clearMeleeFeel();return meleeClearFeelBase();};
const meleeDrawFeelBase=drawRogueWorld;drawRogueWorld=function(){meleeDrawFeelBase();ctx.save();ctx.lineWidth=.8;
 for(const t of meleeTrail){ctx.globalAlpha=Math.max(0,t.life/.07)*.24;ctx.strokeStyle='#dfedff';ctx.beginPath();ctx.moveTo(t.ax,t.ay);ctx.lineTo(t.bx,t.by);ctx.stroke();}
 for(const c of meleeCues){const p=1-c.life/c.maxLife;ctx.globalAlpha=Math.max(0,1-p);ctx.strokeStyle=c.color;ctx.lineWidth=c.kind==='reflect'?1.5:1;
  if(['shield','dashGuard'].includes(c.kind)){ctx.beginPath();ctx.arc(player.x+7,player.y+11,c.kind==='shield'?17:13,0,Math.PI*2);ctx.stroke();continue;}
  ctx.save();ctx.translate(c.x,c.y);
  if(c.kind==='reflect'){ctx.rotate(c.angle);ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(11+p*6,0);ctx.lineTo(6+p*6,-4);ctx.moveTo(11+p*6,0);ctx.lineTo(6+p*6,4);ctx.stroke();}
  else if(c.kind==='blocked'){ctx.beginPath();ctx.moveTo(-4,-4);ctx.lineTo(4,4);ctx.moveTo(-4,4);ctx.lineTo(4,-4);ctx.stroke();}
  else {ctx.beginPath();ctx.arc(0,0,3+p*10,0,Math.PI*2);ctx.stroke();for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.beginPath();ctx.moveTo(Math.cos(a)*5,Math.sin(a)*5);ctx.lineTo(Math.cos(a)*(8+p*7),Math.sin(a)*(8+p*7));ctx.stroke();}}
  ctx.restore();
 }ctx.restore();};
WEAPONS.find(w=>w.id==='rushblade').desc='起挥后沿锁定刀向的水平分量平滑突进22；每0.65秒可触发0.09秒保护，上下突刺不横移。';
WEAPONS.find(w=>w.id==='aegis_blade').desc='起挥提供0.16秒护盾，独立防护恢复0.9秒；攻击加速不会连续刷新护盾。';

/* Never overwrite an unreadable save as a side effect of gameplay. */
const SAVE_GOOD_KEY=SAVE_KEY+'_last_good',SAVE_RAW_KEY=SAVE_KEY+'_preserved_raw';
let saveWriteLocked=false,saveRecoveryNote='',savePreservedRaw=null,saveImportCandidate=null;
function saveRecord(v){return v!==null&&typeof v==='object'&&!Array.isArray(v);}
function saveInteger(v,fallback=0,max=Number.MAX_SAFE_INTEGER){return typeof v==='number'&&Number.isFinite(v)&&v>=0?Math.min(max,Math.floor(v)):fallback;}
const integrityNormalizeBase=normalizeSave;normalizeSave=function(data){
 const defaults=defaultSave(),input=saveRecord(data)?data:{},clean={};
 for(const k of Object.keys(defaults))if(Object.prototype.hasOwnProperty.call(input,k))clean[k]=input[k];
 clean.upgrades={};for(const u of UPGRADES)clean.upgrades[u.id]=saveInteger(input.upgrades?.[u.id],0,u.max);
 clean.stats={};for(const k of Object.keys(defaults.stats))if(k!=='bestTimes')clean.stats[k]=saveInteger(input.stats?.[k]);
 clean.stats.bestTimes={};if(saveRecord(input.stats?.bestTimes))for(const [k,t]of Object.entries(input.stats.bestTimes))if(/^(0|[1-9]\d*)$/.test(k)&&Number(k)<LEVELS.length&&typeof t==='number'&&Number.isFinite(t)&&t>=0&&t<=604800)clean.stats.bestTimes[k]=t;
 clean.items={};for(const item of ITEMS)clean.items[item.id]=saveInteger(input.items?.[item.id],0,9);
 clean.weapons=Array.isArray(input.weapons)?input.weapons.filter(x=>typeof x==='string'):[];
 clean.characters=Array.isArray(input.characters)?input.characters.filter(x=>typeof x==='string'):[];
 clean.weaponMods=saveRecord(input.weaponMods)?input.weaponMods:{};
 clean.stageBoons=saveRecord(input.stageBoons)?input.stageBoons:{};
 clean.coins=saveInteger(input.coins);clean.unlocked=Math.max(1,saveInteger(input.unlocked,1,LEVELS.length));
 clean.achievements=Array.isArray(input.achievements)?input.achievements.filter(id=>ACHIEVEMENTS.some(a=>a.id===id)):[];
 /* v4 fields must survive the legacy save sanitizer; the rogue layer validates them. */
 clean.version=input.version===4?4:defaults.version;
 for(const k of ['cores','unlocks','research','activeRun','lastRun','loadout','codex','runHistory'])if(Object.prototype.hasOwnProperty.call(input,k))clean[k]=input[k];
 return integrityNormalizeBase({...defaults,...clean});
};
function inspectSaveText(text){
 if(typeof text!=='string'||text.length>2*1024*1024)throw Error('存档为空或超过2MB。');
 const input=JSON.parse(text.replace(/^\uFEFF/,''));if(!validSave(input))throw Error('存档版本或基础字段不受支持。');
 const data=normalizeSave(input),repaired=['stats','upgrades','items','weaponMods','stageBoons'].some(k=>input[k]!==undefined&&JSON.stringify(input[k])!==JSON.stringify(data[k]));
 return {data,repaired};
}
function preserveSaveRaw(raw){savePreservedRaw=raw;localStorage.setItem(SAVE_RAW_KEY,raw);}
function writeProtectedSave(data){
 if(saveWriteLocked)throw Error('原存档已保护');
 const next=normalizeSave(data),old=localStorage.getItem(SAVE_KEY);
 if(old!==null){
  let prior;try{prior=inspectSaveText(old);}catch{saveWriteLocked=true;savePreservedRaw=old;try{preserveSaveRaw(old);}catch{}saveRecoveryNote='本地存档异常，原档尚未覆盖。请导出原档或恢复备份。';throw Error('原存档校验失败');}
  if(prior.repaired)preserveSaveRaw(old);else localStorage.setItem(SAVE_GOOD_KEY,old);
 }
 localStorage.setItem(SAVE_KEY,JSON.stringify(next));
}
function refreshSaveRecovery(){
 const note=document.getElementById('save-recovery-note');if(note)note.textContent=saveRecoveryNote||'存档会在本浏览器保存。建议定期导出；导入会替换本地进度。';
 const banner=document.getElementById('save-recovery-banner');if(banner){banner.hidden=!saveRecoveryNote;banner.textContent=saveRecoveryNote+' 可在设置的“存档与恢复”中处理。';}
 const apply=document.getElementById('save-import-apply');if(apply)apply.disabled=!saveImportCandidate;
 if(typeof document.createElement==='function'){
  let back=document.getElementById('draft-save-recovery');if(!back&&saveWriteLocked&&state==='draft'){back=document.createElement('button');back.id='draft-save-recovery';back.textContent='返回大厅处理存档（本次强化尚未保存）';back.onclick=()=>toLobby();document.getElementById('page-draft').append(back);}if(back)back.hidden=!(saveWriteLocked&&state==='draft');
 }
}
const integrityWalletBase=walletNote;walletNote=function(){integrityWalletBase();refreshSaveRecovery();};
persist=function(){
 save.coins=totalCoins;
 if(saveWriteLocked){storageAvailable=false;storageIssue='原存档已保护，本次进度暂不写入';walletNote();return false;}
 try{
  writeProtectedSave(save);storageAvailable=true;storageIssue='';walletNote();return true;
 }catch{storageAvailable=false;storageIssue='存储写入失败，本次进度暂存';walletNote();return false;}
};
loadSave=function(){
 saveWriteLocked=false;saveRecoveryNote='';
 try{
  savePreservedRaw=localStorage.getItem(SAVE_RAW_KEY);
  const raw=localStorage.getItem(SAVE_KEY);
  if(raw!==null){
   const result=inspectSaveText(raw);save=result.data;totalCoins=save.coins;
   if(result.repaired){preserveSaveRaw(raw);saveRecoveryNote='已修复异常或缺失的存档字段，原始文件已保留供导出。';}
   persist();
  }else{
   const old=localStorage.getItem(OLD_SAVE_KEY);
   if(old!==null){const data=JSON.parse(old);if(!validV2(data))throw Error('旧存档无法识别');save=migrateV2(data);}
   else save.coins=decodeLegacy(localStorage.getItem(LEGACY_WALLET_KEY));
   totalCoins=save.coins;persist();
  }
 }catch{
  saveWriteLocked=true;storageAvailable=false;storageIssue='存档读取失败，已停止自动覆盖';
  saveRecoveryNote='原存档无法读取，已停止自动覆盖。本次进度仅暂存，可导出原档、恢复备份或导入存档。';
  try{const raw=localStorage.getItem(SAVE_KEY)??localStorage.getItem(OLD_SAVE_KEY);if(raw!==null){savePreservedRaw=raw;try{preserveSaveRaw(raw);}catch{}}const good=localStorage.getItem(SAVE_GOOD_KEY);if(good!==null){save=inspectSaveText(good).data;saveRecoveryNote='原存档无法读取，已临时载入最近备份；原档未覆盖。请在设置中确认恢复或导出。';}}catch{}
  save=normalizeSave(save);totalCoins=save.coins;
 }
 walletNote();refreshLobby();refreshSaveRecovery();
};
function prepareSaveImport(text){
 saveImportCandidate=null;const preview=document.getElementById('save-import-preview');
 try{const result=inspectSaveText(text);saveImportCandidate=result.data;if(preview)preview.textContent='待导入：金币 '+result.data.coins+'，解锁 '+result.data.unlocked+' / '+LEVELS.length+'，装备 '+result.data.weapons.length+' 件。'+(result.repaired?'异常字段将修复。':'')+'确认后替换本地进度。';}
 catch{if(preview)preview.textContent='导入文件无效，当前存档未修改。';}
 refreshSaveRecovery();return !!saveImportCandidate;
}
function commitSaveRecovery(data){
 if(state!=='title'){saveRecoveryNote='请先返回大厅，再导入或恢复存档。';refreshSaveRecovery();return false;}
 try{
  const next=normalizeSave(data),old=localStorage.getItem(SAVE_KEY);
  if(old!==null){try{const result=inspectSaveText(old);if(result.repaired)preserveSaveRaw(old);else localStorage.setItem(SAVE_GOOD_KEY,old);}catch{preserveSaveRaw(old);}}
  localStorage.setItem(SAVE_KEY,JSON.stringify(next));save=next;totalCoins=save.coins;saveWriteLocked=false;storageAvailable=true;storageIssue='';saveImportCandidate=null;saveRecoveryNote='存档已恢复并保存；原档或上一份正常存档仍可导出/恢复。';
  selectedLevel=Math.min(selectedLevel,save.unlocked-1);const preview=document.getElementById('save-import-preview');if(preview)preview.textContent='存档替换已完成。';refreshLobby();walletNote();return true;
 }catch{saveRecoveryNote='恢复写入失败，当前进度未替换。';refreshSaveRecovery();return false;}
}
function applySaveImport(){return !!saveImportCandidate&&commitSaveRecovery(saveImportCandidate);}
function restoreLastGoodSave(){try{const raw=localStorage.getItem(SAVE_GOOD_KEY);if(raw===null)throw Error('missing');return commitSaveRecovery(inspectSaveText(raw).data);}catch{saveRecoveryNote='没有可用的最近正常备份，当前存档未修改。';refreshSaveRecovery();return false;}}
function saveExportText(original=false){return original?savePreservedRaw:JSON.stringify(normalizeSave({...save,coins:totalCoins}),null,2);}
function downloadSaveFile(original=false){const text=saveExportText(original);if(text===null){saveRecoveryNote='尚无保留的异常原档。';refreshSaveRecovery();return false;}const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=original?'pixel-shooter-original-save.json':'pixel-shooter-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;}
for(const name of ['applyModifierSave','confirmModifierRestore']){
 const base=name==='applyModifierSave'?applyModifierSave:confirmModifierRestore;
 const guarded=function(...args){if(saveWriteLocked){modifierMessage('原存档处于保护状态，请先在设置中恢复或导入，避免覆盖。');return false;}return base(...args);};
 if(name==='applyModifierSave')applyModifierSave=guarded;else confirmModifierRestore=guarded;
}
document.getElementById('mod-apply-save').onclick=applyModifierSave;
document.getElementById('mod-restore-yes').onclick=confirmModifierRestore;
if(typeof document.createElement==='function'){
 const pane=document.createElement('section');pane.id='save-recovery-tools';pane.innerHTML='<h3>存档与恢复</h3><p id="save-recovery-note" role="status"></p><button id="save-export">导出当前进度</button> <button id="save-export-raw">导出保留的原始存档</button> <button id="save-restore-good">恢复最近正常备份（替换当前进度）</button><p><label>选择存档文件（仅本机读取）<input id="save-import-file" type="file" accept=".json,application/json"></label></p><p id="save-import-preview" role="status"></p><button id="save-import-apply" disabled>确认导入并替换本地进度</button>';
 document.getElementById('page-settings').append(pane);const banner=document.createElement('p');banner.id='save-recovery-banner';banner.setAttribute('role','alert');banner.hidden=true;document.getElementById('lobby').before(banner);
 document.getElementById('save-export').onclick=()=>downloadSaveFile();document.getElementById('save-export-raw').onclick=()=>downloadSaveFile(true);document.getElementById('save-restore-good').onclick=restoreLastGoodSave;document.getElementById('save-import-apply').onclick=applySaveImport;
 document.getElementById('save-import-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>2*1024*1024){prepareSaveImport('');return;}try{prepareSaveImport(await file.text());}catch{prepareSaveImport('');}};
}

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

/* Stable dark silhouettes separate projectiles and critical labels from bright scenery. */
let combatLabelRole='';
const readableTextBase=text;text=function(...args){const count=textQueue.length;readableTextBase(...args);if(textQueue.length>count)textQueue.at(-1).role=combatLabelRole;};
function readableDrawPass(fn,role){const oldRole=combatLabelRole,stroke=ctx.stroke;combatLabelRole=role;ctx.stroke=function(...args){const color=ctx.strokeStyle,width=ctx.lineWidth,alpha=ctx.globalAlpha;ctx.strokeStyle='#081725';ctx.lineWidth=width+1.8;ctx.globalAlpha=alpha;stroke.apply(ctx,args);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;return stroke.apply(ctx,args);};try{return fn();}finally{combatLabelRole=oldRole;ctx.stroke=stroke;}}
const readableBossBase=drawBoss;drawBoss=function(){return readableDrawPass(readableBossBase,'warning');};
const readableDirectorBase=drawDirectorTelegraphs;drawDirectorTelegraphs=function(){return readableDrawPass(readableDirectorBase,'warning');};
const readableFeedbackBase=drawCombatFeedback;drawCombatFeedback=function(){const old=combatLabelRole;combatLabelRole='damage';try{return readableFeedbackBase();}finally{combatLabelRole=old;}};
function readableLuminance(color){let hex=String(color).replace('#','');if(hex.length===3)hex=hex.split('').map(x=>x+x).join('');if(!/^[0-9a-f]{6}$/i.test(hex))return 1;const channels=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;}
drawLabels=function(){
 labelCtx.setTransform(1,0,0,1,0,0);labelCtx.clearRect(0,0,labelCanvas.width,labelCanvas.height);labelCtx.setTransform(labelCanvas.width/W,0,0,labelCanvas.height/H,0,0);
 for(const t of textQueue){labelCtx.save();labelCtx.font='600 '+t.size+'px "Microsoft YaHei",system-ui,sans-serif';labelCtx.globalAlpha=t.alpha;labelCtx.textAlign=t.align;labelCtx.lineJoin='round';let x=t.x,y=t.y;
  if(t.role==='warning'||t.role==='damage'){
   const width=labelCtx.measureText(t.s).width+6,height=t.size*1.4+4;let left=t.align==='center'?x-width/2:t.align==='right'?x-width:x-3;
   if(x>=0&&x<=W&&y>=0&&y<=H){const bounded=Math.max(2,Math.min(W-width-2,left));x+=bounded-left;left=bounded;y=Math.max(height,Math.min(H-3,y));}
   labelCtx.globalAlpha=.92*t.alpha;labelCtx.fillStyle='#102636';labelCtx.fillRect(left,y-height+3,width,height);labelCtx.globalAlpha=t.alpha;
  }
  labelCtx.strokeStyle=readableLuminance(t.c)<.25?'#edf8f0':'#081725';labelCtx.lineWidth=readableLuminance(t.c)<.25?1:1.5;labelCtx.strokeText(t.s,x,y);labelCtx.fillStyle=t.c;labelCtx.fillText(t.s,x,y);labelCtx.restore();
 }
 labelCtx.globalAlpha=1;labelCtx.textAlign='left';
};
const readableProjectileBase=drawCombatProjectile;drawCombatProjectile=function(b){
 if(b.life>0){const p=b.roguePattern||'straight';ctx.save();ctx.translate(b.x+b.w/2,b.y+b.h/2);ctx.rotate(Math.atan2(b.vy,b.vx));
  if(['beam','needle','drill'].includes(p))rect(-10,-2.5,p==='beam'?28:17,5,'#081725');
  else if(['boomerang','orbit','mine','cluster'].includes(p)){ctx.fillStyle='#081725';ctx.beginPath();ctx.arc(0,0,5.5,0,Math.PI*2);ctx.fill();}
  else rect(-4,-2.5,9,5,'#081725');ctx.restore();
 }
 return readableProjectileBase(b);
};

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


/* Stage four teaches its new mechanisms along the route; later stages retain full pools. */
const STAGE4_INTRO_THRESHOLDS={shield_guard:0,sniper:.2,mortar:.35,leaper:.5,minelayer:.65};
const STAGE4_INTRO_FALLBACK={sniper:'walker',mortar:'turret',leaper:'charger',minelayer:'walker'};
function stage4EncounterKind(kind,x){if(levelIndex!==3||!(kind in STAGE4_INTRO_THRESHOLDS))return kind;const progress=Math.max(0,Math.min(1,(x-454)/Math.max(1,level.bossStart-454)));return progress<STAGE4_INTRO_THRESHOLDS[kind]?STAGE4_INTRO_FALLBACK[kind]||kind:kind;}
const pacingPlanBase=directorMakeSpawn;directorMakeSpawn=function(...args){const plan=pacingPlanBase(...args),kind=stage4EncounterKind(plan.type,plan.x);plan.type=kind;plan.kind=kind;return plan;};
const STAGE4_INTRO_TIPS={shield_guard:'盾壁卫士：绕后或近战破盾',sniper:'远目狙击手：锁线后横移或起跳',mortar:'弧轨炮手：看到落点标记就离开',leaper:'跃刃猎手：跳扑前锁定落点',minelayer:'布雷工兵：避开闪烁的地雷'};
let pacingSeen=new Set();
const pacingBeginBase=begin;begin=function(...args){pacingSeen=new Set();return pacingBeginBase(...args);};
const pacingUpdateBase=update;update=function(dt){const result=pacingUpdateBase(dt);if(state!=='playing'||menuOpen||levelIndex!==3||boss.active||noticeTime>0)return result;const e=enemies.find(e=>!e.dead&&STAGE4_INTRO_TIPS[e.kind]&&!pacingSeen.has(e.kind)&&Math.abs(e.x-player.x)<260&&Math.abs(e.y-player.y)<110);if(e){pacingSeen.add(e.kind);notice=STAGE4_INTRO_TIPS[e.kind];noticeTime=3;}return result;};

/* A purchase commits its cost and reward in the same protected save write. */
let economyBusy=false,economyMessage='';
function economyRefresh(){walletNote();refreshLobby();renderShop();renderUpgrade();renderMobileItems();}
function economyStatus(message){economyMessage=message;for(const id of ['economy-shop-status','economy-upgrade-status']){const el=document.getElementById(id);if(el)el.textContent=message;}}
function economyTransaction(action,args){
 if(economyBusy)return false;
 if(state!=='title'){economyStatus('请返回大厅后购买或调整装备。');return false;}
 if(saveWriteLocked){economyStatus('存档已保护，购买未执行。请在设置中恢复存档。');return false;}
 const original=save,before=JSON.stringify(save),coins=totalCoins,hp=player?{hp:player.hp,maxHp:player.maxHp}:null,basePersist=persist,baseSound=sound,sounds=[];
 let result,changed=false,error=false;economyBusy=true;
 try{
  persist=function(){save.coins=totalCoins;return true;};sound=function(...args){sounds.push(args);};
  result=action(...args);changed=totalCoins!==coins||JSON.stringify(save)!==before;
 }catch{error=true;}
 finally{persist=basePersist;sound=baseSound;}
 if(!error&&changed&&!basePersist())error=true;
 if(error){const prior=JSON.parse(before);for(const key of Object.keys(original))delete original[key];Object.assign(original,prior);save=original;totalCoins=coins;if(player&&hp){player.hp=hp.hp;player.maxHp=hp.maxHp;}economyBusy=false;economyRefresh();economyStatus('购买未保存，金币、装备与升级已回滚。请检查设置中的存档状态后重试。');return false;}
 economyBusy=false;if(changed){economyRefresh();economyStatus('已保存：金币与购买结果一并提交。');for(const args of sounds)baseSound(...args);return result===undefined?true:result;}
 economyStatus('未发生购买或装备变化；请检查余额、库存和升级上限。');return false;
}
// Original DOM callbacks resolve these function bindings at click time.
const economyUpgradeBase=buyUpgrade;buyUpgrade=function(...args){return economyTransaction(economyUpgradeBase,args);};
const economyWeaponModBase=buyWeaponMod;buyWeaponMod=function(...args){return economyTransaction(economyWeaponModBase,args);};
const economyEquipBase=equipWeapon;equipWeapon=function(...args){return economyTransaction(economyEquipBase,args);};chooseWeapon=equipWeapon;
const economyCharacterBase=chooseCharacter;chooseCharacter=function(...args){return economyTransaction(economyCharacterBase,args);};
const economyItemBase=buyItem;buyItem=function(...args){return economyTransaction(economyItemBase,args);};
function mountEconomyStatus(){if(typeof document.createElement!=='function')return;for(const [page,id]of [['page-shop','economy-shop-status'],['page-upgrade','economy-upgrade-status']]){const parent=document.getElementById(page);if(parent&&!document.getElementById(id)){const el=document.createElement('p');el.id=id;el.className='panel-note';el.setAttribute('role','status');el.setAttribute('aria-live','polite');parent.prepend(el);}}}
mountEconomyStatus();

/* Primary anchor mines fly to a shot-local point, then arm; secondary mines still chase. */
function anchorMinePlan(b){
 const start={x:b.x+b.w/2,y:b.y+b.h/2},angle=b.rogueBaseAngle;
 let dx=Math.cos(angle)*110,dy=Math.sin(angle)*110;
 if(mouseAim.active&&!directionalAimHeld()){const p=mouseAimPoint(),length=Math.hypot(p.x-start.x,p.y-start.y);if(length>1){const distance=Math.max(45,Math.min(180,length));dx=(p.x-start.x)/length*distance;dy=(p.y-start.y)/length*distance;}}
 const target=Object.freeze({x:Math.max(8,Math.min(level.length-8,start.x+dx)),y:Math.max(12,Math.min(H-12,start.y+dy))});
 return {start:Object.freeze(start),target,duration:Math.max(.12,(.28+Math.hypot(target.x-start.x,target.y-start.y)/700)*150/Math.max(1,b.rogueSpeed)),age:0,phase:'flight',arm:.18};
}
const anchorFireBase=fireBullet;fireBullet=function(...args){const before=new Set(bullets),result=anchorFireBase(...args);for(const b of bullets)if(!before.has(b)&&b.rogueWeaponId==='minelayer'){b.anchorMine=anchorMinePlan(b);b.rogueDormant=true;}return result;};
const anchorStepBase=rogueProjectileStep;rogueProjectileStep=function(dt){
 if(!Number.isFinite(dt)||dt<=0)return anchorStepBase(dt);
 const mines=bullets.filter(b=>b.anchorMine&&b.life>0);for(const b of mines)b.roguePattern='straight';
 try{anchorStepBase(dt);}finally{for(const b of mines)b.roguePattern='mine';}
 for(const b of mines){
  if(b.life<=0)continue;const m=b.anchorMine;m.age+=dt;b.rogueDormant=true;
  const t=Math.min(1,m.age/m.duration),x=m.start.x+(m.target.x-m.start.x)*t,y=m.start.y+(m.target.y-m.start.y)*t-Math.sin(t*Math.PI)*20;
  b.vx=(x-b.w/2-b.x)/dt;b.vy=(y-b.h/2-b.y)/dt;
  if(t<1){m.phase='flight';continue;}
  if(m.phase==='flight'){m.phase='arming';continue;}
  if(m.phase==='arming'){m.arm=Math.max(0,m.arm-dt);if(m.arm>0)continue;m.phase='armed';}
  const near=rogueAttackTargets().some(e=>{const c=rogueAttackCenter(e);return Math.hypot(c.x-m.target.x,c.y-m.target.y)<29;});
  if(!b.rogueDetonated&&(near||b.life<=dt)){b.rogueDetonated=true;rogueAttackExplosion(m.target.x,m.target.y,48,b.dmg,null,b.color);b.life=0;}
 }
};
const anchorDrawBase=drawCombatProjectile;drawCombatProjectile=function(b){anchorDrawBase(b);if(!b.anchorMine||b.life<=0)return;const m=b.anchorMine;ctx.save();const cx=b.x+b.w/2,cy=b.y+b.h/2;ctx.globalAlpha=1;ctx.fillStyle='#142c3d';ctx.fillRect(cx-4,cy-4,8,8);ctx.strokeStyle='#ffe3a5';ctx.lineWidth=1;ctx.strokeRect(cx-4,cy-4,8,8);ctx.fillStyle=m.phase==='armed'?'#b6efcd':'#ffe3a5';ctx.fillRect(cx-1.5,cy-1.5,3,3);ctx.beginPath();for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){ctx.moveTo(cx+dx*4,cy+dy*4);ctx.lineTo(cx+dx*7,cy+dy*7);}ctx.stroke();ctx.strokeStyle=m.phase==='armed'?'#b6efcd':'#ffe3a5';ctx.lineWidth=.8;ctx.globalAlpha=m.phase==='armed'?.65:.35;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(m.target.x,m.target.y,29,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);if(m.phase==='flight'){ctx.beginPath();ctx.moveTo(b.x+b.w/2,b.y+b.h/2);ctx.lineTo(m.target.x,m.target.y);ctx.stroke();}else if(m.phase==='arming'){ctx.globalAlpha=.9;ctx.beginPath();ctx.arc(m.target.x,m.target.y,8,-Math.PI/2,-Math.PI/2+(1-m.arm/.18)*Math.PI*2);ctx.stroke();}ctx.restore();};
WEAPONS.find(w=>w.id==='minelayer').desc='瞄准定点投射悬锚雷，落点距枪口45–180；飞行后武装0.18秒才感应29范围，48范围爆炸。落点开火锁定，到期也引爆；飞行与武装不伤害，可越过平台悬停；关卡边缘会收回落点。';
WEAPONS.find(w=>w.id==='burst').desc='三连依次小角度偏下、偏上、归零；逐发跟随当前鼠标方向，每发消耗一发弹匣。';



/* Recovery is an output opportunity, not a promise that every lingering attack is gone. */
function bossRecoveryReadModel(){
 const a=bossArchetype;if(!a||!boss||boss.dead||!boss.active||a.phase!=='recover')return null;
 const pending=(a.pressure04?.queue||[]).filter(q=>!q.done&&!q.cancelled&&pressure04SourceAlive(q));
 const hazards=a.hazards.filter(h=>h.life>0&&(!h.nodeId||a.objects.some(o=>!o.dead&&o.id===h.nodeId)));
 const projectiles=shots.filter(s=>s.life>0&&Math.abs(s.x-player.x)<250);
 const summons=enemies.filter(e=>!e.dead&&e.archetypeSummon&&Math.abs(e.x-player.x)<360);
 const remaining=Math.max(0,(a.action?.duration||0)-(a.action?.time||0));
 const reason=pending.length?'followup':hazards.length?'hazard':projectiles.length?'projectile':summons.length?'summon':'clear';
 return {reason,remaining,pending:pending.length,hazards:hazards.length,projectiles:projectiles.length,summons:summons.length,
  label:reason==='followup'?'本体恢复 · 续击未尽':reason==='hazard'?'本体恢复 · 场上仍有危险':reason==='projectile'?'本体恢复 · 留意余弹':reason==='summon'?'本体恢复 · 留意增援':'反击窗口 '+remaining.toFixed(1)+'s',color:reason==='clear'?'#b8e6ce':'#ffda98'};
}
function drawBossRecoveryHint(){const model=bossRecoveryReadModel();if(model)text(model.label,boss.x+boss.w/2,boss.y-10,6.5,model.color,'center');}
function bossCounterSources(){const a=bossArchetype;if(!a||!boss||boss.dead||!boss.active)return[];const sources=new Map();for(const q of a.pressure04?.queue||[]){if(q.phase!=='warn'||q.done||q.cancelled||!q.sourceId||!pressure04SourceAlive(q))continue;const object=a.objects.find(o=>!o.dead&&o.id===q.sourceId);if(!object||!['crate','node','decoy'].includes(object.kind))continue;
 const remaining=Math.max(0,q.warn-q.time),prior=sources.get(object.id);if(!prior||remaining<prior.remaining)sources.set(object.id,{object,remaining,progress:Math.max(0,Math.min(1,q.time/q.warn))});}return[...sources.values()];}
function drawCounterSourceHints(){ctx.save();for(const {object:o,progress}of bossCounterSources()){ctx.globalAlpha=.95;ctx.strokeStyle='#ffe1a0';ctx.lineWidth=1;ctx.strokeRect(o.x-3,o.y-3,o.w+6,o.h+6);ctx.fillStyle='#102636';ctx.fillRect(o.x-2,o.y-7,o.w+4,2);ctx.fillStyle='#ffe1a0';ctx.fillRect(o.x-2,o.y-7,(o.w+4)*progress,2);text('断此续击',o.x+o.w/2,o.y-11,6,'#ffe1a0','center');}ctx.restore();}
const counterSourceDrawBase=drawBoss;drawBoss=function(){counterSourceDrawBase();readableDrawPass(drawCounterSourceHints,'warning');};



shotEffective=function(w){const criticalHit=rogueRandom()<Math.min(.7,w.crit||0);return {...w,dmg:w.dmg*(criticalHit?1.5:1),criticalHit};};

const controlLabelsBase=renderControlBindings;renderControlBindings=function(){controlLabelsBase();for(const el of document.querySelectorAll('[data-control-label]'))el.textContent=(el.dataset.controlLabel==='movement'?['left','right']:el.dataset.controlLabel==='items'?['item1','item2','item3','item4']:[el.dataset.controlLabel]).map(controlLabel).join(' / ');if(typeof refreshLobbyConsole==='function')refreshLobbyConsole();};renderControlBindings();

/* Session-only receipts: observe existing rewards; never award or persist here. */
let stageReceipt=null,receiptStageOpen=false;
function receiptEsc(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function captureStageReceipt(outcome){
 stageReceipt={floor:levelIndex,outcome,elapsed,kills,earned:score,wallet:totalCoins,saved:storageAvailable&&!saveWriteLocked,boonBefore:(save.stageBoons||{})[levelIndex]||null,boonAfter:null,rewards:[]};
 receiptStageOpen=false;return stageReceipt;
}
function stageReceiptMarkup(r=stageReceipt){
 if(!r)return '';
 const statuses={draft:'通关 · 等待保存强化',cleared:'通关 · 强化已确认',complete:'末关完成 · 强化已确认',dead:'挑战结束',left:'中途返回 · 本关未完成'};
 const boonName=id=>ROGUE_BOONS.find(b=>b.id===id)?.name||'尚未归档';
 const change=r.boonAfter?'<p class="receipt-boon">'+receiptEsc(boonName(r.boonBefore))+' → <b>'+receiptEsc(boonName(r.boonAfter))+'</b></p>':'';
 return '<section class="settlement-receipt" aria-label="最近单关回执"><div class="receipt-heading"><strong>第 '+String(r.floor+1).padStart(2,'0')+' 关 · '+receiptEsc(statuses[r.outcome])+'</strong><small>仅本次会话展示</small></div><div class="receipt-metrics"><span>本关收入<b>+'+r.earned+'</b></span><span>结束时钱包<b>'+r.wallet+'</b></span><span>用时<b>'+formatTime(Math.max(.1,r.elapsed))+'</b></span><span>击败<b>'+r.kills+'</b></span></div>'+change+(r.rewards.length?'<p>本次额外获得：'+r.rewards.map(receiptEsc).join(' · ')+'</p>':'')+'<p class="receipt-save '+(r.saved?'':'receipt-unsaved')+'">'+(r.saved?'结束时金币及已有永久强化已写入本地。':'以上进度仅本次会话保留，尚未成功保存；刷新可能丢失。')+'</p><p class="receipt-current">当前钱包 '+totalCoins+' · 永久强化 '+Object.keys(normalizeStageBoons(save.stageBoons)).length+' / '+LEVELS.length+(saveWriteLocked||!storageAvailable?' · 当前存档写入异常，请到设置检查':'')+'</p></section>';
}
function renderStageReceipt(){
 document.getElementById('lobby-receipt').innerHTML=stageReceiptMarkup()+(stageReceipt?'<button id="receipt-archive">查看永久强化档案 ↗</button>':'');
 document.getElementById('draft-receipt').innerHTML=state==='draft'?stageReceiptMarkup():'';
 if(stageReceipt)document.getElementById('receipt-archive').onclick=()=>openMenu('upgrade');
 if(stageReceipt&&['dead','won','paused'].includes(state)){
  const el=document.getElementById('message');el.innerHTML=el.innerHTML.replace(/<!--receipt19-->[\s\S]*?<!--end-receipt19-->/g,'')+'<!--receipt19-->'+stageReceiptMarkup()+'<!--end-receipt19-->';
 }
}
const receiptBeginBase=begin;begin=function(...args){const result=receiptBeginBase(...args);receiptStageOpen=true;return result;};
const receiptWinBase=winLevel;winLevel=function(){
 if(state!=='playing')return;
 receiptWinBase();captureStageReceipt(state==='draft'?'draft':'cleared');renderStageReceipt();
};
const receiptDamageBase=damage;damage=function(...args){const before=state,result=receiptDamageBase(...args);if(before==='playing'&&state==='dead'&&receiptStageOpen){captureStageReceipt('dead');renderStageReceipt();}return result;};
const receiptHomeBase=toLobby;toLobby=function(...args){
 if(receiptStageOpen&&['playing','paused'].includes(state))captureStageReceipt('left');
 const result=receiptHomeBase(...args);renderStageReceipt();return result;
};
const receiptChooseBase=chooseRogueBoon;chooseRogueBoon=function(index){
 if(!rogueChoicePending||state!=='draft'||!rogueOffers[index])return false;
 const floor=levelIndex,prior=(save.stageBoons||{})[floor]||null,choice=rogueOffers[index].id,
  items={...save.items},weapons=new Set(save.weapons),coins=totalCoins,earned=score;
 const result=receiptChooseBase(index);if(!result){renderStageReceipt();return result;}
 // begin(next) has already reset score; attach only the confirmed event delta.
 if(stageReceipt&&stageReceipt.floor===floor){
  stageReceipt={...stageReceipt,outcome:floor===LEVELS.length-1?'complete':'cleared',earned:earned+(totalCoins-coins),wallet:totalCoins,saved:true,boonBefore:prior,boonAfter:choice,rewards:[]};
  for(const w of WEAPONS)if(!weapons.has(w.id)&&save.weapons.includes(w.id))stageReceipt.rewards.push('武器 '+w.name);
  for(const it of ITEMS){const n=(save.items[it.id]||0)-(items[it.id]||0);if(n>0)stageReceipt.rewards.push(it.name+' ×'+n);}
  if(totalCoins>coins)stageReceipt.rewards.push('金币 +'+(totalCoins-coins));
  if(state==='playing'){notice='强化已保存：'+(ROGUE_BOONS.find(b=>b.id===choice)?.name||choice)+' · 上关收入 +'+stageReceipt.earned;noticeTime=5;}
  renderStageReceipt();
 }
 return result;
};
const receiptLobbyBase=refreshLobby;refreshLobby=function(...args){const result=receiptLobbyBase(...args);renderStageReceipt();return result;};
// Original markup bound this handler before lifecycle wrappers were installed.
document.getElementById('round-home').onclick=()=>toLobby();
const receiptShowBase=show;show=function(...args){const result=receiptShowBase(...args);if(state==='paused')renderStageReceipt();return result;};

/* Sweep the actual per-frame AABB translation; no extra simulation substeps. */
function playerProjectileContactTime(b,target){
 if(!b||!target)return Infinity;
 const x=Number.isFinite(b.previousX)?b.previousX:b.x,y=Number.isFinite(b.previousY)?b.previousY:b.y;
 const dx=b.x-x,dy=b.y-y,epsilon=1e-7;
 let enter=0,leave=1;
 for(const [p,d,lo,hi] of [[x,dx,target.x-b.w+epsilon,target.x+target.w-epsilon],[y,dy,target.y-b.h+epsilon,target.y+target.h-epsilon]]){
  if(Math.abs(d)<1e-12){if(p<lo||p>hi)return Infinity;continue;}
  let a=(lo-p)/d,c=(hi-p)/d;if(a>c)[a,c]=[c,a];enter=Math.max(enter,a);leave=Math.min(leave,c);if(enter>leave)return Infinity;
 }
 return enter>=0&&enter<=1?enter:Infinity;
}
function playerProjectileHits(b,target){return Number.isFinite(playerProjectileContactTime(b,target));}
function playerProjectileTargets(b){
 // Preserve original roster, but resolve contacts in travel order for one-use shots.
 const targets=[...enemies];if(boss?.active&&!boss.dead)targets.push(boss);
 return targets.filter(e=>!e.dead&&!b.hitSet.has(e===boss?'boss':e.id)).map(e=>({e,t:playerProjectileContactTime(b,e)})).filter(r=>Number.isFinite(r.t)).sort((a,c)=>a.t-c.t).map(r=>r.e);
}
function resolvePlayerProjectileHits(b){
 for(const e of playerProjectileTargets(b)){
  if(e.dead||b.life<=0||b.hitSet.has(e===boss?'boss':e.id)||!playerProjectileHits(b,e))continue;
  if(e===boss){
   if(!boss.active)continue;
   b.lastImpactDamage=archetypeIncomingBossDamage(primaryImpactDamage(b),b);boss.hp-=b.lastImpactDamage;boss.flash=.09;rogueOnProjectileHit(b,boss);b.hitSet.add('boss');addCharge(1);burst(b.x,b.y,colors.cream,4);
   if(!b.pierce)b.life=0;if(boss.hp<=0)finishBoss();
  }else{
   b.lastImpactDamage=ecologyIncomingDamage(e,primaryImpactDamage(b),b);e.hp-=b.lastImpactDamage;e.flash=.09;rogueOnProjectileHit(b,e);b.hitSet.add(e.id);burst(b.x,b.y,colors.cream,3);sound(660,.02,'square',.012);
   if(e.hp<=0)dieEnemy(e);if(!b.pierce)b.life=0;
  }
 }
}

/* Facts supplied at collision sites; no nearest-enemy guesses or extra damage. */
let damageHistory=[],damageCue=null,damageCueRemaining=0;
function enemyShotFrom(e,...args){const before=shots.length,result=enemyShot(...args);if(shots.length>before){const b=shots.at(-1);b.enemyOwner=e.id;b.enemyKind=e.kind||e.type;}return result;}
function damageSource(kind,detail={}){
 const allowed=['fall','projectile','contact','boss-contact','laser','enemy-arc','boss-zone'];
 return {kind:allowed.includes(kind)?kind:'unknown',id:detail.id??null,enemyKind:detail.enemyKind||null,attack:detail.attack||null,x:Number.isFinite(detail.x)?detail.x:null,y:Number.isFinite(detail.y)?detail.y:null,vx:Number.isFinite(detail.vx)?detail.vx:null,vy:Number.isFinite(detail.vy)?detail.vy:null};
}
function damageSourceLabel(s){
 const name=s.enemyKind&&ECOLOGY_BY_ID[s.enemyKind]?.name;
 return s.kind==='fall'?'坠落':s.kind==='laser'?'场景激光':s.kind==='boss-contact'?'Boss接触':s.kind==='boss-zone'?'Boss危险区':s.kind==='enemy-arc'?(name||'敌人')+'电弧':s.kind==='contact'?(name||'敌人')+'接触':s.kind==='projectile'?(s.attack==='boss'?'Boss弹丸':name?name+'弹丸':'敌方弹丸'):'受到伤害';
}
function renderDamageSummary(){
 if(!['paused','dead','won'].includes(state))return;
 const el=document.getElementById('message');el.innerHTML=el.innerHTML.replace(/<!--hurt21-->[\s\S]*?<!--end-hurt21-->/g,'');
 if(damageHistory.length){const recent=damageHistory.slice(-3).map(e=>formatTime(Math.max(.1,e.time))+' '+damageSourceLabel(e.source));el.innerHTML+='<!--hurt21--><p class="damage-summary">本关最近受击：'+recent.map(receiptEsc).join(' · ')+'</p><!--end-hurt21-->';}
}
const contextDamageBase=damage;damage=function(context){
 const hp=player?.hp,wasPlaying=state==='playing',source=damageSource(context?.kind,context||{}),x=player?.x,y=player?.y,time=elapsed,inputs=[...keys];
 const result=contextDamageBase(context);
 if(wasPlaying&&player&&Number.isFinite(hp)&&player.hp<hp){
  const event={floor:levelIndex+1,time:+time.toFixed(3),x,y,before:hp,after:player.hp,source,inputs};damageHistory.push(event);if(damageHistory.length>12)damageHistory.shift();
  damageCue=event;damageCueRemaining=1.25;renderDamageSummary();
 }
 return result;
};
const contextBeginBase=begin;begin=function(...args){damageHistory=[];damageCue=null;damageCueRemaining=0;return contextBeginBase(...args);};
const contextShowBase=show;show=function(...args){const result=contextShowBase(...args);renderDamageSummary();return result;};
const contextUpdateBase=update;update=function(dt){const before=elapsed;const result=contextUpdateBase(dt);if(state==='playing')damageCueRemaining=Math.max(0,damageCueRemaining-Math.max(0,elapsed-before));return result;};
const contextDrawBase=drawRogueWorld;drawRogueWorld=function(){
 contextDrawBase();if(!damageCue||damageCueRemaining<=0||!player)return;
 readableDrawPass(()=>{const source=damageCue.source,alpha=Math.min(1,damageCueRemaining/.35);ctx.save();ctx.globalAlpha=alpha;
  let direction=source.x===null?0:Math.sign(source.x-player.x-player.w/2);if(source.kind==='projectile'&&Math.abs(source.vx||0)>1)direction=-Math.sign(source.vx);
  text((direction<0?'◀ ':direction>0?'▶ ':'')+damageSourceLabel(source),player.x+7,Math.max(16,player.y-13),6.5,'#ffd3bf','center');ctx.restore();
 },'damage');
};

/* Restore on authored ground, not at a fixed world height or a temporary boss object. */
function checkpointRecoveryPlan(){
 const grounds=platformList.filter(p=>p.isFloor&&!p.move&&p.w>=player.w&&level.floors.some(([x,y,w])=>p.baseX===x&&p.baseY===y&&p.w===w));
 const position=Number.isFinite(checkpoint)?checkpoint:70;
 return grounds.map(p=>{const inset=Math.min(8,Math.max(0,(p.w-player.w)/2)),x=Math.max(p.x+inset,Math.min(p.x+p.w-player.w-inset,position));return {support:p,x,y:p.y-player.h,distance:Math.abs(x-position)};}).sort((a,b)=>a.distance-b.distance)[0]||null;
}
function restoreCheckpointPosition(){
 const plan=checkpointRecoveryPlan();if(!plan)return false;
 player.x=plan.x;player.y=plan.y;player.vx=0;player.vy=0;player.ground=true;player.stand=plan.support;player.coyote=.1;player.jumpBuffer=0;
 player.inv=1.5;shots=[];cam=Math.max(0,Math.min(level.length-W,player.x-130));return true;
}

/* ---------- 初始化 ---------- */
loadSettings();loadSave();
selectedLevel=Math.max(0,save.unlocked-1);
refreshLobby();
reset(selectedLevel);
requestAnimationFrame(loop);

/* ===== ROGUE2 (generated) ===== */
/* =====================================================================
   ROGUE2 — run-based roguelike layer (Phase 1)
   Appended after the legacy script. It replaces the legacy "permanent
   stage boons" flow with a 3-act / 9-stage expedition, in-run boons,
   scrap/cores and resume-at-stage-boundary saves.
   ===================================================================== */
'use strict';
const EX_MIX = (() => { try { return Object.assign({ sfx: .8, music: .7 }, JSON.parse(localStorage.getItem('untitled_pixel_shooter_mix') || '{}')); } catch (e) { return { sfx: .8, music: .7 }; } })();

/* Phase 3 audio: ten small procedural palettes plus stage-reactive boss music. */
const EX_SFX = {
  fire: [{ f: 760, d: .035, t: 'square', v: .012, e: 240 }],
  hit: [{ f: 430, d: .025, t: 'triangle', v: .009, e: 180 }],
  kill: [{ f: 110, d: .12, t: 'sawtooth', v: .016, e: 45 }, { f: 520, d: .07, t: 'triangle', v: .01, e: 760, delay: .025 }],
  hurt: [{ f: 150, d: .14, t: 'sawtooth', v: .022, e: 50 }, { f: 70, d: .18, t: 'square', v: .009, e: 45, delay: .03 }],
  jump: [{ f: 220, d: .08, t: 'square', v: .01, e: 520 }],
  pickup: [{ f: 900, d: .05, t: 'triangle', v: .014, e: 1350 }, { f: 1350, d: .04, t: 'sine', v: .007, e: 1600, delay: .025 }],
  purchase: [{ f: 620, d: .07, t: 'triangle', v: .017, e: 820 }, { f: 930, d: .08, t: 'triangle', v: .013, e: 1240, delay: .05 }],
  boon: [{ f: 440, d: .1, t: 'triangle', v: .018, e: 660 }, { f: 660, d: .12, t: 'triangle', v: .016, e: 990, delay: .08 }, { f: 990, d: .12, t: 'sine', v: .01, e: 1320, delay: .16 }],
  bossWarn: [{ f: 95, d: .16, t: 'sawtooth', v: .022, e: 140 }, { f: 190, d: .08, t: 'square', v: .01, e: 120, delay: .08 }],
  bossPhase: [{ f: 65, d: .3, t: 'sawtooth', v: .03, e: 38 }, { f: 260, d: .18, t: 'square', v: .015, e: 520, delay: .08 }, { f: 780, d: .22, t: 'triangle', v: .017, e: 1040, delay: .18 }]
};
const EX_SFX_THROTTLE = { fire: 25, hit: 40, pickup: 70 };
const EX_AUDIO = { counts: {}, events: [], lastTimes: {}, themeCache: new Map(), musicTheme: 'factory', musicStage: 0, bossKey: '', bossStage: 0 };
function exSfx(name, variant = 1) {
  const preset = EX_SFX[name];
  if (!preset) return false;
  const now = Date.now(), throttle = EX_SFX_THROTTLE[name] || 0;
  if (throttle && now - (EX_AUDIO.lastTimes[name] || 0) < throttle) return false;
  EX_AUDIO.lastTimes[name] = now;
  EX_AUDIO.counts[name] = (EX_AUDIO.counts[name] || 0) + 1;
  EX_AUDIO.events.push({ name, variant, at: now });
  if (EX_AUDIO.events.length > 40) EX_AUDIO.events.shift();
  const pitch = 1 + Math.max(0, variant - 1) * .06;
  for (const tone of preset) {
    const play = () => sound(tone.f * pitch, tone.d, tone.t, tone.v, tone.e ? tone.e * pitch : 0);
    if (tone.delay) setTimeout(play, Math.round(tone.delay * 1000)); else play();
  }
  return true;
}
function exBossMusicTheme(base, stage = 1, key = 'boss') {
  if (!base || stage <= 1) return base;
  const cacheKey = key + ':' + stage;
  if (EX_AUDIO.themeCache.has(cacheKey)) return EX_AUDIO.themeCache.get(cacheKey);
  const shift = stage === 2 ? 1 : 3;
  const lead = base.lead.map((f, i) => base.lead[(i + shift) % base.lead.length] * (stage === 3 && i % 4 === 3 ? 1.5 : 1));
  const theme = Object.assign({}, base, { step: base.step * (stage === 2 ? .88 : .76), lead });
  EX_AUDIO.themeCache.set(cacheKey, theme);
  return theme;
}

/* Phase 3 audio starter: three boss themes, selected while the boss is active. */
try {
  Object.assign(MUSIC_THEMES, {
    factory_boss: { step: .11, bass: [55, 55, 82, 55, 73, 55, 98, 82], lead: [523, 659, 784, 659, 880, 784, 988, 784] },
    lava_boss: { step: .12, bass: [49, 49, 73, 49, 65, 49, 87, 73], lead: [466, 587, 698, 587, 784, 698, 932, 698] },
    sky_boss: { step: .10, bass: [62, 62, 93, 62, 82, 62, 110, 93], lead: [587, 740, 880, 740, 988, 880, 1175, 880] }
  });
  const exMusicBase = scheduleMusic;
  scheduleMusic = function () {
    if (!audio || !musicTimer) return;
    const bossActive = boss && boss.active && !boss.dead;
    const key = bossActive ? ((level && level.theme) || 'factory') + '_boss' : ((level && level.theme) || 'factory');
    const stage = bossActive ? (boss.hp / Math.max(1, boss.max) < .32 ? 3 : boss.hp / Math.max(1, boss.max) < .68 ? 2 : 1) : 0;
    const base = MUSIC_THEMES[key] || MUSIC_THEMES.factory;
    const theme = exBossMusicTheme(base, stage, key);
    EX_AUDIO.musicTheme = key; EX_AUDIO.musicStage = stage;
    while (musicNext < audio.currentTime + .25) { playStep(theme, musicStep, musicNext); musicStep = (musicStep + 1) % 16; musicNext += theme.step; }
  };
} catch (e) {}

/* Minimal global error boundary: leave a diagnostic breadcrumb for the next start. */
try {
  window.addEventListener('error', e => { try { localStorage.setItem('untitled_pixel_shooter_last_error', JSON.stringify({ t: Date.now(), msg: String(e.message || ''), stack: String((e.error && e.error.stack) || '').slice(0, 2000), state: (typeof state !== 'undefined' ? state : null) })); } catch (err) {} });
  window.addEventListener('unhandledrejection', e => { try { localStorage.setItem('untitled_pixel_shooter_last_error', JSON.stringify({ t: Date.now(), msg: 'rejection: ' + String(e.reason) })); } catch (err) {} });
} catch (e) {}

/* ---------------- data ---------------- */
const EX_ACTS = [[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]];
const EX_STARTER_WEAPONS = ['rifle', 'shotgun', 'rail', 'burst', 'pistol', 'revolver', 'micro', 'knife', 'baton', 'saber'];
const EX_DIFFS = {
  explore: { id: 'explore', name: '探索', hp: .8, fire: .85, armor: 2, scrap: .9, cores: .8, warn: 1.2 },
  standard: { id: 'standard', name: '标准', hp: 1, fire: 1, armor: 0, scrap: 1, cores: 1, warn: 1 },
  challenge: { id: 'challenge', name: '挑战', hp: 1.2, fire: 1.15, armor: 0, scrap: 1.2, cores: 1.5, warn: .9 }
};
const EX_BOONS = [
  { id: 'power', name: '增幅弹芯', rarity: 'common', tags: ['火力'], max: 3, mods: { power: .12 }, desc: '伤害 +12% / 层' },
  { id: 'haste', name: '超频击发', rarity: 'common', tags: ['火力'], max: 3, mods: { haste: .07 }, desc: '攻击间隔 -7% / 层' },
  { id: 'armor', name: '复合护板', rarity: 'common', tags: ['生存'], max: 3, mods: { hp: 1 }, desc: '最大装甲 +1 / 层' },
  { id: 'speed', name: '轻量驱动', rarity: 'common', tags: ['机动'], max: 2, mods: { speed: .08 }, desc: '移动速度 +8% / 层' },
  { id: 'crit', name: '弱点分析', rarity: 'rare', tags: ['火力'], max: 3, mods: { crit: .07 }, desc: '暴击率 +7% / 层' },
  { id: 'energy', name: '能量回收', rarity: 'common', tags: ['资源'], max: 3, mods: { energy: 4 }, desc: '击杀额外 +4 能量 / 层' },
  { id: 'parry', name: '弹幕电池', rarity: 'rare', tags: ['资源', '近战'], max: 2, mods: { parry: 2 }, desc: '消弹额外 +2 能量 / 层' },
  { id: 'repair', name: '整备补给', rarity: 'common', tags: ['生存'], max: 2, mods: { regenArmor: .06 }, desc: '每秒恢复 0.06 装甲 / 层' },
  { id: 'treasure', name: '赏金协议', rarity: 'common', tags: ['资源'], max: 3, mods: { gold: .18 }, desc: '废料收益 +18% / 层' },
  { id: 'edge', name: '延展刀锋', rarity: 'common', tags: ['近战'], max: 2, mods: { reach: 6, power: .05 }, desc: '近战范围 +6、伤害 +5% / 层' },
  { id: 'charge', name: '应急电容', rarity: 'rare', tags: ['资源'], max: 2, mods: { regenEnergy: 2 }, desc: '每秒恢复 2 能量 / 层' },
  { id: 'lastshot', name: '最后通牒', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '弹匣最后一发伤害 +150%', hook: 'lastShot' },
  { id: 'critchain', name: '暴击连锁', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '暴击击杀引发小范围爆炸', hook: 'critChain' },
  { id: 'multishot', name: '多重射击', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '每次射击额外 +1 发弹丸，散布略增', hook: 'multishot' },
  { id: 'thorns', name: '反震护盾', rarity: 'rare', tags: ['生存'], max: 1, mods: {}, desc: '护盾/无敌期间受击释放冲击波', hook: 'thorns' },
  { id: 'lowhp', name: '背水一战', rarity: 'epic', tags: ['生存', '火力'], max: 1, mods: {}, desc: '装甲 ≤2 时伤害 +45%', hook: 'lowhp' },
  { id: 'execute', name: '处决协议', rarity: 'epic', tags: ['近战'], max: 1, mods: {}, desc: '近战击杀重置近战冷却', hook: 'execute' },
  { id: 'companion', name: '僚机无人机', rarity: 'epic', tags: ['召唤'], max: 1, mods: {}, desc: '每关开始部署一架自动炮台', hook: 'companion' },
  { id: 'lifesteal', name: '汲能弹头', rarity: 'rare', tags: ['生存', '火力'], max: 2, mods: {}, desc: '每击杀回复 1 装甲（每 8 秒最多一次）', hook: 'lifesteal' },
  { id: 'glass', name: '玻璃大炮', rarity: 'legendary', tags: ['火力'], max: 1, mods: { power: .35, hp: -2 }, desc: '伤害 +35%，最大装甲 -2' },
  { id: 'overclock', name: '超载核心', rarity: 'rare', tags: ['机动', '火力'], max: 2, mods: {}, desc: '技能持续 +25% / 层', hook: 'overclock' },
  { id: 'pierce', name: '穿甲弹芯', rarity: 'rare', tags: ['火力'], max: 1, mods: {}, desc: '所有枪弹额外穿透 1 个目标', hook: 'pierce' },
  { id: 'explosive', name: '爆裂弹头', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '命中触发 40 范围小爆炸（40% 伤害）', hook: 'explosive' },
  { id: 'burn', name: '燃烧弹头', rarity: 'rare', tags: ['火力'], max: 1, mods: {}, desc: '命中施加 3 秒灼烧（1/秒）', hook: 'burn' },
  { id: 'frost', name: '霜冻弹头', rarity: 'rare', tags: ['火力', '生存'], max: 1, mods: {}, desc: '命中减速目标 1.2 秒', hook: 'frost' },
  { id: 'poison', name: '毒液弹头', rarity: 'rare', tags: ['火力'], max: 1, mods: {}, desc: '命中施加 4 秒中毒（0.8/秒）', hook: 'poison' },
  { id: 'shieldstart', name: '预载护盾', rarity: 'rare', tags: ['生存'], max: 1, mods: {}, desc: '每关开始获得 3 秒护盾', hook: 'shieldstart' },
  { id: 'revive', name: '涅槃协议', rarity: 'legendary', tags: ['生存'], max: 1, mods: {}, desc: '本局一次濒死复苏（恢复 3 甲）', hook: 'revive' },
  { id: 'armorconvert', name: '装甲转化', rarity: 'epic', tags: ['生存', '火力'], max: 1, mods: { power: .3, hp: -2 }, desc: '伤害 +30%，最大装甲 -2' },
  { id: 'sniper', name: '远距校准', rarity: 'rare', tags: ['火力'], max: 2, mods: { power: .09 }, desc: '伤害 +9% / 层' },
  { id: 'frenzy', name: '狂热', rarity: 'rare', tags: ['火力', '机动'], max: 2, mods: { haste: .05 }, desc: '攻击间隔 -5% / 层' },
  { id: 'lucky', name: '幸运协议', rarity: 'rare', tags: ['资源'], max: 1, mods: {}, desc: '奖励词条稀有度权重提高', hook: 'lucky' },
  { id: 'discount', name: '黑市折扣', rarity: 'rare', tags: ['资源'], max: 1, mods: {}, desc: '局内商店价格 -20%', hook: 'discount' },
  { id: 'reroll', name: '重掷核心', rarity: 'rare', tags: ['资源'], max: 1, mods: {}, desc: '本局获得 1 次奖励重掷', hook: 'reroll' },
  { id: 'jump', name: '气动跳跃', rarity: 'common', tags: ['机动'], max: 2, mods: { speed: .05 }, desc: '移动速度 +5% / 层' },
  { id: 'graze', name: '擦弹充能', rarity: 'rare', tags: ['资源'], max: 2, mods: { energy: 2 }, desc: '击杀额外 +2 能量 / 层' },
  { id: 'guard', name: '格挡装甲', rarity: 'rare', tags: ['生存', '近战'], max: 2, mods: { hp: 1, parry: 1 }, desc: '最大装甲 +1、消弹能量 +1 / 层' },
  { id: 'precision', name: '精密射击', rarity: 'rare', tags: ['火力'], max: 2, mods: { crit: .06 }, desc: '暴击率 +6% / 层' },
  { id: 'scavenger', name: '拾荒者', rarity: 'common', tags: ['资源'], max: 2, mods: { gold: .1 }, desc: '废料收益 +10% / 层' },
  { id: 'melee_focus', name: '近战专精', rarity: 'rare', tags: ['近战'], max: 2, mods: { reach: 4, power: .05 }, desc: '近战范围 +4、伤害 +5% / 层' }
];
const EX_RARITY = { common: 1, rare: .55, epic: .28, legendary: .1 };
const EX_MODS = [
  { id: 'elite', name: '精英巡逻', desc: '+2 精英敌人 · 废料 +20%' },
  { id: 'supply', name: '补给站', desc: '立即 +25 废料 · 本关多一次补给' },
  { id: 'hazard', name: '危险区', desc: '+1 道场景激光 · 核心 +1' },
  { id: 'rush', name: '急速区', desc: '敌人移速 +10% · 废料 +15%' }
];
const EX_ORIGINAL_EXIT = new Map();

/* ---------------- save v4 ---------------- */
function exMigrateV4(raw) {
  const out = raw && typeof raw === 'object' ? raw : {};
  const wasV3 = out.version === 3;
  let bonusCores = 0, bonusCoins = 0;
  if (wasV3) {
    const boons = out.stageBoons && typeof out.stageBoons === 'object' ? Object.keys(out.stageBoons).length : 0;
    bonusCores += Math.min(200, boons * 10);
    const mods = out.weaponMods && typeof out.weaponMods === 'object' ? out.weaponMods : {};
    for (const m of Object.values(mods)) for (const n of Object.values(m || {})) bonusCoins += Math.max(0, Math.floor((Number(n) || 0) * 50));
    out.stageBoons = {};
    out.weaponMods = {};
    out.upgrades = { armor: 0, power: 0, rate: 0, magnet: 0, bonus: 0 };
  }
  out.version = 4;
  out.cores = Math.max(0, Math.floor(Number(out.cores) || 0)) + bonusCores;
  out.coins = Math.max(0, Math.floor(Number(out.coins) || 0)) + bonusCoins;
  out.unlocks = out.unlocks && typeof out.unlocks === 'object' ? out.unlocks : {};
  out.unlocks.weapons = Array.from(new Set([...EX_STARTER_WEAPONS, ...(Array.isArray(out.unlocks.weapons) ? out.unlocks.weapons : []), ...(Array.isArray(out.weapons) ? out.weapons : [])]));
  out.unlocks.armors = Array.isArray(out.unlocks.armors) ? out.unlocks.armors : (Array.isArray(out.characters) ? out.characters.slice() : ['assault']);
  out.unlocks.boons = Array.isArray(out.unlocks.boons) ? out.unlocks.boons : [];
  out.research = out.research && typeof out.research === 'object' ? out.research : { armor: 0, reroll: 0, scrap: 0 };
  out.research.armor = Math.max(0, Math.min(2, Math.floor(Number(out.research.armor) || 0)));
  out.research.reroll = Math.max(0, Math.min(1, Math.floor(Number(out.research.reroll) || 0)));
  out.research.scrap = Math.max(0, Math.min(2, Math.floor(Number(out.research.scrap) || 0)));
  out.activeRun = out.activeRun && typeof out.activeRun === 'object' ? out.activeRun : null;
  out.codex = out.codex && typeof out.codex === 'object' ? out.codex : { enemies: {}, bosses: {} };
  out.codex.enemies = out.codex.enemies && typeof out.codex.enemies === 'object' ? out.codex.enemies : {};
  out.codex.bosses = out.codex.bosses && typeof out.codex.bosses === 'object' ? out.codex.bosses : {};
  out.runHistory = Array.isArray(out.runHistory) ? out.runHistory.slice(0, 20) : [];
  out.lastRun = out.lastRun && typeof out.lastRun === 'object' ? out.lastRun : null;
  if (!out.loadout || typeof out.loadout !== 'object') out.loadout = { armorId: out.character || 'assault', primary: out.weapon || 'rifle', secondary: out.secondary || 'pistol', melee: out.melee || 'knife' };
  out.weapons = Array.isArray(out.weapons) ? out.weapons : out.unlocks.weapons.slice();
  out.characters = Array.isArray(out.characters) ? out.characters : out.unlocks.armors.slice();
  return out;
}
const exValidBase = validSave;
validSave = function (d) {
  if (!d || (d.version !== 3 && d.version !== 4) || !Number.isSafeInteger(d.coins) || d.coins < 0) return false;
  return !!(d.upgrades && d.stats && Array.isArray(d.weapons) && Array.isArray(d.characters) && d.items);
};
const exNormalizeBase = normalizeSave;
normalizeSave = function (data) {
  const out = exNormalizeBase(data);
  return exMigrateV4(out);
};
const EX_WAS_V3 = save.version === 3;
save = exMigrateV4(save);
totalCoins = save.coins;
try { persist(); walletNote(); } catch (e) {}
/* one-time migration notice */
const EX_MIGRATED = EX_WAS_V3 && !localStorage.getItem('untitled_pixel_shooter_v4_notice');
if (EX_MIGRATED) { try { localStorage.setItem('untitled_pixel_shooter_v4_notice', '1'); } catch (e) {} }

/* ---------------- run state ---------------- */
let EX_RUN = null, EX_OFFERS = [], EX_UI_READY = false, EX_ENDED = false;
const EX_ORIGINAL_EXIT_BY_LEVEL = new Map();
for (let i = 0; i < LEVELS.length; i++) EX_ORIGINAL_EXIT_BY_LEVEL.set(i, LEVELS[i].exitX);
const EX_LEVEL_ORIG = new Map();
for (let i = 0; i < LEVELS.length; i++) EX_LEVEL_ORIG.set(i, JSON.parse(JSON.stringify(LEVELS[i])));
function exRestoreLevels() {
  for (const [i, lv] of EX_LEVEL_ORIG) LEVELS[i] = lv;
  if (!EX_RUN || EX_RUN.status !== 'active') level = LEVELS[levelIndex] || LEVELS[0];
}
const EX_MOTIFS = [
  { id: 'terraces', name: '阶梯平台', pattern: [[.08, 184, 82], [.27, 158, 76], [.46, 132, 72], [.65, 158, 76], [.84, 184, 82]] },
  { id: 'islands', name: '浮岛链', pattern: [[.06, 168, 64], [.25, 124, 70], [.46, 178, 64], [.67, 136, 78], [.86, 104, 62]] },
  { id: 'bridge', name: '高架桥', pattern: [[.06, 156, 150], [.36, 156, 118], [.64, 132, 132], [.86, 184, 72]] },
  { id: 'towers', name: '双塔', pattern: [[.08, 188, 96], [.12, 144, 72], [.16, 106, 54], [.64, 188, 96], [.68, 144, 72], [.72, 106, 54]] },
  { id: 'sawtooth', name: '锯齿走廊', pattern: [[.06, 190, 68], [.22, 148, 68], [.38, 190, 68], [.54, 148, 68], [.70, 190, 68], [.86, 148, 68]] },
  { id: 'lowroad', name: '下层巷道', pattern: [[.08, 204, 110], [.30, 204, 92], [.50, 164, 88], [.72, 204, 110], [.88, 164, 64]] }
];
const EX_SET_PIECES = {
  cache: { name: '上层补给仓' },
  laser: { name: '错峰激光门' },
  vents: { name: '双联火焰井' },
  acid: { name: '酸液低地' }
};
function exShuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function exVariantFor(stage) {
  const base = EX_LEVEL_ORIG.get(stage.levelId) || LEVELS[stage.levelId];
  const v = JSON.parse(JSON.stringify(base));
  const rng = exRng((EX_RUN ? EX_RUN.seed : 1) ^ (stage.levelId * 2654435761) ^ (stage.tier * 7919));
  const jittered = v.plats.map(([x, y, w]) => [Math.max(10, x + Math.round((rng() - .5) * 16)), Math.max(90, Math.min(224, y + Math.round((rng() - .5) * 8))), w]);
  const roomCount = stage.kind === 'boss' ? 2 : 3;
  const arena = Math.max(1100, Number(v.bossStart) || Math.round(v.length * .8));
  const start = Math.max(360, Math.min(620, Math.round(arena * .16)));
  const end = Math.max(start + 720, arena - 150);
  const span = end - start, roomWidth = span / roomCount;
  const motifs = exShuffle(EX_MOTIFS, rng), generated = [], descriptor = [];
  for (let room = 0; room < roomCount; room++) {
    const motif = motifs[room % motifs.length], x0 = start + room * roomWidth;
    descriptor.push({ id: motif.id, name: motif.name, room: room + 1, x: Math.round(x0), w: Math.round(roomWidth) });
    for (const [at, y, nominalWidth] of motif.pattern) {
      const w = Math.round(Math.min(nominalWidth, Math.max(52, roomWidth * .34)));
      const x = Math.round(x0 + 24 + at * Math.max(1, roomWidth - w - 48));
      generated.push([x, Math.max(94, Math.min(208, y + Math.round((rng() - .5) * 6))), w]);
    }
  }
  /* Replace the middle platform vocabulary instead of merely adding more of it. */
  v.plats = jittered.filter(p => p[0] + p[2] / 2 < start || p[0] + p[2] / 2 > end).concat(generated);
  v.exMotifs = descriptor;
  const roll = rng();
  const setKind = stage.tier >= 3 && roll < .24 ? 'acid' : stage.tier >= 2 && roll < .48 ? 'vents' : roll <.76 ? 'laser' : 'cache';
  const setX = Math.round(start + span * (.42 + rng() * .22));
  v.exSetPiece = { kind: setKind, name: EX_SET_PIECES[setKind].name, x: setX };
  v.exVariant = true;
  return v;
}
function exApplyStageSetPiece(stage) {
  const piece = level && level.exSetPiece;
  if (!piece || !EX_RUN) return null;
  const applied = { kind: piece.kind, name: piece.name, x: piece.x, pickups: 0, hazards: 0 };
  const near = platformList.filter(p => !p.isFloor && Math.abs((p.x + p.w / 2) - piece.x) < 260).sort((a, b) => Math.abs((a.x + a.w / 2) - piece.x) - Math.abs((b.x + b.w / 2) - piece.x));
  const anchor = near[0];
  const cacheY = anchor ? anchor.y - 16 : 154;
  const cacheX = anchor ? anchor.x + anchor.w / 2 - 28 : piece.x - 56;
  /* Every set piece has an optional reward; hazards never guard a mandatory jump. */
  for (let i = 0; i < 5; i++) { pickups.push({ x: cacheX + i * 14, y: cacheY - (i % 2) * 8, w: 8, h: 10, type: 'coin', taken: false }); applied.pickups++; }
  if (piece.kind === 'cache' && stage.tier >= 2) { pickups.push({ x: cacheX + 28, y: cacheY - 24, w: 10, h: 10, type: 'heart', taken: false }); applied.pickups++; }
  const add = h => { hazards.push(h); applied.hazards++; };
  if (piece.kind === 'laser') add({ kind: 'laser', x: piece.x, phase: (EX_RUN.seed % 10) / 10, period: Math.max(1.35, 2 - stage.tier * .12), on: false, warn: false });
  else if (piece.kind === 'vents') for (let i = 0; i < 2; i++) add({ kind: 'flame', x: piece.x + i * 150, phase: i * .65, period: 1.9, on: false, warn: false });
  else if (piece.kind === 'acid') add({ kind: 'acid', x: piece.x, phase: 0, period: 99, on: true, warn: false });
  EX_RUN.currentSetPiece = applied;
  return applied;
}
function exApplyStageVariant(stage) {
  LEVELS[stage.levelId] = exVariantFor(stage);
}


function exHash(str) {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function exRng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function exDifficulty(id) { return EX_DIFFS[id] || EX_DIFFS.standard; }
function exActive() { return !!(EX_RUN && EX_RUN.active && EX_RUN.status === 'active'); }
function exStage() { return EX_RUN && EX_RUN.plan ? EX_RUN.plan[EX_RUN.stageIndex] : null; }
function exActNo() { return EX_RUN ? Math.min(3, Math.floor(EX_RUN.stageIndex / 3) + 1) : 0; }
function exStageNoInAct() { return EX_RUN ? (EX_RUN.stageIndex % 3) + 1 : 0; }

function exGenPlan(seed) {
  const rng = exRng(seed);
  const plan = [], alts = [];
  EX_ACTS.forEach((block, act) => {
    const order = block.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const levels = order.slice(0, 3);
    const bossPool = block.slice();
    for (let i = bossPool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [bossPool[i], bossPool[j]] = [bossPool[j], bossPool[i]]; }
    const bossId = BOSS_ARCHETYPES[bossPool[0]].id;
    alts.push(block.find(id => !levels.includes(id)) ?? null);
    levels.forEach((levelId, idx) => {
      plan.push({
        levelId,
        kind: idx === 2 ? 'boss' : 'normal',
        tier: act + 1,
        bossId: idx === 2 ? bossId : null,
        bossHp: [80, 160, 260][act]
      });
    });
  });
  return { plan, alts };
}
function exMaxHpBase() { return 5 + ((save.research && save.research.armor) || 0) + (charDef().bonusHp || 0) + ((EX_RUN && EX_RUN.diff && EX_RUN.diff.armor) || 0); }
function exMaxHp() { return Math.max(1, exMaxHpBase() + ((EX_RUN && EX_RUN.mods && EX_RUN.mods.hp) || 0)); }
function exBossHp(stage) { return Math.max(1, Math.round(stage.bossHp * (EX_RUN ? EX_RUN.diff.hp : 1))); }
function exNewRun(seedText, diffId, armorId, primaryId) {
  const parsed = exParseSeed(seedText);
  const seed = parsed.seed ? (Number(parsed.seed) >>> 0) || exHash(parsed.seed) : ((Date.now() ^ Math.floor(Math.random() * 2147483647)) >>> 0);
  const diff = exDifficulty(parsed.diff || diffId);
  const id = 'run-' + seed.toString(36) + '-' + Date.now().toString(36);
  const run = {
    id, seed, difficulty: diff.id, armorId, primary: primaryId || 'rifle', secondary: 'pistol', melee: 'knife',
    boons: [], mods: { hp: 0 }, weaponMods: {}, scrap: 0, coresEarned: 0, rerolls: (save.research && save.research.reroll) || 0,
    stageIndex: 0, act: 0, hp: 0, maxHp: 0, stageStartHp: 0, rngState: seed,
    plan: [], status: 'active', startedAt: Date.now(), diff
  };
  EX_RUN = run;
  const gen = exGenPlan(seed);
  run.plan = gen.plan;
  run.alts = gen.alts;
  run.maxHp = exMaxHp();
  run.hp = run.maxHp;
  run.stageStartHp = run.hp;
  save.character = armorId;
  save.weapon = primaryId;
  save.loadout = { armorId, primary: primaryId, secondary: 'pistol', melee: 'knife' };
  save.secondary = 'pistol';
  save.melee = 'knife';
  exSyncLegacy();
  exSaveRun();
  return run;
}
function exSyncLegacy() {
  if (!EX_RUN) { if (typeof rogueRun !== 'undefined') rogueRun.active = false; return; }
  if (typeof rogueRun === 'undefined') return;
  rogueRun.active = true;
  rogueRun.seed = EX_RUN.seed;
  rogueRun.rngState = EX_RUN.rngState;
  rogueRun.floor = EX_RUN.stageIndex;
  rogueRun.boons = EX_RUN.boons.slice();
  rogueRun.mods = exBoonStats();
  EX_RUN.mods = rogueRun.mods;
}
function exBoonStats() {
  const mods = { power: 0, haste: 0, hp: 0, speed: 0, crit: 0, energy: 0, parry: 0, gold: 0, reach: 0, regenEnergy: 0, regenArmor: 0 };
  if (!EX_RUN) return mods;
  for (const id of EX_RUN.boons) {
    const b = EX_BOONS.find(x => x.id === id);
    if (!b || !b.mods) continue;
    for (const [k, v] of Object.entries(b.mods)) mods[k] = (mods[k] || 0) + v;
  }
  return mods;
}
function exSaveRun() {
  if (!EX_RUN || EX_RUN.status !== 'active') { save.activeRun = null; persist(); return; }
  save.activeRun = JSON.parse(JSON.stringify({
    id: EX_RUN.id, seed: EX_RUN.seed, difficulty: EX_RUN.difficulty, armorId: EX_RUN.armorId,
    primary: EX_RUN.primary, secondary: EX_RUN.secondary, melee: EX_RUN.melee,
    boons: EX_RUN.boons, weaponMods: EX_RUN.weaponMods, scrap: EX_RUN.scrap, coresEarned: EX_RUN.coresEarned,
    rerolls: EX_RUN.rerolls, stageIndex: EX_RUN.stageIndex, act: EX_RUN.act, hp: EX_RUN.stageStartHp || EX_RUN.hp,
    maxHp: EX_RUN.maxHp, stageStartHp: EX_RUN.stageStartHp, rngState: EX_RUN.rngState,
    plan: EX_RUN.plan, alts: EX_RUN.alts || [], status: EX_RUN.status, startedAt: EX_RUN.startedAt, diff: EX_RUN.diff
  }));
  persist();
}
function exLoadRun() {
  const r = save.activeRun;
  if (!r || !Array.isArray(r.plan) || r.plan.length !== 9 || r.status !== 'active') return null;
  r.diff = exDifficulty(r.difficulty);
  r.alts = Array.isArray(r.alts) ? r.alts : [null, null, null];
  EX_RUN = r;
  save.character = r.armorId || save.character;
  save.weapon = r.primary || save.weapon;
  exSyncLegacy();
  return r;
}
function exClearRun() { save.activeRun = null; EX_RUN = null; exSyncLegacy(); persist(); }

/* ---------------- stage flow ---------------- */
function exEnterStage() {
  const stage = exStage();
  if (!stage) return exFinishRun(false);
  EX_ENDED = false;
  EX_RUN.active = true;
  EX_RUN.status = 'active';
  EX_RUN.act = Math.floor(EX_RUN.stageIndex / 3);
  EX_RUN.hp = Math.max(1, Math.min(exMaxHp(), EX_RUN.hp || EX_RUN.maxHp));
  EX_RUN.stageStartHp = EX_RUN.hp;
  save.character = EX_RUN.armorId;
  save.weapon = EX_RUN.primary;
  save.secondary = EX_RUN.secondary;
  save.melee = EX_RUN.melee;
  exSyncLegacy();
  exApplyStageVariant(stage);
  begin(stage.levelId);
  /* begin() ran reset(); now apply run state */
  EX_RUN.maxHp = exMaxHp();
  player.maxHp = EX_RUN.maxHp;
  player.hp = Math.max(1, Math.min(EX_RUN.maxHp, EX_RUN.hp));
  player.inv = Math.max(player.inv, 1.2);
  if (EX_RUN.boons.includes('shieldstart')) player.shield = Math.max(player.shield, 3);
  if (stage.kind === 'normal') {
    boss.dead = true; boss.hp = 0; boss.active = false; bossDefeated = true;
    level.exitX = Math.max(260, level.bossStart - 60);
    level.bossName = '区域守卫';
  } else {
    boss.dead = false; boss.active = false; boss.max = boss.hp = exBossHp(stage); bossDefeated = false;
    level.exitX = EX_ORIGINAL_EXIT_BY_LEVEL.get(stage.levelId) || level.exitX;
    const arch = BOSS_ARCHETYPES.find(b => b.id === stage.bossId) || BOSS_ARCHETYPES[stage.levelId] || BOSS_ARCHETYPES[0];
    if (typeof bossArchetype !== 'undefined' && bossArchetype && arch) {
      bossArchetype.profile = arch; bossArchetype.id = arch.id; boss.archetype = arch.id; boss.type = arch.id;
      level.bossName = arch.name; level.bossArchetype = arch.id;
    }
  }
  if (stage.tier >= 2 && !movers.some(p => p.move && p.move.axis === 'x')) {
    const mx = Math.max(700, Math.min(level.length - 260, level.bossStart - 520));
    const mm = { x: mx, y: 168, w: 92, h: 12, axis: 'x', range: 34, speed: .7 };
    const mp = platform(mx, mm.y, mm.w, 12, { move: mm });
    mp.phase = EX_RUN.stageIndex * .9; mp.prevX = mp.x; mp.prevY = mp.y; movers.push(mp);
  }
  if (stage.tier >= 2 && !hazards.some(h => h.kind === 'flame')) {
    hazards.push({ kind: 'flame', x: Math.max(420, Math.min(level.length - 120, level.bossStart - 360)), phase: .2, period: 1.8, on: false, warn: false });
  }
  if (stage.tier >= 3 && !hazards.some(h => h.kind === 'acid')) {
    hazards.push({ kind: 'acid', x: Math.max(520, Math.min(level.length - 120, level.bossStart - 260)), phase: 0, period: 99, on: true, warn: false });
  }
  /* Motif rooms are built into the level; this adds their optional set piece. */
  EX_AUDIO.bossKey = ''; EX_AUDIO.bossStage = 0;
  exApplyStageSetPiece(stage);
  for (const e of enemies) { e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * EX_RUN.diff.hp)); e.directorFire = (e.directorFire || 1) * EX_RUN.diff.fire; }
  const mod = EX_RUN.routeMod ? EX_MODS.find(m => m.id === EX_RUN.routeMod) : null;
  EX_RUN.routeMod = null;
  if (mod) {
    if (mod.id === 'elite') {
      for (let i = 0; i < 2; i++) spawnEnemy('elite', Math.min(level.length - 40, player.x + 260 + i * 70), player.y, 60);
      EX_RUN.scrap += Math.round(10);
    } else if (mod.id === 'supply') {
      EX_RUN.scrap += 25;
    } else if (mod.id === 'hazard') {
      hazards.push({ x: Math.min(level.length - 80, player.x + 420), phase: .2, period: 1.7, on: false, warn: false });
      save.cores += 1;
    } else if (mod.id === 'rush') {
      if (typeof rogueDirector !== 'undefined' && rogueDirector) rogueDirector.config.speedMultiplier = (rogueDirector.config.speedMultiplier || 1) * 1.1;
      EX_RUN.scrap += 10;
    }
  }
  if (EX_RUN.boons.includes('companion')) rogueDeploys.push({ kind: 'turret', x: player.x, y: player.y + 12, life: 999, cool: 0 });
  if (typeof rogueDirector !== 'undefined' && rogueDirector) {
    rogueDirector.config = Object.assign({}, rogueDirector.config, {
      hpMultiplier: (rogueDirector.config.hpMultiplier || 1) * EX_RUN.diff.hp,
      fireMultiplier: (rogueDirector.config.fireMultiplier || 1) * EX_RUN.diff.fire
    });
  }
  exSaveRun();
  exHudTick();
  exRenderHub();
  sound(stage.kind === 'boss' ? 120 : 440, stage.kind === 'boss' ? .4 : .1, stage.kind === 'boss' ? 'sawtooth' : 'triangle', .05, stage.kind === 'boss' ? 60 : 660);
  if (stage.kind === 'boss') exSfx('bossWarn', stage.tier);
  notice = '第 ' + exActNo() + ' 幕 · ' + exStageNoInAct() + '/3 · ' + level.name + (stage.kind === 'boss' ? ' · Boss' : '') + (level.exSetPiece ? ' · ' + level.exSetPiece.name : '');
  noticeTime = 3;
}
function exCompleteStage() {
  if (!exActive() || state !== 'playing') return;
  const stage = exStage();
  EX_RUN.hp = Math.max(1, player.hp);
  EX_RUN.scrap += stage.kind === 'boss' ? 30 : 20;
  EX_RUN.coresEarned += Math.round((stage.kind === 'boss' ? 8 : 3) * EX_RUN.diff.cores);
  save.cores = (save.cores || 0) + Math.round((stage.kind === 'boss' ? 8 : 3) * EX_RUN.diff.cores);
  totalCoins = save.coins;
  save.stats.clears = (save.stats.clears || 0) + 1;
  save.stats.rogueStages = (save.stats.rogueStages || 0) + 1;
  if (damageTaken === 0) unlockAch('rogue_no_hit');
  if (stage.kind === 'boss') {
    save.stats.bossKills = (save.stats.bossKills || 0) + 1;
    if (save.stats.bossKills >= 3) unlockAch('rogue_boss3');
    if (EX_RUN.stageIndex === 2) unlockAch('rogue_act1');
    if (EX_RUN.stageIndex === 5) unlockAch('rogue_act2');
    if (EX_RUN.stageIndex === 8) unlockAch('rogue_act3');
  }
  if (EX_RUN.boons.length >= 10) unlockAch('rogue_boons10');
  if (EX_RUN.scrap >= 300) unlockAch('rogue_scrap300');
  state = 'won'; keys.clear(); stopMusic();
  EX_RUN.stageIndex++;
  if (EX_RUN.stageIndex >= 9) { exFinishRun(true); return; }
  exSaveRun();
  exOfferRewards(stage.kind === 'boss');
}
function exOfferRewards(boss) {
  state = 'reward';
  overlay.classList.add('hidden');
  keys.clear(); pressed.clear();
  const pool = EX_BOONS.filter(b => !b.hook || true);
  const offers = [];
  const luck = EX_RUN.boons.includes('lucky') ? 1.6 : 1;
  const weights = pool.map(b => (EX_RARITY[b.rarity] || 1) * (b.rarity === 'common' ? 1 : luck));
  const used = new Set();
  for (let n = 0; n < 3 && offers.length < 3; n++) {
    let total = 0;
    pool.forEach((b, i) => { if (!used.has(b.id) && EX_RUN.boons.filter(x => x === b.id).length < b.max) total += weights[i]; });
    if (total <= 0) break;
    let r = (EX_RUN.rngState = (EX_RUN.rngState * 1664525 + 1013904223) >>> 0) / 4294967296 * total;
    for (let i = 0; i < pool.length; i++) {
      if (used.has(pool[i].id) || EX_RUN.boons.filter(x => x === pool[i].id).length >= pool[i].max) continue;
      r -= weights[i];
      if (r <= 0) { offers.push(pool[i]); used.add(pool[i].id); break; }
    }
  }
  EX_OFFERS = offers;
  EX_RUN.pendingBossReward = !!boss;
  exShow(`<div class="ex-kicker">${boss ? 'Boss 奖励' : '关卡奖励'} · 第 ${exActNo()} 幕 ${exStageNoInAct()} / 3</div>
    <h2>选择一项强化</h2><p class="ex-sub">本局有效，死亡或放弃后消失。当前废料 ${EX_RUN.scrap} · 核心 ${EX_RUN.coresEarned}</p>
    <div class="ex-cards">${offers.map(b => `<button class="ex-card-btn" data-ex-boon="${b.id}">
      <span class="ex-rarity ${b.rarity}">${({common:'普通',rare:'稀有',epic:'史诗',legendary:'传说'})[b.rarity]}</span>
      <strong>${b.name}</strong><span>${b.desc}</span><small>${b.tags.join(' · ')}${EX_RUN.boons.filter(x=>x===b.id).length ? ' · 已有 ' + EX_RUN.boons.filter(x=>x===b.id).length + '/' + b.max : ''}</small>
    </button>`).join('') || `<button class="ex-card-btn" data-ex-skip="1"><strong>本局词条已满</strong><span>转化为 30 废料</span></button>`}</div>
    <div class="ex-actions">${EX_RUN.rerolls > 0 ? `<button data-ex-reroll="1">重掷（剩余 ${EX_RUN.rerolls}）</button>` : ''}<button class="ex-ghost" data-ex-skip="1">跳过并 +30 废料</button></div>`);
}
function exRerollRewards() {
  if (state !== 'reward' || !EX_RUN || EX_RUN.rerolls <= 0) return;
  EX_RUN.rerolls--;
  const boss = !!EX_RUN.pendingBossReward;
  exOfferRewards(boss);
}
function exChooseBoon(id) {
  if (state !== 'reward') return;
  const b = EX_BOONS.find(x => x.id === id);
  if (b && EX_RUN.boons.filter(x => x === id).length < b.max) { EX_RUN.boons.push(id); if (id === 'reroll') EX_RUN.rerolls = (EX_RUN.rerolls || 0) + 1; }
  else EX_RUN.scrap += 30;
  exSyncLegacy();
  sound(720, .09, 'triangle', .05, 960);
  exSfx('boon');
  EX_RUN.maxHp = exMaxHp(); EX_RUN.hp = Math.min(EX_RUN.maxHp, EX_RUN.hp + (b && b.mods && b.mods.hp ? b.mods.hp : 0));
  EX_RUN.hp = Math.max(1, EX_RUN.hp);
  exHide();
  exSaveRun();
  if (EX_RUN.pendingBossReward) { EX_RUN.pendingBossReward = false; exOfferWeapon(); } else exOfferRoute();
}
function exSkipReward() {
  if (state !== 'reward') return;
  EX_RUN.scrap += 30; exHide(); exSaveRun();
  if (EX_RUN.pendingBossReward) { EX_RUN.pendingBossReward = false; exOfferWeapon(); } else exOfferRoute();
}
function exOfferWeapon() {
  const pool = WEAPONS.filter(w => save.unlocks.weapons.includes(w.id) && w.id !== EX_RUN.primary && w.id !== EX_RUN.secondary && w.id !== EX_RUN.melee);
  const offers = [];
  for (let i = 0; i < 2 && pool.length; i++) {
    const idx = Math.floor(((EX_RUN.rngState = (EX_RUN.rngState * 1664525 + 1013904223) >>> 0) / 4294967296) * pool.length);
    offers.push(pool.splice(idx, 1)[0]);
  }
  EX_OFFERS = offers;
  state = 'weapon';
  exShow(`<div class="ex-kicker">Boss 战利品</div><h2>选择一把武器</h2><p class="ex-sub">替换对应槽位；本局有效，出局清空。</p>
    <div class="ex-cards">${offers.map(w => `<button class="ex-card-btn" data-ex-weapon="${w.id}"><span class="ex-rarity ${w.slot === 'melee' ? 'rare' : 'common'}">${({primary:'主武器',secondary:'副武器',melee:'近战'})[w.slot]}</span><strong>${w.name}</strong><span>${w.desc}</span><small>伤害 ${w.dmg.toFixed(2)} · 间隔 ${w.rate}s${w.reach ? ' · 范围 ' + w.reach : ''}</small></button>`).join('') || '<button class="ex-card-btn" data-ex-skip="1"><strong>没有可选武器</strong><span>转化为 40 废料</span></button>'}</div>`);
}
function exSkipWeapon() { if (state !== 'weapon') return; EX_RUN.scrap += 40; exHide(); exSaveRun(); exOfferShop(); }
function exChooseWeapon(id) {
  if (state !== 'weapon') return;
  const w = WEAPONS.find(x => x.id === id);
  if (w) {
    if (w.slot === 'primary') EX_RUN.primary = w.id;
    else if (w.slot === 'secondary') EX_RUN.secondary = w.id;
    else EX_RUN.melee = w.id;
  } else EX_RUN.scrap += 40;
  exSyncLegacy(); exHide(); exSaveRun(); exOfferShop();
}
function exShopPrice(o) { return Math.max(10, Math.round(o.cost * (EX_RUN.boons.includes('discount') ? .8 : 1))); }
function exOfferShop() {
  state = 'shop';
  const buy = [
    { id: 'heal', name: '应急维修', desc: '恢复 3 格装甲', cost: 40 },
    { id: 'power', name: '火力改装', desc: '当前主武器伤害 +16%（最多 3 级）', cost: 50 },
    { id: 'cycle', name: '动作回路', desc: '当前主武器攻击间隔 -8%（最多 3 级）', cost: 50 },
    { id: 'utility', name: '弹道导轨', desc: '当前主武器弹速 +10% / 寿命 +8%（最多 3 级）', cost: 50 },
    { id: 'boon', name: '数据词条', desc: '随机获得一个普通/稀有词条', cost: 60 }
  ];
  EX_OFFERS = buy;
  exShow(`<div class="ex-kicker">补给站 · 废料 ${EX_RUN.scrap}</div><h2>整备</h2><p class="ex-sub">用废料强化本局；离开后进入下一段。</p>
    <div class="ex-cards">${buy.map(o => `<button class="ex-card-btn" data-ex-shop="${o.id}" ${EX_RUN.scrap < exShopPrice(o) ? 'disabled' : ''}><span class="ex-rarity rare">${exShopPrice(o)} 废料</span><strong>${o.name}</strong><span>${o.desc}</span></button>`).join('')}</div>
    <div class="ex-actions"><button class="ex-ghost" data-ex-shopleave="1">离开补给站</button></div>`);
}
function exBuyShop(id) {
  if (state !== 'shop') return;
  const o = EX_OFFERS.find(x => x.id === id);
  const price = exShopPrice(o);
  if (!o || EX_RUN.scrap < price) return;
  EX_RUN.scrap -= price;
  sound(820, .07, 'square', .04);
  exSfx('purchase');
  if (id === 'heal') EX_RUN.hp = Math.min(EX_RUN.maxHp, EX_RUN.hp + 3);
  else if (id === 'power' || id === 'cycle' || id === 'utility') { const m = EX_RUN.weaponMods[EX_RUN.primary] || (EX_RUN.weaponMods[EX_RUN.primary] = {}); m[id] = Math.min(3, (m[id] || 0) + 1); }
  else if (id === 'boon') { const pool = EX_BOONS.filter(b => b.rarity !== 'legendary' && EX_RUN.boons.filter(x => x === b.id).length < b.max); if (pool.length) EX_RUN.boons.push(pool[Math.floor(((EX_RUN.rngState = (EX_RUN.rngState * 1664525 + 1013904223) >>> 0) / 4294967296) * pool.length)].id); }
  exSyncLegacy(); exSaveRun(); exOfferShop();
}
function exOfferRoute() {
  const next = EX_RUN && EX_RUN.plan ? EX_RUN.plan[EX_RUN.stageIndex] : null;
  if (!next || next.kind === 'boss') { exEnterStage(); return; }
  state = 'route';
  const actIdx = Math.floor(EX_RUN.stageIndex / 3);
  const altId = EX_RUN.alts ? EX_RUN.alts[actIdx] : null;
  const pool = EX_MODS.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(((EX_RUN.rngState = (EX_RUN.rngState * 1664525 + 1013904223) >>> 0) / 4294967296) * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const opts = [{ id: 'keep', levelId: next.levelId, mod: pool[0] }];
  if (altId !== null && altId !== undefined) opts.push({ id: 'alt', levelId: altId, mod: pool[1] });
  else opts.push({ id: 'keep2', levelId: next.levelId, mod: pool[1] });
  EX_OFFERS = opts;
  exShow(`<div class="ex-kicker">路线选择 · 第 ${exActNo()} 幕</div><h2>选择下一段区域</h2><p class="ex-sub">不同关卡有不同的地形与背景；契约会改变本关的敌人/收益。</p>
    <div class="ex-cards">${opts.map((o, i) => { const lv = LEVELS[o.levelId]; return `<button class="ex-card-btn" data-ex-route="${o.id}"><span class="ex-rarity ${i ? 'rare' : 'common'}">${i ? '绕行路线' : '当前路线'} · ${o.mod.name}</span><strong>${lv.name}</strong><span>${o.mod.desc}</span><small>${lv.theme} · ${lv.floors.length} 段地形 · ${lv.checks.length} 检查点</small></button>`; }).join('')}</div>`);
}
function exChooseRoute(id) {
  if (state !== 'route') return;
  const o = EX_OFFERS.find(x => x.id === id);
  if (!o) return;
  const actIdx = Math.floor(EX_RUN.stageIndex / 3);
  if (o.levelId !== undefined && EX_RUN.plan[EX_RUN.stageIndex]) EX_RUN.plan[EX_RUN.stageIndex].levelId = o.levelId;
  if (o.id === 'alt' && EX_RUN.alts) EX_RUN.alts[actIdx] = null;
  EX_RUN.routeMod = o.mod ? o.mod.id : null;
  sound(480, .1, 'triangle', .04, 620);
  EX_RUN.scrap += 10;
  exHide();
  exSaveRun();
  exEnterStage();
}
function exShareCode(run) {
  const d = ({ explore: 'E', standard: 'S', challenge: 'C' })[run.difficulty] || 'S';
  return 'R1-' + run.seed.toString(36) + '-' + d + '-' + String(run.armorId || 'assault').slice(0, 3);
}
function exParseSeed(text) {
  const m = String(text || '').trim().match(/^R1-([0-9a-z]+)-([ESC])-/i);
  if (m) return { seed: parseInt(m[1], 36) >>> 0, diff: ({ E: 'explore', S: 'standard', C: 'challenge' })[m[2].toUpperCase()] || null };
  return { seed: text, diff: null };
}
function exFinishRun(win) {
  if (EX_ENDED) return;
  EX_ENDED = true;
  const run = EX_RUN;
  if (!run) return;
  run.hp = player ? Math.max(0, player.hp) : run.hp;
  const payout = Math.floor(run.scrap * .2);
  save.coins += payout;
  if (win) {
    save.cores += 25; run.coresEarned += 25;
    save.stats.rogueWins = (save.stats.rogueWins || 0) + 1; unlockAch('rogue_win');
    if (run.difficulty === 'challenge') unlockAch('rogue_challenge');
    const secs = Math.round((Date.now() - run.startedAt) / 1000);
    if (!save.stats.bestRunTime || secs < save.stats.bestRunTime) save.stats.bestRunTime = secs;
  }
  save.lastRun = {
    id: run.id, seed: run.seed, difficulty: run.difficulty, win: !!win,
    act: Math.min(3, Math.floor(run.stageIndex / 3) + 1), stage: win ? Math.min(9, run.stageIndex) : Math.min(9, run.stageIndex + 1), hp: run.hp, maxHp: run.maxHp,
    boons: run.boons.slice(), scrap: run.scrap, cores: run.coresEarned, coins: payout,
    elapsed: Math.round((Date.now() - run.startedAt) / 1000), at: Date.now()
  };
  save.activeRun = null;
  exRestoreLevels();
  if (Array.isArray(save.runHistory)) { save.runHistory.unshift(save.lastRun); save.runHistory = save.runHistory.slice(0, 20); }
  totalCoins = save.coins;
  run.status = win ? 'won' : 'lost';
  run.active = false;
  persist();
  state = 'runend';
  sound(win ? 880 : 90, win ? .3 : .5, win ? 'triangle' : 'sawtooth', .06, win ? 1320 : 40);
  overlay.classList.add('hidden');
  keys.clear();
  exShow(`<div class="ex-kicker">${win ? '远征完成' : '远征结束'}</div><h2>${win ? '抵达终点' : '本局结束'}</h2>
    <p class="ex-sub">${win ? '3 幕 9 关的战斗告一段落；12 个区段仍等待下一次远征。' : '本局词条与改装已清空，核心与金币保留。'}</p>
    <div class="ex-stats"><span>种子<b>${run.seed}</b></span><span>分享码<b>${exShareCode(run)}</b></span><span>难度<b>${run.diff.name}</b></span><span>阶段<b>第 ${exActNo()} 幕 · ${Math.min(9, run.stageIndex + (win ? 0 : 1))}/9</b></span><span>核心<b>+${run.coresEarned}</b></span><span>废料<b>${run.scrap}</b></span><span>金币折算<b>+${payout}</b></span></div>
    <div class="ex-build"><b>本局构筑</b>${run.boons.length ? run.boons.map(id => { const b = EX_BOONS.find(x => x.id === id); return `<span>${b ? b.name : id}</span>`; }).join('') : '<span>无词条</span>'}</div>
    <div class="ex-actions"><button data-ex-new="1">新的远征</button><button data-ex-copy="1">复制分享码</button><button class="ex-ghost" data-ex-home="1">返回大厅</button></div>`);
  exRenderHub();
}
function exEndRun(reason) {
  if (!EX_RUN || EX_RUN.status !== 'active') return;
  EX_RUN.hp = player ? Math.max(0, player.hp) : 0;
  exFinishRun(false);
}
function exAbandonRun() {
  if (!EX_RUN) return;
  if (!confirm('放弃本次远征？本局词条与改装会清空，核心与金币保留。')) return;
  exFinishRun(false);
}
function exContinueRun() {
  if (!EX_RUN) exLoadRun();
  if (!EX_RUN) return;
  EX_RUN.status = 'active'; EX_RUN.active = true;
  exEnterStage();
}
const EX_COLL_TABS = [['primary', '主武器'], ['secondary', '副武器'], ['melee', '近战'], ['armor', '装甲']];
function exWeaponPrice(w) { return w.price ? Math.round(w.price * 1.2) : 300; }
function exOpenCollection(tab = 'primary') {
  const weapons = WEAPONS.filter(w => w.slot === tab);
  const armors = CHARACTERS;
  const rows = tab === 'armor' ? armors.map(a => ({ id: a.id, name: a.name, desc: a.desc, price: a.price || 600, owned: save.unlocks.armors.includes(a.id), equipped: save.loadout.armorId === a.id, kind: 'armor' })) : weapons.map(w => ({ id: w.id, name: w.name, desc: w.desc, price: exWeaponPrice(w), owned: save.unlocks.weapons.includes(w.id), equipped: (save.loadout.primary === w.id || save.loadout.secondary === w.id || save.loadout.melee === w.id), kind: 'weapon', slot: w.slot }));
  exShow(`<div class="ex-kicker">COLLECTION · 金币 ${save.coins || 0} · 核心 ${save.cores || 0}</div><h2>收藏</h2>
    <div class="ex-actions">${EX_COLL_TABS.map(([id, label]) => `<button class="${tab === id ? '' : 'ex-ghost'}" data-ex-colltab="${id}">${label}</button>`).join('')}</div>
    <div class="ex-list">${rows.map(r => `<div class="ex-row"><div><strong>${r.name}</strong><span>${r.desc}</span><small>${r.kind === 'armor' ? '装甲' : ({ primary: '主武器', secondary: '副武器', melee: '近战' })[r.slot] || ''}${r.equipped ? ' · 当前装备' : ''}</small></div><div class="ex-row-act">${r.owned ? (r.equipped ? '<b>已装备</b>' : `<button data-ex-equip="${r.id}">装备</button>`) : `<button data-ex-unlock="${r.id}" ${save.coins < r.price ? 'disabled' : ''}>解锁 ${r.price} 金币</button>`}</div></div>`).join('')}</div>
    <div class="ex-actions"><button class="ex-ghost" data-ex-close="1">返回</button></div>
    <h3 style="margin-top:18px">最近远征</h3><div class="ex-list">${(save.runHistory || []).slice(0, 8).map(r => `<div class="ex-row"><div><strong>${r.win ? '通关' : '结束'} · 第 ${r.stage}/9 关</strong><span>种子 ${r.seed} · ${r.difficulty} · 核心 +${r.cores}</span></div><div class="ex-row-act"><b>${r.coins} 金币</b></div></div>`).join('') || '<div class="ex-row"><div><span>还没有远征记录</span></div></div>'}</div>`);
}
function exUnlockItem(id) {
  const w = WEAPONS.find(x => x.id === id);
  const a = CHARACTERS.find(x => x.id === id);
  const price = w ? exWeaponPrice(w) : (a ? (a.price || 600) : 0);
  if (!price || save.coins < price) return;
  if (!spendCoins(price)) return;
  if (w) { save.unlocks.weapons = Array.from(new Set([...save.unlocks.weapons, id])); if (save.unlocks.weapons.length >= 20) unlockAch('rogue_weapon20'); }
  if (a) save.unlocks.armors = Array.from(new Set([...save.unlocks.armors, id]));
  persist();
  exOpenCollection(w ? w.slot : 'armor');
}
function exEquipItem(id) {
  const w = WEAPONS.find(x => x.id === id);
  if (w) {
    if (w.slot === 'primary') { save.loadout.primary = id; save.weapon = id; }
    else if (w.slot === 'secondary') { save.loadout.secondary = id; save.secondary = id; }
    else { save.loadout.melee = id; save.melee = id; }
  } else {
    const a = CHARACTERS.find(x => x.id === id);
    if (a) { save.loadout.armorId = id; save.character = id; }
  }
  persist(); exOpenCollection(w ? w.slot : 'armor');
}
function exBuyResearch(id) {
  const cost = id === 'armor' ? 100 : 80, cap = id === 'armor' ? 2 : 1;
  if (!save.research || (save.research[id] || 0) >= cap || (save.cores || 0) < cost) return;
  save.cores -= cost; save.research[id] = (save.research[id] || 0) + 1; persist(); walletNote(); exOpenSetup();
}
function exOpenSetup() {
  const armors = CHARACTERS.filter(c => save.unlocks.armors.includes(c.id) || !c.price);
  const primaries = WEAPONS.filter(w => w.slot === 'primary' && (save.unlocks.weapons.includes(w.id) || !w.price));
  exShow(`<div class="ex-kicker">EXPEDITION SETUP</div><h2>远征准备</h2>
    <p class="ex-sub">轨道工厂失控，逐段夺回 12 个区段。3 幕 × 3 关，9 关 3 个 Boss；局内词条死亡即失，核心与金币保留。</p>
    <div class="ex-form">
      <label>装甲<select id="ex-armor">${armors.map(c => `<option value="${c.id}" ${c.id === (EX_RUN ? EX_RUN.armorId : save.loadout.armorId) ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
      <label>初始主武器<select id="ex-primary">${primaries.map(w => `<option value="${w.id}" ${w.id === (EX_RUN ? EX_RUN.primary : save.loadout.primary) ? 'selected' : ''}>${w.name}</option>`).join('')}</select></label>
      <label>难度<select id="ex-diff">${Object.values(EX_DIFFS).map(d => `<option value="${d.id}" ${d.id === (EX_RUN ? EX_RUN.difficulty : 'standard') ? 'selected' : ''}>${d.name} · 敌HP×${d.hp}</option>`).join('')}</select></label>
      <label>种子<input id="ex-seed" maxlength="10" placeholder="留空随机 / 粘贴分享码" value="${EX_RUN ? EX_RUN.seed : ''}"></label>
    </div>
    <div class="ex-sub">核心 ${save.cores || 0} · 研究：初始装甲 +${save.research.armor}</div>
    <div class="ex-actions"><button data-ex-research="armor" ${save.cores < 100 || save.research.armor >= 2 ? 'disabled' : ''}>研究初始装甲（100 核心）</button><button data-ex-start="1">开始远征</button>${EX_RUN ? '<button class="ex-ghost" data-ex-resume="1">继续当前远征</button>' : ''}<button class="ex-ghost" data-ex-close="1">取消</button></div>`);
}

/* ---------------- legacy overrides ---------------- */
const exMaxArmorBase = maxArmor;
maxArmor = function () {
  if (!exActive()) return exMaxArmorBase();
  return Math.max(1, 5 + ((save.research && save.research.armor) || 0) + (charDef().bonusHp || 0) + ((EX_RUN.diff && EX_RUN.diff.armor) || 0) + ((EX_RUN.mods && EX_RUN.mods.hp) || 0));
};
const exEffectiveBase = effectiveWeapon;
effectiveWeapon = function (w) {
  if (!exActive()) return exEffectiveBase(w);
  const m = (EX_RUN.weaponMods || {})[w.id] || {};
  const r = exBoonStats();
  const low = EX_RUN.boons.includes('lowhp') && player && player.hp <= 2 ? 1.45 : 1;
  const last = EX_RUN.boons.includes('lastshot') && typeof weaponAmmo !== 'undefined' && weaponAmmo[w.id] && weaponAmmo[w.id].rounds === 1 ? 2.5 : 1;
  const scale = (1 + .16 * (m.power || 0)) * (1 + (r.power || 0)) * low * last;
  return {
    ...w,
    damageScale: scale,
    dmg: w.dmg * scale,
    rate: Math.max(.045, w.rate * (1 - .08 * (m.cycle || 0)) * Math.max(.5, 1 - (r.haste || 0))),
    speed: w.speed * (1 + .1 * (m.utility || 0)),
    reach: w.slot === 'melee' ? w.reach + 3 * (m.utility || 0) + (r.reach || 0) : w.reach,
    life: w.life === undefined ? undefined : w.life * (1 + .08 * (m.utility || 0)),
    crit: Math.min(.7, (charDef().crit || 0) + (r.crit || 0)),
    pierce: !!w.pierce || EX_RUN.boons.includes('pierce')
  };
};
const exSlotBase = slotWeapon;
slotWeapon = function (slot) {
  if (!exActive()) return exSlotBase(slot);
  const id = slot === 'primary' ? EX_RUN.primary : slot === 'secondary' ? EX_RUN.secondary : EX_RUN.melee;
  const w = WEAPONS.find(x => x.id === id) || WEAPONS[0];
  return effectiveWeapon(w);
};
const exStartRunBase = startRun;
startRun = function (seed) {
  if (EX_RUN && EX_RUN.status === 'active') { exSyncLegacy(); return EX_RUN.seed; }
  return exStartRunBase(seed);
};
const exRebuildBase = rebuildRunBoons;
rebuildRunBoons = function () { if (EX_RUN) { exSyncLegacy(); return; } return exRebuildBase(); };
const exPersistentBase = persistentBoonStats;
persistentBoonStats = function () { if (EX_RUN) return exBoonStats(); return exPersistentBase(); };
const exAddCoinsBase = addCoins;
addCoins = function (n) {
  if (exActive() && ['playing', 'paused', 'reward'].includes(state)) { EX_RUN.scrap += n; score += n; exHudTick(); return; }
  return exAddCoinsBase(n);
};
const exWinBase = winLevel;
winLevel = function () { exCompleteStage(); };
const exDamageBase = damage;
damage = function (...args) {
  const shielded = player && (player.shield > 0 || player.inv > 0);
  const r = exDamageBase(...args);
  if (exActive() && shielded && EX_RUN.boons.includes('thorns')) exAreaAt(player.x + 7, player.y + 11, 95, 3);
  if (exActive() && state === 'dead' && EX_RUN.boons.includes('revive') && !EX_RUN.revived) {
    EX_RUN.revived = true; state = 'playing'; player.hp = 3; player.inv = 3; player.shield = 0; unlockAch('rogue_revive');
    overlay.classList.add('hidden'); notice = '涅槃协议 · 复苏'; noticeTime = 2.5; return r;
  }
  if (exActive() && state === 'dead') exEndRun('dead');
  return r;
};
const exBeginCountBase = begin;
begin = function (...args) {
  const before = save.stats.runs;
  const r = exBeginCountBase(...args);
  if (EX_RUN && EX_RUN.stageIndex > 0) save.stats.runs = before;
  return r;
};
const exRenderCodexBase = renderCodex;
renderCodex = function () {
  exRenderCodexBase();
  const list = document.getElementById('codex-list'); if (!list) return;
  const enemies = (save.codex && save.codex.enemies) || {};
  [...list.querySelectorAll('.codex-card')].forEach((card, i) => {
    const e = ENEMY_CODEX[i]; if (!e) return;
    const n = enemies[e.type] || 0;
    card.classList.toggle('locked', n === 0);
    card.style.opacity = n === 0 ? '.55' : '1';
    card.querySelectorAll('.codex-count').forEach(x => x.remove());
    const small = document.createElement('small'); small.className = 'codex-count';
    small.textContent = n ? '已击杀 ' + n : '尚未遭遇';
    small.style.cssText = 'display:block;margin-top:6px;color:#8fb0bd;font-size:10px';
    card.querySelector('div').appendChild(small);
  });
  let boss = document.getElementById('boss-codex');
  if (!boss) { boss = document.createElement('section'); boss.id = 'boss-codex'; list.parentNode.appendChild(boss); }
  const bosses = (save.codex && save.codex.bosses) || {};
  boss.innerHTML = '<h3>Boss 图鉴</h3><div class="codex-grid">' + BOSS_ARCHETYPES.map(b => {
    const n = bosses[b.id] || 0;
    return `<div class="codex-card" style="opacity:${n ? 1 : .55}"><span class="glyph">${n ? '◆' : '?'}</span><div><span class="tagline">${n ? '已击败 ' + n + ' 次' : '尚未遭遇'}</span><strong>${n ? b.name : '未知 Boss'}</strong><p>${n ? b.mechanic + '。' + b.counter : '击败后解锁机制与应对。'}</p></div></div>`;
  }).join('') + '</div>';
};
/* Boss pressure config follows the act tier, not the source level index. */
const exPressureBase = (typeof pressure04State === 'function') ? pressure04State : null;
if (exPressureBase) {
  pressure04State = function () {
    const p = exPressureBase();
    if (p && EX_RUN) {
      const tier = (EX_RUN.plan && EX_RUN.plan[EX_RUN.stageIndex] && EX_RUN.plan[EX_RUN.stageIndex].tier) || 1;
      p.config = Object.assign({}, p.config, {
        warnScale: [1, .92, .86][tier - 1] || .86,
        minWarn: [1, .9, .82][tier - 1] || .82,
        recovery: [1.55, 1.05, .8][tier - 1] || .8,
        secondaryCount: tier >= 2 ? 1 : 0,
        secondaryWarn: [.76, .72, .68][tier - 1] || .68
      });
    }
    return p;
  };
}
const exSoundBase = sound;
sound = function (freq, duration = .08, type = 'square', volume = .035, end = 0) {
  return exSoundBase(freq, duration, type, volume * (EX_MIX.sfx == null ? .8 : EX_MIX.sfx), end);
};
const exStartMusicBase = startMusic;
startMusic = function (...args) {
  const r = exStartMusicBase(...args);
  try { if (musicGain) musicGain.gain.value = .05 * volumeLevel * (EX_MIX.music == null ? .7 : EX_MIX.music); } catch (e) {}
  return r;
};
/* Music fade + a few distinct UI/feedback sounds. */
let exMusicFadeTimer = null;
const exStopMusicBase = stopMusic;
stopMusic = function (...args) {
  if (exMusicFadeTimer) { clearTimeout(exMusicFadeTimer); exMusicFadeTimer = null; }
  if (musicGain && audio) {
    try { const g = musicGain.gain, now = audio.currentTime; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(.0001, now + .18); } catch (e) {}
    exMusicFadeTimer = setTimeout(() => { try { exStopMusicBase(...args); } catch (e) {} exMusicFadeTimer = null; }, 200);
    return;
  }
  return exStopMusicBase(...args);
};
const exStartMusicBase2 = startMusic;
startMusic = function (...args) {
  const r = exStartMusicBase2(...args);
  try { if (musicGain && audio) { const g = musicGain.gain, now = audio.currentTime, target = .05 * volumeLevel * (EX_MIX.music == null ? .7 : EX_MIX.music); g.cancelScheduledValues(now); g.setValueAtTime(.0001, now); g.linearRampToValueAtTime(Math.max(.0002, target), now + .15); } } catch (e) {}
  return r;
};
const exHomeBase = toLobby;
toLobby = function (...args) {
  if (EX_RUN && EX_RUN.status === 'active') exSaveRun();
  exRestoreLevels();
  return exHomeBase(...args);
};
const exRefreshBase = refreshLobby;
refreshLobby = function (...args) { const r = exRefreshBase(...args); exRenderHub(); return r; };
const exUpdateBase = update;
update = function (...args) {
  const r = exUpdateBase(...args); exHudTick(); exAudioTick();
  if (exActive() && state === 'playing' && player.hp <= 1 && (!EX_RUN.lastBeat || Date.now() - EX_RUN.lastBeat > 1000)) { EX_RUN.lastBeat = Date.now(); sound(55, .1, 'sine', .05); }
  return r;
};

/* multishot: duplicate the bullets created by the last trigger at a small angle. */
const exFireBase = fireBullet;
fireBullet = function (...args) {
  const before = new Set(bullets);
  const ok = exFireBase(...args);
  if (ok !== false && exActive() && EX_RUN.boons.includes('multishot')) {
    const fresh = bullets.filter(b => !before.has(b));
    for (const b of fresh) {
      const a = Math.atan2(b.vy, b.vx) + .07;
      const sp = Math.hypot(b.vx, b.vy);
      bullets.push(Object.assign({}, b, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, hitSet: new Set(), multishotChild: true }));
    }
  }
  return ok;
};
/* thorns + companion on entry are wired in damage/enterStage. */
const exHitBase = rogueOnProjectileHit;
rogueOnProjectileHit = function (b, e) {
  const r = exHitBase(b, e);
  if (exActive() && e && !e.dead) {
    if (EX_RUN.boons.includes('explosive') && !b.exExploded) {
      b.exExploded = true;
      exAreaAt(e.x + e.w / 2, e.y + e.h / 2, 40, Math.max(1, (b.lastImpactDamage || b.dmg || 1) * .4));
    }
    if (EX_RUN.boons.includes('burn') && typeof rogueAttackDOT === 'function') rogueAttackDOT(e, 'burn', 1, 3, 6);
    if (EX_RUN.boons.includes('poison') && typeof rogueAttackDOT === 'function') rogueAttackDOT(e, 'poison', .8, 4, 6);
    if (EX_RUN.boons.includes('frost')) e.rogueFrost = Math.max(e.rogueFrost || 0, 1.2);
  }
  return r;
};
/* thorns / crit chain hooks (small, safe wrappers) */
const exDieBase = dieEnemy;
dieEnemy = function (e) {
  const before = kills;
  const r = exDieBase(e);
  if (exActive() && kills > before) {
    const ck = e.kind || e.type; if (save.codex && save.codex.enemies) save.codex.enemies[ck] = (save.codex.enemies[ck] || 0) + 1;
    if (EX_RUN.boons.includes('critChain')) exAreaAt(e.x + e.w / 2, e.y + e.h / 2, 60, 2);
    if (EX_RUN.boons.includes('execute') && typeof meleeRemaining !== 'undefined' && meleeRemaining <= 0) meleeCooldown = 0;
    if (EX_RUN.boons.includes('lifesteal') && (!EX_RUN.lastSteal || Date.now() - EX_RUN.lastSteal > 8000)) { EX_RUN.lastSteal = Date.now(); player.hp = Math.min(player.maxHp, player.hp + 1); }
  }
  return r;
};
const exFinishBossBase = finishBoss;
finishBoss = function (...args) {
  const r = exFinishBossBase(...args);
  if (exActive() && bossArchetype && save.codex && save.codex.bosses) {
    const id = bossArchetype.id; save.codex.bosses[id] = (save.codex.bosses[id] || 0) + 1;
  }
  return r;
};
function exAreaAt(x, y, radius, dmg) {
  if (!exActive()) return;
  for (const e of enemies) if (!e.dead && Math.hypot(e.x + e.w / 2 - x, e.y + e.h / 2 - y) < radius) {
    e.hp -= dmg; e.flash = .1; if (e.hp <= 0) dieEnemy(e);
  }
  if (boss && boss.active && !boss.dead && Math.hypot(boss.x + 22 - x, boss.y + 24 - y) < radius + 20) { boss.hp -= dmg; boss.flash = .1; if (boss.hp <= 0) finishBoss(); }
}

/* ---------------- UI ---------------- */
const EX_CSS = `
#ex-hub{margin:0 0 14px;border:1px solid #527481;background:linear-gradient(120deg,#173247,#102638);padding:12px 16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
#ex-hub b{color:#f0d398;font-size:13px}#ex-hub span{font-size:11px;color:#a9c0cb}
#ex-hub .ex-hub-btn{margin-left:auto;display:flex;gap:8px}
#ex-hud{position:absolute;left:8px;top:8px;z-index:4;background:#102230d9;border-left:2px solid #e1c080;padding:4px 8px;font:11px/1.4 'Microsoft YaHei',system-ui,sans-serif;color:#eaf3e6;pointer-events:none;display:none}
#ex-hud b{color:#ffd89b}
#ex-rotate{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:90;background:#102230ee;border:1px solid #e1c080;color:#ffe0a1;padding:8px 14px;font:12px 'Microsoft YaHei',sans-serif;display:none}
body.in-combat header,body.in-combat footer{display:none!important}
@media(min-width:2000px){
 .combat-hud{font-size:clamp(18px,1.1vh,34px)!important}
 .hud-notice{font-size:clamp(16px,1.1vh,30px)!important}
 .hud-bottom small{font-size:clamp(13px,1vh,22px)!important}
 .hud-bottom section>b{font-size:clamp(28px,2.2vh,46px)!important}
 .hud-wallet small,.hud-stage b{font-size:clamp(14px,1vh,24px)!important}
 .ex-panel{width:min(1500px,86vw)!important;padding:38px 44px!important}
 .ex-panel h2{font-size:40px!important}.ex-sub{font-size:18px!important}
 .ex-card-btn strong{font-size:26px!important}.ex-card-btn span{font-size:17px!important}.ex-card-btn small{font-size:14px!important}
 .ex-row strong{font-size:20px!important}.ex-row span{font-size:14px!important}.ex-row small{font-size:12px!important}
 .ex-stats span{font-size:15px!important}.ex-stats b{font-size:22px!important}
}
@media(min-width:761px){.combat-hud{font-size:clamp(12px,1.2vh,30px)!important}.hud-notice{font-size:clamp(12px,1.2vh,28px)!important}.hud-bottom small{font-size:clamp(11px,1vh,20px)!important}.hud-bottom section>b{font-size:clamp(22px,2vh,42px)!important}}

.ex-overlay{position:fixed;inset:0;z-index:80;background:#050c18e8;backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto}
.ex-overlay[hidden]{display:none}
.ex-panel{width:min(900px,96vw);max-height:92vh;overflow:auto;background:linear-gradient(135deg,#1d3549,#12273b);border:1px solid #7b9ca6;box-shadow:0 28px 100px #000a;padding:26px 28px;color:#edf3eb}
.ex-kicker{font:10px monospace;letter-spacing:2px;color:#a6cdd0}
.ex-panel h2{font-size:26px;margin:8px 0 6px;color:#f6ddb0;letter-spacing:1px}
.ex-sub{font-size:12px;color:#a9c0cb;line-height:1.7;margin:0 0 16px}
.ex-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
@media(max-width:720px){.ex-cards{grid-template-columns:1fr}.ex-panel{padding:18px}}
.ex-card-btn{text-align:left;background:#142b3f;border:1px solid #49677a;padding:14px;color:#e9f2ec;display:flex;flex-direction:column;gap:8px;cursor:pointer}
.ex-card-btn:hover{border-color:#e1c080;background:#1c3b4b}
.ex-card-btn strong{font-size:16px;color:#f3d797}.ex-card-btn span{font-size:12px;line-height:1.6;color:#b8cdd8}.ex-card-btn small{font-size:10px;color:#8fb0bd}
.ex-rarity{font:10px monospace;letter-spacing:1px;border:1px solid #5c7b8c;padding:2px 6px;align-self:flex-start;color:#9fc7cd}
.ex-rarity.rare{border-color:#6f8fd1;color:#a9c2ff}.ex-rarity.epic{border-color:#b184d8;color:#dcb6ff}.ex-rarity.legendary{border-color:#e0b563;color:#ffe0a1}
.ex-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.ex-actions button{background:#27495b;border:1px solid #789b9f;color:#d8e5df;padding:10px 16px;cursor:pointer}
.ex-actions button:hover{background:#427080}
.ex-ghost{background:transparent!important;border-color:#5c7b8c!important;color:#b8cdd8!important}
.ex-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:12px 0}
@media(max-width:720px){.ex-form{grid-template-columns:1fr}}
.ex-form label{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#a9c0cb}
.ex-form select,.ex-form input{background:#0f2638;border:1px solid #52768b;color:#f0e2b8;padding:9px;font:inherit}
.ex-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}
.ex-stats span{background:#142b3f;border:1px solid #3f5d70;padding:9px 11px;font-size:11px;color:#9fb9c4}
.ex-stats b{display:block;color:#f0d398;font-size:15px;margin-top:3px}
.ex-build{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0}
.ex-build b{width:100%;font-size:12px;color:#a9c0cb}.ex-build span{font-size:11px;border:1px solid #4f7184;padding:4px 8px;color:#d9e6df;background:#173247}
.ex-list{max-height:52vh;overflow:auto;border:1px solid #49677a;margin-top:10px}
.ex-row{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:9px 12px;border-bottom:1px solid #31495c;background:#142b3f}
.ex-row strong{display:block;font-size:13px;color:#e9f2ec}.ex-row span{display:block;font-size:10px;color:#9fb9c4;line-height:1.5;margin-top:2px}.ex-row small{font-size:9px;color:#7d9aa7}.ex-row-act{flex:0 0 auto;text-align:right;white-space:nowrap}.ex-row-act button{font-size:11px;padding:6px 9px}
`;
function exInjectUI() {
  if (EX_UI_READY) return;
  EX_UI_READY = true;
  if (typeof document.createElement !== 'function' || !document.head || !document.body) return;
  const style = document.createElement('style'); style.textContent = EX_CSS; document.head.appendChild(style);
  const lobby = document.getElementById('lobby');
  if (lobby && !document.getElementById('ex-hub')) {
    const hub = document.createElement('section'); hub.id = 'ex-hub'; hub.setAttribute('aria-label', '远征状态');
    lobby.insertBefore(hub, lobby.querySelector('.hub-grid') || lobby.firstChild);
  }
  if (!document.getElementById('ex-overlay')) {
    const ov = document.createElement('div'); ov.id = 'ex-overlay'; ov.className = 'ex-overlay'; ov.hidden = true;
    ov.innerHTML = '<div class="ex-panel" id="ex-panel"></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', ev => {
      const t = ev.target.closest('[data-ex-boon],[data-ex-skip],[data-ex-start],[data-ex-resume],[data-ex-close],[data-ex-new],[data-ex-home],[data-ex-abandon],[data-ex-route],[data-ex-weapon],[data-ex-shop],[data-ex-shopleave],[data-ex-research],[data-ex-reroll],[data-ex-colltab],[data-ex-unlock],[data-ex-equip]');
      if (!t) return;
      if (t.dataset.exBoon) exChooseBoon(t.dataset.exBoon);
      else if (t.dataset.exRoute) exChooseRoute(t.dataset.exRoute);
      else if (t.dataset.exWeapon) exChooseWeapon(t.dataset.exWeapon);
      else if (t.dataset.exShop) exBuyShop(t.dataset.exShop);
      else if (t.dataset.exShopleave) { exHide(); exOfferRoute(); }
      else if (t.dataset.exSkip) { if (state === 'weapon') exSkipWeapon(); else exSkipReward(); }
      else if (t.dataset.exResearch) exBuyResearch(t.dataset.exResearch);
      else if (t.dataset.exReroll) exRerollRewards();
      else if (t.dataset.exColltab) exOpenCollection(t.dataset.exColltab);
      else if (t.dataset.exUnlock) exUnlockItem(t.dataset.exUnlock);
      else if (t.dataset.exCopy) { try { const code = exShareCode(EX_RUN); if (navigator.clipboard) navigator.clipboard.writeText(code); else prompt('分享码', code); } catch (e) { prompt('分享码', exShareCode(EX_RUN)); } }
      else if (t.dataset.exEquip) exEquipItem(t.dataset.exEquip);
      else if (t.dataset.exStart) { if (EX_RUN && EX_RUN.status === 'active' && !confirm('已有远征进行中，开始新远征会放弃当前进度。继续？')) return; const armor = document.getElementById('ex-armor').value; const primary = document.getElementById('ex-primary').value; const diff = document.getElementById('ex-diff').value; const seed = document.getElementById('ex-seed').value.trim(); exHide(); exNewRun(seed, diff, armor, primary); exEnterStage(); }
      else if (t.dataset.exResume) { exHide(); exContinueRun(); }
      else if (t.dataset.exClose) exHide();
      else if (t.dataset.exNew) { exHide(); exOpenSetup(); }
      else if (t.dataset.exHome) { exHide(); toLobby(); }
    });
  }
  if (!document.getElementById('ex-rotate')) { const r = document.createElement('div'); r.id = 'ex-rotate'; r.textContent = '建议横屏游玩：竖屏视野较窄'; document.body.appendChild(r); }
  const stage = document.getElementById('stage');
  if (stage && !document.getElementById('ex-hud')) { const hud = document.createElement('div'); hud.id = 'ex-hud'; stage.appendChild(hud); }
  const lg = document.getElementById('launch-game'); if (lg) { lg.textContent = '远征准备 →'; lg.onclick = exOpenSetup; }
  ['shop', 'upgrade', 'modes'].forEach(name => { const el = document.querySelector(`[data-menu="${name}"]`); if (el) el.hidden = true; });
  const modesLink = document.querySelector('.text-button[data-menu="modes"]'); if (modesLink) { modesLink.textContent = '远征说明 ↗'; modesLink.onclick = exOpenSetup; }
  const settings = document.getElementById('page-settings');
  if (settings && !document.getElementById('ex-audio-mix')) {
    const sec = document.createElement('section'); sec.id = 'ex-audio-mix';
    sec.innerHTML = '<h3>音频混音</h3><div class="setting-row"><div><strong>音效音量</strong><small>射击/命中/UI</small></div><label class="volume-control"><input id="ex-sfx-vol" type="range" min="0" max="100" step="5" value="' + Math.round((EX_MIX.sfx || .8) * 100) + '"><output id="ex-sfx-out">' + Math.round((EX_MIX.sfx || .8) * 100) + '%</output></label></div><div class="setting-row"><div><strong>音乐音量</strong><small>关卡/Boss 主题</small></div><label class="volume-control"><input id="ex-music-vol" type="range" min="0" max="100" step="5" value="' + Math.round((EX_MIX.music || .7) * 100) + '"><output id="ex-music-out">' + Math.round((EX_MIX.music || .7) * 100) + '%</output></label></div>';
    settings.insertBefore(sec, settings.querySelector('p.panel-note'));
    const bind = (id, out, key) => { const el = document.getElementById(id); el.oninput = () => { EX_MIX[key] = Number(el.value) / 100; document.getElementById(out).textContent = el.value + '%'; try { localStorage.setItem('untitled_pixel_shooter_mix', JSON.stringify(EX_MIX)); } catch (e) {} if (key === 'music' && musicGain) musicGain.gain.value = .05 * volumeLevel * EX_MIX.music; }; };
    bind('ex-sfx-vol', 'ex-sfx-out', 'sfx'); bind('ex-music-vol', 'ex-music-out', 'music');
  }
  const pane = document.getElementById('save-recovery-tools');
  if (pane && !document.getElementById('ex-save-reset')) {
    const btn = document.createElement('button'); btn.id = 'ex-save-reset'; btn.textContent = '放弃损坏存档并新建'; btn.style.marginTop = '10px';
    btn.onclick = () => { if (!confirm('清空本地存档并重新开始？原档会先保留在页面内，不会被自动覆盖。')) return; try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + '_last_good'); localStorage.removeItem(SAVE_KEY + '_preserved_raw'); } catch (e) {} location.reload(); };
    pane.appendChild(btn);
  }
}
function exShow(html) { exInjectUI(); const ov = document.getElementById('ex-overlay'); const p = document.getElementById('ex-panel'); if (!ov || !p) return; p.innerHTML = html; ov.hidden = false; }
function exHide() { const ov = document.getElementById('ex-overlay'); if (ov) ov.hidden = true; }
function exRenderHub() {
  exInjectUI();
  const hub = document.getElementById('ex-hub'); if (!hub) return;
  const active = EX_RUN && EX_RUN.status === 'active';
  const last = save.lastRun;
  hub.innerHTML = active
    ? `<b>远征进行中</b><span>第 ${exActNo()} 幕 · ${exStageNoInAct()}/3 · 第 ${EX_RUN.stageIndex + 1}/9 关</span><span>废料 ${EX_RUN.scrap}</span><span>核心 +${EX_RUN.coresEarned}</span><div class="ex-hub-btn"><button class="ex-hub-btn" data-hub="continue">继续远征</button><button class="ex-hub-btn" data-hub="collection">收藏</button><button class="ex-hub-btn" data-hub="abandon">放弃</button></div>`
    : `<b>肉鸽远征</b><span>3 幕 × 3 关 · 9 关 3 Boss · 局内词条死亡即失</span><span>核心 ${save.cores || 0}</span>${last ? `<span>最近：${last.win ? '通关' : '结束'} · 第 ${last.stage}/9 关 · +${last.cores} 核心</span>` : ''}<div class="ex-hub-btn"><button class="ex-hub-btn" data-hub="collection">收藏</button><button class="ex-hub-btn" data-hub="new">新的远征</button></div>`;
  hub.querySelectorAll('[data-hub]').forEach(btn => btn.onclick = () => {
    if (btn.dataset.hub === 'new') exOpenSetup();
    else if (btn.dataset.hub === 'collection') exOpenCollection();
    else if (btn.dataset.hub === 'continue') exContinueRun();
    else if (btn.dataset.hub === 'abandon') exAbandonRun();
  });
  const pill = document.getElementById('launch-pill'); if (pill) pill.textContent = '肉鸽远征 · 3 幕 9 关';
  const title = document.getElementById('launch-title'); if (title) title.innerHTML = '远征<br><em>' + (active ? '进行中' : '准备出发') + '</em>';
  const foot = document.getElementById('launch-foot'); if (foot) foot.textContent = '3 幕 × 3 关 · 9 关 3 Boss · 每局不同路线/词条/商店';
  const desc = document.getElementById('launch-desc');
  if (desc) desc.innerHTML = active
    ? `第 ${exActNo()} 幕 · ${exStageNoInAct()}/3 · 废料 ${EX_RUN.scrap} · 核心 +${EX_RUN.coresEarned}<br>死亡会失去本局词条与改装；核心与金币保留。`
    : '3 幕 × 3 关 · 9 关 3 Boss · 每局不同关卡/词条/商店<br>局内成长死亡即失；核心与金币永久保留。';
}
function exRotateTick() {
  const el = document.getElementById('ex-rotate'); if (!el) return;
  const show = exActive() && ['playing', 'paused', 'reward', 'route', 'shop', 'weapon'].includes(state) && window.innerHeight > window.innerWidth && window.innerWidth < 700;
  el.style.display = show ? 'block' : 'none';
}
function exHudTick() {
  const hud = document.getElementById('ex-hud'); if (!hud) return;
  if (!exActive() || !['playing', 'paused'].includes(state)) { hud.style.display = 'none'; return; }
  hud.style.display = 'block';
  const stage = exStage() || {};
  exRotateTick();
  hud.innerHTML = `第 <b>${exActNo()}</b> 幕 · <b>${exStageNoInAct()}/3</b> · ${stage.kind === 'boss' ? 'BOSS' : '区域'} · 废料 <b>${EX_RUN.scrap}</b> · 核心 <b>+${EX_RUN.coresEarned}</b>`;
}
/* ---------------- Phase 3 audio event wiring ---------------- */
function exAudioTick() {
  if (!exActive() || state !== 'playing' || !boss || !boss.active || boss.dead) return;
  const key = String(EX_RUN.id || EX_RUN.seed) + ':' + EX_RUN.stageIndex;
  if (EX_AUDIO.bossKey !== key) { EX_AUDIO.bossKey = key; EX_AUDIO.bossStage = 1; }
  const ratio = boss.hp / Math.max(1, boss.max);
  const stage = ratio < .32 ? 3 : ratio < .68 ? 2 : 1;
  if (stage > EX_AUDIO.bossStage) {
    for (let s = Math.max(2, EX_AUDIO.bossStage + 1); s <= stage; s++) exSfx('bossPhase', s);
    EX_AUDIO.bossStage = stage;
    notice = (level.bossName || 'Boss') + ' · 阶段 ' + stage + ' · 攻击节奏加快';
    noticeTime = 2.2;
  }
}
const exAudioFireBase = fireBullet;
fireBullet = function (...args) {
  const before = new Set(bullets), result = exAudioFireBase(...args);
  if (exActive() && result !== false && bullets.some(b => !before.has(b))) exSfx('fire');
  return result;
};
const exAudioHitBase = rogueOnProjectileHit;
rogueOnProjectileHit = function (b, e) {
  const result = exAudioHitBase(b, e);
  if (exActive() && e) exSfx('hit');
  return result;
};
const exAudioKillBase = dieEnemy;
dieEnemy = function (e) {
  const before = kills, result = exAudioKillBase(e);
  if (exActive() && kills > before) exSfx('kill');
  return result;
};
const exAudioDamageBase = damage;
damage = function (...args) {
  const before = player ? player.hp : 0, result = exAudioDamageBase(...args);
  if (exActive() && player && player.hp < before) exSfx('hurt');
  return result;
};
const exAudioMoveBase = movePlayerStable;
movePlayerStable = function (...args) {
  const canJump = player && (player.ground || player.coyote > 0), beforeVy = player ? player.vy : 0;
  const result = exAudioMoveBase(...args);
  if (exActive() && canJump && beforeVy > -250 && player.vy <= -250) exSfx('jump');
  return result;
};
const exAudioCoinsBase = addCoins;
addCoins = function (...args) {
  const before = totalCoins, result = exAudioCoinsBase(...args);
  if (exActive() && totalCoins > before) exSfx('pickup');
  return result;
};
const exAudioBossWarnBase = archetypeBeginAction;
archetypeBeginAction = function (...args) {
  const result = exAudioBossWarnBase(...args);
  if (exActive() && boss && boss.active && !boss.dead) exSfx('bossWarn', bossArchetype ? bossArchetype.stage : 1);
  return result;
};
const exAudioBossCommitBase = archetypeCommit;
archetypeCommit = function (...args) {
  const result = exAudioBossCommitBase(...args);
  if (exActive() && boss && boss.active && !boss.dead) exSfx('bossWarn', 4);
  return result;
};

/* boot */
exInjectUI();
if (save.activeRun) exLoadRun();
exRenderHub();
try { window.addEventListener('resize', exRotateTick); exRotateTick(); } catch (e) {}
/* show migration notice once */
if (EX_MIGRATED) {
  setTimeout(() => {
    if (typeof notice !== 'undefined') { notice = '存档已升级到 v4：旧关卡强化已折算为核心，旧武器改装已折算为金币'; noticeTime = 5; }
  }, 800);
}
