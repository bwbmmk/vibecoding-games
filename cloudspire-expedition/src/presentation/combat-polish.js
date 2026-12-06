/* Transient combat feedback and campaign supply routes. */
const combatPolish = {
  drawUntil: 0, vaultReady: 0, nextMedic: 0, evadeTime: 0, evadeCooldown: 0, evadeDirection: 1, dodgedHit: false,
  fireBuffer: 0, meleeBuffer: 0, evadeBuffer: 0, counterWindow: 0, counterFlash: null, movementFacing: 1, trail: [], cache: null
};
const MISSION_SUPPLIES = [
  'energy', 'repair', 'ammo', 'ammo', 'energy', 'repair', 'repair', 'ammo', 'energy'
];
const SUPPLY_TYPES = {
  energy: { name: '能量中继', reward: '能量 +35', color: '#8df4e4', mark: 'ϟ' },
  repair: { name: '维修补给', reward: '装甲 +2', color: '#b7efa0', mark: '+' },
  ammo: { name: '弹药补给', reward: '补满两把枪的弹匣', color: '#ffd191', mark: '=' }
};

function resetCombatPolish() {
  Object.assign(combatPolish, {
    drawUntil: 0, vaultReady: 0, nextMedic: 0, evadeTime: 0, evadeCooldown: 0, evadeDirection: 1, dodgedHit: false,
    fireBuffer: 0, meleeBuffer: 0, evadeBuffer: 0, counterWindow: 0, counterFlash: null, movementFacing: 1, trail: [], cache: null
  });
}

function stepCombatPolish(dt) {
  combatPolish.counterWindow = Math.max(0, combatPolish.counterWindow - dt);
  if (combatPolish.counterFlash && (combatPolish.counterFlash.life -= dt) <= 0) combatPolish.counterFlash = null;
  combatPolish.evadeCooldown = Math.max(0, combatPolish.evadeCooldown - dt);
  for (const echo of combatPolish.trail) echo.life -= dt;
  while (combatPolish.trail[0]?.life <= 0) combatPolish.trail.shift();
}

function beginEvade(axis) {
  if (combatPolish.evadeCooldown > 0 || rogueDash > 0) return;
  if (meleeRemaining > 0) {
    const light=flightSwingBase(slotWeapon('melee'))<=.20;
    if (!light || meleeRemaining>meleeSwingDuration*.30) return;
    meleeRemaining=0;
  }
  combatPolish.evadeDirection = axis || combatPolish.movementFacing;
  combatPolish.evadeTime = flightFrame().time;
  combatPolish.evadeCooldown = flightFrame().cool;
  combatPolish.dodgedHit = false;
  combatPolish.evadeBuffer = 0;
  if (!player.ground) player.vy *= .6;
  flightEvadeStart();
  cloudSfx('dash');
}

function evadeDamage(source) {
  if (combatPolish.evadeTime <= 0 || state !== 'playing') return false;
  if (source.kind === 'fall') {
    combatPolish.evadeTime = 0;
    return false;
  }
  if (source.kind === 'unknown') return false;
  if (!combatPolish.dodgedHit && !modifierGod && player.inv <= 0 && player.shield <= 0) {
    combatPolish.dodgedHit = true;
    addCharge(15);
    combatPolish.counterWindow = 1.2;
    flightEvadeSuccess();
    notice = '精准闪避 · 近战命中可反击';
    noticeTime = 1.15;
    shockwaves.push({x:player.x + 7, y:player.y + 11, r:3, life:.24, c:'#9bfff0'});
    cloudSfx('pickup');
  }
  return true;
}

function applyEvadeCounter(base, target) {
  if (combatPolish.counterWindow <= 0) return base;
  combatPolish.counterWindow = 0;
  combatPolish.counterFlash = {x:target.x+target.w/2, y:target.y+target.h/2, life:.23};
  notice = '闪避反击 · 双倍威力';
  noticeTime = .85;
  cloudSfx('riposte', {pan:(target.x-cam)/W*2-1});
  return base * 2;
}

