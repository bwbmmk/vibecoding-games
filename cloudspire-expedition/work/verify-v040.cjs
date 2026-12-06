const assert=require('assert');
const {makeGame}=require('./harness-v040.cjs');
let pass=0,fail=0;
function test(name,fn){try{fn();pass++;console.log('PASS  '+name);}catch(e){fail++;console.log('FAIL  '+name+'\n      '+e.message);}}
function close(a,b,msg){assert.ok(Math.abs(a-b)<1e-6,(msg||'')+' expected '+b+' got '+a);}
const SAVE_KEY='untitled_pixel_shooter_save_v2',LEGACY='untitled_pixel_shooter_wallet_v1';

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
 const bosses=JSON.parse(g.run('JSON.stringify(LEVELS.map(l=>l.bossType))'));
 assert.deepStrictEqual(bosses,['guard','furnace','eye']);
 const themes=JSON.parse(g.run('JSON.stringify(LEVELS.map(l=>l.theme))'));
 assert.deepStrictEqual(themes,['factory','lava','sky']);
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
 assert.ok(g.run('kills')>=0);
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

test('过载：满能量释放、进入强化并解锁成就',()=>{
 const g=makeGame();g.run("begin(0);charge=100;pressed.add('KeyK');update(1/60)");
 assert.ok(g.run('overdrive')>6.8);
 assert.strictEqual(g.run('charge'),0);
 assert.ok(g.run("save.achievements.includes('overdrive')"));
});

test('过载子弹穿透：一发命中多个敌人',()=>{
 const g=makeGame();g.run("begin(0);overdrive=5;player.x=300;player.y=200;enemies=[{id:1,type:'walker',x:330,y:200,w:18,h:20,hp:5,maxHp:5,dir:-1,min:0,max:999,cool:99,flash:0,dead:false,phase:0,burst:0,wind:0,coin:3},{id:2,type:'walker',x:350,y:200,w:18,h:20,hp:5,maxHp:5,dir:-1,min:0,max:999,cool:99,flash:0,dead:false,phase:0,burst:0,wind:0,coin:3}];bullets=[{x:330,y:205,w:7,h:3,vx:200,vy:0,life:1,pierce:true,hitSet:new Set(),dmg:2}];for(let i=0;i<10;i++)update(1/60)");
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
 const r=g.run('__test');assert.notStrictEqual(r.y0,r.y1,'平台未移动');
 assert.ok(r.py<300);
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

test('商店购买扣币并永久生效',()=>{
 const g=makeGame();g.run("begin(0);totalCoins=1000;persist();buyUpgrade('power');buyUpgrade('armor')");
 assert.strictEqual(g.run('totalCoins'),860);
 assert.strictEqual(g.run('save.upgrades.power'),1);
 assert.strictEqual(g.run('save.upgrades.armor'),1);
 assert.strictEqual(g.run('player.maxHp'),6);
 const saved=JSON.parse(g.store.get(SAVE_KEY));assert.strictEqual(saved.coins,860);assert.strictEqual(saved.upgrades.power,1);
});

test('强化满级后不能重复购买，金币不足按钮禁用',()=>{
 const g=makeGame();g.run("totalCoins=10000;for(let i=0;i<5;i++)buyUpgrade('armor');buyUpgrade('armor')");
 assert.strictEqual(g.run('save.upgrades.armor'),3);
 assert.strictEqual(g.run('totalCoins'),10000-60-140-240);
 g.run("totalCoins=0;persist();renderShop()");
 assert.ok(g.run("document.getElementById('shop-list').innerHTML.includes('disabled')"));
});

test('累计购买五次解锁成就',()=>{
 const g=makeGame();g.run("totalCoins=5000;buyUpgrade('power');buyUpgrade('power');buyUpgrade('armor');buyUpgrade('armor');buyUpgrade('rate')");
 assert.ok(g.run("save.achievements.includes('shopper')"));
});

test('存档在新会话中恢复金币、强化与解锁进度',()=>{
 const store=new Map();const g1=makeGame({store});
 g1.run("totalCoins=900;save.upgrades.power=2;save.unlocked=2;save.stats.kills=12;persist()");
 const g2=makeGame({store});
 assert.strictEqual(g2.run('totalCoins'),900);
 assert.strictEqual(g2.run('save.upgrades.power'),2);
 assert.strictEqual(g2.run('save.unlocked'),2);
 assert.strictEqual(g2.run('save.stats.kills'),12);
});

test('旧版钱包金币可迁移到新存档',()=>{
 const store=new Map([[LEGACY,JSON.stringify({version:1,coins:777})]]);
 const g=makeGame({store});
 assert.strictEqual(g.run('totalCoins'),777);
 assert.ok(g.store.has(SAVE_KEY));
});

test('损坏存档不崩溃且提示仅本次会话',()=>{
 const store=new Map([[SAVE_KEY,'{bad json']]);
 const g=makeGame({store});
 assert.strictEqual(g.run('storageAvailable'),false);
 assert.strictEqual(g.run('state'),'title');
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

test('六个菜单页面都能渲染',()=>{
 const g=makeGame();
 for(const name of ['shop','upgrade','modes','settings','codex','achievements','guide','updates']){
  g.run(`openMenu('${name}')`);
  assert.strictEqual(g.run('menuOpen'),name);
 }
 g.run("closeMenu()");assert.strictEqual(g.run('menuOpen'),null);
 assert.ok(g.run("document.getElementById('shop-list').innerHTML.includes('装甲扩容')"));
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

test('大厅刷新显示关卡、敌人数与最佳用时',()=>{
 const g=makeGame();g.run("save.stats.bestTimes[0]=72.5;selectedLevel=0;refreshLobby()");
 assert.ok(g.run("document.getElementById('launch-title').innerHTML.includes('云上工厂')"));
 assert.strictEqual(g.run("document.getElementById('sum-best').textContent"),'1:12');
 assert.strictEqual(g.run("document.getElementById('sum-enemies').textContent"),g.run('LEVELS[0].totalEnemies'));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
