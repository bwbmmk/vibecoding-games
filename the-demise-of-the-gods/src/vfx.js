// ═══════════════════════════════════════════════════════════════════════════
// 《神之殇》1.4 · 视觉特效核心（vfx.js）
//
// 只做表现，不参与模拟/判定/碰撞/数值。调用方（renderer）负责决定何时放，
// 这里只负责「怎么放」：
//   · 固定容量对象池：粒子上限按画质分档（高 320 / 普通 180 / 低 80），
//     死亡对象回到 free 栈复用，避免每帧 new 大量临时对象；
//   · 软粒子：浏览器里用离屏 canvas 预渲染径向光斑/光环精灵（每种 颜色+形状
//     只建一次并缓存），以 'lighter' 叠加；每帧新建渐变数为 0；
//   · Node 单测下没有 document：精灵缓存返回 null，绘制直接跳过，只跑纯数学，
//     因此本模块**不在顶层访问 window/document**；
//   · dt 极端值（0 / 负数 / NaN / 巨大）一律钳制，坐标必须保持有限。
//
// 公共接口：
//   VFX_CAPS、PARTICLE_KINDS、chooseVfxTier()
//   spawnBurst(particles, kind, x, y, count, opts)
//   spawnRing(waves, x, y, opts)
//   stepParticles(particles, dt, opts)
//   drawParticles(ctx, particles, camera, opts)
//   createSpriteCache()
//   vfxForEvent(event, context) → {bursts, rings, shake, flash, gold, bloom}
//   VfxSystem（renderer 用的池 + 精灵生命周期包装）
// ═══════════════════════════════════════════════════════════════════════════

const VFX_TAU = Math.PI * 2;
const SPRITE_SIZE = 64;
const MAX_RINGS = 32;

function vfxFinite(value, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

/** 画质分档：粒子总量上限。 */
export const VFX_CAPS = { high: 320, normal: 180, low: 80 };

/**
 * 粒子种类。每个种类的数值都只影响观感：
 * life 秒、speed px/s、gravity px/s²、size px、drag 越大衰减越快。
 * shape='ring' 的粒子会随时间 grow（冲击环），stretch 让火花/斩击沿速度方向拉长。
 */
export const PARTICLE_KINDS = {
  // 方向性火花：命中、破盾、打击的主要视觉
  spark: { life: [.2, .42], speed: [140, 340], gravity: 260, drag: 2.4, size: [1.7, 3.4], color: '#ffd9a0', add: true, shape: 'dot', stretch: 2.2, alpha: 1 },
  // 上升余烬：掌心火、拾取、二段跳
  ember: { life: [.7, 1.6], speed: [18, 62], gravity: -24, drag: .7, size: [1.3, 2.9], color: '#e9a95f', add: true, shape: 'dot', alpha: .9 },
  // 落地尘
  dust: { life: [.35, .85], speed: [18, 80], gravity: 80, drag: 2.8, size: [2.5, 7], color: '#8e978a', add: false, shape: 'dot', alpha: .55 },
  smoke: { life: [.7, 1.5], speed: [10, 42], gravity: -12, drag: 1.1, size: [7, 15], color: '#59665f', add: false, shape: 'dot', alpha: .28 },
  // 潮域水雾
  mist: { life: [.8, 1.6], speed: [8, 26], gravity: 0, drag: .9, size: [12, 24], color: '#a8c2bb', add: true, shape: 'dot', alpha: .14 },
  // 潮域水花
  spray: { life: [.28, .62], speed: [80, 200], gravity: 340, drag: 1.1, size: [1.6, 3], color: '#c3e8e2', add: true, shape: 'dot', alpha: .9 },
  // 丰收谷屑
  chaff: { life: [.5, 1.1], speed: [28, 92], gravity: 52, drag: 2.2, size: [1.2, 2.4], color: '#e2c57e', add: true, shape: 'dot', stretch: 1.6, spin: 6, alpha: .9 },
  ash: { life: [.8, 1.8], speed: [10, 48], gravity: -16, drag: .9, size: [1.2, 2.3], color: '#b8b2a1', add: false, shape: 'dot', alpha: .5 },
  // 冲击环：不移动，靠 grow 扩张 + 淡出
  shock: { life: [.16, .34], speed: [0, 0], gravity: 0, drag: 0, size: [14, 22], color: '#dfe9ea', add: true, shape: 'ring', grow: 96, alpha: .85 },
  // 斩击弧：沿速度方向大幅拉长的光斑
  slash: { life: [.12, .24], speed: [60, 150], gravity: 0, drag: 3.2, size: [10, 16], color: '#ffe6b0', add: true, shape: 'dot', stretch: 4.2, alpha: .95 },
  // 光斑：拾取/检查点/关键物的静态亮部
  glow: { life: [.36, .8], speed: [0, 14], gravity: 0, drag: 1, size: [8, 18], color: '#f4ce85', add: true, shape: 'dot', grow: 16, alpha: .7 },
};

/** 根据窗口尺寸/DPR/减少动态偏好选粒子档位。 */
export function chooseVfxTier({ width = 1440, height = 810, dpr = 1, reducedMotion = false } = {}) {
  if (reducedMotion) return 'low';
  const w = Math.max(1, vfxFinite(width, 1440));
  const h = Math.max(1, vfxFinite(height, 810));
  const ratio = Math.max(.5, vfxFinite(dpr, 1));
  const pixels = w * h * ratio * ratio;
  if (w >= 1180 && ratio >= 1.4) return 'high';
  if (w < 820 || pixels < 400000) return 'low';
  return 'normal';
}

// ── 离屏精灵：浏览器里每种 形状+颜色 只画一次，之后每帧只 drawImage ──────────

/** Node 下返回 null（无 document），浏览器里返回可复用的精灵缓存。 */
export function createSpriteCache() {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  try {
    const probe = document.createElement('canvas');
    if (!probe || typeof probe.getContext !== 'function') return null;
    if (!probe.getContext('2d')) return null;
  } catch {
    return null;
  }
  return { map: new Map() };
}

function colorToRgba(color, alpha) {
  if (typeof color !== 'string') return `rgba(255,255,255,${alpha})`;
  const raw = color.trim();
  if (raw[0] !== '#') return raw; // 已经是 rgba()/rgb() 等合法 CSS 颜色，交给 globalAlpha 控制透明
  let hex = raw.slice(1);
  if (hex.length === 3) hex = hex.split('').map(ch => ch + ch).join('');
  const rgb = parseInt(hex.slice(0, 6), 16);
  if (!Number.isFinite(rgb)) return `rgba(255,255,255,${alpha})`;
  const baked = hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
  return `rgba(${(rgb >> 16) & 255},${(rgb >> 8) & 255},${rgb & 255},${(alpha * baked).toFixed(3)})`;
}

function spriteFor(cache, shape, color) {
  const key = `${shape}|${color}`;
  const cached = cache.map.get(key);
  if (cached) return cached;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  if (cache.map.size >= 64) cache.map.clear(); // 颜色集合是有界的，这里只是兜底防泄漏
  let canvas;
  try {
    canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE;
    canvas.height = SPRITE_SIZE;
  } catch {
    return null;
  }
  const c = canvas.getContext && canvas.getContext('2d');
  if (!c) return null;
  const half = SPRITE_SIZE / 2;
  c.clearRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  if (shape === 'ring') {
    const g = c.createRadialGradient(half, half, half * .42, half, half, half);
    g.addColorStop(0, colorToRgba(color, 0));
    g.addColorStop(.66, colorToRgba(color, .05));
    g.addColorStop(.8, colorToRgba(color, .72));
    g.addColorStop(.93, colorToRgba(color, .28));
    g.addColorStop(1, colorToRgba(color, 0));
    c.fillStyle = g;
  } else {
    const g = c.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0, colorToRgba(color, .95));
    g.addColorStop(.28, colorToRgba(color, .62));
    g.addColorStop(.6, colorToRgba(color, .2));
    g.addColorStop(1, colorToRgba(color, 0));
    c.fillStyle = g;
  }
  c.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
  cache.map.set(key, canvas);
  return canvas;
}

