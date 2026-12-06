/* Chassis locomotion and a single, readable precision-reload input. */
const FLIGHT_FRAMES={
 assault:   {speed:300,time:.18,cool:1.25,move:'战术翻滚',effect:'精准闪避后当前枪补入 2 发'},
 guard:     {speed:180,time:.24,cool:1.55,move:'架盾踏步',effect:'精准格挡后护盾延续 0.45 秒'},
 disruptor: {speed:255,time:.19,cool:1.35,move:'干扰滑步',effect:'精准闪避清除身边 65 距离的普通敌弹'},
 runner:    {speed:355,time:.20,cool:1.05,move:'游隼疾掠',effect:'空中闪避时抬升，可越过断口'},
 engineer:  {speed:240,time:.20,cool:1.4,move:'机械侧滑',effect:'精准闪避部署一座持续 2 秒的短时炮台'},
 comet:     {speed:315,time:.16,cool:1.25,move:'流星跃步',effect:'地面闪避会弹射起跳'},
 cryonaut:  {speed:265,time:.23,cool:1.45,move:'冰轨滑行',effect:'精准闪避使附近普通敌人冻结 1 秒'},
 medic:     {speed:265,time:.20,cool:1.5,move:'救援后撤',effect:'精准闪避修复 1 格装甲，冷却 6 秒'},
 duelist:   {speed:325,time:.15,cool:1.08,move:'剑舞换步',effect:'精准闪避重置近战冷却，反击窗口延至 1.6 秒'},
 anchor:    {speed:155,time:.25,cool:1.55,move:'锚步',effect:'精准闪避将邻近普通敌人拉近'},
 phantom:   {speed:350,time:.17,cool:1.35,move:'幻影穿行',effect:'在起点留下 0.85 秒诱饵'},
 reactor:   {speed:235,time:.21,cool:1.45,move:'新星蓄步',effect:'精准闪避额外充能 12 点'}
};
function flightFrame(){return FLIGHT_FRAMES[charDef().id]||FLIGHT_FRAMES.assault;}
function flightEvadeStart(){
 const id=charDef().id;
 if(id==='runner'&&!player.ground)player.vy=Math.min(player.vy,-105);
 if(id==='comet'&&player.ground){player.vy=-175;player.ground=false;player.stand=null;}
 if(id==='phantom'){rogueTimers.decoy=Math.max(rogueTimers.decoy,.85);rogueDeploys.push({kind:'decoy',x:player.x,y:player.y,life:.85});}
}
function flightEvadeSuccess(){
 const id=charDef().id;
 switch(id){
 case 'assault':{const a=ammoFor();if(!a.remaining)a.rounds=Math.min(gunHandling(weaponDef()).capacity,a.rounds+2);break;}
 case 'guard':player.shield=Math.max(player.shield,.45);break;
 case 'disruptor':shots=shots.filter(b=>b.unparryable||Math.hypot(b.x-player.x,b.y-player.y)>65);break;
 case 'engineer':rogueDeploys.push({kind:'turret',x:player.x,y:player.y+12,life:2,cool:0});break;
 case 'cryonaut':for(const e of variantNear(player.x,player.y,84))if(e!==boss)e.stun=Math.max(e.stun||0,1);break;
 case 'medic':if(tick>=combatPolish.nextMedic){player.hp=Math.min(player.maxHp,player.hp+1);combatPolish.nextMedic=tick+6;}break;
 case 'duelist':meleeCooldown=0;combatPolish.counterWindow=1.6;break;
 case 'anchor':for(const e of variantNear(player.x,player.y,100))variantPush(e,Math.sign(player.x-e.x)*18);break;
 case 'reactor':addCharge(12);break;
 }
}
const FLIGHT_BREECH={
 magazine:{at:.53,width:.15,label:'换匣',bonus:'校准弹',factor:1.32},
 cylinder:{at:.68,width:.17,label:'压弹',bonus:'强装弹',factor:1.48},
 coil:{at:.76,width:.13,label:'蓄压',bonus:'过充弹',factor:1.55},
 light:{at:.38,width:.20,label:'快装',bonus:'快拔弹',factor:1.25}
};
function flightBreech(w){
 if(['rail','revolver'].includes(w.id)||['beam','charge','drill','vortex'].includes(w.pattern))return FLIGHT_BREECH.coil;
 if(['spread','mine','explosive','cluster'].includes(w.pattern))return FLIGHT_BREECH.cylinder;
 return w.slot==='secondary'?FLIGHT_BREECH.light:FLIGHT_BREECH.magazine;
}
function flightReloadPress(){
 const w=weaponDef(),a=ammoFor(w);
 if(!a.remaining){startReload();return;}
 if(a.tapped)return;
 a.tapped=true;
 const p=flightBreech(w),progress=1-a.remaining/a.duration;
 if(progress<p.at||progress>p.at+p.width){notice='错过扣合点 · 正常装填';noticeTime=.6;return;}
 a.remaining=0;a.rounds=gunHandling(w).capacity;a.primed=true;
 cloudSfx('reloadDone');notice='精准'+p.label+' · 下一发'+p.bonus;noticeTime=.95;
}
function flightReloadMeter(){
 if(state!=='playing')return;
 const w=weaponDef(),a=ammoFor(w);if(!a.remaining)return;
 const x=player.x-7,y=player.y-15,p=flightBreech(w),width=28;
 rect(x-1,y-1,width+2,4,'#12202a');rect(x,y,width,2,'#6f7372');
 rect(x+p.at*width,y,p.width*width,2,a.tapped?'#9b8f83':'#ffd480');
 rect(x+Math.min(width-1,(1-a.remaining/a.duration)*width),y-1,1,4,'#fff2d8');
}
function flightSwingBase(w){
 if(['blast','quake','energy','execute'].includes(w.effect))return .42;
 if(['knife','quickblade','bloodfang','medicblade'].includes(w.id))return .20;
 if(['range','pull','chain'].includes(w.effect))return .33;
 return .28;
}

function flightSwingTime(w){
 const base=WEAPONS.find(item=>item.id===w.id);
 return Math.max(.12,flightSwingBase(w)*Math.min(1,w.rate/(base?.rate||w.rate)));
}
