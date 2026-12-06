const assert = require('node:assert/strict');
const { makeGame } = require('./harness-run-v4.cjs');

const mainKey = 'untitled_pixel_shooter_save_v3';
const start = "exNewRun('4','standard','assault','rifle');fixtureEnterStage()";

{
  const g = makeGame();
  g.run(start);
  const balance = g.run(`(() => {
    const saveContext = ctx.save, restoreContext = ctx.restore;
    let depth = 0, peak = 0, underflow = false;
    ctx.save = () => { saveContext.call(ctx); peak = Math.max(peak, ++depth); };
    ctx.restore = () => { restoreContext.call(ctx); underflow ||= --depth < 0; };
    for (let frame = 0; frame < 2400; frame++) {
      tick = frame / 60;
      draw();
    }
    return {depth, peak, underflow};
  })()`);
  assert.equal(balance.depth, 0);
  assert.equal(balance.underflow, false);
  assert.ok(balance.peak < 16);
  console.log('PASS 2400 combat draws balance Canvas state');
}

{
  const g = makeGame();
  const goodKey = g.run('SAVE_GOOD_KEY');
  g.run('totalCoins=60;persist();totalCoins=120;persist()');
  const previous = g.store.get(goodKey);
  for (let i = 0; i < 8; i++) {
    const reload = makeGame({store: g.store, failWrite: true});
    assert.equal(reload.run('save.coins'), 120);
    assert.equal(reload.run('saveWriteLocked'), false);
    assert.equal(g.store.get(goodKey), previous);
  }
  g.run(start);
  const valid = JSON.parse(g.store.get(mainKey));
  valid.activeRun.plan[0].levelId = 11;
  const damaged = JSON.stringify(valid);
  g.store.set(mainKey, damaged);
  const backup = g.store.get(goodKey);
  const reload = makeGame({store: g.store});
  assert.equal(reload.run('save.coins'), 120);
  assert.equal(reload.run('save.activeRun'), null);
  assert.equal(g.store.get(goodKey), backup);
  assert.equal(g.store.get(reload.run('SAVE_RAW_KEY')), damaged);
  console.log('PASS unchanged loads avoid writes and repairs preserve the previous good backup');
}

{
  const options = {};
  const g = makeGame(options);
  g.run(start);
  g.run('save.items.medkit=2;EX_RUN.scrap=25;EX_RUN.modifierScrapCarry=.2;exRebaseCombatResources();exSaveRun()');
  g.run("save.items.medkit=1;save.stats.kills++;EX_RUN.scrap=43;EX_RUN.modifierScrapCarry=.8;player.hp=1;pause()");
  const before = g.store.get(mainKey);
  options.failWrite = true;
  assert.equal(g.run('toLobby()'), false);
  assert.equal(g.run('state'), 'saveerror');
  assert.equal(g.run('save.items.medkit'), 1);
  assert.equal(g.store.get(mainKey), before);
  options.failWrite = false;
  assert.equal(g.run('exRetryFlow()'), true);
  assert.equal(g.run('state'), 'title');
  g.run('exContinueRun()');
  assert.equal(g.run('state'), 'playing');
  assert.equal(g.run('EX_RUN.scrap'), 25);
  assert.equal(g.run('EX_RUN.modifierScrapCarry'), .2);
  assert.equal(g.run('save.items.medkit'), 2);
  assert.equal(g.run('player.hp'), g.run('EX_RUN.stageStartHp'));
  console.log('PASS failed return can retry and continue with one coherent checkpoint');
}

{
  const g = makeGame();
  g.run(start);
  g.run('EX_RUN.combatBoundary.stageIndex=8;EX_RUN.combatBoundary.phase="finish";EX_RUN.combatBoundary.hp=0');
  assert.equal(g.run('exSaveRun()'), true);
  assert.equal(g.run('save.activeRun.stageIndex'), 0);
  assert.equal(g.run('save.activeRun.phase'), 'combat');
  g.run('EX_RUN.cyclic=EX_RUN');
  const committed = g.store.get(mainKey);
  assert.equal(g.run('exSaveRun()'), false);
  assert.equal(g.store.get(mainKey), committed);
  console.log('PASS checkpoint extras cannot redirect the run and serialization failure stays recoverable');
}
