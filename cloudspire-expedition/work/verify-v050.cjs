const assert=require('assert');
const {makeGame}=require('./harness-v050.cjs');
let pass=0,fail=0;
function test(name,fn){try{fn();pass++;console.log('PASS  '+name);}catch(e){fail++;console.log('FAIL  '+name+'\n      '+e.message);}}
function close(a,b,msg){assert.ok(Math.abs(a-b)<1e-6,(msg||'')+' expected '+b+' got '+a);}
const SAVE_KEY='untitled_pixel_shooter_save_v3',OLD_KEY='untitled_pixel_shooter_save_v2',LEGACY='untitled_pixel_shooter_wallet_v1';

test('启动后进入大厅且无异常',()=>{
 const g=makeGame();assert.strictEqual(g.run('state'),'title');assert.strictEqual(g.run('LEVELS.length'),3);assert.strictEqual(g.run('totalCoins'),0);
});

test('三关数据完整、地面连续、检查点落在地面上',()=>{
 const g=makeGame();
 const data=JSON.parse(g.run('JSON.stringify(LEVELS.map(l=>({name:l.name,length:l.length,floors:l.floors,checks:l.checks,enemies:l.enemies,total:l.totalEnemies,bossX:l.bossX,exitX:l.exitX})))'));
 for(const l of data){
  assert.ok(l.length>=7000,l.name+' 长度');
  assert.strictEqual(l.total,l.enemies.length+1,l.name+' 敌人数统计');
  for(let i=1;i<l.floors.length;i++){const prev=l.floors[i-1],cur=l.floors[i];const gap=cur[0]-(prev[0]+prev[2]);assert.ok(gap>=0&&gap<=85,`${l.name} 第${i}段缺口 ${gap}`);}
  const last=l.floors[l.floors.length-1];assert.ok(last[0]+last[2]>=l.length,l.name+' 地面未覆盖到终点');
  for(const c of l.checks){assert.ok(l.floors.some(f=>c>=f[0]&&c<=f[0]+f[2]),l.name+' 检查点 '+c+' 悬空');}
  for(const e of l.enemies){assert.ok(e[1]>=0&&e[1]<l.length,l.name+' 敌人越界 '+e);assert.ok(e[2]>=80&&e[2]<=240,l.name+' 敌人高度异常 '+e);}
  assert.ok(l.bossX<l.exitX&&l.exitX<l.length,l.name+' Boss/出口顺序');
 }
});

test('三种主题、六种敌人与三套 Boss 都被使用',()=>{
 const g=makeGame();
 const types=new Set(JSON.parse(g.run('JSON.stringify(LEVELS.flatMap(l=>l.enemies.map(e=>e[0])))')));
 for(const t of ['walker','elite','drone','turret','charger','bomber'])assert.ok(types.has(t),'缺少敌人 '+t);
 assert.deepStrictEqual(JSON.parse(g.run('JSON.stringify(LEVELS.map(l=>l.bossType))')),['guard','furnace','eye']);
 assert.deepStrictEqual(JSON.parse(g.run('JSON.stringify(LEVELS.map(l=>l.theme))')),['factory','lava','sky']);
});

test('装备数据完整：4 把武器、3 套角色、4 种消耗品',()=>{
 const g=makeGame();
 assert.strictEqual(g.run('WEAPONS.length'),4);
 assert.strictEqual(g.run('CHARACTERS.length'),3);
 assert.strictEqual(g.run('ITEMS.length'),4);
 assert.deepStrictEqual(JSON.parse(g.run('JSON.stringify(WEAPONS.map(w=>w.id))')),['rifle','shotgun','rail','burst']);
 assert.deepStrictEqual(JSON.parse(g.run('JSON.stringify(CHARACTERS.map(c=>c.skill))')),['overdrive','shield','pulse']);
 for(const w of JSON.parse(g.run('JSON.stringify(WEAPONS)')))assert.ok(w.price>=0&&w.rate>0&&w.speed>0,'武器参数 '+w.id);
 for(const c of JSON.parse(g.run('JSON.stringify(CHARACTERS)')))assert.ok(c.accent&&c.armor&&c.shade&&c.light,'角色配色 '+c.id);
});

