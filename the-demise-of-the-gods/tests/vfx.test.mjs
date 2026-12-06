import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VFX_CAPS, PARTICLE_KINDS, chooseVfxTier, createSpriteCache,
  spawnBurst, spawnRing, stepParticles, drawParticles, vfxForEvent, VfxSystem,
} from '../src/vfx.js';

// 这些测试只验证表现层的数学与容量约束；真实观感由浏览器截图/人工验收。

test('vfx module imports without document and degrades to math only', () => {
  assert.equal(typeof globalThis.document, 'undefined', 'Node 下不应有 document');
  assert.equal(createSpriteCache(), null, '无 document 时精灵缓存必须为 null');
  const system = new VfxSystem();
  system.spawn('spark', 10, 20, 5);
  assert.equal(system.particles.length, 5);
  assert.equal(drawParticles({}, system.particles, 0, { sprites: null }), 0, '无精灵时绘制应跳过');
  assert.equal(system.draw({}, 0), 0, 'VfxSystem 在无 document 下也应安全跳过绘制');
});

test('quality tiers map window size/dpr/reduced motion to hard particle caps', () => {
  assert.deepEqual(VFX_CAPS, { high: 320, normal: 180, low: 80 });
  assert.equal(chooseVfxTier({ width: 1440, height: 900, dpr: 2 }), 'high');
  assert.equal(chooseVfxTier({ width: 1440, height: 900, dpr: 1 }), 'normal');
  assert.equal(chooseVfxTier({ width: 960, height: 600, dpr: 1 }), 'normal');
  assert.equal(chooseVfxTier({ width: 640, height: 480, dpr: 1 }), 'low');
  assert.equal(chooseVfxTier({ width: 1440, height: 900, dpr: 2, reducedMotion: true }), 'low');
  for (const tier of Object.keys(VFX_CAPS)) {
    const system = new VfxSystem({ tier });
    for (let i = 0; i < 40; i++) system.spawn('spark', 100 + i, 40, 20);
    assert.ok(system.particles.length <= VFX_CAPS[tier], `${tier} 超出上限：${system.particles.length}`);
    assert.ok(system.particles.length > 0, `${tier} 应生成粒子`);
  }
});

test('dead particles return to the free pool instead of allocating every frame', () => {
  const system = new VfxSystem({ tier: 'normal' });
  system.spawn('dust', 10, 10, 30);
  assert.equal(system.particles.length, 30);
  for (const particle of system.particles) particle.life = .001;
  assert.equal(system.step(.1), 0, '寿命耗尽后应清空');
  assert.equal(system.free.length, 30, '死亡粒子应回收到池');
  const first = system.free[system.free.length - 1];
  system.spawn('ember', 10, 10, 1);
  assert.equal(system.particles[0], first, '新粒子应复用池中对象');
});

test('reduced motion keeps particles static and only gives a short static halo', () => {
  const system = new VfxSystem({ tier: 'high', reducedMotion: true });
  system.spawn('spark', 10, 20, 60, { power: 2 });
  assert.ok(system.particles.length <= 3, `减少动态时只保留极少量静态粒子，实际 ${system.particles.length}`);
  for (const particle of system.particles) {
    assert.equal(particle.vx, 0, '减少动态不扩散');
    assert.equal(particle.vy, 0, '减少动态不扩散');
    assert.equal(particle.gravity, 0, '减少动态无重力');
    assert.ok(particle.life <= .21, '减少动态只留一帧短促反馈');
  }
  const before = system.particles.map(particle => [particle.x, particle.y]);
  system.step(.05);
  system.particles.forEach((particle, index) => {
    assert.equal(particle.x, before[index][0]);
    assert.equal(particle.y, before[index][1]);
    assert.ok(particle.life < particle.max, '寿命仍应推进以便淡出');
  });
});

