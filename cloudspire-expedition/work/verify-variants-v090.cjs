/* Independent acceptance tests against the generated game HTML. Hook-specific
 * scenarios and full-update collision scenarios are distinguished in the report. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const PLAN=[
 ['pistol','命中回能','基础命中后charge增加1'],
 ['revolver','击退破甲','普通敌位移且得到3秒标记'],
 ['micro','连续升温','重复射击散布增大，停火后热量下降'],
 ['wisp','残血追踪','舍近满血敌，追踪远处低血敌'],
 ['skipjack','反弹改向','首次平台反弹后朝敌转向并改直飞'],
 ['halo','环绕甩出','0.5秒前环绕，之后有限速度切线直飞'],
 ['discgun','回程再命中','回程清集合一次；随后不反复清空'],
 ['backup_scatter','两拍扇形','首拍与延迟拍不同时间生成'],
 ['triad','三连角度','三发分别直射、斜上、斜下'],
 ['lightpen','命中辅助','先命中留标记，再发射朝标记修正'],
 ['seedgun','追近地雷','武装后朝近敌追移而非原地等待'],
 ['sparkgun','解围链','电链选择更靠近玩家的威胁而非只离首敌近'],
 ['ripplegun','波浪停顿','中途暂停，然后继续飞行'],
 ['torchgun','焊炬消弹','消除可抵消敌弹，自身消失；不可抵消弹保留'],
 ['coldshot','二次破冰','首击冻结，二击解除并追加破冰伤害'],
 ['dartgun','毒传染','对中毒目标再命中后近邻获得毒状态'],
 ['twingun','命中分裂','空飞不自动分裂，命中生成定向子弹'],
 ['borer','钻头停留','首中暂停，然后继续；同目标不无限触发'],
 ['flashcap','蓄能重瞄','蓄能后选敌改向，飞出后不持续追踪'],
 ['clapgun','到期推退','到期时范围推退，而非只直接命中推退'],
 ['pocket_cluster','集束收放','子弹先向爆心收束，再朝外发散'],
 ['suture','针弹换目标','首中后指向另一敌；每弹最多换向一次'],
 ['siphon','维修回收','命中不立即治疗，维修弹回到玩家后治疗'],
 ['flaregun','黏附延爆','命中不立即爆炸，跟随目标后延迟引爆']
];
const crypto=require('node:crypto'),{makeGame,html}=require('./harness-v050.cjs'),results=[];
function g(id='pistol'){const x=makeGame();x.sandbox.Math=Object.create(Math);x.sandbox.Math.random=()=>.5;x.run(`begin();enemies=[];hazards=[];platformList=[];boss.active=false;player.x=100;player.y=100;player.dir=1;player.hp=2;combatSlot='secondary';save.secondary=${JSON.stringify(id)};variantObjects=[];variantMark=null;bullets=[];shots=[];tick=1;`);return x;}
let targetSerial=1000;
function enemy(x,name,px,py,hp=100){x.run(`var ${name}={id:${targetSerial++},type:'elite',x:${px},y:${py},w:18,h:22,hp:${hp},maxHp:${hp},stun:9,coin:0,dead:false};enemies.push(${name});`);}
function check(name,fn){try{fn();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.stack||String(e)});}}
function near(a,b,tol=1e-7){assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);}
function fire(x){assert.notEqual(x.run('fireBullet(0)'),false);assert.ok(x.run('bullets.length>0'));}
function step(x,dt){x.run(`tick+=${dt};rogueProjectileStep(${dt});`);}
function hitHook(x,b='b',e='e'){x.run(`${e}.hp-=${b}.dmg;${b}.hitSet.add(${e}.id);rogueOnProjectileHit(${b},${e});`);}
check('01 pistol 命中回1能量',()=>{const x=g('pistol');enemy(x,'e',200,100);fire(x);x.run('var b=bullets[0];charge=10');hitHook(x);near(x.run('charge'),11);});
check('02 revolver 击退与后续破甲',()=>{const x=g('revolver');enemy(x,'e',200,100);fire(x);x.run('var b=bullets[0];var oldX=e.x');hitHook(x);assert.ok(x.run('e.x>oldX&&e.rogueMarked===3'));const hp=x.run('e.hp');x.run("rogueOnProjectileHit({...b,roguePerk:'',dmg:4},e)");near(x.run('e.hp'),hp-1);});
check('03 micro 连射升温与停火冷却',()=>{const x=g('micro');x.sandbox.Math.random=()=>.9;fire(x);const spread=x.run('Math.abs(Math.atan2(bullets[0].vy,bullets[0].vx))');x.run('ammoFor().rounds=100;ammoFor().remaining=0;for(var i=0;i<6;i++)fireBullet(0)');assert.ok(x.run('Math.abs(Math.atan2(bullets.at(-1).vy,bullets.at(-1).vx))')>spread);const heat=x.run('rogueMicroHeat');step(x,.5);assert.ok(x.run('rogueMicroHeat')<heat);});
check('04 wisp 舍近满血追残血',()=>{const x=g('wisp');enemy(x,'nearEnemy',180,70,100);enemy(x,'lowEnemy',240,180,1);fire(x);step(x,.06);assert.ok(x.run('bullets[0].vy>0'));});
check('05 skipjack 首反弹转敌后直飞',()=>{const x=g('skipjack');enemy(x,'e',160,180);fire(x);x.run('var b=bullets[0];b.x=100;b.y=100;b.vx=400;b.vy=0;platformList=[{x:105,y:90,w:5,h:30}]');step(x,.02);assert.equal(x.run('b.roguePattern'),'straight');assert.ok(x.run('b.vy>0'));});
check('06 halo 半秒环绕后切线释放',()=>{const x=g('halo');fire(x);step(x,.1);assert.ok(x.run("bullets.every(b=>b.roguePattern==='orbit')"));step(x,.4);assert.ok(x.run("bullets.every(b=>b.roguePattern==='straight'&&Math.hypot(b.vx,b.vy)>200)"));});
check('07 discgun 回程仅恢复一次命中资格',()=>{const x=g('discgun');fire(x);x.run('var b=bullets[0];b.x=220;b.y=100;b.hitSet.add(77);b.rogueAge=.37');step(x,.02);assert.equal(x.run('b.hitSet.size'),0);assert.equal(x.run('b.pierce'),true);x.run('b.hitSet.add(77)');step(x,.02);assert.equal(x.run('b.hitSet.size'),1);assert.ok(x.run('b.vx<0'));});
check('08 backup_scatter 两拍延迟与休眠',()=>{const x=g('backup_scatter');fire(x);assert.equal(x.run('bullets.length'),4);assert.equal(x.run('bullets.filter(b=>b.rogueDormant).length'),2);step(x,.06);assert.equal(x.run('bullets.filter(b=>b.rogueDormant).length'),2);step(x,.07);assert.equal(x.run('bullets.filter(b=>b.rogueDormant).length'),0);assert.ok(x.run('bullets.every(b=>Math.hypot(b.vx,b.vy)>0)'));});
check('09 triad 三连角度直上下一组',()=>{const x=g('triad');fire(x);const a=x.run('Math.atan2(bullets.at(-1).vy,bullets.at(-1).vx)');x.run('tick+=.06;burstLeft=2');fire(x);const b=x.run('Math.atan2(bullets.at(-1).vy,bullets.at(-1).vx)');x.run('tick+=.06;burstLeft=2');fire(x);const c=x.run('Math.atan2(bullets.at(-1).vy,bullets.at(-1).vx)');near(a,0);assert.ok(b<-.2&&c>.2);});
check('10 lightpen 标记辅助下一束并消费',()=>{const x=g('lightpen');enemy(x,'e',230,140);fire(x);x.run('var b=bullets[0]');hitHook(x);assert.equal(x.run('variantMark===e'),true);fire(x);assert.ok(x.run('bullets.at(-1).vy>0'));assert.equal(x.run('variantMark'),null);});
check('11 seedgun 武装后追近敌',()=>{const x=g('seedgun');enemy(x,'e',190,140);fire(x);x.run('var b=bullets[0];b.x=130;b.y=110;b.rogueAge=.39');step(x,.02);near(x.run('Math.hypot(b.vx,b.vy)'),90);assert.ok(x.run('b.vx>0&&b.vy>0&&!b.rogueDetonated'));});
check('12 sparkgun 链优先解围敌',()=>{const x=g('sparkgun');enemy(x,'e',210,100);enemy(x,'nearSource',230,100);enemy(x,'nearPlayer',150,100);fire(x);x.run('var b=bullets[0];var links=[];var saveFX=rogueAttackFXAdd;rogueAttackFXAdd=function(...args){if(args[5]!==null&&args[5]!==undefined)links.push(args);return saveFX(...args)}');hitHook(x);near(x.run('links[0][5]'),159);});
check('13 ripplegun 波浪停顿后恢复',()=>{const x=g('ripplegun');fire(x);x.run('var b=bullets[0]');step(x,.21);near(x.run('Math.hypot(b.vx,b.vy)'),0);step(x,.18);assert.ok(x.run('Math.hypot(b.vx,b.vy)>200'));});
check('14 torchgun 抵消普通弹且保留不可消弹',()=>{const x=g('torchgun');fire(x);x.run('var b=bullets[0];shots=[{x:b.x+2,y:b.y,w:3,h:3,vx:0,vy:0,life:1},{x:b.x+2,y:b.y,w:3,h:3,vx:0,vy:0,life:1,unparryable:true}]');step(x,.02);assert.equal(x.run('shots.length'),1);assert.equal(x.run('shots[0].unparryable'),true);assert.equal(x.run('b.life'),0);});
check('15 coldshot 首击冻结二击破冰',()=>{const x=g('coldshot');enemy(x,'e',200,100);fire(x);x.run('var b=bullets[0]');hitHook(x);assert.ok(x.run('e.rogueFrost>0'));const hp=x.run('e.hp');fire(x);x.run('b=bullets.at(-1)');hitHook(x);near(x.run('e.hp'),hp-2*x.run('b.dmg'));near(x.run('e.rogueFrost'),0);near(x.run('e.stun'),0);});
check('16 dartgun 二击中毒目标传播近邻',()=>{const x=g('dartgun');enemy(x,'e',200,100);enemy(x,'other',245,100);fire(x);x.run('var b=bullets[0]');hitHook(x);assert.equal(x.run('!!other.rogueDots?.poison'),false);fire(x);x.run('b=bullets.at(-1)');hitHook(x);assert.equal(x.run('!!other.rogueDots?.poison'),true);});
check('17 twingun 空飞不分裂命中才分流',()=>{const x=g('twingun');enemy(x,'e',200,100);enemy(x,'upper',230,60);enemy(x,'lower',230,140);fire(x);x.run('var b=bullets[0]');step(x,.3);assert.equal(x.run('bullets.length'),1);hitHook(x);assert.equal(x.run('bullets.length'),3);assert.ok(x.run('bullets.slice(1).some(b=>b.vy<0)&&bullets.slice(1).some(b=>b.vy>0)'));const count=x.run('bullets.length');x.run('rogueOnProjectileHit(b,e)');assert.equal(x.run('bullets.length'),count);});
check('18 borer 首击停钻恢复且不重复停留',()=>{const x=g('borer');enemy(x,'e',200,100);fire(x);x.run('var b=bullets[0]');hitHook(x);near(x.run('Math.hypot(b.vx,b.vy)'),0);step(x,.08);near(x.run('Math.hypot(b.vx,b.vy)'),0);step(x,.09);assert.ok(x.run('b.vx>200'));x.run('rogueOnProjectileHit(b,e)');near(x.run('b.variantWait'),0);});
check('19 flashcap 蓄能后重瞄仅一次',()=>{const x=g('flashcap');enemy(x,'e',230,170);fire(x);x.run('var b=bullets[0]');step(x,.1);assert.equal(x.run('b.rogueDormant'),true);step(x,.13);assert.ok(x.run('b.vy>0'));const angle=x.run('Math.atan2(b.vy,b.vx)');x.run('e.y=0');step(x,.02);near(x.run('Math.atan2(b.vy,b.vx)'),angle);});
check('20 clapgun 到期范围推退且仅触发一次',()=>{const x=g('clapgun');enemy(x,'e',170,100);fire(x);x.run('var b=bullets[0];b.x=150;b.y=110;b.life=.01;var old=e.x');step(x,.02);assert.ok(x.run('e.x>old'));const xpos=x.run('e.x');step(x,.02);near(x.run('e.x'),xpos);});
check('21 pocket_cluster 子弹先收再放',()=>{const x=g('pocket_cluster');enemy(x,'e',200,100);fire(x);x.run('var b=bullets[0]');hitHook(x);assert.equal(x.run('bullets.length'),8);assert.ok(x.run('bullets.slice(1).every(c=>c.variantFold>0&&c.vx*c.variantVelocity[0]+c.vy*c.variantVelocity[1]<0)'));step(x,.13);assert.ok(x.run('bullets.slice(1).every(c=>c.variantFold===0&&c.vx*c.variantVelocity[0]+c.vy*c.variantVelocity[1]>0)'));});
check('22 suture 首击转向另一目标仅一次',()=>{const x=g('suture');enemy(x,'e',200,100);enemy(x,'other',230,170);fire(x);x.run('var b=bullets[0]');hitHook(x);assert.ok(x.run('b.vy>0&&b.variantRedirected'));const angle=x.run('Math.atan2(b.vy,b.vx)');x.run('other.y=0;rogueOnProjectileHit(b,e)');near(x.run('Math.atan2(b.vy,b.vx)'),angle);});
check('23 siphon 命中不回血收回才维修',()=>{const x=g('siphon');enemy(x,'e',230,100);fire(x);x.run('var b=bullets[0];var hp=player.hp');hitHook(x);near(x.run('player.hp'),x.run('hp'));assert.equal(x.run('variantObjects[0].kind'),'repair');x.run('variantObjects[0].x=player.x+7;variantObjects[0].y=player.y+11');step(x,.01);near(x.run('player.hp'),x.run('hp')+.3);assert.equal(x.run('variantObjects.length'),0);});
check('24 flaregun 黏附延迟跟随且一次爆炸',()=>{const x=g('flaregun');enemy(x,'e',200,100);enemy(x,'nearby',225,100);fire(x);x.run('var b=bullets[0];var otherHP=nearby.hp');hitHook(x);near(x.run('nearby.hp'),x.run('otherHP'));assert.equal(x.run('variantObjects[0].kind'),'flare');x.run('e.x+=10');step(x,.2);near(x.run('variantObjects[0].x'),x.run('e.x+e.w/2'));step(x,.26);assert.ok(x.run('nearby.hp<otherHP'));const hp=x.run('nearby.hp');step(x,.1);near(x.run('nearby.hp'),hp);assert.equal(x.run('variantObjects.length'),0);});
check('25 所有24副枪空仓不派生',()=>{const x=g();const ids=JSON.parse(x.run("JSON.stringify(WEAPONS.filter(w=>w.slot==='secondary').map(w=>w.id))"));assert.equal(ids.length,24);for(const id of ids){x.run(`save.secondary=${JSON.stringify(id)};bullets=[];variantObjects=[];ammoFor().rounds=0;ammoFor().remaining=0;`);assert.equal(x.run('fireBullet(0)'),false,id);assert.equal(x.run('bullets.length'),0,id);assert.equal(x.run('variantObjects.length'),0,id);}});
check('26 暂停冻结延迟/黏附/维修/标记状态',()=>{const x=g('flaregun');enemy(x,'e',200,100);fire(x);x.run('var b=bullets[0]');hitHook(x);x.run("variantAdd({kind:'repair',x:400,y:100,life:2,amount:.3});variantMark=e;state='paused';var snapshot=JSON.stringify({objects:variantObjects,bullets:bullets.map(b=>[b.x,b.y,b.life,b.rogueAge]),mark:variantMark.id,tick})");x.run('update(.5)');assert.equal(x.run('JSON.stringify({objects:variantObjects,bullets:bullets.map(b=>[b.x,b.y,b.life,b.rogueAge]),mark:variantMark.id,tick})'),x.run('snapshot'));});
check('27 实际主更新同target穿透弹命中去重',()=>{const x=g('borer');enemy(x,'e',130,100);fire(x);x.run('var b=bullets[0];b.x=e.x+2;b.y=e.y+2;b.vx=b.vy=0;b.rogueSpeed=0;var hp=e.hp;impactStop=0');x.run('update(.01)');const hp=x.run('e.hp');assert.ok(hp<x.run('hp'));x.run('impactStop=0;update(.01)');near(x.run('e.hp'),hp);});
check('28 附属物池48上限与弹丸700上限',()=>{const x=g('flaregun');x.run("for(var i=0;i<80;i++)variantAdd({kind:'repair',x:500,y:100,life:2,amount:.3})");assert.equal(x.run('variantObjects.length'),48);x.run("bullets=[];for(var i=0;i<710;i++)rogueAttackSpawn(100,100,0,100,1,1,'straight')");assert.equal(x.run('bullets.length'),700);x.run("rogueAttackChildren({...bullets[0],rogueSpawned:false,roguePattern:'cluster'},7,true)");assert.equal(x.run('bullets.length'),700);});
check('29 同一集束弹不得重复派生',()=>{const x=g('pocket_cluster');enemy(x,'e',200,100);fire(x);x.run('var b=bullets[0]');hitHook(x);const n=x.run('bullets.length');x.run('rogueOnProjectileHit(b,e);rogueAttackChildren(b,7,true)');assert.equal(x.run('bullets.length'),n);});
check('30 无命中不产生维修/黏附物',()=>{for(const id of ['siphon','flaregun']){const x=g(id);fire(x);for(let i=0;i<15;i++)step(x,.02);assert.equal(x.run('variantObjects.length'),0,id);}});
check('31 真实碰撞延迟弹休眠不伤敌唤醒才命中',()=>{const x=g('backup_scatter');enemy(x,'e',150,100);fire(x);x.run('bullets=bullets.filter(b=>b.rogueDormant);for(var b of bullets){b.x=e.x+2;b.y=e.y+2;b.variantVelocity=[0,0];}var hp=e.hp;impactStop=0;update(.01)');near(x.run('e.hp'),x.run('hp'));x.run('for(var b of bullets)b.variantWait=.001;impactStop=0;update(.01)');assert.ok(x.run('e.hp<hp'));});
check('32 真实碰撞充能休眠不贴脸伤敌',()=>{const x=g('flashcap');enemy(x,'e',150,100);fire(x);x.run('var b=bullets[0];b.x=e.x+2;b.y=e.y+2;var hp=e.hp;impactStop=0;update(.01)');near(x.run('e.hp'),x.run('hp'));assert.equal(x.run('b.rogueDormant'),true);});
check('33 暂停冻结实际延迟弹与充能弹计时',()=>{const x=g('backup_scatter');fire(x);x.run("save.secondary='flashcap'");fire(x);step(x,.01);x.run("state='paused';var freeze=JSON.stringify(bullets.map(b=>({x:b.x,y:b.y,life:b.life,age:b.rogueAge,wait:b.variantWait,charge:b.rogueCharge,dormant:b.rogueDormant})));update(.5)");assert.equal(x.run('JSON.stringify(bullets.map(b=>({x:b.x,y:b.y,life:b.life,age:b.rogueAge,wait:b.variantWait,charge:b.rogueCharge,dormant:b.rogueDormant})))'),x.run('freeze'));});
check('34 实际update分裂子弹同帧排除首目标',()=>{const x=g('twingun');enemy(x,'e',150,100);fire(x);x.run('var b=bullets[0];b.dmg=10;b.criticalHit=false;b.x=e.x+2;b.y=e.y+2;b.vx=b.vy=0;var hp=e.hp;impactStop=0;update(.001)');near(x.run('e.hp'),90);assert.equal(x.run('bullets.length'),2);assert.equal(x.run('bullets.every(child=>child.hitSet.has(e.id))'),true);x.run('impactStop=0;update(.001)');near(x.run('e.hp'),90);});
check('35 实际update追近雷首帧休眠武装前不伤武装后只爆炸一次',()=>{const x=g('seedgun');enemy(x,'e',150,100);fire(x);assert.equal(x.run('bullets[0].rogueDormant'),true);x.run('var b=bullets[0];b.dmg=10;b.criticalHit=false;b.x=e.x+e.w/2;b.y=e.y+e.h/2;b.vx=b.vy=0;var hp=e.hp');for(let i=0;i<7;i++){x.run('impactStop=0;update(.05)');near(x.run('e.hp'),100);}x.run('impactStop=0;update(.04)');near(x.run('e.hp'),100);assert.ok(x.run('b.rogueAge<.4&&b.rogueDormant'));x.run('impactStop=0;update(.02)');near(x.run('e.hp'),90);assert.equal(x.run('bullets.includes(b)'),false);x.run('impactStop=0;update(.05)');near(x.run('e.hp'),90);});
const pass=results.filter(r=>r.pass).length,fail=results.length-pass,source=fs.readFileSync(path.join(__dirname,'secondary-variants-v090.js'));
let md='# 副武器差异验收\n\n'+`独立验收结果：${pass}/${results.length}通过，${fail}项失败。测试对象为当前实际生成的HTML，已加载全部主引擎与副武器包装。\n\n`;
md+='21项副武器差异建议由 equipment_art 代理策划；4项原有特性及新增17项游戏代码由主代理实现。本代理只编写独立测试与本报告，未修改游戏JS/HTML。\n\n';
md+='测试方法：每场景创建独立VM游戏，调用实际fireBullet与rogueProjectileStep；命中语义场景手动执行基础扣血/命中集合与实际rogueOnProjectileHit，避免把碰撞几何混入特效断言。第27、31、32场景使用完整update验证碰撞去重与延迟/充能弹休眠保护；第34、35场景也使用完整update复核Astra发现的两个阻断：分裂子弹在同一for-of遍历中不可再伤首目标、追近雷首帧至0.4秒武装前贴脸不可直接伤害。第34、35使用固定主弹伤害10和眩晕静止敌人，断言只承受10点而非主弹加子弹/直接命中加爆炸。这些纯碰撞/时序夹具显式清零impactStop，防止反馈短停让第二次update未执行而产生假通过，未更改游戏实现。第26、33场景使用完整update验证暂停冻结。测试不等于浏览器视觉/手感或完整通关。\n\n';
md+='| 场景 | 结果 |\n| --- | --- |\n'+results.map(r=>`| ${r.name} | ${r.pass?'通过':'失败'} |`).join('\n')+'\n\n';
if(fail){md+='## 实际失败\n\n';for(const r of results.filter(r=>!r.pass))md+='### '+r.name+'\n\n```text\n'+r.error+'\n```\n\n';}
md+='## 验收边界\n\n24副枪均有专属断言，另检查全24空仓无派生、暂停冻结、同目标命中去重、对象/弹丸数量上限、集束单次派生、无命中不产生维修/黏附物。数值与条件来自源码，不以武器数量、颜色或模型不同替代玩法检验。直接命中hook重复调用不属于合法主循环链路；其正常去重由主循环hitSet承担。\n\n';
md+='模块SHA-256：`'+crypto.createHash('sha256').update(source).digest('hex')+'`\n\n实际HTML SHA-256：`'+crypto.createHash('sha256').update(html).digest('hex')+'`\n';fs.mkdirSync('review/legacy-reports',{recursive:true});fs.writeFileSync(path.resolve(__dirname,'../review/legacy-reports/副武器差异验收.md'),md,'utf8');
for(const r of results)console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.pass?'':'\n'+r.error));console.log(`${pass}/${results.length} passed; ${fail} failed.`);if(fail)process.exitCode=1;
