/* =====================================================================
   ROGUE2 — run-based roguelike layer (Phase 1)
   Appended after the legacy script. It replaces the legacy "permanent
   stage boons" flow with a 3-act / 9-stage expedition, in-run boons,
   scrap/cores and resume-at-stage-boundary saves.
   ===================================================================== */
'use strict';
const EX_MIX_KEY='untitled_pixel_shooter_mix';
const EX_MIX=(()=>{
  let saved=null;
  try{saved=JSON.parse(localStorage.getItem(EX_MIX_KEY));}catch{}
  const level=(key,fallback)=>Number.isFinite(saved?.[key])?Math.max(0,Math.min(1,saved[key])):fallback;
  return {sfx:level('sfx',.8),music:level('music',.7)};
})();
function exApplyMix(){window.CloudAudio.configure({sfxLevel:EX_MIX.sfx,musicLevel:EX_MIX.music});}
const EX_SFX = {
  fire:'weapon', hit:'impact', kill:'kill', hurt:'hurt', jump:'jump', pickup:'pickup',
  purchase:'checkpoint', boon:'pickup', bossWarn:'warning', bossPhase:'warning'
};
const EX_SFX_THROTTLE = { fire: 25, hit: 40, pickup: 70 };
const EX_AUDIO = { counts: {}, events: [], lastTimes: {}, bossKey: '', bossStage: 0 };
function exSfx(name, variant = 1, options = {}) {
  const event = EX_SFX[name];
  if (!event) return false;
  const now = Date.now(), throttle = EX_SFX_THROTTLE[name] || 0;
  if (throttle && now - (EX_AUDIO.lastTimes[name] || 0) < throttle) return false;
  EX_AUDIO.lastTimes[name] = now;
  EX_AUDIO.counts[name] = (EX_AUDIO.counts[name] || 0) + 1;
  EX_AUDIO.events.push({ name, variant, at: now });
  if (EX_AUDIO.events.length > 40) EX_AUDIO.events.shift();
  cloudSfx(event,{...options,heavy:options.heavy??variant>1});
  return true;
}

/* ---------------- data ---------------- */
const EX_STARTER_WEAPONS = ['rifle', 'shotgun', 'rail', 'burst', 'pistol', 'revolver', 'micro', 'knife', 'baton', 'saber'];
const EX_DIFFS = {
  explore: { id: 'explore', name: '探索', hp: .8, fire: .85, armor: 2, scrap: .9, cores: .8, warn: 1.2 },
  standard: { id: 'standard', name: '标准', hp: 1, fire: 1, armor: 0, scrap: 1, cores: 1, warn: 1 },
  challenge: { id: 'challenge', name: '挑战', hp: 1.2, fire: 1.15, armor: 0, scrap: 1.2, cores: 1.5, warn: .9 }
};
const EX_ORIGINAL_EXIT = new Map();

/* ---------------- run state ---------------- */
let EX_RUN = null, EX_OFFERS = [], EX_UI_READY = false, EX_ENDED = false;
const EX_ORIGINAL_EXIT_BY_LEVEL = new Map();
for (let i = 0; i < LEVELS.length; i++) EX_ORIGINAL_EXIT_BY_LEVEL.set(i, LEVELS[i].exitX);
const EX_LEVEL_ORIG = new Map();
for (let i = 0; i < LEVELS.length; i++) EX_LEVEL_ORIG.set(i, JSON.parse(JSON.stringify(LEVELS[i])));
function exRestoreLevels() {
  for (const [i, lv] of EX_LEVEL_ORIG) LEVELS[i] = lv;
  if (!EX_RUN || EX_RUN.status !== 'active') level = LEVELS[levelIndex] || LEVELS[0];
}
const EX_MOTIFS = [
  { id: 'terraces', name: '阶梯平台', pattern: [[.08, 184, 82], [.27, 158, 76], [.46, 132, 72], [.65, 158, 76], [.84, 184, 82]] },
  { id: 'islands', name: '浮岛链', pattern: [[.06, 168, 64], [.25, 124, 70], [.46, 178, 64], [.67, 136, 78], [.86, 104, 62]] },
  { id: 'bridge', name: '高架桥', pattern: [[.06, 156, 150], [.36, 156, 118], [.64, 132, 132], [.86, 184, 72]] },
  { id: 'towers', name: '双塔', pattern: [[.08, 188, 96], [.12, 144, 72], [.16, 106, 54], [.64, 188, 96], [.68, 144, 72], [.72, 106, 54]] },
  { id: 'sawtooth', name: '锯齿走廊', pattern: [[.06, 190, 68], [.22, 148, 68], [.38, 190, 68], [.54, 148, 68], [.70, 190, 68], [.86, 148, 68]] },
  { id: 'lowroad', name: '下层巷道', pattern: [[.08, 204, 110], [.30, 204, 92], [.50, 164, 88], [.72, 204, 110], [.88, 164, 64]] }
];
const EX_SET_PIECES = {
  cache: { name: '上层补给仓' },
  laser: { name: '错峰激光门' },
  vents: { name: '双联火焰井' },
  acid: { name: '酸液低地' }
};
const CAMPAIGN_ROUTE_ENDS = {0:1840,1:2660,3:3490,4:3565,6:3650,7:4260};
const CAMPAIGN_DEPLOY_POINTS = {2:5050,5:5950,8:7620};

function exTrimCampaignRoute(terrain,index) {
  const exit=CAMPAIGN_ROUTE_ENDS[index];
  if(!exit)return;
  const floor=terrain.floors.find(([x,,w])=>exit>x+20&&exit<x+w-20);
  if(!floor)throw new Error('Campaign exit must be on walkable ground');
  terrain.length=floor[0]+floor[2];
  terrain.bossStart=exit+60;
  terrain.bossX=exit+90;
  terrain.exitX=exit;
  terrain.par=Math.ceil(exit/72);
  terrain.floors=terrain.floors.filter(([x])=>x<terrain.length);
  terrain.plats=terrain.plats.filter(([x,,w])=>x+w<terrain.length);
  terrain.movers=terrain.movers.filter(({x,w,range})=>x+w+range<terrain.length);
  terrain.enemies=terrain.enemies.filter(([,x])=>x<exit-18);
  terrain.hazards=terrain.hazards.filter(([,x])=>x<exit-60);
  terrain.hearts=terrain.hearts.filter(x=>x<exit);
  terrain.checks=terrain.checks.filter(x=>x<exit-50);
  if(index===3)terrain.checks=[...terrain.checks.filter(x=>x<2100),2140];
}