test('particle coordinates stay finite under extreme dt and bad input', () => {
  const particles = [];
  spawnBurst(particles, 'spark', 0, 0, 20);
  spawnBurst(particles, 'shock', 100, 200, 4);
  spawnBurst(particles, 'ash', Number.NaN, 10, 5);
  spawnBurst(particles, 'dust', Number.POSITIVE_INFINITY, 10, 5);
  assert.equal(particles.length, 24, '坐标非有限的生成请求应被丢弃');
  for (const dt of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, 1e9, 1 / 60]) {
    stepParticles(particles, dt);
    for (const particle of particles) {
      assert.ok(Number.isFinite(particle.x), `x 非法：${particle.x}`);
      assert.ok(Number.isFinite(particle.y), `y 非法：${particle.y}`);
      assert.ok(Number.isFinite(particle.life), `life 非法：${particle.life}`);
    }
  }
});

test('rings cap their count and survive missing/invalid data', () => {
  const waves = [];
  for (let i = 0; i < 100; i++) spawnRing(waves, i, i, { max: .5 });
  assert.ok(waves.length <= 32, `环数量应有上限，实际 ${waves.length}`);
  assert.equal(spawnRing(waves, Number.NaN, 0), null);
  assert.equal(spawnRing(null, 0, 0), null);
  const reduced = [];
  spawnRing(reduced, 1, 2, { max: .8, reducedMotion: true });
  assert.ok(reduced[0].max <= .16, '减少动态时冲击环应短促');
  assert.equal(reduced[0].life, 0);
});

test('every required particle kind is reachable from the event -> VFX mapping', () => {
  const context = { player: { x: 100, y: 200 }, lastFall: 700 };
  const samples = [
    { type: 'jump' }, { type: 'jump', double: true }, { type: 'land' }, { type: 'slide' },
    { type: 'hit' }, { type: 'collect', x: 300, y: 400 }, { type: 'resonance', x: 300, y: 400 },
    { type: 'checkpoint' }, { type: 'boss-enter', x: 900, y: 500 }, { type: 'boss-broken', x: 900, y: 500 },
    { type: 'boss-struck', x: 900, y: 500 }, { type: 'boss-ward' }, { type: 'chain-wave', x: 500, y: 600 },
    { type: 'chain-impact', connected: true, x: 500, y: 600 }, { type: 'dawn-wedge-broken', x: 700, y: 500 },
    { type: 'strike-miss', x: 100 }, { type: 'warmth', x: 120, y: 300 }, { type: 'item', x: 120, y: 300 },
  ];
  const kinds = new Set();
  for (const event of samples) {
    const plan = vfxForEvent(event, context);
    for (const burst of plan.bursts) {
      kinds.add(burst.kind);
      assert.ok(PARTICLE_KINDS[burst.kind], `未知粒子种类 ${burst.kind}`);
      assert.ok(Number.isFinite(burst.x) && Number.isFinite(burst.y), `${event.type} 粒子坐标必须有限`);
      assert.ok(burst.count > 0);
    }
    for (const ring of plan.rings) {
      assert.ok(Number.isFinite(ring.x) && Number.isFinite(ring.y), `${event.type} 环坐标必须有限`);
    }
  }
  for (const kind of Object.keys(PARTICLE_KINDS)) {
    assert.ok(kinds.has(kind), `事件映射应覆盖粒子种类 ${kind}`);
  }
});