// ── 纯数学：生成 / 推进 ────────────────────────────────────────────────────

function randomBetween(range, fallback) {
  if (!Array.isArray(range) || range.length === 0) return vfxFinite(fallback, 0);
  const lo = vfxFinite(range[0], 0);
  const hi = range.length > 1 ? vfxFinite(range[1], lo) : lo;
  if (hi <= lo) return lo;
  return lo + Math.random() * (hi - lo);
}

/**
 * 生成一簇粒子。只写普通的 particles 数组，便于单测和 renderer 兼容。
 * opts: { power, color, dir, spread, speed, life, size, alpha, cap, acquire, reducedMotion }
 * 返回实际生成数量。坐标非有限时直接不生成。
 */
export function spawnBurst(particles, kind, x, y, count = 1, opts = {}) {
  if (!Array.isArray(particles)) return 0;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
  const spec = PARTICLE_KINDS[kind] || PARTICLE_KINDS.glow;
  const reduced = !!opts.reducedMotion;
  const cap = Number.isFinite(opts.cap) ? Math.max(0, opts.cap) : Infinity;
  const requested = Math.max(0, Math.floor(vfxFinite(count, 1)));
  // 减少动态：只保留少量静态光点/一帧短促反馈，不做扩散运动
  const limit = reduced ? Math.min(requested, spec.reducedCount ?? 3) : requested;
  const power = Math.max(0.05, vfxFinite(opts.power, 1));
  const baseDir = Number.isFinite(opts.dir) ? opts.dir : null;
  const spread = Math.max(.05, vfxFinite(opts.spread, baseDir === null ? VFX_TAU : .9));
  const acquire = typeof opts.acquire === 'function' ? opts.acquire : () => ({});
  let spawned = 0;
  for (let i = 0; i < limit; i++) {
    if (particles.length >= cap) break;
    const p = acquire();
    const angle = baseDir === null
      ? Math.random() * VFX_TAU
      : baseDir + (Math.random() - .5) * spread;
    const speed = reduced ? 0 : randomBetween(spec.speed, 0) * vfxFinite(opts.speed, 1) * power;
    const life = reduced
      ? .14 + Math.random() * .06
      : Math.max(.04, randomBetween(spec.life, .4) * vfxFinite(opts.life, 1));
    const size = reduced
      ? randomBetween(spec.size, 2) * 1.45
      : Math.max(.5, randomBetween(spec.size, 2) * vfxFinite(opts.size, 1));
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = reduced ? 0 : Math.cos(angle) * speed;
    p.vy = reduced ? 0 : Math.sin(angle) * speed;
    p.life = life;
    p.max = life;
    p.size = size;
    p.grow = reduced ? 0 : vfxFinite(spec.grow, 0);
    p.gravity = reduced ? 0 : vfxFinite(spec.gravity, 0);
    p.drag = reduced ? 0 : vfxFinite(spec.drag, 1.4);
    p.rot = Number.isFinite(opts.dir) ? opts.dir : angle;
    p.spin = reduced ? 0 : vfxFinite(spec.spin, 0) * (Math.random() * 2 - 1);
    p.add = spec.add !== false;
    p.shape = spec.shape || 'dot';
    p.stretch = vfxFinite(spec.stretch, 0);
    p.alpha = vfxFinite(spec.alpha, 1) * Math.max(0, vfxFinite(opts.alpha, 1));
    p.color = typeof opts.color === 'string' ? opts.color : spec.color;
    particles.push(p);
    spawned++;
  }
  return spawned;
}

