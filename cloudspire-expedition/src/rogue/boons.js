/* Sole owner of expedition boon definitions, derived values and effects. */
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
  { id: 'edge', name: '延展刀锋', rarity: 'common', tags: ['近战'], max: 2, mods: { reach: 6, meleePower: .05 }, desc: '近战范围 +6、近战伤害 +5% / 层' },
  { id: 'charge', name: '应急电容', rarity: 'rare', tags: ['资源'], max: 2, mods: { regenEnergy: 2 }, desc: '每秒恢复 2 能量 / 层' },
  { id: 'lastshot', name: '最后通牒', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '弹匣最后一发伤害 +150%', hook: 'lastShot' },
  { id: 'critchain', name: '暴击连锁', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '暴击击杀引发小范围爆炸', hook: 'critChain' },
  { id: 'multishot', name: '多重射击', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '每次成功发射额外1发同伤弹丸，不额外耗弹', hook: 'multishot' },
  { id: 'thorns', name: '反震护盾', rarity: 'rare', tags: ['生存'], max: 1, mods: {}, desc: '护盾/无敌挡下攻击时释放95范围、3伤害冲击波；冷却0.8秒', hook: 'thorns' },
  { id: 'lowhp', name: '背水一战', rarity: 'epic', tags: ['生存', '火力'], max: 1, mods: {}, desc: '装甲 ≤2 时伤害 +45%', hook: 'lowhp' },
  { id: 'execute', name: '处决协议', rarity: 'epic', tags: ['近战'], max: 1, mods: {}, desc: '近战直接命中击杀重置近战冷却', hook: 'execute' },
  { id: 'companion', name: '僚机无人机', rarity: 'epic', tags: ['召唤'], max: 1, mods: {}, desc: '每关开始部署一架自动炮台', hook: 'companion' },
  { id: 'lifesteal', name: '汲能弹头', rarity: 'rare', tags: ['生存', '火力'], max: 2, mods: {}, desc: '击杀回复1装甲；冷却8秒，第二层降至4秒（战斗计时）', hook: 'lifesteal' },
  { id: 'glass', name: '玻璃大炮', rarity: 'legendary', tags: ['火力'], max: 1, mods: { power: .35, hp: -2 }, desc: '伤害 +35%，最大装甲 -2' },
  { id: 'overclock', name: '超载核心', rarity: 'rare', tags: ['机动', '火力'], max: 2, mods: {}, desc: '持续型技能时间 +25% / 层；瞬发效果不变', hook: 'overclock' },
  { id: 'pierce', name: '穿甲弹芯', rarity: 'rare', tags: ['火力'], max: 1, mods: {}, desc: '普通枪弹额外穿透1个目标；固有贯穿枪保持原效果', hook: 'pierce' },
  { id: 'explosive', name: '爆裂弹头', rarity: 'epic', tags: ['火力'], max: 1, mods: {}, desc: '命中触发 40 范围小爆炸（40% 伤害）', hook: 'explosive' },
  { id: 'burn', name: '燃烧弹头', rarity: 'rare', tags: ['火力'], max: 1, mods: {}, desc: '命中施加 3 秒灼烧（1/秒）', hook: 'burn' },
  { id: 'frost', name: '霜冻弹头', rarity: 'rare', tags: ['火力', '生存'], max: 1, mods: {}, desc: '命中减速目标 1.2 秒', hook: 'frost' },
  { id: 'poison', name: '毒液弹头', rarity: 'rare', tags: ['火力'], max: 1, mods: {}, desc: '命中施加 4 秒中毒（0.8/秒）', hook: 'poison' },
  { id: 'shieldstart', name: '预载护盾', rarity: 'rare', tags: ['生存'], max: 1, mods: {}, desc: '每关开始获得 3 秒护盾', hook: 'shieldstart' },
  { id: 'revive', name: '涅槃协议', rarity: 'legendary', tags: ['生存'], max: 1, mods: {}, desc: '本局一次濒死复苏（恢复 3 甲）', hook: 'revive' },
  { id: 'armorconvert', name: '装甲转化', rarity: 'epic', tags: ['生存', '火力'], max: 1, mods: { power: .3, hp: -2 }, desc: '伤害 +30%，最大装甲 -2' },
  { id: 'sniper', name: '远距校准', rarity: 'rare', tags: ['火力'], max: 2, mods: {}, desc: '射弹离枪口至少160距离时，伤害 +12% / 层', hook: 'sniper' },
  { id: 'frenzy', name: '狂热', rarity: 'rare', tags: ['火力', '机动'], max: 2, mods: {}, desc: '击杀后4秒攻击间隔 -7% / 层；再击杀刷新', hook: 'frenzy' },
  { id: 'lucky', name: '幸运协议', rarity: 'rare', tags: ['资源'], max: 1, mods: {}, desc: '奖励词条稀有度权重提高', hook: 'lucky' },
  { id: 'discount', name: '黑市折扣', rarity: 'rare', tags: ['资源'], max: 1, mods: {}, desc: '局内商店价格 -20%', hook: 'discount' },
  { id: 'reroll', name: '重掷核心', rarity: 'rare', tags: ['资源'], max: 1, mods: {}, desc: '本局获得 1 次奖励重掷', hook: 'reroll' },
  { id: 'jump', name: '气动跳跃', rarity: 'common', tags: ['机动'], max: 2, mods: { jump: .07 }, desc: '起跳速度 +7% / 层' },
  { id: 'graze', name: '擦弹充能', rarity: 'rare', tags: ['资源'], max: 2, mods: {}, desc: '敌弹从身边22距离掠过时 +2 能量 / 层；每弹一次，间隔0.25秒', hook: 'graze' },
  { id: 'guard', name: '格挡装甲', rarity: 'rare', tags: ['生存', '近战'], max: 2, mods: { hp: 1, parry: 1 }, desc: '最大装甲 +1、消弹能量 +1 / 层' },
  { id: 'precision', name: '精密射击', rarity: 'rare', tags: ['火力'], max: 2, mods: {}, desc: '站定时暴击率 +8% / 层', hook: 'precision' },
  { id: 'scavenger', name: '拾荒者', rarity: 'common', tags: ['资源'], max: 2, mods: { magnet: 40 }, desc: '吸引40距离内的金币拾取物 / 层' },
  { id: 'melee_focus', name: '近战专精', rarity: 'rare', tags: ['近战'], max: 2, mods: { reach: 4, meleePower: .05 }, desc: '近战范围 +4、近战伤害 +5% / 层' }
];
const EX_RARITY = Object.freeze({ common: .5, rare: .3, epic: .15, legendary: .05 });
for(const b of EX_BOONS)b.school=b.tags.some(t=>t==='近战'||t==='召唤')?'近战召唤':b.tags[0];