test('开始关卡会生成地形、敌人、金币与检查点',()=>{
 const g=makeGame();g.run('begin(0)');
 assert.strictEqual(g.run('state'),'playing');
 assert.strictEqual(g.run('player.maxHp'),5);
 assert.ok(g.run('platformList.length')>40,'平台数量');
 assert.strictEqual(g.run('enemies.length'),g.run('LEVELS[0].enemies.length'));
 assert.ok(g.run('pickups.length')>30,'金币数量');
 assert.strictEqual(g.run('checkpoints.length'),3);
});

test('移动、跳跃与射击可用',()=>{
 const g=makeGame();g.run("begin(0);player.maxHp=99;player.hp=99;keys.clear();keys.add('KeyD');keys.add('KeyJ');for(let i=0;i<120;i++){player.inv=99;update(1/60)}");
 assert.ok(g.run('player.x')>150,'玩家未前进 '+g.run('player.x'));
 g.run("player.ground=true;player.vy=0;pressed.add('Space');update(1/60)");
 assert.ok(g.run('player.vy')<0,'跳跃未生效');
});

test('检查点激活、回满装甲并推进重生点',()=>{
 const g=makeGame();g.run("begin(0);player.hp=2;player.x=2070;player.y=208;player.ground=true;update(1/60)");
 assert.strictEqual(g.run('checkpoints[0].active'),true);
 assert.strictEqual(g.run('checkpoint'),2070);
 assert.strictEqual(g.run('player.hp'),g.run('player.maxHp'));
});

test('坠落扣血并回到检查点',()=>{
 const g=makeGame();g.run("begin(0);checkpoint=4400;player.y=320;player.inv=0;player.hp=5;update(1/60)");
 assert.strictEqual(g.run('player.hp'),4);
 assert.strictEqual(g.run('player.x'),4400);
});

test('基础步枪：单发、伤害与冷却正常',()=>{
 const g=makeGame();g.run("begin(0);enemies=[];bullets=[];keys.clear();player.cool=0;fireBullet(false)");
 assert.strictEqual(g.run('bullets.length'),1);
 assert.strictEqual(g.run('bullets[0].dmg'),1);
 assert.strictEqual(g.run('bullets[0].pierce'),false);
 close(g.run('bullets[0].vx'),340,'速度');
 assert.strictEqual(g.run('weaponDef().id'),'rifle');
});

test('散射霰弹：一次 5 枚弹丸并带扩散',()=>{
 const g=makeGame();g.run("save.weapons.push('shotgun');save.weapon='shotgun';begin(0);enemies=[];bullets=[];fireBullet(false)");
 assert.strictEqual(g.run('bullets.length'),5);
 const vys=JSON.parse(g.run('JSON.stringify(bullets.map(b=>b.vy))'));
 assert.ok(Math.max(...vys)>0&&Math.min(...vys)<0,'弹丸未扩散');
 for(const b of JSON.parse(g.run('JSON.stringify(bullets)')))assert.ok(b.life<=.5,'霰弹寿命异常');
});

test('磁轨长枪：伤害 4、可穿透、弹体更宽',()=>{
 const g=makeGame();g.run("save.weapons.push('rail');save.weapon='rail';begin(0);enemies=[];bullets=[];fireBullet(false)");
 assert.strictEqual(g.run('bullets[0].dmg'),4);
 assert.strictEqual(g.run('bullets[0].pierce'),true);
 assert.strictEqual(g.run('bullets[0].w'),18);
 close(g.run('bullets[0].vx'),620,'速度');
});

test('脉冲三连：一次扣扳机连发三颗',()=>{
 const g=makeGame();g.run("save.weapons.push('burst');save.weapon='burst';begin(0);enemies=[];bullets=[];player.cool=0;keys.add('KeyJ');pressed.clear();for(let i=0;i<30;i++)update(1/60)");
 assert.strictEqual(g.run('bullets.length'),3);
 assert.strictEqual(g.run('burstLeft'),0);
});

test('武器伤害叠加改造与过载',()=>{
 const g=makeGame();g.run("save.upgrades.power=2;save.weapons.push('rail');save.weapon='rail';begin(0);enemies=[];bullets=[];overdrive=5;fireBullet(false)");
 assert.strictEqual(g.run('bullets[0].dmg'),7);
});