/**
 * 生成一个扩散环（写入 renderer.waves，保持旧数组结构）。
 * 额外字段 width/inner/spread/alpha 供渲染器画得更有层次；旧渲染器忽略也不报错。
 */
export function spawnRing(waves, x, y, opts = {}) {
  if (!Array.isArray(waves) || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const reduced = !!opts.reducedMotion;
  const max = Math.max(.08, vfxFinite(opts.max, .55));
  const ring = {
    x,
    y,
    life: 0,
    max: reduced ? Math.min(max, .16) : max,
    air: !!opts.air,
    color: typeof opts.color === 'string' ? opts.color : '#dfbd7a',
    width: Math.max(.6, vfxFinite(opts.width, 2)),
    inner: Math.max(2, vfxFinite(opts.inner, 12)),
    spread: Math.max(4, vfxFinite(opts.spread, 95)),
    alpha: Math.max(0, Math.min(1, vfxFinite(opts.alpha, .65))),
  };
  waves.push(ring);
  if (waves.length > MAX_RINGS) waves.splice(0, waves.length - MAX_RINGS);
  return ring;
}

/**
 * 推进粒子。dt 会被钳到 [0, 1/20]，NaN/负数当 0（暂停帧不推进也不死）。
 * 死亡或坐标非有限的粒子就地移除；opts.release 用于对象池回收。
 */
export function stepParticles(particles, dt, opts = {}) {
  if (!Array.isArray(particles)) return 0;
  const step = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 1 / 20)) : 0;
  const release = typeof opts.release === 'function' ? opts.release : null;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    if (!p) { particles.splice(i, 1); continue; }
    if (!Number.isFinite(p.life) || !Number.isFinite(p.max)) { particles.splice(i, 1); continue; }
    if (step > 0) {
      p.life -= step;
      const drag = Math.max(0, vfxFinite(p.drag, 1.4));
      const damp = Math.exp(-drag * step);
      p.vx = vfxFinite(p.vx, 0) * damp;
      p.vy = vfxFinite(p.vy, 0) * damp + vfxFinite(p.gravity, 0) * step;
      p.x = vfxFinite(p.x, 0) + p.vx * step;
      p.y = vfxFinite(p.y, 0) + p.vy * step;
      p.size = Math.max(.4, vfxFinite(p.size, 1) + vfxFinite(p.grow, 0) * step);
      p.rot = vfxFinite(p.rot, 0) + vfxFinite(p.spin, 0) * step;
    }
    if (p.life <= 0 || !Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      particles.splice(i, 1);
      if (release) release(p);
    }
  }
  return particles.length;
}

/**
 * 绘制粒子。没有精灵缓存（Node / 无 document）时返回 0，不做任何绘制。
 * 加法混合粒子先画，普通混合后画，减少 globalCompositeOperation 切换次数。
 */
