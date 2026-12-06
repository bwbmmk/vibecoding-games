const assert = require('node:assert/strict');
const { makeGame } = require('./harness-run-v4.cjs');

function clearStage(g) {
  return g.run(`(() => {
    boss.dead = true; player.x = level.exitX + 10;
    for (let i = 0; i < 16; i++) update(1/60);
    return state;
  })()`);
}
function playRun(g, seed = '4242') {
  return g.run(`(() => {
    exNewRun('${seed}', 'standard', 'assault', 'rifle'); fixtureEnterStage();
    const log = [];
    for (let step = 0; step < 220; step++) {
      if (state === 'reward') { const id = EX_OFFERS[0] && EX_OFFERS[0].id; if (id) exChooseBoon(id); else exSkipReward(); continue; }
      if (state === 'weapon') { const id = EX_OFFERS[0] && EX_OFFERS[0].id; if (id) exChooseWeapon(id); else exSkipWeapon(); continue; }
      if (state === 'shop') { exHide(); exOfferRoute(); continue; }
      if (state === 'route') { const o = EX_OFFERS[1] || EX_OFFERS[0]; exChooseRoute(o.id); continue; }
      if (state === 'runend') { log.push('end'); break; }
      if (state === 'playing') { boss.dead = true; player.x = level.exitX + 10; for (let i = 0; i < 14; i++) update(1/60); log.push(EX_RUN.stageIndex); continue; }
      break;
    }
    return { log, state, stage: EX_RUN && EX_RUN.stageIndex, win: save.lastRun && save.lastRun.win, history: (save.runHistory || []).length };
  })()`);
}

let groups = 0;
const store = new Map();
const g = makeGame({ store });
assert.equal(g.run('save.version'), 4);
assert.equal(g.run('EX_BOONS.length'), 40);
assert.equal(g.run('ACHIEVEMENTS.length >= 21'), true);
const plan = g.run(`(() => { const r = exNewRun('7', 'standard', 'assault', 'rifle'); return { n: r.plan.length, bosses: r.plan.filter(s => s.kind === 'boss').length, alts: r.routePools.length, stages: r.plan.map(s => s.levelId) }; })()`);
assert.equal(plan.n, 9);
assert.equal(plan.bosses, 3);
assert.equal(plan.alts, 3);
assert.equal(new Set(plan.stages).size, 9);
groups++;

assert.equal(g.run("(() => { fixtureEnterStage(); return state; })()"), 'playing');
assert.equal(clearStage(g), 'reward');
assert.equal(g.run("(() => { exChooseBoon(EX_OFFERS[0].id); if(state==='shop'&&EX_RUN.pending.origin==='supply')exOfferRoute(); return state; })()"), 'route');
assert.equal(g.run("(() => { exChooseRoute(EX_OFFERS[1].id); return state; })()"), 'playing');
assert.equal(g.run("!!save.activeRun"), true);
groups++;

/* Reload in a new VM with the same localStorage shows the active run. */
const g2 = makeGame({ store });
assert.equal(g2.run('!!save.activeRun'), true);
assert.ok(g2.run('EX_RUN && EX_RUN.stageIndex') >= 1);
assert.equal(g2.run("(() => { exContinueRun(); return state; })()"), 'playing');
groups++;

/* Full 9-stage run. */
const run = playRun(g2);
assert.equal(run.state, 'runend');
assert.equal(run.win, true);
assert.equal(run.stage, 9);
assert.equal(run.history, 1);
groups++;

/* Death clears the active run but keeps meta/history. */
const store3 = new Map();
const g3 = makeGame({ store: store3 });
g3.run("exNewRun('9', 'standard', 'assault', 'rifle'); fixtureEnterStage(); player.hp = 1; player.inv = 0; player.shield = 0; damage();");
assert.equal(g3.run('state'), 'runend');
assert.equal(g3.run('!!save.activeRun'), false);
assert.equal(g3.run('(save.runHistory || []).length'), 1);
groups++;

/* v3 migration: old stage boons become cores, version becomes 4. */
const v3 = {
  version: 3, coins: 1000, upgrades: { armor: 2, power: 3, rate: 1, magnet: 1, bonus: 1 }, unlocked: 5,
  achievements: [], stats: { kills: 0, deaths: 0, runs: 0, clears: 0, coinsEarned: 0, noDamageClears: 0, purchases: 0, bestTimes: {} },
  weapons: ['rifle', 'pistol', 'knife'], weapon: 'rifle', secondary: 'pistol', melee: 'knife',
  characters: ['assault'], character: 'assault', items: { medkit: 0, shield: 0, bomb: 0, cell: 0 },
  weaponMods: { rifle: { power: 2, cycle: 1, utility: 0 } }, stageBoons: { 0: 'power', 1: 'haste', 2: 'armor' }
};
const store4 = new Map([['untitled_pixel_shooter_save_v3', JSON.stringify(v3)]]);
const g4 = makeGame({ store: store4 });
assert.equal(g4.run('save.version'), 4);
assert.equal(g4.run('save.cores'), 30);
assert.equal(g4.run('Object.keys(save.stageBoons).length'), 0);
assert.equal(g4.run('save.unlocks.weapons.includes("rifle")'), true);
groups++;

console.log(`${groups} roguelike groups passed`);