function exDeployCampaignBoss(x) {
  if(!x)return;
  const ground=platformList.find(p=>p.isFloor&&x>p.x&&x+player.w<p.x+p.w);
  if(!ground)throw new Error('Campaign deployment must be on walkable ground');
  player.x=checkpoint=x;
  player.y=ground.y-player.h;
  player.ground=true;
  player.stand=ground;
  cam=Math.max(0,x-155);
  checkpoints=checkpoints.filter(cp=>Math.abs(cp.x-x)>=100);
  for(const cp of checkpoints)if(cp.x<x)cp.active=true;
  checkpoints.unshift({x,y:ground.y,active:true});
}
function exShuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function exVariantFor(stage) {
  const base = EX_LEVEL_ORIG.get(stage.levelId) || LEVELS[stage.levelId];
  const v = JSON.parse(JSON.stringify(base));
  const campaignIndex=EX_RUN?.mode==='campaign'?EX_RUN.stageIndex:null;
  if(campaignIndex!==null)exTrimCampaignRoute(v,campaignIndex);
  if(campaignIndex===0){
    v.checks=[1015];
    return authorSkyRooms(v,0);
  }
  const rng = exRng((EX_RUN ? EX_RUN.seed : 1) ^ (stage.levelId * 2654435761) ^ (stage.tier * 7919));
  const jittered = v.plats.map(([x, y, w]) => [Math.max(10, x + Math.round((rng() - .5) * 16)), Math.max(90, Math.min(224, y + Math.round((rng() - .5) * 8))), w]);
  const roomCount = stage.kind === 'boss' ? 2 : 3;
  const arena = Math.max(1100, Number(v.bossStart) || Math.round(v.length * .8));
  const start = Math.max(360, Math.min(620, Math.round(arena * .16)));
  const end = Math.max(start + 720, arena - 150);
  const span = end - start, roomWidth = span / roomCount;
  const motifs = exShuffle(EX_MOTIFS, rng), generated = [], descriptor = [];
  for (let room = 0; room < roomCount; room++) {
    const motif = motifs[room % motifs.length], x0 = start + room * roomWidth;
    descriptor.push({ id: motif.id, name: motif.name, room: room + 1, x: Math.round(x0), w: Math.round(roomWidth) });
    for (const [at, y, nominalWidth] of motif.pattern) {
      const w = Math.round(Math.min(nominalWidth, Math.max(52, roomWidth * .34)));
      const x = Math.round(x0 + 24 + at * Math.max(1, roomWidth - w - 48));
      generated.push([x, Math.max(94, Math.min(208, y + Math.round((rng() - .5) * 6))), w]);
    }
  }
  /* Replace the middle platform vocabulary instead of merely adding more of it. */
  v.plats = jittered.filter(p => p[0] + p[2] / 2 < start || p[0] + p[2] / 2 > end).concat(generated);
  v.exMotifs = descriptor;
  const roll = rng();
  const setKind = stage.tier >= 3 && roll < .24 ? 'acid' : stage.tier >= 2 && roll < .48 ? 'vents' : roll <.76 ? 'laser' : 'cache';
  const setX = Math.round(start + span * (.42 + rng() * .22));
  v.exSetPiece = { kind: setKind, name: EX_SET_PIECES[setKind].name, x: setX };
  v.exVariant = true;
  return campaignIndex===null?v:authorSkyRooms(v,campaignIndex);
}
function exApplyStageSetPiece(stage) {
  const piece = level && level.exSetPiece;
  if (!piece || !EX_RUN) return null;
  const applied = { kind: piece.kind, name: piece.name, x: piece.x, pickups: 0, hazards: 0 };
  const near = platformList.filter(p => !p.isFloor && Math.abs((p.x + p.w / 2) - piece.x) < 260).sort((a, b) => Math.abs((a.x + a.w / 2) - piece.x) - Math.abs((b.x + b.w / 2) - piece.x));
  const anchor = near[0];
  const cacheY = anchor ? anchor.y - 16 : 154;
  const cacheX = anchor ? anchor.x + anchor.w / 2 - 28 : piece.x - 56;
  /* Every set piece has an optional reward; hazards never guard a mandatory jump. */
  for (let i = 0; i < 5; i++) { pickups.push({ x: cacheX + i * 14, y: cacheY - (i % 2) * 8, w: 8, h: 10, type: 'coin', taken: false }); applied.pickups++; }
  if (piece.kind === 'cache' && stage.tier >= 2) { pickups.push({ x: cacheX + 28, y: cacheY - 24, w: 10, h: 10, type: 'heart', taken: false }); applied.pickups++; }
  const add = h => { hazards.push(h); applied.hazards++; };
  if (piece.kind === 'laser') add({ kind: 'laser', x: piece.x, phase: (EX_RUN.seed % 10) / 10, period: Math.max(1.35, 2 - stage.tier * .12), on: false, warn: false });
  else if (piece.kind === 'vents') for (let i = 0; i < 2; i++) add({ kind: 'flame', x: piece.x + i * 150, phase: i * .65, period: 1.9, on: false, warn: false });
  else if (piece.kind === 'acid') add({ kind: 'acid', x: piece.x, phase: 0, period: 99, on: true, warn: false });
  EX_RUN.currentSetPiece = applied;
  return applied;
}
function exApplyStageVariant(stage) {
  LEVELS[stage.levelId] = exVariantFor(stage);
}