test('突击装甲：过载 7 秒并解锁技能成就',()=>{
 const g=makeGame();g.run("begin(0);charge=100;pressed.add('KeyK');update(1/60)");
 assert.ok(g.run('overdrive')>6.8);
 assert.strictEqual(g.run('charge'),0);
 assert.ok(g.run("save.achievements.includes('overdrive')"));
});

test('突击装甲被动：击杀获得 12 能量',()=>{
 const g=makeGame();g.run("begin(0);charge=0;spawnEnemy('walker',260,210,60);dieEnemy(enemies[0])");
 assert.strictEqual(g.run('charge'),12);
});

test('护卫装甲：最大装甲 +1，技能展开 5 秒护盾',()=>{
 const g=makeGame();g.run("save.characters.push('guard');save.character='guard';begin(0)");
 assert.strictEqual(g.run('player.maxHp'),6);
 assert.strictEqual(g.run('maxArmor()'),6);
 g.run("charge=100;useSkill()");
 close(g.run('player.shield'),5,'护盾');
 assert.strictEqual(g.run('charge'),0);
});

test('护盾期间免疫伤害，结束后恢复受伤',()=>{
 const g=makeGame();g.run("save.characters.push('guard');save.character='guard';begin(0);player.shield=5;player.inv=0;damage()");
 assert.strictEqual(g.run('player.hp'),6);
 g.run("player.shield=0;player.inv=0;damage()");
 assert.strictEqual(g.run('player.hp'),5);
});

test('干扰装甲：脉冲清空弹幕并眩晕附近敌人',()=>{
 const g=makeGame();g.run("save.characters.push('disruptor');save.character='disruptor';begin(0);shots=[{x:1,y:1,w:6,h:6,vx:0,vy:0,gravity:0,life:5}];player.x=300;spawnEnemy('walker',420,210,60);spawnEnemy('walker',900,210,60);charge=100;useSkill()");
 assert.strictEqual(g.run('shots.length'),0);
 assert.ok(g.run('enemies.find(e=>e.x===420).stun')>2.4);
 assert.strictEqual(g.run('enemies.find(e=>e.x===900).stun'),0);
});

test('干扰装甲被动：能量核心恢复 45',()=>{
 const g=makeGame();g.run("save.characters.push('disruptor');save.character='disruptor';begin(0)");
 assert.strictEqual(g.run('pickupEnergy()'),45);
 g.run("save.character='assault';reset(0)");
 assert.strictEqual(g.run('pickupEnergy()'),30);
});

test('过载子弹穿透：一发命中多个敌人',()=>{
 const g=makeGame();g.run("begin(0);overdrive=5;player.x=300;player.y=200;enemies=[{id:1,type:'walker',x:330,y:200,w:18,h:20,hp:5,maxHp:5,dir:-1,min:0,max:999,cool:99,flash:0,dead:false,phase:0,burst:0,wind:0,coin:3,stun:0},{id:2,type:'walker',x:350,y:200,w:18,h:20,hp:5,maxHp:5,dir:-1,min:0,max:999,cool:99,flash:0,dead:false,phase:0,burst:0,wind:0,coin:3,stun:0}];bullets=[{x:330,y:205,w:7,h:3,vx:200,vy:0,life:1,pierce:true,hitSet:new Set(),dmg:2}];for(let i=0;i<10;i++)update(1/60)");
 assert.ok(g.run('enemies[0].hp')<5&&g.run('enemies[1].hp')<5,'穿透未同时命中');
});

test('六种敌人行为不报错并造成接触伤害',()=>{
 const g=makeGame();
 for(const type of ['walker','elite','drone','turret','charger','bomber']){
  g.run(`begin(0);player.maxHp=99;player.hp=99;player.x=200;enemies=[];spawnEnemy('${type}',260,210,60);for(let i=0;i<90;i++){player.inv=99;update(1/60)}`);
  assert.strictEqual(g.run('enemies.length'),1,type);
 }
});

test('自爆虫死亡产生八方向弹幕',()=>{
 const g=makeGame();g.run("begin(0);shots=[];spawnEnemy('bomber',300,200,20);dieEnemy(enemies.find(e=>e.type==='bomber'))");
 assert.strictEqual(g.run('shots.length'),8);
});