export function drawParticles(ctx, particles, camera = 0, opts = {}) {
  const cache = opts.sprites;
  if (!cache || !ctx || !Array.isArray(particles) || particles.length === 0) return 0;
  const cam = vfxFinite(camera, 0);
  let drawn = 0;
  for (let pass = 0; pass < 2; pass++) {
    const additive = pass === 0;
    ctx.save();
    ctx.globalCompositeOperation = additive ? 'lighter' : 'source-over';
    for (const p of particles) {
      if (!p || (p.add !== false) !== additive) continue;
      if (!(p.life > 0) || !(p.max > 0)) continue;
      const q = Math.max(0, Math.min(1, p.life / p.max));
      const size = Math.max(.5, vfxFinite(p.size, 1));
      const alpha = Math.max(0, Math.min(1, vfxFinite(p.alpha, 1) * q * (additive ? .9 : .6)));
      if (alpha <= .003) continue;
      const sprite = spriteFor(cache, p.shape || 'dot', p.color || '#ffffff');
      if (!sprite) continue;
      const stretch = vfxFinite(p.stretch, 0);
      const drawW = stretch > .01 ? size * 2 * stretch : size * 2;
      const drawH = size * 2;
      // 每颗粒子独立 save/restore：不碰 renderer 已设好的画布缩放变换
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(vfxFinite(p.x, 0) - cam, vfxFinite(p.y, 0));
      const rot = stretch > .01 ? Math.atan2(vfxFinite(p.vy, 0), vfxFinite(p.vx, 0)) : vfxFinite(p.rot, 0);
      if (rot) ctx.rotate(rot);
      ctx.drawImage(sprite, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      drawn++;
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  return drawn;
}

// ── 事件 → 特效配方（纯函数，可单测；renderer 只消费不改判定） ──────────────

/**
 * 把游戏事件翻译成一份表现配方：
 *   { bursts:[{kind,x,y,count,opts}], rings:[{x,y,...}], shake, flash, gold, bloom }
 * 注意：位置只做表现换算，不读取/修改任何游戏状态。
 */
export function vfxForEvent(event, context = {}) {
  const plan = { bursts: [], rings: [], shake: 0, flash: 0, gold: 0, bloom: 0 };
  if (!event || typeof event.type !== 'string') return plan;
  const player = context.player || {};
  const px = vfxFinite(player.x, 0);
  const py = vfxFinite(player.y, 0);
  const ex = vfxFinite(event.x, px);
  const ey = vfxFinite(event.y, py - 30);
  const lastFall = Math.abs(vfxFinite(context.lastFall, 0));
  const burst = (kind, x, y, count, opts = {}) => plan.bursts.push({ kind, x: vfxFinite(x, px), y: vfxFinite(y, py), count, opts });
  const ring = (x, y, opts = {}) => plan.rings.push({ x: vfxFinite(x, px), y: vfxFinite(y, py), ...opts });
  const shake = value => { plan.shake = Math.max(plan.shake, value); };
  const flash = value => { plan.flash = Math.max(plan.flash, value); };
  const gold = value => { plan.gold = Math.max(plan.gold, value); };

  switch (event.type) {
    case 'jump':
      if (event.double) {
        burst('ember', px, py - 6, 16, { power: 1.1 });
        burst('spark', px, py - 8, 10, { color: '#e8d4a2', dir: -Math.PI / 2, spread: 1.6, power: 1.1 });
        burst('glow', px, py - 40, 3, { size: 1.6 });
        ring(px, py - 2, { max: .5, air: true, color: '#e6d2a0', inner: 18, spread: 78 });
      } else {
        burst('dust', px, py - 2, 9, { power: .65 });
        burst('spark', px, py - 4, 5, { color: '#b9cfc2', dir: -Math.PI / 2, spread: 1.4, power: .8 });
        ring(px, py, { max: .38, air: false, color: '#cfd8c8', inner: 10, spread: 58 });
      }
      break;
    case 'land': {
      const fall = Math.max(lastFall, context.fallSpeed ? Math.abs(vfxFinite(context.fallSpeed, 0)) : 0);
      const heavy = fall > 520;
      burst('dust', px, py - 1, heavy ? 24 : 10, { power: heavy ? 1.5 : .8, spread: VFX_TAU, dir: -Math.PI / 2 });
      if (heavy) {
        burst('smoke', px, py - 4, 5, { power: 1.1 });
        burst('spark', px, py - 4, 8, { color: '#c9d3c4', dir: 0, spread: VFX_TAU, speed: .6 });
        burst('shock', px, py, 1, { color: '#c9d3c4', size: .9 });
        ring(px, py + 1, { max: .55, air: false, color: '#b9c6b6', width: 2.4, spread: 110 });
        shake(Math.min(7, 3 + fall / 260));
      } else {
        ring(px, py, { max: .32, air: false, color: '#aab6a8', inner: 8, spread: 46, alpha: .4 });
      }
      break;
    }
    case 'slide':
      burst('dust', px - 12, py - 2, 12, { power: 1.05, dir: Math.PI, spread: .9 });
      burst('chaff', px - 16, py - 6, 4, { power: .5 });
      burst('slash', px - 20, py - 8, 1, { color: '#b6c4b4', dir: Math.PI, spread: .1, power: .5, alpha: .5 });
      break;
    case 'hit':
      burst('spark', px, py - 34, 28, { color: '#ff9c7a', speed: 1.25 });
      burst('ash', px, py - 30, 8, { power: .8 });
      burst('slash', px, py - 34, 2, { color: '#ff8a6a' });
      burst('shock', px, py - 32, 1, { color: '#ffb09a', size: 1.15 });
      burst('glow', px, py - 34, 3, { color: '#ff9370', size: 1.4 });
      ring(px, py - 32, { max: .42, air: true, color: '#e58a74', inner: 16, spread: 66, width: 2.4 });
      flash(.45);   // 受击红闪沿用 1.3 的强度，下落受击也一样
      shake(event.falling ? 6 : 13);
      plan.bloom = Math.max(plan.bloom, .5);
      break;
    case 'dead':
      burst('ash', px, py - 28, 18, { power: 1.2 });
      burst('smoke', px, py - 20, 6);
      ring(px, py - 10, { max: .7, air: true, color: '#9a8f7e', width: 2.6 });
      flash(.5); shake(10); plan.bloom = Math.max(plan.bloom, .5);
      break;
    case 'collect':
      burst('spark', ex, ey, 12, { color: '#e8c988', speed: .9 });
      burst('chaff', ex, ey, 5, { power: .6 });
      burst('glow', ex, ey, 4, { size: 1.5 });
      ring(ex, ey, { max: .38, air: true, color: '#e8c988', inner: 10, spread: 54 });
      break;
    case 'resonance':
      burst('spark', ex, ey, 34, { color: '#f4ce85', speed: 1.4 });
      burst('ember', ex, ey, 14, { power: 1.2 });
      burst('glow', ex, ey, 8, { size: 2 });
      ring(ex, ey, { max: .95, air: true, color: '#f4ce85', width: 3, inner: 18, spread: 130 });
      ring(ex, ey, { max: .55, air: false, color: '#e8c988', inner: 8, spread: 70, alpha: .45 });
      gold(.45); plan.bloom = Math.max(plan.bloom, .55);
      break;
    case 'checkpoint':
      burst('ember', px, py - 44, 20, { power: 1.2 });
      burst('glow', px, py - 48, 6, { size: 1.8 });
      burst('spark', px, py - 48, 10, { color: '#e8cc92', speed: .8 });
      ring(px, py - 46, { max: .7, air: true, color: '#dfbd7a', width: 2.4 });
      gold(.35);
      break;
    case 'launch':
      burst('spark', px, py, 20, { color: '#8acbbb', dir: -Math.PI / 2, spread: 2 });
      burst('chaff', px, py - 8, 8, { color: '#b7f0dd', power: 1.2 });
      burst('glow', px, py - 20, 4, { color: '#8acbbb', size: 1.6 });
      ring(px, py - 2, { max: .6, air: true, color: '#87c8bb', width: 2.6 });
      break;
    case 'warmth':
    case 'lamp-lit':
      burst('ember', ex, ey, 22, { power: 1.2 });
      burst('glow', ex, ey, 5, { size: 1.7 });
      burst('chaff', ex, ey, 5, { color: '#efc789', power: .7 });
      ring(ex, ey, { max: .7, air: true, color: '#efc789', width: 2.6, inner: 14, spread: 92 });
      gold(.15);
      break;
    case 'rescue':
      burst('ember', ex, ey, 28, { power: 1.5 });
      burst('glow', ex, ey, 9, { size: 2.1 });
      burst('spark', ex, ey, 14, { color: '#efc789', speed: 1.1 });
      ring(ex, ey, { max: .85, air: true, color: '#efc789', width: 3, spread: 120 });
      ring(ex, ey - 22, { max: .5, air: false, color: '#e8cc92', inner: 10, spread: 64, alpha: .4 });
      gold(.2);
      break;
    case 'backfire':
    case 'ember':
      burst('spark', ex, ey, 14, { color: '#ffb46a', dir: Math.PI, spread: 1.1, power: 1.1 });
      burst('ember', ex, ey, 9, { power: .9 });
      burst('glow', ex, ey, 2, { color: '#ffb46a', size: 1.2 });
      break;
    case 'item':
      burst('spark', ex, ey, 12, { color: '#e8c07a', speed: .8 });
      burst('chaff', ex, ey, 3, { power: .5 });
      burst('glow', ex, ey, 3, { size: 1.4 });
      break;
    case 'flag':
      if (event.event === 'fate-lock') {
        burst('spark', ex, vfxFinite(event.y, 529), 34, { color: '#efc789', speed: 1.3 });
        burst('glow', ex, vfxFinite(event.y, 529), 7, { size: 1.9 });
        ring(ex, vfxFinite(event.y, 529), { max: .75, air: true, color: '#efc789', width: 2.8 });
        gold(.5);
      }
      break;
    case 'enemy-charge':
      burst('ash', ex, ey, 8, { power: .8 });
      ring(ex, ey, { max: .4, air: false, color: '#a5574d', inner: 10, spread: 52, alpha: .4 });
      break;
    case 'enemy-shot':
      burst('spark', ex, ey, 6, { color: '#e08a5f', speed: .7 });
      burst('smoke', ex, ey, 2, { power: .5 });
      break;
    case 'mechanism-warning':
      burst('ash', ex, vfxFinite(event.y, py) - 8, 6, { power: .5 });
      ring(ex, vfxFinite(event.y, py), { max: .4, air: false, color: '#b6c4be', inner: 8, spread: 44, alpha: .35 });
      break;
    case 'boss-enter':
      burst('smoke', ex, ey, 10, { power: 1.2 });
      burst('ash', ex, ey, 10, { power: 1.1 });
      burst('spark', ex, ey, 14, { color: '#a5574d', speed: 1.1 });
      ring(ex, ey, { max: .8, air: true, color: '#a5574d', width: 3, spread: 140 });
      flash(.3); shake(8); plan.bloom = Math.max(plan.bloom, .45);
      break;
    case 'boss-cast':
      burst('spark', ex, ey, 14, { color: '#e08a5f', speed: 1.1 });
      burst('smoke', ex, ey, 4, { power: .9 });
      ring(ex, ey, { max: .4, air: true, color: '#e08a5f', inner: 10, spread: 56, alpha: .45 });
      shake(6);
      break;
    case 'boss-broken':
      burst('spark', ex, ey, 42, { color: '#fff0bd', speed: 1.7 });
      burst('glow', ex, ey, 6, { color: '#fff0bd', size: 1.8 });
      burst('ash', ex, ey, 10, { power: .9 });
      ring(ex, ey, { max: .7, air: true, color: '#cfe0e4', width: 3 });
      ring(ex, ey, { max: .45, air: false, color: '#e8c988', inner: 12, spread: 86, alpha: .5 });
      gold(.35); shake(6); plan.bloom = Math.max(plan.bloom, .55);
      break;
    case 'boss-struck':
      burst('spark', ex, ey, 36, { color: '#f4ce85', speed: 1.6 });
      burst('slash', ex, ey, 3, { color: '#fff0bd', size: 1.2 });
      burst('shock', ex, ey, 2, { color: '#fff0bd', size: 1.5 });
      burst('glow', ex, ey, 4, { color: '#f4ce85', size: 1.6 });
      ring(ex, ey, { max: .55, air: true, color: '#f4ce85', width: 2.6 });
      gold(.6); shake(11); plan.bloom = Math.max(plan.bloom, .6);
      break;
    case 'boss-shield':
      burst('spark', ex, ey, 16, { color: '#cfe0e4', speed: .9 });
      ring(ex, ey, { max: .45, air: true, color: '#cfe0e4', inner: 10, spread: 62, alpha: .5 });
      break;
    case 'boss-window':
      burst('glow', ex, ey, 4, { color: '#f4ce85', size: 1.4 });
      ring(ex, ey, { max: .5, air: true, color: '#f4ce85', inner: 16, spread: 60, alpha: .4 });
      break;
    case 'boss-hit-flash':
      flash(.12); gold(.2);
      break;
    case 'boss-relic-missed':
      burst('spark', px + 60, py - 40, 8, { color: '#c7a978', speed: .7 });
      burst('ash', px + 60, py - 40, 5, { power: .6 });
      break;
    case 'boss-counter':
      burst('spark', ex, ey, 18, { color: '#f4ce85', speed: 1.2 });
      ring(ex, ey, { max: .45, air: true, color: '#f4ce85', inner: 10, spread: 64 });
      break;
    case 'boss-ward':
      burst('spark', px, py - 40, 22, { color: '#aaf0cd', speed: .9 });
      burst('glow', px, py - 40, 5, { color: '#aaf0cd', size: 1.8 });
      burst('mist', px, py - 40, 4, { color: '#aaf0cd', alpha: .6 });
      ring(px, py - 40, { max: .5, air: true, color: '#a5f3dc', inner: 20, spread: 78, width: 2.6 });
      break;
    case 'boss-defeated':
      burst('spark', ex, ey, 64, { color: '#f4ce85', speed: 1.9 });
      burst('ember', ex, ey, 32, { power: 1.7 });
      burst('glow', ex, ey, 10, { color: '#fff0bd', size: 2.4 });
      ring(ex, ey, { max: .95, air: true, color: '#f4ce85', width: 4, spread: 170 });
      ring(ex, ey, { max: .6, air: false, color: '#e8c988', inner: 14, spread: 120, alpha: .5 });
      gold(.8); shake(10); plan.bloom = Math.max(plan.bloom, .9);
      break;
    case 'chain-lock':
      burst('glow', ex, ey, 3, { color: '#cfe0e4', size: 1.2 });
      ring(ex, ey, { max: .45, air: true, color: '#cfe0e4', inner: 12, spread: 54, alpha: .4 });
      break;
    case 'chain-impact': {
      const connected = !!event.connected;
      burst('spark', ex, ey, connected ? 30 : 14, { color: connected ? '#ffe2a0' : '#b6c4be', speed: connected ? 1.5 : .9 });
      burst(connected ? 'slash' : 'ash', ex, ey - 6, connected ? 2 : 8, { color: connected ? '#fff0bd' : '#b8b2a1' });
      ring(ex, ey, { max: connected ? .6 : .4, air: false, color: connected ? '#ffe2a0' : '#b6c4be', width: 2.4 });
      if (connected) { gold(.3); shake(10); plan.bloom = Math.max(plan.bloom, .45); }
      break;
    }
    case 'chain-wave':
      burst('spray', ex, ey, 18, { power: 1.2 });
      burst('mist', ex, ey, 5);
      burst('spark', ex, ey, 8, { color: '#c3e8e2', dir: -Math.PI / 2, spread: 1.8 });
      ring(ex, ey, { max: .55, air: false, color: '#9ad8cf', width: 2.6, spread: 100 });
      break;
    case 'dawn-enter':
      burst('ash', ex, ey, 12, { power: 1.1 });
      burst('ember', ex, ey, 16, { power: 1.2 });
      burst('glow', ex, ey, 5, { color: '#e6b276', size: 2 });
      ring(ex, ey, { max: .9, air: true, color: '#e6b276', width: 3, spread: 150 });
      gold(.25); shake(8); plan.bloom = Math.max(plan.bloom, .5);
      break;
    case 'dawn-bait':
      burst('spark', ex, ey - 150, 18, { color: '#ffd9a0', dir: -Math.PI / 2, spread: 1.6, speed: 1.2 });
      burst('ember', ex, ey - 90, 14, { power: 1.3 });
      burst('glow', ex, ey - 120, 4, { color: '#ffe0a0', size: 1.8 });
      ring(ex, ey - 90, { max: .5, air: true, color: '#ffe0a0', inner: 16, spread: 70 });
      break;
    case 'dawn-impact': {
      const x = ex, y = vfxFinite(event.y, py);
      if (event.whiff || event.connected) {
        ring(x, y - 20, { max: .45, air: false, color: '#cfe0e4', width: 2.4, spread: 90 });
        burst('spark', x, y - 30, 14, { color: '#b6c4be', speed: .9 });
        burst('dust', x, y - 6, 8, { power: .7 });
      } else {
        ring(x, y - 16, { max: .35, air: false, color: '#8a9a96', inner: 8, spread: 46, alpha: .4 });
        burst('ash', x, y - 16, 5, { power: .5 });
      }
      break;
    }
    case 'dawn-land':
      burst('dust', ex, ey - 2, 16, { power: 1.2 });
      burst('spark', ex, ey - 6, 12, { color: '#e0b27a', dir: -Math.PI / 2, spread: 2, speed: .9 });
      if (vfxFinite(event.radius, 0) > 70) burst('smoke', ex, ey - 4, 4);
      ring(ex, ey, { max: .5, air: false, color: '#d9b98a', width: 2.4, spread: 96 });
      shake(Math.min(6, 2 + vfxFinite(event.radius, 0) / 40));
      break;
    case 'dawn-wedge-broken': {
      const y = vfxFinite(event.y, py);
      burst('ash', ex, y - 60, 24, { color: '#a08256', power: 1.4 });
      burst('spark', ex, y - 140, 30, { color: '#ffe0a0', speed: 1.6 });
      burst('ash', ex, y - 120, 14, { color: '#c19a68', power: 1.1 });
      burst('shock', ex, y - 110, 2, { color: '#ffe0a0', size: 1.7 });
      burst('glow', ex, y - 160, 5, { color: '#ffe0a0', size: 2 });
      ring(ex, y - 110, { max: .55, air: true, color: '#ffd9a0', width: 2.8 });
      ring(ex, y - 30, { max: .4, air: false, color: '#e8c088', inner: 12, spread: 80, alpha: .5 });
      gold(.5); shake(9); plan.bloom = Math.max(plan.bloom, .7);
      break;
    }
    case 'dawn-stagger':
      burst('spark', ex, ey, 14, { color: '#ffd9a0', speed: .8 });
      burst('glow', ex, ey, 4, { color: '#ffe0a0', size: 1.6 });
      gold(.35); shake(6); plan.bloom = Math.max(plan.bloom, .4);
      break;
    case 'dawn-exposed':
      burst('spark', px, py - 65, 22, { color: '#a5f3dc', speed: 1.1 });
      burst('glow', px, py - 65, 4, { color: '#a5f3dc', size: 1.6 });
      ring(px, py - 40, { max: .6, air: true, color: '#a5f3dc', width: 2.4 });
      break;
    case 'strike-start':
      burst('spark', ex, py - 46, 10, { color: '#ffe0a8', dir: -Math.PI / 2, spread: 1.2, power: .8 });
      burst('glow', ex, py - 46, 2, { color: '#ffe0a8', size: 1.2 });
      break;
    case 'strike-miss':
      burst('ash', ex, py - 40, 8, { color: '#7d7264', power: .5 });
      burst('smoke', ex, py - 40, 2, { color: '#6d6459', power: .5 });
      break;
    case 'seal-inject':
      burst('spark', ex, ey - 180, 20, { color: '#a5f3dc', dir: -Math.PI / 2, spread: 1.8, speed: 1.1 });
      burst('glow', ex, ey - 160, 4, { color: '#a5f3dc', size: 1.7 });
      ring(ex, ey - 140, { max: .5, air: true, color: '#a5f3dc', inner: 12, spread: 60 });
      gold(.1);
      break;
    case 'spark':
      burst('glow', ex, ey, 3, { color: '#ffe0a8', size: 1.3 });
      burst('spark', ex, ey, 8, { color: '#ffe0a8', speed: .7 });
      break;
    case 'final-duel-enter':
      burst('smoke', ex, ey, 10, { power: 1.2 });
      burst('ember', ex, ey, 14, { power: 1.2 });
      ring(ex, ey, { max: .9, air: true, color: '#edcfa4', width: 3, spread: 150 });
      shake(7); plan.bloom = Math.max(plan.bloom, .4);
      break;
    case 'final-duel-hit': {
      const duelX = vfxFinite(event.x, px + 460);
      burst('spark', duelX, py - 110, 30, { color: '#edcfa4', speed: 1.4 });
      burst('slash', duelX, py - 110, 3, { color: '#fff0bd' });
      burst('glow', duelX, py - 110, 4, { color: '#edcfa4', size: 1.6 });
      ring(duelX, py - 110, { max: .5, air: true, color: '#edcfa4', width: 2.6 });
      gold(.22); shake(7); plan.bloom = Math.max(plan.bloom, .45);
      break;
    }
    case 'final-memory-caught':
    case 'final-memory-return':
      burst('spark', px, py - 36, 16, { color: '#b8f0d7', speed: 1.1 });
      burst('glow', px, py - 36, 5, { color: '#b8f0d7', size: 1.6 });
      ring(px, py - 36, { max: .5, air: true, color: '#b8f0d7', inner: 12, spread: 60 });
      break;
    case 'final-memory-missed':
    case 'final-memory-overload':
      burst('ash', px, py - 36, 10, { power: .9 });
      burst('smoke', px, py - 36, 3, { color: '#6d6459' });
      break;
    case 'final-cast':
      burst('spark', ex, ey, 12, { color: '#e0b27a', speed: 1.1 });
      burst('ember', ex, ey, 6, { power: .8 });
      break;
    case 'final-phase':
      burst('glow', ex, ey - 100, 5, { color: '#ffd9a0', size: 2 });
      ring(ex, ey - 100, { max: .7, air: true, color: '#ffd9a0', width: 2.8, spread: 120 });
      gold(.35); shake(8); plan.bloom = Math.max(plan.bloom, .5);
      break;
    case 'final-sweep-ignite':
      burst('ember', ex, ey, 10, { power: 1.2 });
      burst('ash', ex, ey, 5, { color: '#c19a68', power: .7 });
      ring(ex, ey, { max: .45, air: false, color: '#e0b27a', inner: 10, spread: 60, alpha: .45 });
      break;
    case 'dawn-defeated':
      burst('spark', ex, ey, 60, { color: '#ffe0a0', speed: 1.8 });
      burst('ember', ex, ey, 26, { power: 1.6 });
      burst('glow', ex, ey - 60, 8, { color: '#fff0bd', size: 2.4 });
      ring(ex, ey - 60, { max: 1, air: true, color: '#ffd9a0', width: 4, spread: 180 });
      gold(.8); shake(10); plan.bloom = Math.max(plan.bloom, .85);
      break;
    default:
      break;
  }
  return plan;
}

// ── renderer 用的包装：容量、对象池、精灵缓存的生命周期 ─────────────────────

export class VfxSystem {
  constructor({ tier = 'normal', reducedMotion = false } = {}) {
    this.tier = VFX_CAPS[tier] ? tier : 'normal';
    this.cap = VFX_CAPS[this.tier];
    this.reducedMotion = !!reducedMotion;
    this.particles = [];
    this.free = [];
    this.sprites = null;
    this.spritesResolved = false;
  }

  setTier(tier) {
    if (!VFX_CAPS[tier] || tier === this.tier) return;
    this.tier = tier;
    this.cap = VFX_CAPS[tier];
    this.trim();
  }

  setReducedMotion(value) {
    const next = !!value;
    if (next === this.reducedMotion) return;
    this.reducedMotion = next;
    this.trim();
  }

  /** main.js 会直接 renderer.particles=[]；每帧 bind 一次以保持池与外部数组同步。 */
  bind(list) {
    if (Array.isArray(list) && list !== this.particles) {
      this.particles = list;
      this.free.length = 0;
      this.trim();
    }
    return this.particles;
  }

  trim() {
    if (this.particles.length <= this.cap) return;
    const removed = this.particles.splice(0, this.particles.length - this.cap);
    for (const p of removed) this.release(p);
  }

  release(p) {
    if (!p) return;
    if (this.free.length < this.cap + 16) this.free.push(p);
  }

  clear() {
    for (const p of this.particles) this.release(p);
    this.particles.length = 0;
  }

  spawn(kind, x, y, count = 1, opts = {}) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
    if (this.particles.length >= this.cap) {
      // 大事件优先：丢掉最旧的一批给新特效腾位置（容量有上限，代价可控）
      const drop = Math.min(this.particles.length, Math.max(4, Math.floor(count)));
      const removed = this.particles.splice(0, drop);
      for (const p of removed) this.release(p);
    }
    return spawnBurst(this.particles, kind, x, y, count, {
      ...opts,
      cap: this.cap,
      reducedMotion: this.reducedMotion,
      acquire: () => this.free.pop() || {},
    });
  }

  step(dt) {
    return stepParticles(this.particles, dt, { release: p => this.release(p) });
  }

  draw(ctx, camera, opts = {}) {
    if (!this.spritesResolved) {
      this.spritesResolved = true;
      this.sprites = createSpriteCache();
    }
    if (!this.sprites) return 0;
    return drawParticles(ctx, this.particles, camera, {
      ...opts,
      sprites: this.sprites,
      reducedMotion: this.reducedMotion,
    });
  }
}