function exHash(str) {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function exRng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function exSyncLegacy() {
  if (!EX_RUN) { if (typeof rogueRun !== 'undefined') rogueRun.active = false; return; }
  if (typeof rogueRun === 'undefined') return;
  rogueRun.active = true;
  rogueRun.seed = EX_RUN.seed;
  rogueRun.rngState = EX_RUN.rngState;
  rogueRun.floor = EX_RUN.stageIndex;
  rogueRun.boons = EX_RUN.boons.slice();
  rogueRun.mods = exBoonStats();
  EX_RUN.mods = rogueRun.mods;
}
/* ---------------- stage flow ---------------- */
function exEnterStage() {
  if(EX_RUN.phase&&EX_RUN.phase!=='combat')return exResumeRunPhase();
  const stage = exStage();
  if (!stage) return exFinishRun(false);
  EX_ENDED = false;
  EX_RUN.active = true;
  EX_RUN.status = 'active';
  EX_RUN.act = Math.floor(EX_RUN.stageIndex / 3);
  EX_RUN.hp = Math.max(1, Math.min(exMaxHp(), EX_RUN.hp || EX_RUN.maxHp));
  EX_RUN.stageStartHp = EX_RUN.hp;
  save.character = EX_RUN.armorId;
  save.weapon = EX_RUN.primary;
  save.secondary = EX_RUN.secondary;
  save.melee = EX_RUN.melee;
  exSyncLegacy();
  setCombatStage(stage,EX_RUN.diff,EX_RUN.stageIndex,EX_RUN.seed,EX_RUN.mode==='campaign');
  exApplyStageVariant(stage);
  const expandedLobby=document.getElementById('app').classList.contains('viewport-fullscreen');
  begin(stage.levelId);
  if(expandedLobby){document.getElementById('app').classList.remove('viewport-fullscreen');document.getElementById('stage').classList.add('viewport-fullscreen');syncFullscreenControls();queueCombatFit();}
  /* begin() ran reset(); now apply run state */
  EX_RUN.maxHp = exMaxHp();
  player.maxHp = EX_RUN.maxHp;
  player.hp = Math.max(1, Math.min(EX_RUN.maxHp, EX_RUN.hp));
  player.inv = Math.max(player.inv, 1.2);
  if (EX_RUN.boons.includes('shieldstart')) player.shield = Math.max(player.shield, 3);
  if (stage.kind === 'normal') {
    boss.dead = true; boss.hp = 0; boss.active = false; bossDefeated = true;
    level.exitX = Math.max(260, level.bossStart - 60);
    level.bossName = '区域守卫';
  } else {
    boss.dead = false; boss.active = false; boss.max = boss.hp = exBossHp(stage); bossDefeated = false;
    level.exitX = EX_ORIGINAL_EXIT_BY_LEVEL.get(stage.levelId) || level.exitX;
    level.bossName=bossArchetype.profile.name;level.bossArchetype=bossArchetype.id;
  }
  if(EX_RUN.mode==='campaign'){
    if(EX_RUN.stageIndex===0){
      const surface=platformList.find(p=>p.isFloor&&p.x===0);
      directorSpawn(directorMakeSpawn(surface,rogueDirector.random,'walker',384));
      rogueDirector.spawned++;
      level.totalEnemies++;
    }
    exDeployCampaignBoss(CAMPAIGN_DEPLOY_POINTS[EX_RUN.stageIndex]);
  }
  if (stage.tier >= 2 && !movers.some(p => p.move && p.move.axis === 'x')) {
    const mx = Math.max(700, Math.min(level.length - 260, level.bossStart - 520));
    const mm = { x: mx, y: 168, w: 92, h: 12, axis: 'x', range: 34, speed: .7 };
    const mp = platform(mx, mm.y, mm.w, 12, { move: mm });
    mp.phase = EX_RUN.stageIndex * .9; mp.prevX = mp.x; mp.prevY = mp.y; movers.push(mp);
  }
  if (stage.tier >= 2 && !hazards.some(h => h.kind === 'flame')) {
    hazards.push({ kind: 'flame', x: Math.max(420, Math.min(level.length - 120, level.bossStart - 360)), phase: .2, period: 1.8, on: false, warn: false });
  }
  if (stage.tier >= 3 && !hazards.some(h => h.kind === 'acid')) {
    hazards.push({ kind: 'acid', x: Math.max(520, Math.min(level.length - 120, level.bossStart - 260)), phase: 0, period: 99, on: true, warn: false });
  }
  /* Motif rooms are built into the level; this adds their optional set piece. */
  EX_AUDIO.bossKey = ''; EX_AUDIO.bossStage = 0;
  exApplyStageSetPiece(stage);
  exApplyStageModifier(stage);
  if (EX_RUN.boons.includes('companion')) rogueDeploys.push({ kind: 'turret', x: player.x, y: player.y + 12, life: 999, cool: 0 });
  exRebaseCombatResources();
  if(EX_RUN.mode==='campaign'){prepareMissionSupply(EX_RUN.stageIndex);installSkyEncounters(EX_RUN.stageIndex);}
  if(!exSaveRun()){exFlowFailed(()=>exEnterStage());return false;}
  exHudTick();
  exRenderHub();
  if (stage.kind === 'boss') exSfx('bossWarn', stage.tier);
  const mission=EX_RUN.mode==='campaign'?EX_CAMPAIGN_MISSIONS[EX_RUN.stageIndex]:null;
  notice = mission ? mission.title+' · '+level.name : '第 ' + exActNo() + ' 幕 · ' + exStageNoInAct() + '/3 · ' + level.name + (stage.kind === 'boss' ? ' · Boss' : '') + (level.exSetPiece ? ' · ' + level.exSetPiece.name : '');
  noticeTime = 3;
}
function exShareCode(run) {
  const d = ({ explore: 'E', standard: 'S', challenge: 'C' })[run.difficulty] || 'S';
  return 'R1-' + run.seed.toString(36) + '-' + d + '-' + String(run.armorId || 'assault').slice(0, 3);
}
function exParseSeed(text) {
  const m = String(text || '').trim().match(/^R1-([0-9a-z]+)-([ESC])-/i);
  if (m) return { seed: parseInt(m[1], 36) >>> 0, diff: ({ E: 'explore', S: 'standard', C: 'challenge' })[m[2].toUpperCase()] || null };
  return { seed: text, diff: null };
}
function exFinishRun(win) {
  if (EX_ENDED) return;
  const run = EX_RUN;
  if (!run || run.status!=='active' || (win&&(run.stageIndex!==9||run.phase!=='finish'))) return false;
  const next=exSaveClone(save),hp=player ? Math.max(0,player.hp) : run.hp;
  const winReward=win&&run.mode!=='campaign'?25+((save.stats.rogueWins||0)===0?10:0):0;
  const award=id=>{if(!next.achievements.includes(id))next.achievements.push(id);};
  const payout = Math.floor(run.scrap * .2);
  next.coins += payout;
  if (win) {
    next.cores += winReward;next.stats.coresEarned+=winReward;
    next.stats.rogueWins = (next.stats.rogueWins || 0) + 1; award('rogue_win');
    if (run.difficulty === 'standard' && !next.unlocks.difficulties.includes('challenge')) next.unlocks.difficulties.push('challenge');
    if (run.difficulty === 'challenge') award('rogue_challenge');
    const secs = Math.round((Date.now() - run.startedAt) / 1000);
    if (!next.stats.bestRunTime || secs < next.stats.bestRunTime) next.stats.bestRunTime = secs;
  }
  next.lastRun = {
    id: run.id, seed: run.seed, difficulty: run.difficulty, win: !!win,
    act: Math.min(3, Math.floor(run.stageIndex / 3) + 1), stage: win ? Math.min(9, run.stageIndex) : Math.min(9, run.stageIndex + 1), hp, maxHp: run.maxHp,
    boons: run.boons.slice(), scrap: run.scrap, cores: run.coresEarned+winReward, coins: payout,
    elapsed: Math.round((Date.now() - run.startedAt) / 1000), at: Date.now()
  };
  next.activeRun = null;
  next.items={};
  next.runHistory=[next.lastRun,...(next.runHistory||[])].slice(0,20);
  if(win&&run.mode==='campaign')next.campaignComplete=next.lastRun;
  if(!exCommitSaveCandidate(next)){
    state='saveerror';keys.clear();stopMusic();
    exShow('<div class="ex-kicker">尚未保存</div><h2>结算写入失败</h2><p>本局结算尚未提交。保留此页面，恢复存储权限后重试；重试成功前不会重复发放金币与核心。</p><button data-ex-finishretry="'+(win?'1':'0')+'">重试保存结算</button>');return false;
  }
  EX_ENDED=true;EX_FLOW_RETRY=null;EX_ABANDON=null;run.hp=hp;run.coresEarned+=winReward;
  clearCombatStage();archetypeCleanup();
  exRestoreLevels();
  run.status = win ? 'won' : 'lost';
  run.active = false;
  state = 'runend';
  sound(win ? 880 : 90, win ? .3 : .5, win ? 'triangle' : 'sawtooth', .06, win ? 1320 : 40);
  overlay.classList.add('hidden');
  keys.clear();
  if(win&&run.mode==='campaign'){exShowCampaignEnding(save.campaignComplete);exRenderHub();return true;}
  exShow(`<div class="ex-kicker">${win ? '远征完成' : '远征结束'}</div><h2>${win ? '抵达终点' : '本局结束'}</h2>
    <p class="ex-sub">${win ? '3 幕 9 关的战斗告一段落；12 个区段仍等待下一次远征。' : '本局词条与改装已清空，核心与金币保留。'}</p>
    <div class="ex-stats"><span>种子<b>${run.seed}</b></span><span>分享码<b>${exShareCode(run)}</b></span><span>难度<b>${run.diff.name}</b></span><span>阶段<b>第 ${exActNo()} 幕 · ${Math.min(9, run.stageIndex + (win ? 0 : 1))}/9</b></span><span>核心<b>+${run.coresEarned}</b></span><span>废料<b>${run.scrap}</b></span><span>金币折算<b>+${payout}</b></span></div>
    <div class="ex-build"><b>本局构筑</b>${run.boons.length ? run.boons.map(id => { const b = EX_BOONS.find(x => x.id === id); return `<span>${b ? b.name : id}</span>`; }).join('') : '<span>无词条</span>'}</div>
    <div class="ex-actions"><button data-ex-new="1">新的远征</button><button data-ex-copy="1">复制分享码</button><button class="ex-ghost" data-ex-home="1">返回大厅</button></div>`);
  exRenderHub();
}
function exEndRun(reason) {
  if (!EX_RUN || EX_RUN.status !== 'active') return;
  if(EX_RUN.mode==='campaign'){
    const mission=EX_CAMPAIGN_MISSIONS[EX_RUN.stageIndex];
    exLoadRun();
    overlay.classList.add('hidden');
    exShow(`<div class="ex-kicker">${mission.chapter}</div><h2>任务受挫</h2><p>${mission.title} · 从任务起点重试。已完成任务、天赋和装备均已保存。</p><div class="ex-actions"><button data-ex-resume="1">重试当前任务 →</button><button class="ex-ghost" data-ex-home="1">返回大厅</button></div>`);
    return;
  }
  EX_RUN.hp = player ? Math.max(0, player.hp) : 0;
  exFinishRun(false);
}
function exContinueRun() {
  if (!EX_RUN) exLoadRun();
  if (!EX_RUN||EX_RUN.status!=='active') return false;
  if(state==='title'&&EX_RUN.mode==='campaign'&&EX_RUN.phase==='combat'&&
     (EX_RUN.maxHp!==exMaxHp()||Object.keys(save.loadout).some(key=>EX_RUN[key]!==save.loadout[key]))){
    if(!exFlowTransition(()=>{
      Object.assign(EX_RUN,save.loadout);
      EX_RUN.maxHp=exMaxHp();
      EX_RUN.hp=EX_RUN.stageStartHp=EX_RUN.maxHp;
    })){
      exFlowFailed(()=>{state='title';exContinueRun();});
      return false;
    }
  }
  EX_RUN.status = 'active'; EX_RUN.active = true;
  exResumeRunPhase();
}
const EX_COLL_TABS = [['primary', '主武器'], ['secondary', '副武器'], ['melee', '近战'], ['armor', '装甲']];
function exWeaponPrice(w) { return flightGearPrice(w); }
function exOpenCollection(tab = 'primary') {
  const weapons = WEAPONS.filter(w => w.slot === tab);
  const armors = CHARACTERS;
  const rows = tab === 'armor' ? armors.map(a => ({ id: a.id, name: a.name, desc: a.desc, price: flightGearPrice(a), owned: save.unlocks.armors.includes(a.id), equipped: save.loadout.armorId === a.id, kind: 'armor' })) : weapons.map(w => ({ id: w.id, name: w.name, desc: w.desc, price: exWeaponPrice(w), owned: save.unlocks.weapons.includes(w.id), equipped: (save.loadout.primary === w.id || save.loadout.secondary === w.id || save.loadout.melee === w.id), kind: 'weapon', slot: w.slot }));
  exShow(`<div class="ex-kicker">COLLECTION · 金币 ${save.coins || 0} · 核心 ${save.cores || 0}</div><h2>收藏</h2>
    <div class="ex-actions">${EX_COLL_TABS.map(([id, label]) => `<button class="${tab === id ? '' : 'ex-ghost'}" data-ex-colltab="${id}">${label}</button>`).join('')}</div>
    ${tab==='armor'?`<div class="ex-row"><div><strong>装甲研究 ${save.research.armor}/2</strong><span>每级永久增加 1 点最大装甲。</span></div><div class="ex-row-act"><button data-ex-research="armor" ${save.research.armor>=2||save.cores<25?'disabled':''}>升级 · 25 核心</button></div></div>`:''}
    <div class="ex-list">${rows.map(r => `<div class="ex-row"><div class="ex-collection-model">${r.kind==='armor'?characterPreviewSVG(r.id,save.loadout.primary):weaponPreviewSVG(r.id)}</div><div><strong>${r.name}</strong><span>${r.desc}</span><small>${r.kind === 'armor' ? '装甲' : ({ primary: '主武器', secondary: '副武器', melee: '近战' })[r.slot] || ''}${r.equipped ? ' · 当前装备' : ''}</small></div><div class="ex-row-act">${r.owned ? (r.equipped ? '<b>已装备</b>' : `<button data-ex-equip="${r.id}">装备</button>`) : `<button data-ex-unlock="${r.id}" ${save.coins < r.price ? 'disabled' : ''}>解锁 ${r.price} 金币</button>`}</div></div>`).join('')}</div>
    <div class="ex-actions"><button class="ex-ghost" data-ex-close="1">返回</button></div>
    <h3 style="margin-top:18px">最近远征</h3><div class="ex-list">${(save.runHistory || []).slice(0, 8).map(r => `<div class="ex-row"><div><strong>${r.win ? '通关' : '结束'} · 第 ${r.stage}/9 关</strong><span>种子 ${r.seed} · ${r.difficulty} · 核心 +${r.cores}</span></div><div class="ex-row-act"><b>${r.coins} 金币</b></div></div>`).join('') || '<div class="ex-row"><div><span>还没有远征记录</span></div></div>'}</div>`);
}
function exUnlockItem(id) {
  const w = WEAPONS.find(x => x.id === id);
  const a = CHARACTERS.find(x => x.id === id);
  const price = w ? exWeaponPrice(w) : (a ? flightGearPrice(a) : 0);
  if (!price || save.coins < price || (w ? save.unlocks.weapons : save.unlocks.armors).includes(id)) return false;
  const next = exSaveClone(save);next.coins -= price;
  if (w) { next.unlocks.weapons.push(id); if (next.unlocks.weapons.length >= 20 && !next.achievements.includes('rogue_weapon20')) next.achievements.push('rogue_weapon20'); }
  if (a) next.unlocks.armors.push(id);
  if (!exCommitSaveCandidate(next)) return false;
  exOpenCollection(w ? w.slot : 'armor');
}
function exEquipItem(id) {
  const next = exSaveClone(save);
  const w = WEAPONS.find(x => x.id === id);
  if (w) {
    if (!save.unlocks.weapons.includes(id)) return false;
    if (w.slot === 'primary') { next.loadout.primary = id; next.weapon = id; }
    else if (w.slot === 'secondary') { next.loadout.secondary = id; next.secondary = id; }
    else { next.loadout.melee = id; next.melee = id; }
  } else {
    const a = CHARACTERS.find(x => x.id === id);
    if (!a || !save.unlocks.armors.includes(id)) return false;
    next.loadout.armorId = id; next.character = id;
  }
  if (!exCommitSaveCandidate(next)) return false; exOpenCollection(w ? w.slot : 'armor');
}
function exBuyResearch(id,collection=false) {
  if (!['armor','reroll','scrap'].includes(id)) return false;
  if(collection&&id!=='armor')return false;
  const cost = collection?25:id==='armor'?100:80;
  if (!save.research || (save.research[id] || 0) >= 2 || (save.cores || 0) < cost) return false;
  const next=exSaveClone(save);next.cores-=cost;next.research[id]++;
  if (!exCommitSaveCandidate(next)) return false;
  if(collection)exOpenCollection('armor');else exOpenSetup();
  return true;
}
function exStartExpedition(seed,difficulty,armor,primary) {
  if (exNewRun(seed,difficulty,armor,primary)) {
    exHide();exEnterStage();return true;
  }
  exShow('<h2>远征未开始</h2><p>存档未能写入。请检查浏览器存储权限，或在设置中处理受保护的存档。</p><button data-ex-close="1">返回</button>');
  return false;
}
function exStartCampaign(difficulty){
  if(save.campaignComplete&&EX_RUN?.status!=='active'){exShowCampaignEnding(save.campaignComplete);return true;}
  if(EX_RUN?.status==='active')return exContinueRun();
  if(exNewRun('',difficulty,save.loadout.armorId,save.loadout.primary,'campaign')){
    exResumeRunPhase();return true;
  }
  exShow('<h2>主线尚未开始</h2><p>存档未能写入。请检查浏览器存储权限，或在设置中处理受保护的存档。</p><button data-ex-close="1">返回</button>');
  return false;
}
function exShowCampaignEnding(summary){
  const talents=[...new Set(summary.boons)].map(id=>EX_BOONS.find(boon=>boon.id===id)?.name).filter(Boolean);
  exShow(`<div class="ex-kicker">主线完成 · 9 / 9</div><h2>云港恢复通航</h2><p>终端的封锁指令已解除。备用回路维持了供电，撤离的维修队可以回到云港。</p><p>金币和购买的装备已收入档案。再出发将保留余额、装备与研究，重新分配战技。</p><div class="ex-stats"><span>训练等级<b>${summary.boons.length}</b></span><span>结余金币<b>${totalCoins}</b></span></div><div class="ex-build"><b>已习得天赋</b>${talents.map(name=>'<span>'+name+'</span>').join('')}</div><div class="ex-actions"><button data-flight-replay="1">再次出发</button><button data-ex-home="1">返回大厅</button></div>`);
}
function exOpenSetup() {
  if(!EX_RUN||EX_RUN.mode==='campaign'||EX_RUN.status!=='active'){
    exShow(`<div class="ex-kicker">主线整备</div><h2>选择出发难度</h2><p class="ex-sub">装备可在大厅的收藏中调整。难度随本次主线保存。</p><div class="ex-form"><label>难度<select id="ex-diff">${Object.values(EX_DIFFS).filter(d=>save.unlocks.difficulties.includes(d.id)).map(d=>`<option value="${d.id}" ${d.id==='standard'?'selected':''}>${d.name}</option>`).join('')}</select></label></div><div class="ex-actions"><button data-ex-start="1">开始主线</button><button class="ex-ghost" data-ex-close="1">返回</button></div>`);
    return;
  }
  const armors = CHARACTERS.filter(c => save.unlocks.armors.includes(c.id) || !c.price);
  const primaries = WEAPONS.filter(w => w.slot === 'primary' && (save.unlocks.weapons.includes(w.id) || !w.price));
  exShow(`<div class="ex-kicker">EXPEDITION SETUP</div><h2>远征准备</h2>
    <p class="ex-sub">每次远征选择不同路线和构筑。3 幕 × 3 关，9 关 3 个 Boss；局内词条死亡即失，核心与金币保留。</p>
    <div class="ex-form">
      <label>装甲<select id="ex-armor">${armors.map(c => `<option value="${c.id}" ${c.id === (EX_RUN ? EX_RUN.armorId : save.loadout.armorId) ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
      <label>初始主武器<select id="ex-primary">${primaries.map(w => `<option value="${w.id}" ${w.id === (EX_RUN ? EX_RUN.primary : save.loadout.primary) ? 'selected' : ''}>${w.name}</option>`).join('')}</select></label>
      <label>难度<select id="ex-diff">${Object.values(EX_DIFFS).map(d => `<option value="${d.id}" ${!save.unlocks.difficulties.includes(d.id) ? 'disabled' : ''} ${d.id === (EX_RUN?.difficulty || save.lastRun?.difficulty || 'standard') ? 'selected' : ''}>${d.name} · ${save.unlocks.difficulties.includes(d.id) ? '敌HP×'+d.hp : '标准难度首胜后解锁'}</option>`).join('')}</select></label>
      <label>种子<input id="ex-seed" maxlength="80" placeholder="留空随机 / 粘贴分享码" value="${EX_RUN ? EX_RUN.seed : ''}"></label>
    </div>
    <div class="ex-sub">核心 ${save.cores || 0} · 研究：初始装甲 +${save.research.armor} · 重掷 +${save.research.reroll} · 废料 +${save.research.scrap*10}%</div>
    <div class="ex-actions">${[['armor','初始装甲',100],['reroll','开局重掷',80],['scrap','废料回收',80]].map(([id,name,cost])=>`<button data-ex-research="${id}" ${save.cores < cost || save.research[id] >= 2 ? 'disabled' : ''}>${name} ${save.research[id]}/2（${cost} 核心）</button>`).join('')}<button data-ex-start="1">开始远征</button>${EX_RUN?.status==='active' ? '<button class="ex-ghost" data-ex-resume="1">继续当前远征</button>' : ''}<button class="ex-ghost" data-ex-close="1">取消</button></div>`);
}

/* ---------------- legacy overrides ---------------- */
const exMaxArmorBase = maxArmor;
maxArmor = function () {
  if (!exActive()) return exMaxArmorBase();
  return exMaxHp();
};
const exEffectiveBase = effectiveWeapon;
effectiveWeapon = function (w) {
  if (!exActive()) return exEffectiveBase(w);
  const m = (EX_RUN.weaponMods || {})[w.id] || {};
  const r = exBoonStats();
  const low = EX_RUN.boons.includes('lowhp') && player && player.hp <= 2 ? 1.45 : 1;
  const last = EX_RUN.boons.includes('lastshot') && typeof weaponAmmo !== 'undefined' && weaponAmmo[w.id] && weaponAmmo[w.id].rounds === 1 ? 2.5 : 1;
  const scale = (1 + (EX_RUN.mode==='campaign'?.10:.16) * (m.power || 0)) * (1 + (r.power || 0) + (w.slot==='melee'?(r.meleePower||0):0)) * low * last;
  return {
    ...w,
    damageScale: scale,
    dmg: w.dmg * scale,
    rate: Math.max(.045, w.rate * (1 - (EX_RUN.mode==='campaign'?.055:.08) * (m.cycle || 0)) * Math.max(.5, 1 - (r.haste || 0) - (exBoonTimers().frenzy>0?.07*exBoonCount('frenzy'):0))),
    speed: w.speed * (1 + .1 * (m.utility || 0)),
    reach: w.slot === 'melee' ? w.reach + 3 * (m.utility || 0) + (r.reach || 0) : w.reach,
    life: w.life === undefined ? undefined : w.life * (1 + .08 * (m.utility || 0)),
    crit: Math.min(.7, (charDef().crit || 0) + (r.crit || 0) + (Math.abs(player?.vx||0)<1?.08*exBoonCount('precision'):0)),
    pierce: !!w.pierce
  };
};
const exSlotBase = slotWeapon;
slotWeapon = function (slot) {
  if (!exActive()) return exSlotBase(slot);
  const id = slot === 'primary' ? EX_RUN.primary : slot === 'secondary' ? EX_RUN.secondary : EX_RUN.melee;
  const w = WEAPONS.find(x => x.id === id) || WEAPONS[0];
  return effectiveWeapon(w);
};
const exStartRunBase = startRun;
startRun = function (seed) {
  if (EX_RUN && EX_RUN.status === 'active') { exSyncLegacy(); return EX_RUN.seed; }
  return exStartRunBase(seed);
};
const exRebuildBase = rebuildRunBoons;
rebuildRunBoons = function () { if (EX_RUN) { exSyncLegacy(); return; } return exRebuildBase(); };
const exPersistentBase = persistentBoonStats;
persistentBoonStats = function () { if (EX_RUN) return exBoonStats(); return exPersistentBase(); };
const exAddCoinsBase = addCoins;
addCoins = function (n) {
  if (exActive() && ['playing', 'paused', 'reward'].includes(state)) { const earned=exEarnStageScrap(n); score += earned; exHudTick(); return; }
  return exAddCoinsBase(n);
};
const exWinBase = winLevel;
winLevel = function () { exCompleteStage(); };
const exDamageBase = damage;
damage = function (...args) {
  const shielded = player && (player.shield > 0 || player.inv > 0);
  const r = exDamageBase(...args);
  if (exActive() && shielded) exBoonThorns();
  if (exActive() && state === 'dead' && EX_RUN.boons.includes('revive') && !EX_RUN.revived) {
    EX_RUN.revived = true; state = 'playing'; player.hp = Math.min(player.maxHp,3); player.inv = 3; player.shield = 0; exSyncLegacy(); unlockAch('rogue_revive');
    overlay.classList.add('hidden'); notice = '涅槃协议 · 复苏'; noticeTime = 2.5; return r;
  }
  if (exActive() && state === 'dead') exEndRun('dead');
  return r;
};
const exBeginCountBase = begin;
begin = function (...args) {
  const before = save.stats.runs;
  const r = exBeginCountBase(...args);
  if (EX_RUN && EX_RUN.stageIndex > 0) save.stats.runs = before;
  return r;
};
const exRenderCodexBase = renderCodex;
renderCodex = function () {
  exRenderCodexBase();
  const list = document.getElementById('codex-list'); if (!list) return;
  const enemies = (save.codex && save.codex.enemies) || {};
  [...list.querySelectorAll('.codex-card')].forEach((card, i) => {
    const e = ENEMY_CODEX[i]; if (!e) return;
    const n = enemies[e.type] || 0;
    card.classList.toggle('locked', n === 0);
    card.style.opacity = n === 0 ? '.55' : '1';
    card.querySelectorAll('.codex-count').forEach(x => x.remove());
    const small = document.createElement('small'); small.className = 'codex-count';
    small.textContent = n ? '已击杀 ' + n : '尚未遭遇';
    small.style.cssText = 'display:block;margin-top:6px;color:#8fb0bd;font-size:10px';
    card.querySelector('div').appendChild(small);
  });
  let boss = document.getElementById('boss-codex');
  if (!boss) { boss = document.createElement('section'); boss.id = 'boss-codex'; list.parentNode.appendChild(boss); }
  const bosses = (save.codex && save.codex.bosses) || {};
  boss.innerHTML = '<h3>Boss 图鉴</h3><div class="codex-grid">' + BOSS_ARCHETYPES.map(b => {
    const n = bosses[b.id] || 0;
    return `<div class="codex-card" style="opacity:${n ? 1 : .55}"><span class="glyph">${n ? '◆' : '?'}</span><div><span class="tagline">${n ? '已击败 ' + n + ' 次' : '尚未遭遇'}</span><strong>${n ? b.name : '未知 Boss'}</strong><p>${n ? b.mechanic + '。' + b.counter : '击败后解锁机制与应对。'}</p></div></div>`;
  }).join('') + '</div>';
};
const exHomeBase = toLobby;
toLobby = function (...args) {
  if (EX_RUN?.status === 'active') {
    if (!exSaveRun()) {
      exFlowFailed(() => toLobby(...args));
      return false;
    }
    exLoadRun();
  }
  clearCombatStage();archetypeCleanup();
  exRestoreLevels();
  return exHomeBase(...args);
};
const exRefreshBase = refreshLobby;
refreshLobby = function (...args) { const r = exRefreshBase(...args); exRenderHub(); return r; };
const exUpdateBase = update;
update = function (...args) {
  const r = exUpdateBase(...args); exHudTick(); exAudioTick();
  if(state==='playing'&&player)syncMusicScene();
  if (exActive() && state === 'playing' && player.hp <= 1 && (!EX_RUN.lastBeat || Date.now() - EX_RUN.lastBeat > 1000)) { EX_RUN.lastBeat = Date.now(); sound(55, .1, 'sine', .05); }
  return r;
};

/* Snapshot the existing trigger, then apply the boon owner once. */
const exFireBase = fireBullet;
fireBullet = function (...args) {
  const before = new Set(bullets), origin=player?{x:player.x+7,y:player.y+11}:null;
  const ok = exFireBase(...args);
  if(ok!==false&&exActive())exBoonOnFire(bullets.filter(b=>!before.has(b)),origin);
  return ok;
};
/* thorns + companion on entry are wired in damage/enterStage. */
const exHitBase = rogueOnProjectileHit;
rogueOnProjectileHit = function (b, e) {
  const r = exHitBase(b, e);
  if(exActive()&&e)exBoonOnHit(b,e);
  return r;
};
/* thorns / crit chain hooks (small, safe wrappers) */
const exDieBase = dieEnemy;
dieEnemy = function (e) {
  const wasDead=e.dead;
  const r = exDieBase(e);
  if(exActive()&&!wasDead&&e.dead){
    const ck=e.kind||e.type;if(save.codex?.enemies)save.codex.enemies[ck]=(save.codex.enemies[ck]||0)+1;
    exBoonOnKill(e);
  }
  return r;
};
const exFinishBossBase = finishBoss;
finishBoss = function (...args) {
  const defeatedBefore=!!boss?.dead;
  const r = exFinishBossBase(...args);
  if(!defeatedBefore&&boss?.dead&&exActive())exBoonOnKill(boss);
  if (!defeatedBefore && boss?.dead && exActive() && bossArchetype && save.codex && save.codex.bosses) {
    const id = bossArchetype.id; save.codex.bosses[id] = (save.codex.bosses[id] || 0) + 1;
  }
  return r;
};
function exAreaAt(x,y,radius,dmg,exclude=null){
 if(!exActive())return;
 rogueAttackFXAdd(x,y,'#bdeaff',radius,.25);
 for(const e of rogueAttackTargets())if(e!==exclude&&Math.hypot(e.x+e.w/2-x,e.y+e.h/2-y)<radius+(e===boss?20:0))rogueAttackDamage(e,dmg);
}

/* ---------------- UI ---------------- */
function exInjectUI() {
  if (EX_UI_READY) return;
  EX_UI_READY = true;
  if (typeof document.createElement !== 'function' || !document.head || !document.body) return;
  const lobby = document.getElementById('lobby');
  if (lobby && !document.getElementById('ex-hub')) {
    const hub = document.createElement('section'); hub.id = 'ex-hub'; hub.setAttribute('aria-label', '远征状态');
    (lobby.querySelector('.launch-copy') || lobby).appendChild(hub);
  }
  if (!document.getElementById('ex-overlay')) {
    const ov = document.createElement('div'); ov.id = 'ex-overlay'; ov.className = 'ex-overlay'; ov.hidden = true;
    ov.innerHTML = '<div class="ex-panel" id="ex-panel"></div>';
    document.body.appendChild(ov);
    document.addEventListener('fullscreenchange',()=>{if(!ov.hidden)exPlaceOverlay(ov);});
    ov.addEventListener('click', ev => {
      const t = ev.target.closest('[data-flight-buy],[data-flight-depart],[data-flight-reopen],[data-flight-replay],[data-ex-boon],[data-ex-skip],[data-ex-start],[data-ex-mission],[data-ex-resume],[data-ex-close],[data-ex-new],[data-ex-home],[data-ex-abandon],[data-ex-route],[data-ex-weapon],[data-ex-shop],[data-ex-shopleave],[data-ex-research],[data-ex-reroll],[data-ex-colltab],[data-ex-unlock],[data-ex-equip],[data-ex-finishretry],[data-ex-flowretry],[data-ex-archive],[data-ex-cancelabandon],[data-ex-confirmabandon],[data-ex-copy],[data-ex-packselect],[data-ex-packassign]');
      if (!t) return;
      if(t.dataset.flightBuy)flightBuy(t.dataset.flightBuy,t.dataset.exStep);
      else if(t.dataset.flightReopen)flightReopen(t.dataset.exStep);
      else if(t.dataset.flightDepart)flightDepart(t.dataset.exStep);
      else if(t.dataset.flightReplay&&save.campaignComplete&&!save.activeRun){if(exNewRun('','standard',save.loadout.armorId,save.loadout.primary,'campaign'))exResumeRunPhase();}
      else if(t.dataset.exPackselect)exOpenBackpack(t.dataset.exPackselect);
      else if(t.dataset.exPackassign!==undefined)exAssignQuickItem(t.dataset.exPackitem,Number(t.dataset.exPackassign));
      else if(t.dataset.exArchive){exHide();EX_HUB_RETURN='archives';openMenu(t.dataset.exArchive);}
      else if(t.dataset.exCancelabandon)exCancelAbandon();
      else if(t.dataset.exConfirmabandon)exConfirmAbandon(t.dataset.exConfirmabandon);
      else if (t.dataset.exFlowretry) exRetryFlow();
      else if (t.dataset.exMission) exStartCampaignMission(t.dataset.exStep);
      else if (t.dataset.exFinishretry !== undefined) exFinishRun(t.dataset.exFinishretry==='1');
      else if (t.dataset.exBoon) exChooseBoon(t.dataset.exBoon,t.dataset.exStep);
      else if (t.dataset.exRoute) exChooseRoute(t.dataset.exRoute,t.dataset.exStep);
      else if (t.dataset.exWeapon) exChooseWeapon(t.dataset.exWeapon,t.dataset.exStep);
      else if (t.dataset.exShop) exBuyShop(t.dataset.exShop,t.dataset.exStep);
      else if (t.dataset.exShopleave) exOfferRoute(t.dataset.exStep);
      else if (t.dataset.exSkip) { if (state === 'weapon') exSkipWeapon(t.dataset.exStep); else exSkipReward(t.dataset.exStep); }
      else if (t.dataset.exResearch) exBuyResearch(t.dataset.exResearch,!!document.getElementById('ex-panel').querySelector('[data-ex-colltab]'));
      else if (t.dataset.exReroll) exRerollRewards(t.dataset.exStep);
      else if (t.dataset.exColltab) exOpenCollection(t.dataset.exColltab);
      else if (t.dataset.exUnlock) exUnlockItem(t.dataset.exUnlock);
      else if (t.dataset.exCopy) { try { const code = exShareCode(EX_RUN); if (navigator.clipboard) navigator.clipboard.writeText(code); else prompt('分享码', code); } catch (e) { prompt('分享码', exShareCode(EX_RUN)); } }
      else if (t.dataset.exEquip) exEquipItem(t.dataset.exEquip);
      else if (t.dataset.exStart) exStartCampaign(document.getElementById('ex-diff').value);
      else if (t.dataset.exResume) { exHide(); exContinueRun(); }
      else if (t.dataset.exClose) exHide();
      else if (t.dataset.exNew) { exHide(); exOpenSetup(); }
      else if (t.dataset.exHome) { exHide(); toLobby(); }
    });
  }
  if (!document.getElementById('ex-rotate')) { const r = document.createElement('div'); r.id = 'ex-rotate'; r.textContent = '建议横屏游玩：竖屏视野较窄'; (document.querySelector('.combat-controls')||document.getElementById('stage')||document.body).appendChild(r); }
  const lg = document.getElementById('launch-game'); if (lg) { lg.textContent = '远征准备 →'; lg.onclick = exOpenSetup; }
  const settings = document.getElementById('page-settings');
  if (settings && !document.getElementById('ex-audio-mix')) {
    const sec = document.createElement('section'); sec.id = 'ex-audio-mix';
    sec.innerHTML = '<h3>音频混音</h3><div class="setting-row"><div><strong>音效音量</strong><small>射击/命中/UI</small></div><label class="volume-control"><input id="ex-sfx-vol" type="range" min="0" max="100" step="5" value="' + Math.round(EX_MIX.sfx * 100) + '"><output id="ex-sfx-out">' + Math.round(EX_MIX.sfx * 100) + '%</output></label></div><div class="setting-row"><div><strong>音乐音量</strong><small>关卡/Boss 主题</small></div><label class="volume-control"><input id="ex-music-vol" type="range" min="0" max="100" step="5" value="' + Math.round(EX_MIX.music * 100) + '"><output id="ex-music-out">' + Math.round(EX_MIX.music * 100) + '%</output></label></div>';
    settings.insertBefore(sec, settings.querySelector('p.panel-note'));
    const bind = (id, out, key) => { const el = document.getElementById(id); el.oninput = () => { EX_MIX[key] = Number(el.value) / 100; document.getElementById(out).textContent = el.value + '%'; try { localStorage.setItem(EX_MIX_KEY, JSON.stringify(EX_MIX)); } catch (e) {} exApplyMix(); }; };
    bind('ex-sfx-vol', 'ex-sfx-out', 'sfx'); bind('ex-music-vol', 'ex-music-out', 'music'); exApplyMix();
  }
  const pane = document.getElementById('save-recovery-tools');
  if (pane && !document.getElementById('ex-save-reset')) {
    const btn = document.createElement('button'); btn.id = 'ex-save-reset'; btn.textContent = '放弃损坏存档并新建'; btn.style.marginTop = '10px';
    btn.onclick = () => { if (!confirm('放弃当前存档并新建？永久进度会重置，原始文件仍保留供导出。')) return; exDiscardDamagedSave(); };
    pane.appendChild(btn);
  }
}
function exPlaceOverlay(ov){const host=document.fullscreenElement||document.querySelector('.viewport-fullscreen')||document.body;if(host&&ov.parentElement!==host){const modal=EX_MODAL_BLOCK?.overlay===ov;if(modal)exModalRelease();host.appendChild(ov);if(modal)exModalMount(ov,false);}}
function exShow(html) { exInjectUI(); const ov = document.getElementById('ex-overlay'); const p = document.getElementById('ex-panel'); if (!ov || !p) return; exPlaceOverlay(ov);p.innerHTML = html; ov.hidden = false;exModalMount(ov); }
function exHide() { const ov = document.getElementById('ex-overlay'); if (ov) ov.hidden = true;exModalRelease(true); }
function exRenderHub() {
  exInjectUI();
  const hub = document.getElementById('ex-hub'); if (!hub) return;
  const active = EX_RUN && EX_RUN.status === 'active';
  const campaign=active&&EX_RUN.mode==='campaign',completed=save.campaignComplete;
  const mission=campaign?EX_CAMPAIGN_MISSIONS[Math.min(8,EX_RUN.stageIndex)]:null;
  const last = save.lastRun;
  hub.innerHTML = active
    ? (campaign?'':'<button data-hub="abandon">结束本局…</button>')
    : (last&&!completed ? `<span>最近远征 · ${last.win ? '通关' : '结束'} · 第 ${last.stage}/9 关</span>` : '');
  hub.querySelectorAll('[data-hub]').forEach(btn => btn.onclick = () => {
    if (btn.dataset.hub === 'new') exOpenSetup();
    else if (btn.dataset.hub === 'collection') exOpenCollection();
    else if (btn.dataset.hub === 'continue') exContinueRun();
    else if (btn.dataset.hub === 'abandon') exAbandonRun();
  });
  const pill = document.getElementById('launch-pill'); if (pill) pill.textContent = active&&!campaign?'旧版远征存档':'单人 · 动作 RPG';
  const title = document.getElementById('launch-title'); if (title) title.innerHTML = campaign?`${mission.chapter}<br><em>${mission.title}</em>`:active?'远征<br><em>进行中</em>':completed?'主线<br><em>云港复航</em>':'前往云港<br><em>营救维修队</em>';
  const foot = document.getElementById('launch-foot'); if (foot) foot.textContent = campaign?`训练 ${EX_RUN.boons.length} 级 · 核心 ${save.cores||0}`:completed?'九关已完成':`核心 ${save.cores || 0}`;
  const difficulty='standard';
  const launch=document.getElementById('launch-game');
  if(launch){
    launch.innerHTML=(campaign?'继续主线':active?'继续远征':completed?'回顾结局':'开始主线')+' <span>→</span>';
    launch.onclick=()=>{
      if(state!=='title')return false;
      if(EX_RUN?.status==='active')return exContinueRun();
      return exStartCampaign(difficulty);
    };
  }
  const prep=document.getElementById('launch-setup');if(prep)prep.hidden=active||!!completed;
  const desc = document.getElementById('launch-desc');
  if (desc) desc.innerHTML = campaign
    ? `${EX_RUN.phase==='reward'?'补给站营业中':mission.title}<br>已完成 ${EX_RUN.stageIndex} / 9 项任务`
    : active?`第 ${exActNo()} 幕 · 第 ${exStageNoInAct()}/3 区域<br>废料 ${EX_RUN.scrap} · 本局核心 +${EX_RUN.coresEarned}`
    : completed?'云港供电与航道已恢复。':'云港失去供电，维修队被困。<br>主线从云上工厂开始。';
  const abandon=document.getElementById('round-home');if(abandon)abandon.hidden=campaign;
  const pauseHint=document.querySelector('#round-actions small');
  if(pauseHint)pauseHint.textContent=campaign?'续玩从任务起点开始，已完成的任务与天赋保留。':'续玩从本关起点开始。放弃本局需再次确认。';
  const route=document.getElementById('lobby-route');
  if(route&&(!active||campaign)){
    const chapter=campaign?Math.min(2,Math.floor(EX_RUN.stageIndex/3)):completed?3:0;
    route.innerHTML='<ol>'+EX_CAMPAIGN_CHAPTERS.map((name,i)=>`<li class="${i<chapter?'cleared':i===chapter?'current':'pending'}"${i===chapter?' aria-current="step"':''}><b>${name}</b></li>`).join('')+'</ol>';
  }
}
function exRotateTick() {
  const el = document.getElementById('ex-rotate'); if (!el) return;
  const show = EX_RUN&&EX_RUN.status==='active' && ['playing','paused'].includes(state) && !menuOpen && window.innerHeight > window.innerWidth && window.innerWidth < 700;
  const display=show?'block':'none';if(el.style.display!==display)el.style.display=display;
}
function exCombatHudInfo(){
 if(!EX_RUN||EX_RUN.status!=='active')return null;
 if(EX_RUN.mode==='campaign'){
  const mission=EX_CAMPAIGN_MISSIONS[Math.min(8,EX_RUN.stageIndex)];
  return {stage:`主线 ${Math.min(9,EX_RUN.stageIndex+1)}/9 · 训练 ${EX_RUN.boons.length} 级`,stageName:mission.title,meta:'待结算金币 '+Math.floor(EX_RUN.scrap)};
 }
 return {stage:'第 '+exActNo()+' 幕 '+exStageNoInAct()+'/3 · '+Math.min(9,EX_RUN.stageIndex+1)+'/9',stageName:level.name,meta:'废料 '+Math.floor(EX_RUN.scrap)+' · 核心 +'+EX_RUN.coresEarned+'\n词条 '+EX_RUN.boons.length};
}
function exHudTick() {
  exRotateTick();
}
/* ---------------- Phase 3 audio event wiring ---------------- */
function exAudioTick() {
  if (!exActive() || state !== 'playing' || !boss || !boss.active || boss.dead) return;
  const key = String(EX_RUN.id || EX_RUN.seed) + ':' + EX_RUN.stageIndex;
  if (EX_AUDIO.bossKey !== key) { EX_AUDIO.bossKey = key; EX_AUDIO.bossStage = 1; }
  const ratio = boss.hp / Math.max(1, boss.max);
  const stage = ratio < .32 ? 3 : ratio < .68 ? 2 : 1;
  if (stage > EX_AUDIO.bossStage) {
    for (let s = Math.max(2, EX_AUDIO.bossStage + 1); s <= stage; s++) exSfx('bossPhase', s);
    EX_AUDIO.bossStage = stage;
    notice = combatBossName() + ' · 阶段 ' + stage + ' · 攻击节奏加快';
    noticeTime = 2.2;
  }
}
const exAudioFireBase = fireBullet;
fireBullet = function (...args) {
  const weapon = weaponDef(), result = exAudioFireBase(...args);
  if (result !== false) exSfx('fire',1,{weapon:weapon.id,pattern:weapon.pattern,pan:(player.x-cam)/W*2-1});
  return result;
};
const exAudioKillBase = dieEnemy;
dieEnemy = function (e) {
  const before = kills, result = exAudioKillBase(e);
  if (kills > before) exSfx('kill',1,{pan:(e.x-cam)/W*2-1});
  return result;
};
const exAudioDamageBase = damage;
damage = function (...args) {
  const before = player ? player.hp : 0, result = exAudioDamageBase(...args);
  if (state==='playing' && player && player.hp < before) exSfx('hurt');
  return result;
};
const exAudioBossWarnBase = archetypeBeginAction;
archetypeBeginAction = function (...args) {
  const result = exAudioBossWarnBase(...args);
  if (exActive() && boss && boss.active && !boss.dead) exSfx('bossWarn', bossArchetype ? bossArchetype.stage : 1);
  return result;
};
const exAudioBossCommitBase = archetypeCommit;
archetypeCommit = function (...args) {
  const result = exAudioBossCommitBase(...args);
  if (exActive() && boss && boss.active && !boss.dead) cloudSfx('explosion',{pan:(boss.x-cam)/W*2-1});
  return result;
};

/* Shared startup follows in src/boot.js. */