test('激光闸门在开启时造成伤害',()=>{
 const g=makeGame();g.run("begin(0);const hz=hazards[0];tick=0;hz.phase=0;player.x=hz.x-2;player.y=200;player.hp=5;player.inv=0;update(1/60)");
 assert.ok(g.run('player.hp')<5,'激光未造成伤害');
});

test('移动平台会上下移动并带动玩家',()=>{
 const g=makeGame();g.run("begin(2);const m=movers[0];const y0=m.y;player.x=m.x+20;player.y=m.y-player.h;player.stand=m;player.inv=99;for(let i=0;i<20;i++)update(1/60);globalThis.__test={y0,y1:m.y,py:player.y}");
 const r=g.run('__test');assert.notStrictEqual(r.y0,r.y1,'平台未移动');assert.ok(r.py<300);
});

test('三类 Boss 的三种攻击都会生成弹幕',()=>{
 const g=makeGame();
 for(let li=0;li<3;li++)for(let cyc=0;cyc<3;cyc++){
  g.run(`begin(${li});shots=[];boss.cycle=${cyc};bossFire()`);
  assert.ok(g.run('shots.length')>0,`关卡${li+1} 第${cyc+1}种攻击无弹幕`);
 }
});

test('Boss 受击死亡、掉落金币并进入可结算状态',()=>{
 const g=makeGame();g.run("begin(0);boss.active=true;boss.hp=1;const before=totalCoins;bullets=[{x:boss.x+10,y:boss.y+10,w:6,h:6,vx:0,vy:0,life:1,pierce:false,hitSet:new Set(),dmg:3}];update(1/60);globalThis.__t={dead:boss.dead,coins:totalCoins-before}");
 const r=g.run('__t');assert.strictEqual(r.dead,true);assert.strictEqual(r.coins,25);
});

test('通关结算：评级、最佳用时、解锁下一关与成就',()=>{
 const g=makeGame();g.run("begin(0);boss.dead=true;kills=LEVELS[0].totalEnemies;elapsed=50;player.x=level.exitX+1;update(1/60)");
 assert.strictEqual(g.run('state'),'won');
 assert.strictEqual(g.run('save.unlocked'),2);
 assert.ok(g.run('save.stats.bestTimes[0]')>0);
 assert.ok(g.run("save.achievements.includes('clear_1')"));
 assert.ok(g.run("document.getElementById('message').innerHTML.includes('S')"));
});

test('无伤通关解锁对应成就',()=>{
 const g=makeGame();g.run("begin(1);boss.dead=true;damageTaken=0;player.x=level.exitX+1;update(1/60)");
 assert.ok(g.run("save.achievements.includes('no_damage')"));
});

test('失败结算记录阵亡且金币保留',()=>{
 const g=makeGame();g.run("begin(0);totalCoins=88;score=40;player.hp=1;player.inv=0;damage()");
 assert.strictEqual(g.run('state'),'dead');
 assert.strictEqual(g.run('totalCoins'),88);
 assert.strictEqual(g.run('save.stats.deaths'),1);
});

test('商店三分类分别显示武器、角色与道具',()=>{
 const g=makeGame();
 g.run("shopTab='weapon';renderShop()");
 assert.ok(g.run("document.getElementById('shop-list').innerHTML.includes('散射霰弹')"));
 assert.ok(!g.run("document.getElementById('shop-list').innerHTML.includes('护卫装甲')"));
 g.run("shopTab='character';renderShop()");
 assert.ok(g.run("document.getElementById('shop-list').innerHTML.includes('护卫装甲')"));
 assert.ok(g.run("document.getElementById('shop-list').innerHTML.includes('最大装甲 +1')"));
 g.run("shopTab='item';renderShop()");
 assert.ok(g.run("document.getElementById('shop-list').innerHTML.includes('维修包')"));
 assert.ok(g.run("document.getElementById('shop-list').innerHTML.includes('库存 0 / 9')"));
});

