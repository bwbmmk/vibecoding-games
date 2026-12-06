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