const EX_BOON_ZERO_TIMERS=Object.freeze({lifesteal:0,thorns:0,frenzy:0,graze:0});
let EX_BOON_SOURCE=null;
function exWithBoonSource(kind,critical,action){const prior=EX_BOON_SOURCE;EX_BOON_SOURCE={kind,critical:!!critical};try{return action();}finally{EX_BOON_SOURCE=prior;}}
function exBoonRecordMeleeCrit(critical){if(EX_BOON_SOURCE?.kind==='melee')EX_BOON_SOURCE.critical=!!critical;}
function exBoonCount(id,list=EX_RUN?.boons||[]){return list.filter(x=>x===id).length;}
function exBoonTimers(){return EX_RUN?.boonTimers||EX_BOON_ZERO_TIMERS;}
function exSetBoonTimer(id,seconds){if(!EX_RUN)return;EX_RUN.boonTimers={...EX_BOON_ZERO_TIMERS,...EX_RUN.boonTimers,[id]:seconds};}
function exBoonStats(list=EX_RUN?.boons||[]){
 const mods={power:0,haste:0,hp:0,speed:0,crit:0,energy:0,parry:0,gold:0,reach:0,regenEnergy:0,regenArmor:0,meleePower:0,jump:0,magnet:0};
 for(const id of list){const b=EX_BOONS.find(b=>b.id===id);if(b)for(const [k,v]of Object.entries(b.mods))mods[k]=(mods[k]||0)+v;}
 return mods;
}
function exDrawBoon(pool,random=exFlowRandom,lucky=false){
 const rarities=Object.keys(EX_RARITY).filter(r=>pool.some(b=>b.rarity===r));if(!rarities.length)return null;
 const weight=r=>Math.round(EX_RARITY[r]*100)*(lucky&&r!=='common'?1.6:1);
 let roll=random()*rarities.reduce((n,r)=>n+weight(r),0),rarity=rarities.at(-1);
 for(const r of rarities){roll-=weight(r);if(roll<0){rarity=r;break;}}
 const tier=pool.filter(b=>b.rarity===rarity);return tier[Math.min(tier.length-1,Math.floor(random()*tier.length))];
}
function exBoonPreview(b,list=EX_RUN?.boons||[]){
 const n=exBoonCount(b.id,list),m=Math.min(b.max,n+1),labels={power:'伤害',haste:'攻击间隔减少',hp:'最大装甲',speed:'移动速度',crit:'暴击率',energy:'击杀能量',parry:'消弹能量',gold:'废料收益',reach:'近战范围',regenEnergy:'每秒能量',regenArmor:'每秒装甲',meleePower:'近战伤害',jump:'起跳速度',magnet:'吸引距离'};
 const percents=['power','haste','speed','crit','gold','meleePower','jump'];
 const fixed=(v,pct)=>((v>=0?'+':'')+Number(v.toFixed(2))+(pct?'%':''));
 /* One label, two numbers: “攻击间隔减少 +0% → +7%” reads better than repeating the phrase. */
 if(b.id==='lifesteal')return n?'击杀回复 1 甲 / '+(8/n).toFixed(2)+'秒 → 1 甲 / '+(8/m).toFixed(2)+'秒':'未启用 → 击杀回复 1 甲 / '+(8/m).toFixed(2)+'秒冷却';
 if(b.id==='sniper')return '远距伤害 +'+12*n+'% → +'+12*m+'%';
 if(b.id==='frenzy')return '击杀后间隔 -'+7*n+'% → -'+7*m+'% / 4秒';
 if(b.id==='precision')return '站定暴击 +'+8*n+'% → +'+8*m+'%';
 if(b.id==='graze')return '每次擦弹 +'+2*n+' → +'+2*m+' 能量';
 const stats=Object.entries(b.mods).map(([k,v])=>labels[k]+' '+fixed(v*n*(percents.includes(k)?100:1),percents.includes(k))+' → '+fixed(v*m*(percents.includes(k)?100:1),percents.includes(k)));
 return stats.length?stats.join(' / '):(n?b.desc:'未启用 → '+b.desc);
}
function exBoonOnFire(fresh,origin){
 for(const b of fresh){b.exBoonOrigin=origin;if(exBoonCount('pierce')&&!b.pierce)b.exBoonPierce=1;}
 if(!exBoonCount('multishot')||!fresh.length||bullets.length>=700)return;
 const b=fresh[0],angle=Math.atan2(b.vy,b.vx)+.07,sp=Math.hypot(b.vx,b.vy);
 const child={...b,vx:Math.cos(angle)*sp,vy:Math.sin(angle)*sp,rogueBaseAngle:(b.rogueBaseAngle??angle)+.07,hitSet:new Set(),multishotChild:true};
 // Per-projectile clocks must be independent. The shotgun suppression group is
 // deliberately shared by a trigger; target references remain real targets.
 if(b.anchorMine)child.anchorMine={...b.anchorMine};
 for(const key of ['variantVelocity','clockVelocity'])if(Array.isArray(b[key]))child[key]=b[key].slice();
 bullets.push(child);
}
function exBoonImpactScale(b){
 if(!exActive()||!b.exBoonOrigin)return 1;
 return Math.hypot(b.x+b.w/2-b.exBoonOrigin.x,b.y+b.h/2-b.exBoonOrigin.y)>=160?1+.12*exBoonCount('sniper'):1;
}
function exBoonConsumePierce(b){if(b.pierce)return;if((b.exBoonPierce||0)>0)b.exBoonPierce--;else b.life=0;}
function exBoonOnHit(b,e){
 if(exBoonCount('explosive')&&!b.exExploded){b.exExploded=true;exAreaAt(e.x+e.w/2,e.y+e.h/2,40,Math.max(0,(b.lastImpactDamage??b.dmg??0)*.4),e.hp<=0?e:null);}
 if(e.dead||e.hp<=0)return;
 if(exBoonCount('burn'))rogueAttackDOT(e,'burn',1,3,6);
 if(exBoonCount('poison'))rogueAttackDOT(e,'poison',.8,4,6);
 if(exBoonCount('frost'))e.rogueFrost=Math.max(e.rogueFrost||0,1.2);
}
function exBoonOnKill(e){
 const source=EX_BOON_SOURCE;
 if(exBoonCount('critchain')&&['projectile','melee'].includes(source?.kind)&&source.critical)exAreaAt(e.x+e.w/2,e.y+e.h/2,60,2);
 if(exBoonCount('execute')&&source?.kind==='melee')meleeCooldown=0;
 const steal=exBoonCount('lifesteal');if(steal&&exBoonTimers().lifesteal<=0){player.hp=Math.min(player.maxHp,player.hp+1);exSetBoonTimer('lifesteal',8/steal);}
 if(exBoonCount('frenzy'))exSetBoonTimer('frenzy',4);
}
function exBoonThorns(){
 if(state!=='playing'||!exBoonCount('thorns')||exBoonTimers().thorns>0)return;
 exSetBoonTimer('thorns',.8);exAreaAt(player.x+7,player.y+11,95,3);
}
function exBoonExtendSkill(existing,before){
 if(!exActive())return;const scale=1+.25*exBoonCount('overclock');if(scale===1)return;
 const extend=(value,old)=>value>old?value+(value-old)*(scale-1):value;
 overdrive=extend(overdrive,before.overdrive);player.shield=extend(player.shield,before.shield);player.inv=extend(player.inv,before.inv);rogueDash=extend(rogueDash,before.dash);
 for(const key of ['blade','gravity','decoy','slow'])rogueTimers[key]=extend(rogueTimers[key],before[key]);
 for(const d of rogueDeploys)if(!existing.has(d)&&d.kind!=='meteor')d.life*=scale;
}
function exBoonFrame(dt){
 if(!exActive()||state!=='playing'||!Number.isFinite(dt)||dt<=0)return;
 if(EX_RUN.boonTimers)for(const k of Object.keys(EX_BOON_ZERO_TIMERS))EX_RUN.boonTimers[k]=Math.max(0,(EX_RUN.boonTimers[k]||0)-dt);
 const graze=exBoonCount('graze');if(graze)for(const b of shots){
  if(b.life<=0||b.exGrazed||hit(player,b))continue;
  const dx=Math.max(player.x-b.x-b.w,b.x-player.x-player.w,0),dy=Math.max(player.y-b.y-b.h,b.y-player.y-player.h,0);
  if(Math.hypot(dx,dy)<=22&&exBoonTimers().graze<=0){b.exGrazed=true;addCharge(2*graze);exSetBoonTimer('graze',.25);}
 }
 const radius=exBoonStats().magnet;if(radius)for(const p of pickups)if(!p.taken&&p.type==='coin'){
  const dx=player.x+7-p.x,dy=player.y+11-p.y,d=Math.hypot(dx,dy);if(d>0&&d<radius){const move=Math.min(d,130*dt);p.x+=dx/d*move;p.y+=dy/d*move;}
 }
}