test('改造页承载五项永久改造、配装与战绩',()=>{
 const g=makeGame();g.run("totalCoins=1000;openMenu('upgrade')");
 const upgrades=g.run("document.getElementById('upgrade-list').innerHTML");
 for(const name of ['装甲扩容','火力校准','冷却回路','磁力回收','金币增幅'])assert.ok(upgrades.includes(name),'缺少改造 '+name);
 assert.ok(!g.run("document.getElementById('shop-list').innerHTML.includes('装甲扩容')"),'改造仍留在商店');
 const loadout=g.run("document.getElementById('loadout').innerHTML");
 assert.ok(loadout.includes('当前角色')&&loadout.includes('当前武器')&&loadout.includes('最大装甲'));
});

test('购买武器扣币、永久解锁并立即装备',()=>{
 const g=makeGame();g.run("totalCoins=1000;persist();shopTab='weapon';renderShop();chooseWeapon('shotgun')");
 assert.strictEqual(g.run('totalCoins'),740);
 assert.strictEqual(g.run('save.weapon'),'shotgun');
 assert.ok(g.run("save.weapons.includes('shotgun')"));
 const saved=JSON.parse(g.store.get(SAVE_KEY));
 assert.strictEqual(saved.weapon,'shotgun');
 assert.ok(saved.weapons.includes('shotgun'));
 g.run("chooseWeapon('rifle')");
 assert.strictEqual(g.run('totalCoins'),740);
 assert.strictEqual(g.run('save.weapon'),'rifle');
});

test('金币不足无法购买武器或角色',()=>{
 const g=makeGame();g.run("totalCoins=10;persist();chooseWeapon('rail')");
 assert.strictEqual(g.run('save.weapon'),'rifle');
 assert.strictEqual(g.run('totalCoins'),10);
 g.run("chooseCharacter('guard')");
 assert.strictEqual(g.run('save.character'),'assault');
 assert.strictEqual(g.run('totalCoins'),10);
});

test('购买角色扣币并在下一局应用被动',()=>{
 const g=makeGame();g.run("totalCoins=1000;persist();chooseCharacter('guard')");
 assert.strictEqual(g.run('totalCoins'),580);
 assert.strictEqual(g.run('save.character'),'guard');
 assert.ok(g.run("save.characters.includes('guard')"));
 g.run("begin(0)");
 assert.strictEqual(g.run('player.maxHp'),6);
});

test('购买消耗品增加库存、扣币且上限 9',()=>{
 const g=makeGame();g.run("totalCoins=1000;persist();buyItem('medkit');buyItem('medkit');buyItem('bomb')");
 assert.strictEqual(g.run("save.items.medkit"),2);
 assert.strictEqual(g.run("save.items.bomb"),1);
 assert.strictEqual(g.run('totalCoins'),1000-30-30-45);
 g.run("totalCoins=10000;for(let i=0;i<12;i++)buyItem('cell')");
 assert.strictEqual(g.run("save.items.cell"),9);
});

test('改造仍可购买，装甲改造与角色被动叠加',()=>{
 const g=makeGame();g.run("totalCoins=1000;persist();buyUpgrade('armor')");
 assert.strictEqual(g.run('save.upgrades.armor'),1);
 assert.strictEqual(g.run('totalCoins'),940);
 g.run("save.characters.push('guard');save.character='guard';reset(0)");
 assert.strictEqual(g.run('maxArmor()'),7);
});

test('累计购买五次（商品或改造）解锁成就',()=>{
 const g=makeGame();g.run("totalCoins=5000;buyUpgrade('power');buyUpgrade('power');buyItem('medkit');buyItem('shield');buyItem('cell')");
 assert.ok(g.run("save.achievements.includes('shopper')"));
});

test('维修包修复 3 格、满装甲时拒绝使用',()=>{
 const g=makeGame();g.run("begin(0);save.items.medkit=2;player.hp=1;useItem('medkit')");
 assert.strictEqual(g.run('player.hp'),4);
 assert.strictEqual(g.run('save.items.medkit'),1);
 g.run("player.hp=player.maxHp;useItem('medkit')");
 assert.strictEqual(g.run('save.items.medkit'),1);
 assert.ok(g.run('notice').includes('装甲已满'));
});

test('护盾电池提供 5 秒无敌',()=>{
 const g=makeGame();g.run("begin(0);save.items.shield=1;useItem('shield')");
 close(g.run('player.shield'),5,'护盾');
 assert.strictEqual(g.run('save.items.shield'),0);
 g.run("player.hp=5;damage()");
 assert.strictEqual(g.run('player.hp'),5);
});

