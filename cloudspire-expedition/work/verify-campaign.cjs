const assert = require('node:assert/strict');
const {makeGame} = require('./harness-v050.cjs');

const options = {};
let game = makeGame(options);
let run = game.run;
const reload = () => {
  game = makeGame({...options,store:game.store});
  run = game.run;
};
const snapshot = () => run('JSON.stringify(save.activeRun)');

assert.equal(run("exStartCampaign('standard')"),true);
assert.equal(run('state'), 'mission');
assert.equal(run('exStartCampaignMission(exFlowToken())'), true);
assert.equal(run('levelIndex'), 0);
const checkpoint = snapshot();
run('EX_RUN.scrap=999;player.hp=1;player.inv=0;player.shield=0;damage()');
assert.equal(run('state'), 'dead');
assert.equal(snapshot(), checkpoint);
run('exContinueRun()');
assert.equal(run('state'), 'playing');
assert.equal(run('player.hp'), run('player.maxHp'));
assert.equal(run('EX_RUN.scrap'), 0);

const setItem = game.sandbox.localStorage.setItem;
game.sandbox.localStorage.setItem = () => { throw Error('blocked'); };
assert.equal(run('exCompleteStage()'), false);
assert.equal(run('state'), 'saveerror');
assert.equal(run('EX_RUN.stageIndex'), 0);
assert.equal(run('totalCoins'), 0);
game.sandbox.localStorage.setItem = setItem;
run('exRetryFlow()');
assert.equal(run('state'), 'reward');
assert.equal(run('EX_RUN.stageIndex'), 1);
assert.equal(run('save.coins'), 94);
assert.equal(run('save.cores'), 0);

for(let index=1;index<9;index++){
  assert.equal(run('state'),'reward');
  const pending=snapshot();
  const cores=run('save.cores'), coins=run('save.coins');
  reload();
  assert.equal(snapshot(),pending);
  run('exContinueRun()');
  assert.equal(run('state'),'reward');
  assert.equal(run('exSkipReward(exFlowToken())'),false);
  assert.equal(run('exRerollRewards(exFlowToken())'),false);
  const price=run('flightOffer(EX_RUN.pending.ids[0]).price');
  assert.equal(run("var oldToken=exFlowToken();exChooseBoon(EX_RUN.pending.ids[0],oldToken)"),true);
  assert.equal(run("exChooseBoon('power',oldToken)"),false);
  assert.equal(run('save.cores'),cores);
  assert.equal(run('save.coins'),coins-price);
  assert.equal(run('EX_RUN.boons.length'),index);
  if(index===3){
    assert.equal(run("save.unlocks.weapons.includes('shotgun')"),false);
    assert.equal(run("flightBuy('gear:shotgun',exFlowToken())"),true);
    assert.equal(run("save.unlocks.weapons.includes('shotgun')"),true);

  }
  assert.equal(run('flightDepart(exFlowToken())'),true);
  assert.equal(run('state'),'mission');
  assert.equal(run('exStartCampaignMission(exFlowToken())'),true);
  assert.equal(run('levelIndex'),[0,3,1,5,7,9,8,10,11][index]);
  if(index===3){
    assert.equal(run('EX_RUN.primary'),'shotgun');
    assert.equal(run('exBoonStats().power'),.36);
    run('player.hp=1;player.inv=0;player.shield=0;damage();exContinueRun()');
    assert.equal(run('EX_RUN.stageIndex'),3);
    assert.equal(run('EX_RUN.primary'),'shotgun');
    assert.equal(run('EX_RUN.boons.length'),3);
    const armorBefore = run('player.maxHp');
    run("toLobby();exEquipItem('rifle');exCommitSaveCandidate({...save,cores:25});exBuyResearch('armor',true)");
    const write = game.sandbox.localStorage.setItem;
    game.sandbox.localStorage.setItem = () => { throw Error('blocked'); };
    run('exContinueRun()');
    assert.equal(run('state'),'saveerror');
    assert.equal(run('save.activeRun.primary'),'shotgun');
    game.sandbox.localStorage.setItem = write;
    run('exRetryFlow()');
    assert.equal(run('state'),'playing');
    assert.equal(run('EX_RUN.primary'),'rifle');
    assert.equal(run('player.hp'),armorBefore+1);
  }
  assert.equal(run('exCompleteStage()'),true);
}
assert.equal(run("flightBuy('gear:saber',exFlowToken()) && flightDepart(exFlowToken())"),true);
assert.equal(run('state'),'runend');
assert.equal(run('save.campaignComplete.stage'),9);
assert.equal(run('save.campaignComplete.boons.length'),8);
assert.equal(run("save.unlocks.weapons.includes('saber')"),true);
assert.equal(run('save.activeRun'),null);
const finished=run('JSON.stringify(save)');
reload();
assert.equal(run("exStartCampaign('standard')"),true);
assert.equal(run('JSON.stringify(save)'),finished);

const legacy=makeGame();
legacy.run("exStartExpedition('4242','standard','assault','rifle')");
const oldRun=legacy.run('JSON.stringify(save.activeRun)');
const upgraded=makeGame({store:legacy.store});
assert.equal(upgraded.run('JSON.stringify(save.activeRun)'),oldRun);
upgraded.run("exStartCampaign('standard')");
assert.equal(upgraded.run('state'),'route');
assert.equal(upgraded.run('EX_RUN.seed'),4242);

console.log('Campaign: 9 market boundaries, 8 paid training choices, retry, reload, write rollback, one-time ending and legacy save passed.');