test('hit/land/collect/ wedge events keep layered feedback and sensible feedback values', () => {
  const context = { player: { x: 100, y: 200 }, lastFall: 900 };
  const hit = vfxForEvent({ type: 'hit' }, context);
  assert.ok(hit.bursts.some(burst => burst.kind === 'spark'), '命中要有方向火花');
  assert.ok(hit.bursts.some(burst => burst.kind === 'ash'), '命中要有灰烬');
  assert.ok(hit.rings.length >= 1, '命中要有冲击环');
  assert.ok(hit.shake > 0 && hit.flash > 0, '命中要有震屏与红闪');
  assert.ok(hit.bloom > 0, '命中应触发 bloom');

  const land = vfxForEvent({ type: 'land' }, context);
  assert.ok(land.bursts.some(burst => burst.kind === 'dust'), '落地要有尘');
  assert.ok(land.rings.length >= 1, '重落地要有尘环');
  assert.ok(land.shake > 0, '重落地应有轻震');

  const softLand = vfxForEvent({ type: 'land' }, { ...context, lastFall: 100 });
  assert.equal(softLand.shake, 0, '轻落地不震屏');

  for (const type of ['collect', 'checkpoint', 'resonance']) {
    const plan = vfxForEvent({ type, x: 400, y: 300 }, context);
    assert.ok(plan.bursts.some(burst => burst.kind === 'glow' || burst.kind === 'spark'), `${type} 要有金芒/光斑`);
  }

  const wedge = vfxForEvent({ type: 'dawn-wedge-broken', x: 700, y: 500 }, context);
  assert.ok(wedge.bursts.some(burst => burst.kind === 'ash'));
  assert.ok(wedge.rings.length >= 2, '断楔要多层冲击环');
  assert.ok(wedge.gold > 0);

  const broken = vfxForEvent({ type: 'boss-broken', x: 900, y: 500 }, context);
  assert.ok(broken.bursts.some(burst => burst.kind === 'spark'));
  assert.ok(broken.rings.length >= 2, '破盾要有多层闪光/冲击环');

  const unknown = vfxForEvent({ type: 'not-a-real-event' }, context);
  assert.deepEqual(unknown.bursts, []);
  assert.deepEqual(unknown.rings, []);
  assert.equal(vfxForEvent(undefined, context).bursts.length, 0);
});

test('sprite cache and draw path work when a canvas-capable document exists', () => {
  // Node 里没有 document 时绘制会被跳过；这里用最小假 canvas 走一遍浏览器路径，
  // 防止离屏精灵/加法混合绘制在真实浏览器里才炸（只有假 DOM 覆盖不到）。
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({ globalAlpha: 1, createRadialGradient: () => gradient, createLinearGradient: () => gradient }, {
    get: (obj, key) => (key in obj ? obj[key] : () => {}),
  });
  const fakeCanvas = () => ({ width: 0, height: 0, getContext: () => ctx });
  const originalDocument = globalThis.document;
  globalThis.document = { createElement: () => fakeCanvas() };
  try {
    const cache = createSpriteCache();
    assert.ok(cache && cache.map, '有 document 时应建立精灵缓存');
    assert.equal(cache.map.size, 0, '精灵应惰性创建');
    const system = new VfxSystem({ tier: 'high' });
    system.spawn('spark', 10, 20, 8);
    system.spawn('smoke', 10, 20, 8);
    assert.equal(drawParticles(ctx, system.particles, 0, { sprites: cache }), 16, '所有粒子应被绘制');
    assert.ok(cache.map.size >= 2, '不同颜色/形状应各自缓存精灵');
    const before = cache.map.size;
    system.draw(ctx, 0);
    assert.equal(cache.map.size, before, 'VfxSystem 应复用同一份精灵缓存');
    // 光环粒子与拉伸粒子各走一次绘制分支
    assert.ok(drawParticles(ctx, [{ life: .2, max: .2, x: 1, y: 2, size: 5, color: '#fff', shape: 'ring', add: true, alpha: 1 }], 0, { sprites: cache }) === 1);
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});

test('VfxSystem re-binds when main.js replaces renderer.particles', () => {
  const system = new VfxSystem({ tier: 'normal' });
  system.spawn('spark', 10, 10, 5);
  const external = [];
  assert.equal(system.bind(external), external, 'bind 应接受外部数组');
  system.spawn('dust', 20, 20, 5);
  assert.equal(external.length, 5, '新粒子应写入外部数组');
  assert.equal(system.particles, external);
  system.clear();
  assert.equal(external.length, 0);
});