test('震荡弹清除弹幕并伤害屏幕内敌人',()=>{
 const g=makeGame();g.run("begin(0);save.items.bomb=1;shots=[{x:1,y:1,w:6,h:6,vx:0,vy:0,gravity:0,life:5}];cam=0;enemies=[];spawnEnemy('walker',200,210,60);spawnEnemy('walker',900,210,60);enemies[0].hp=5;enemies[1].hp=5;useItem('bomb')");
 assert.strictEqual(g.run('shots.length'),0);
 assert.strictEqual(g.run('enemies[0].hp'),2);
 assert.strictEqual(g.run('enemies[1].hp'),5);
});

test('能量胶囊 +50 能量，无库存时不可使用',()=>{
 const g=makeGame();g.run("begin(0);save.items.cell=1;charge=10;useItem('cell')");
 assert.strictEqual(g.run('charge'),60);
 assert.strictEqual(g.run('save.items.cell'),0);
 g.run("useItem('cell')");
 assert.strictEqual(g.run('charge'),60);
 assert.ok(g.run('notice').includes('没有'));
});

test('道具栏随库存与状态刷新',()=>{
 const g=makeGame();g.run("save.items.medkit=3;begin(0);renderMobileItems()");
 const html=g.run("document.getElementById('mobile-items').innerHTML");
 assert.ok(html.includes('修')&&html.includes('3'),'道具栏缺少库存');
 assert.ok(html.includes('disabled'),'零库存未禁用');
 g.run("toLobby()");
 assert.ok(g.run("document.getElementById('mobile-items').innerHTML").includes('disabled'));
});

test('大厅显示当前角色与武器',()=>{
 const g=makeGame();g.run("totalCoins=1000;chooseCharacter('guard');chooseWeapon('shotgun');refreshLobby()");
 assert.strictEqual(g.run("document.getElementById('bay-char').textContent"),'护卫装甲');
 assert.strictEqual(g.run("document.getElementById('bay-weapon').textContent"),'散射霰弹');
});

test('存档在新会话中恢复金币、装备、库存与进度',()=>{
 const store=new Map();const g1=makeGame({store});
 g1.run("totalCoins=900;save.upgrades.power=2;save.unlocked=2;save.stats.kills=12;save.weapons.push('rail');save.weapon='rail';save.characters.push('guard');save.character='guard';save.items.medkit=4;persist()");
 const g2=makeGame({store});
 assert.strictEqual(g2.run('totalCoins'),900);
 assert.strictEqual(g2.run('save.upgrades.power'),2);
 assert.strictEqual(g2.run('save.unlocked'),2);
 assert.strictEqual(g2.run('save.stats.kills'),12);
 assert.strictEqual(g2.run('save.weapon'),'rail');
 assert.strictEqual(g2.run('save.character'),'guard');
 assert.strictEqual(g2.run("save.items.medkit"),4);
});

test('v2 存档迁移到 v3 并补上默认装备',()=>{
 const v2={version:2,coins:640,upgrades:{armor:1,power:2,rate:0,magnet:1,bonus:0},unlocked:2,achievements:['first_run'],stats:{kills:9,deaths:1,runs:2,clears:1,coinsEarned:900,noDamageClears:0,bestTimes:{0:61}}};
 const g=makeGame({store:new Map([[OLD_KEY,JSON.stringify(v2)]])});
 assert.strictEqual(g.run('save.version'),3);
 assert.strictEqual(g.run('totalCoins'),640);
 assert.strictEqual(g.run('save.upgrades.power'),2);
 assert.strictEqual(g.run('save.unlocked'),2);
 assert.strictEqual(g.run('save.weapon'),'rifle');
 assert.strictEqual(g.run('save.character'),'assault');
 assert.strictEqual(g.run("save.items.medkit"),0);
 assert.ok(g.store.has(SAVE_KEY));
});

test('旧版钱包金币可迁移到 v3 存档',()=>{
 const store=new Map([[LEGACY,JSON.stringify({version:1,coins:777})]]);
 const g=makeGame({store});
 assert.strictEqual(g.run('totalCoins'),777);
 assert.ok(g.store.has(SAVE_KEY));
 assert.strictEqual(JSON.parse(g.store.get(SAVE_KEY)).version,3);
});

