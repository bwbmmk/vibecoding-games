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
