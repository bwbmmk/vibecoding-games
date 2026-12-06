const assert = require('node:assert/strict');
const { makeGame } = require('./harness-run-v4.cjs');

let groups = 0;
const g = makeGame({ store: new Map() });

/* Presets route expedition events into the new score and effects engine. */
const palette = g.run("Object.keys(EX_SFX)");
assert.equal(palette.length, 10);
for (const name of palette) {
  assert.equal(g.run(`exSfx(${JSON.stringify(name)})`), true);
  assert.ok(g.run(`EX_AUDIO.counts[${JSON.stringify(name)}]`) >= 1);
}
groups++;

/* The real combat state drives mode changes; node scheduling is covered in
   verify-audio-overhaul.cjs and actual browser lifecycle in the release QA. */
const music = g.run(`(() => {
  exNewRun('music-modes', 'standard', 'assault', 'rifle');
  fixtureEnterStage();
  enemies = [];
  syncMusicScene();
  const quiet = window.CloudAudio.inspect();
  enemies = [{x:player.x+50,y:player.y,dead:false}];
  syncMusicScene();
  const combat = window.CloudAudio.inspect();
  boss.active = true; boss.dead = false; boss.hp = boss.max = 80;
  syncMusicScene();
  return {quiet:quiet.mode, combat:combat.mode, boss:window.CloudAudio.inspect().mode};
})()`);
assert.equal(music.quiet,'explore');
assert.equal(music.combat,'combat');
assert.equal(music.boss,'boss');
groups++;

/* Seeded motif rooms are varied, bounded and reproducible. */
const variants = g.run(`(() => {
  exNewRun('motif-A', 'standard', 'assault', 'rifle');
  const list = EX_RUN.plan.map(stage => exVariantFor(stage));
  const first = JSON.stringify(exVariantFor(EX_RUN.plan[0]));
  const repeat = JSON.stringify(exVariantFor(EX_RUN.plan[0]));
  const stage = { levelId: 0, kind: 'normal', tier: 1 };
  EX_RUN.seed = 111; const a = exVariantFor(stage);
  EX_RUN.seed = 222; const b = exVariantFor(stage);
  return { list, deterministic: first === repeat,
    changed: JSON.stringify({ motifs: a.exMotifs, plats: a.plats, set: a.exSetPiece }) !== JSON.stringify({ motifs: b.exMotifs, plats: b.plats, set: b.exSetPiece }) };
})()`);
assert.equal(variants.deterministic, true);
assert.equal(variants.changed, true);
for (const [i, v] of variants.list.entries()) {
  const stage = g.run(`EX_RUN.plan[${i}]`);
  const expectedRooms = stage.kind === 'boss' ? 2 : 3;
  assert.equal(v.exMotifs.length, expectedRooms, `stage ${i} motif room count`);
  assert.equal(new Set(v.exMotifs.map(m => m.id)).size, expectedRooms, `stage ${i} motifs should not repeat locally`);
  for (const m of v.exMotifs) {
    assert.ok(EX_MOTIF_IDS().includes(m.id));
    const inRoom = v.plats.filter(p => p[0] + p[2] / 2 >= m.x && p[0] + p[2] / 2 <= m.x + m.w);
    assert.ok(inRoom.length >= 4, `stage ${i} ${m.id} should have real platforms`);
    for (const p of inRoom) {
      assert.ok(p[0] >= 0 && p[0] + p[2] <= v.length, `platform x bounds in stage ${i}`);
      assert.ok(p[1] >= 90 && p[1] <= 224 && p[2] >= 40, `platform geometry in stage ${i}`);
    }
  }
  assert.ok(['cache', 'laser'].includes(v.exSetPiece.kind) || (stage.tier === 2 && v.exSetPiece.kind === 'vents') || (stage.tier === 3 && ['vents', 'acid'].includes(v.exSetPiece.kind)));
}
groups++;

function EX_MOTIF_IDS() {
  return g.run('EX_MOTIFS.map(m => m.id)');
}

/* Every set piece creates its real pickups/hazards, not only metadata. */
g.run(`exNewRun('set-pieces', 'standard', 'assault', 'rifle'); EX_RUN.stageIndex = 5; fixtureEnterStage();`);
for (const [kind, expectedHazards] of [['cache', 0], ['laser', 1], ['vents', 2], ['acid', 1]]) {
  const result = g.run(`(() => {
    level.exSetPiece = { kind: '${kind}', name: '测试', x: 1000 };
    const p0 = pickups.length, h0 = hazards.length;
    const applied = exApplyStageSetPiece(exStage());
    return { applied, pickupDelta: pickups.length - p0, hazardDelta: hazards.length - h0 };
  })()`);
  assert.equal(result.applied.kind, kind);
  assert.ok(result.applied.pickups >= 5);
  assert.equal(result.pickupDelta, result.applied.pickups);
  assert.equal(result.hazardDelta, expectedHazards);
  assert.equal(result.applied.hazards, expectedHazards);
}
groups++;