function prepareMissionSupply(index) {
  const kind = MISSION_SUPPLIES[index];
  const encounterEnd = index % 3 === 2 ? level.bossStart : level.exitX;
  const targetX = index === 0 ? 219 : player.x + (encounterEnd - player.x) * .44;
  const supports = platformList.filter(p => !p.isFloor && !p.move && p.w >= 48
    && p.x > player.x + 85 && p.x + p.w < encounterEnd - 80);
  const reachable = supports.filter(p => platformList.some(ground =>
    ground.isFloor && p.x + p.w / 2 > ground.x + 10 && p.x + p.w / 2 < ground.x + ground.w - 10
    && ground.y - p.y >= 24 && ground.y - p.y <= 54
  ));
  const options = reachable.length ? reachable : supports;
  const platform = options.sort((a,b) => Math.abs(a.x + a.w/2 - targetX) - Math.abs(b.x + b.w/2 - targetX))[0];
  if (kind && platform) combatPolish.cache = {kind, x:platform.x + platform.w/2 - 8, y:platform.y - 15, w:16, h:15, taken:false};
}

function collectMissionSupply() {
  const cache = combatPolish.cache;
  if (!cache || cache.taken || !hit(player,cache)) return;
  if (cache.kind === 'repair' && player.hp === player.maxHp) return;
  if (cache.kind === 'energy' && charge >= 100) return;
  if (cache.kind === 'ammo') {
    const weapons = ['primary','secondary'].map(slot => slotWeapon(slot));
    if (weapons.every(w => ammoFor(w).rounds === gunHandling(w).capacity)) return;
    for (const w of weapons) Object.assign(ammoFor(w), {rounds:gunHandling(w).capacity, remaining:0});
  } else if (cache.kind === 'repair') {
    player.hp = Math.min(player.maxHp, player.hp + 2);
  } else {
    addCharge(35);
  }
  cache.taken = true;
  const supply = SUPPLY_TYPES[cache.kind];
  notice = supply.name + ' · ' + supply.reward;
  noticeTime = 2;
  burst(cache.x + 8, cache.y + 6, supply.color, 10);
  cloudSfx('checkpoint');
}

function drawCombatPolishWorld() {
  const cache = combatPolish.cache;
  if (cache && !cache.taken && cache.x > cam - 65 && cache.x < cam + W + 65) {
    const {x,y,kind} = cache;
    const supply = SUPPLY_TYPES[kind];
    rect(x-2,y+3,20,12,'#111c26');
    rect(x,y+3,16,8,'#304656');
    rect(x+2,y+3,12,1,supply.color);
    rect(x+2,y+12,12,1,'#7e98a8');
    rect(x+3,y+7,2,2,supply.color);
    rect(x+11,y+7,2,2,supply.color);
    text(supply.mark, x+8, y+1, 8, supply.color, 'center');
    if (Math.abs(player.x - x) < 122) text(supply.name, x+8,y-10,7,supply.color,'center');
  }
  ctx.save();
  for (const echo of combatPolish.trail) {
    ctx.globalAlpha = echo.life * 2.8;
    const tint=charDef().accent;
    rect(echo.x+2,echo.y+3,11,7,tint);
    rect(echo.x,echo.y+11,14,7,'#63c4ce');
    rect(echo.x+3,echo.y+18,8,3,'#a2f7e4');
  }
  ctx.restore();
  const flash = combatPolish.counterFlash;
  if (flash) {
    ctx.save();
    ctx.translate(flash.x,flash.y);
    ctx.globalAlpha = Math.min(1,flash.life*8);
    const distance = 5 + (.23-flash.life)*65;
    for (let i=0;i<4;i++) {
      ctx.rotate(Math.PI/2);
      ctx.fillStyle='#ffdf95';
      ctx.fillRect(distance,-1,4+flash.life*28,2);
    }
    ctx.restore();
  }
}

function drawEvadeMeter() {
  if (!player || state !== 'playing') return;
  if (combatPolish.counterWindow > 0) {
    const x = player.x + player.w/2, y = player.y - 11;
    rect(x-6,y,12,2,'#263543');
    rect(x-6,y,12*Math.min(1,combatPolish.counterWindow/1.2),2,'#ffdf95');
  }
  const remaining = combatPolish.evadeCooldown;
  if (remaining <= 0) return;
  const x = player.x + 1, y = player.y - 5;
  rect(x-1,y-1,14,3,'#0c222c');
  rect(x,y,12,1,'#556a71');
  rect(x,y,12 * (1 - remaining / flightFrame().cool),1,'#a2f7e4');
}