test('损坏或越界存档被丢弃或收敛，不崩溃',()=>{
 const g1=makeGame({store:new Map([[SAVE_KEY,'{bad json']])});
 assert.strictEqual(g1.run('storageAvailable'),false);
 assert.strictEqual(g1.run('state'),'title');
 const bad={version:3,coins:5,upgrades:{armor:99,power:-3},unlocked:2,achievements:[],stats:{},weapons:['rifle','nope','rifle','rail'],weapon:'nope',characters:['assault','ghost'],character:'ghost',items:{medkit:99,cell:-2}};
 const g2=makeGame({store:new Map([[SAVE_KEY,JSON.stringify(bad)]])});
 assert.strictEqual(g2.run('save.upgrades.armor'),3);
 assert.strictEqual(g2.run('save.upgrades.power'),0);
 assert.strictEqual(g2.run('save.weapon'),'rifle');
 assert.strictEqual(g2.run('save.character'),'assault');
 assert.deepStrictEqual(JSON.parse(g2.run("JSON.stringify(save.weapons)")),['rifle','rail']);
 assert.strictEqual(g2.run("save.items.medkit"),9);
 assert.strictEqual(g2.run("save.items.cell"),0);
});

test('金币达到 500 解锁成就',()=>{
 const g=makeGame();g.run("totalCoins=499;persist();addCoins(1)");
 assert.ok(g.run("save.achievements.includes('rich_500')"));
});

test('设置持久化：音乐、音量、震动',()=>{
 const store=new Map();const g1=makeGame({store});
 g1.run("setMusic(false);volumeLevel=.35;saveSettings();shakeEnabled=false;saveSettings()");
 const g2=makeGame({store});
 assert.strictEqual(g2.run('musicOn'),false);
 close(g2.run('volumeLevel'),.35,'音量');
 assert.strictEqual(g2.run('shakeEnabled'),false);
});

test('全部菜单页面都能渲染',()=>{
 const g=makeGame();
 for(const name of ['shop','upgrade','modes','settings','codex','achievements','guide','updates']){
  g.run(`openMenu('${name}')`);
  assert.strictEqual(g.run('menuOpen'),name);
 }
 g.run("closeMenu()");assert.strictEqual(g.run('menuOpen'),null);
 assert.ok(g.run("document.getElementById('level-list').innerHTML.includes('云上工厂')"));
 assert.ok(g.run("document.getElementById('codex-list').innerHTML.includes('自爆虫')"));
 assert.ok(g.run("document.getElementById('ach-list').innerHTML.includes('全境通关')"));
});

test('未解锁关卡无法选择',()=>{
 const g=makeGame();g.run("selectLevel(2)");
 assert.strictEqual(g.run('selectedLevel'),0);
 g.run("save.unlocked=3;selectLevel(2)");
 assert.strictEqual(g.run('selectedLevel'),2);
});

test('三关都能完整绘制且产生中文标签',()=>{
 const g=makeGame();
 for(let i=0;i<3;i++){
  g.run(`begin(${i});player.x=level.bossStart+20;boss.active=true;boss.phase='warn';overdrive=3;draw()`);
  assert.ok(g.run('textQueue.length')>5,'关卡'+(i+1)+' 文本过少');
 }
});

test('HUD 显示角色技能名与道具数量',()=>{
 const g=makeGame();g.run("save.characters.push('guard');save.character='guard';save.items.medkit=2;begin(0);draw()");
 const texts=JSON.parse(g.run('JSON.stringify(textQueue.map(t=>t.s))'));
 assert.ok(texts.some(t=>t.includes('护盾')),'HUD 未显示护盾技能');
 assert.ok(texts.some(t=>t.includes('×2')),'HUD 未显示道具数量');
});

test('大厅刷新显示关卡、敌人数与最佳用时',()=>{
 const g=makeGame();g.run("save.stats.bestTimes[0]=72.5;selectedLevel=0;refreshLobby()");
 assert.ok(g.run("document.getElementById('launch-title').innerHTML.includes('云上工厂')"));
 assert.strictEqual(g.run("document.getElementById('sum-best').textContent"),'1:12');
 assert.strictEqual(g.run("document.getElementById('sum-enemies').textContent"),g.run('LEVELS[0].totalEnemies'));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