/* Boss phase transitions fire once per stage; combat hooks use the new palettes. */
const bossAudio = g.run(`(() => {
  exNewRun('boss-audio', 'standard', 'assault', 'rifle'); EX_RUN.stageIndex = 2; fixtureEnterStage();
  boss.active = true; boss.hp = boss.max; EX_AUDIO.counts.bossPhase = 0;
  exAudioTick(); const initial = EX_AUDIO.counts.bossPhase || 0;
  boss.hp = boss.max * .5; exAudioTick(); const stage2 = EX_AUDIO.counts.bossPhase || 0;
  exAudioTick(); const repeated = EX_AUDIO.counts.bossPhase || 0;
  boss.hp = boss.max * .2; exAudioTick(); const stage3 = EX_AUDIO.counts.bossPhase || 0;
  return { initial, stage2, repeated, stage3, notice };
})()`);
assert.equal(bossAudio.initial, 0);
assert.equal(bossAudio.stage2, 1);
assert.equal(bossAudio.repeated, 1);
assert.equal(bossAudio.stage3, 2);
assert.match(bossAudio.notice, /阶段 3/);
const combatAudio = g.run(`(() => {
  EX_AUDIO.lastTimes = {};
  const before = Object.assign({}, EX_AUDIO.counts);
  player.hp = 3; player.inv = 0; player.shield = 0; modifierGod = false; damage();
  const enemy = enemies.find(e => !e.dead); if (enemy) dieEnemy(enemy);
  player.ground = true; player.coyote = .1; player.jumpBuffer = .1; player.vy = 0; movePlayerStable(1/60);
  fireBullet(0, true);
  return { hurt: (EX_AUDIO.counts.hurt || 0) - (before.hurt || 0), kill: (EX_AUDIO.counts.kill || 0) - (before.kill || 0), jump: (EX_AUDIO.counts.jump || 0) - (before.jump || 0), fire: (EX_AUDIO.counts.fire || 0) - (before.fire || 0) };
})()`);
assert.ok(combatAudio.hurt >= 1);
assert.ok(combatAudio.kill >= 1);
assert.ok(combatAudio.jump >= 1);
assert.ok(combatAudio.fire >= 1);
groups++;

/* Full expedition with route, reward, weapon and shop audio/variant hooks active. */
const run = g.run(`(() => {
  exNewRun('phase3-full', 'standard', 'assault', 'rifle'); fixtureEnterStage();
  const stages = [];
  for (let step = 0; step < 260; step++) {
    if (state === 'reward') { const id = EX_OFFERS[0] && EX_OFFERS[0].id; if (id) exChooseBoon(id); else exSkipReward(); continue; }
    if (state === 'weapon') { const id = EX_OFFERS[0] && EX_OFFERS[0].id; if (id) exChooseWeapon(id); else exSkipWeapon(); continue; }
    if (state === 'shop') { if (EX_RUN.scrap >= exShopPrice(EX_OFFERS[0])) exBuyShop(EX_OFFERS[0].id); exHide(); exOfferRoute(); continue; }
    if (state === 'route') { const option = EX_OFFERS[1] || EX_OFFERS[0]; exChooseRoute(option.id); continue; }
    if (state === 'runend') break;
    if (state === 'playing') {
      stages.push({ index: EX_RUN.stageIndex, motifs: level.exMotifs.map(m => m.id), set: EX_RUN.currentSetPiece && EX_RUN.currentSetPiece.kind });
      boss.dead = true; player.x = level.exitX + 10; for (let i = 0; i < 16; i++) update(1/60); continue;
    }
    break;
  }
  return { state, stages, win: save.lastRun && save.lastRun.win, history: save.runHistory.length, counts: EX_AUDIO.counts, restored: !LEVELS[0].exVariant || !!EX_RUN };
})()`);
assert.equal(run.state, 'runend');
assert.equal(run.win, true);
assert.equal(run.stages.length, 9);
assert.ok(run.stages.every(s => s.motifs.length >= 2 && s.set));
assert.ok((run.counts.boon || 0) >= 8);
assert.ok((run.counts.purchase || 0) >= 1);
groups++;

console.log(`${groups} Phase 3 audio/motif groups passed; 9 stages=${run.stages.length}, palettes=${palette.length}, motifs=${EX_MOTIF_IDS().length}`);
