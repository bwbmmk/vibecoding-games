/* Owns seeded plans, route pools and new-run creation. */
const EX_ACTS = Object.freeze([[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11]].map(Object.freeze));
const EX_CAMPAIGN_CHAPTERS = ['恢复供电', '夺回航道', '重启云顶'];
const EX_CAMPAIGN_MISSIONS = [
 {levelId:0,title:'失联的工厂',brief:'云港的供电刚刚中断，维修队被困在停转的生产线上。',objective:'穿过云上工厂，抵达维修队的撤离口。'},
 {levelId:3,title:'找回备用电源',brief:'维修队已撤离。装配回廊的备用线路还能为控制台供电。',objective:'穿过装配回廊，抵达备用电源接驳口。'},
 {levelId:1,bossId:'furnace_king',gear:'shotgun',title:'关闭失控熔炉',brief:'备用电源已接通，但熔炉暴君仍占据调度台。',objective:'击败熔炉暴君，从出口送出供电恢复信号。'},
 {levelId:5,title:'重开风切航道',brief:'云港恢复供电，补给船却被双桥上的防御网拦住。',objective:'穿过风切双桥，抵达航道信标。'},
 {levelId:7,title:'切断轨道警戒',brief:'信标已重新上线。轨道调度器仍在调用熔井备用能源。',objective:'穿过熔井蛇行道，抵达轨道控制口。'},
 {levelId:9,bossId:'rail_engine',gear:'rail',title:'夺回运输机库',brief:'警戒电源已经切断。暴走列车正沿最后一段轨道堵住运输机库。',objective:'击败调度暴走列车，从出口开放运输线。'},
 {levelId:8,title:'攀上中继站',brief:'补给船已通过航道。调查发现事故指令来自云顶终端。',objective:'越过浮空阶岛，抵达终端中继口。'},
 {levelId:10,title:'切换备用回路',brief:'中继信号已接通。要让云港在终端停机后继续运转，先接上备用回路。',objective:'穿过地心断层，抵达回路切换口。'},
 {levelId:11,bossId:'terminal',gear:'saber',title:'重启云顶',brief:'备用回路已经接管供电。终端合议体仍在发出封锁指令。',objective:'击败终端合议体，抵达王座出口。'}
].map((mission,index)=>Object.freeze({...mission,chapter:EX_CAMPAIGN_CHAPTERS[Math.floor(index/3)]}));
const EX_CAMPAIGN_TALENTS = ['power','armor','haste','energy','guard'];
function exCampaignPlan(){
 return EX_CAMPAIGN_MISSIONS.map((mission,index)=>{
  const act=Math.floor(index/3);
  return {levelId:mission.levelId,kind:mission.bossId?'boss':'normal',tier:act+1,bossId:mission.bossId||null,bossHp:[76,118,170][act]};
 });
}
function exCampaignMission(){
 EX_RUN.phase='mission';
 EX_RUN.pending={kind:'mission'};
}
function exStartCampaignMission(token){
 if(EX_RUN?.mode!=='campaign'||!exFlowAccept('mission',token))return false;
 if(!exFlowTransition(()=>{
  const loadout=save.loadout;
  Object.assign(EX_RUN,loadout);
  EX_RUN.maxHp=exMaxHp();
  EX_RUN.hp=EX_RUN.stageStartHp=EX_RUN.maxHp;
  save.items.medkit=Math.max(1,save.items.medkit||0);
  EX_RUN.phase='combat';
  EX_RUN.pending=null;
 })){exRenderPending();return false;}
 exResumeRunPhase();
 return true;
}
function exDifficulty(id) { return EX_DIFFS[id] || EX_DIFFS.standard; }
function exActive() { return !!(EX_RUN && EX_RUN.active && EX_RUN.status === 'active'); }
function exStage() { return EX_RUN && EX_RUN.plan ? EX_RUN.plan[EX_RUN.stageIndex] : null; }
function exActNo() { return EX_RUN ? Math.min(3, Math.floor(EX_RUN.stageIndex / 3) + 1) : 0; }
function exStageNoInAct() { return EX_RUN ? (Math.min(8,EX_RUN.stageIndex) % 3) + 1 : 0; }

// Version 1 contract: keep these orders and RNG consumption frozen.
// New generation algorithms require a new routeVersion and retained v1 reader.
const EX_ROUTE_V1_MODIFIERS=Object.freeze(['elite','supply','hazard','rush']);
const EX_ROUTE_V1_BOSSES=Object.freeze(['loader','furnace_king','dish_array','stacker','drill','rail_engine','electrode','carrier','gravity_core','prism','orbital','terminal']);
const EX_ROUTE_V2_MODIFIERS=Object.freeze(['elite','hazard','supply','lowgravity','storm','fog']);
function exGenPlan(seed,version=2) {
 const modifierIds=version===1?EX_ROUTE_V1_MODIFIERS:EX_ROUTE_V2_MODIFIERS;
 let a=seed>>>0;const rng=()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;},plan=[],routePools=[];
 const shuffle=values=>{const out=values.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;};
 EX_ACTS.forEach((block,act)=>{
  const order=shuffle(block),bossId=EX_ROUTE_V1_BOSSES[shuffle(block)[0]];
  const candidates=order.slice(0,3).map(levelId=>({id:'route-'+act+'-'+levelId,levelId,modifierId:modifierIds[Math.floor(rng()*modifierIds.length)]}));
  routePools.push({candidates,selected:[]});
  for(let i=0;i<3;i++)plan.push({levelId:i===2?order[3]:order[i],kind:i===2?'boss':'normal',tier:act+1,bossId:i===2?bossId:null,bossHp:[80,160,260][act]});
 });
 return {plan,routePools};
}
function exMaxHpBase() { const armor=EX_RUN?CHARACTERS.find(c=>c.id===EX_RUN.armorId):charDef();return 5 + ((save.research && save.research.armor) || 0) + (armor?.bonusHp || 0) + (armor?.id==='guard'?1:0) + ((EX_RUN && EX_RUN.diff && EX_RUN.diff.armor) || 0); }
function exMaxHp() { return Math.max(1, exMaxHpBase() + ((EX_RUN && EX_RUN.mods && EX_RUN.mods.hp) || 0)); }
function exBossHp(stage) { return Math.max(1, Math.round(stage.bossHp * (EX_RUN ? EX_RUN.diff.hp : 1))); }
function exNewRun(seedText, diffId, armorId, primaryId, mode) {
  if (saveWriteLocked) return null;
  const campaign=mode==='campaign';
  if(campaign&&EX_RUN?.status==='active')return null;
  const previous={save:exSaveClone(save),run:EX_RUN,coins:totalCoins};
  const parsed = exParseSeed(seedText);
  const seed = campaign ? 20261111 : parsed.seed ? (Number(parsed.seed) >>> 0) || exHash(parsed.seed) : ((Date.now() ^ Math.floor(Math.random() * 2147483647)) >>> 0);
  const requestedDiff = parsed.diff || diffId;
  const diff = exDifficulty(requestedDiff === 'challenge' && !save.unlocks.difficulties.includes('challenge') ? 'standard' : requestedDiff);
  const id = (campaign?'campaign1-':'run2-') + seed.toString(36) + '-' + Date.now().toString(36);
  const run = {
    id, seed, difficulty: diff.id, armorId, primary: primaryId || 'rifle', secondary: 'pistol', melee: 'knife',
    boons: [], mods: { hp: 0 }, weaponMods: {}, scrap: 0, coresEarned: 0, rerolls: (save.research && save.research.reroll) || 0,
    stageIndex: 0, act: 0, hp: 0, maxHp: 0, stageStartHp: 0, rngState: seed,
    plan: [], active:false, status: 'active', startedAt: Date.now(), diff, phase:'combat', pending:null, revision:0
  };
  EX_RUN = run;
  if(campaign){
    run.mode='campaign';run.marketVersion=1;
    run.plan=exCampaignPlan();
    run.secondary=save.loadout.secondary;
    run.melee=save.loadout.melee;
    run.rerolls=0;
  }else{
    const gen=exGenPlan(seed);
    run.plan=gen.plan;
    run.routeVersion=2;run.routePools=gen.routePools;run.routeMod=null;
  }
  save.character = armorId;
  save.weapon = primaryId;
  save.loadout = {armorId,primary:primaryId,secondary:run.secondary,melee:run.melee};
  save.secondary = run.secondary;
  save.melee = run.melee;
  save.items={};
  exSyncLegacy();
  run.maxHp = exMaxHp();
  run.hp = run.maxHp;
  run.stageStartHp = run.hp;
  if(campaign)exCampaignMission();else exPrepareRoute();
  if(!exSaveRun()){save=previous.save;EX_RUN=previous.run;totalCoins=previous.coins;exSyncLegacy();return null;}
  const lobbyExpanded=state==='title'&&document.getElementById('app').classList.contains('viewport-fullscreen');
  EX_FLOW_RETRY=null;EX_ABANDON=null;EX_HUB_RETURN=null;EX_ENDED=false;clearCombatStage();archetypeCleanup();cancelFullscreenRequest();
  if(lobbyExpanded){document.getElementById('app').classList.add('viewport-fullscreen');syncFullscreenControls();}
  return run;
}

function exPrepareRoute(){
 const stage=exStage();
 if(!stage){EX_RUN.phase='finish';EX_RUN.pending={kind:'finish'};return;}
 if(stage.kind==='boss'){EX_RUN.routeMod=null;EX_RUN.phase='combat';EX_RUN.pending=null;return;}
 if(EX_RUN.routeVersion>=1){const pool=EX_RUN.routePools[Math.floor(EX_RUN.stageIndex/3)];EX_RUN.routeMod=null;EX_RUN.phase='route';EX_RUN.pending={kind:'route',options:pool.candidates.filter(o=>!pool.selected.includes(o.id)).map(o=>({...o}))};return;}
 const mods=EX_LEGACY_MODS.slice();for(let i=mods.length-1;i>0;i--){const j=Math.floor(exFlowRandom()*(i+1));[mods[i],mods[j]]=[mods[j],mods[i]];}
 const alt=EX_RUN.alts[Math.floor(EX_RUN.stageIndex/3)];
 EX_RUN.phase='route';EX_RUN.pending={kind:'route',options:[{id:'keep',levelId:stage.levelId,modifierId:mods[0].id},{id:alt===null?'keep2':'alt',levelId:alt??stage.levelId,modifierId:mods[1].id}]};
}

/* Pure validation: a new-format run can never silently fall back to legacy routes. */
function exNormalizeRoutePools(raw,plan,phase){
 if(![1,2].includes(raw.routeVersion)||!Array.isArray(raw.routePools)||raw.routePools.length!==3)return null;
 const generated=exGenPlan(raw.seed,raw.routeVersion),pools=[];
 for(let act=0;act<3;act++){
  const pool=raw.routePools[act],expected=generated.routePools[act];
  if(!saveRecord(pool)||!Array.isArray(pool.candidates)||!Array.isArray(pool.selected)||pool.candidates.length!==3)return null;
  for(let i=0;i<3;i++){const a=pool.candidates[i],b=expected.candidates[i];if(!saveRecord(a)||a.id!==b.id||a.levelId!==b.levelId||a.modifierId!==b.modifierId)return null;}
  let count=Math.max(0,Math.min(2,raw.stageIndex-act*3));
  if(phase==='combat'&&Math.floor(raw.stageIndex/3)===act&&raw.stageIndex%3<2)count++;
  if(pool.selected.length!==count||new Set(pool.selected).size!==count||pool.selected.some(id=>!expected.candidates.some(o=>o.id===id)))return null;
  for(let i=0;i<count;i++){const option=expected.candidates.find(o=>o.id===pool.selected[i]),stage=plan[act*3+i];if(stage.levelId!==option.levelId||stage.modifierId!==option.modifierId)return null;}
  const boss=plan[act*3+2],originalBoss=generated.plan[act*3+2];if(boss.levelId!==originalBoss.levelId||boss.bossId!==originalBoss.bossId)return null;
  pools.push({candidates:expected.candidates.map(o=>({...o})),selected:pool.selected.slice()});
 }
 if(phase==='combat'&&raw.stageIndex%3<2){if(raw.routeMod!==plan[raw.stageIndex].modifierId)return null;}
 else if(raw.routeMod!==null&&raw.routeMod!==undefined)return null;
 if(phase==='route'){
  const pool=pools[Math.floor(raw.stageIndex/3)],remaining=pool.candidates.filter(o=>!pool.selected.includes(o.id)),options=raw.pending?.options;
  if(!Array.isArray(options)||options.length!==remaining.length||!options.every((o,i)=>saveRecord(o)&&o.id===remaining[i].id&&o.levelId===remaining[i].levelId&&o.modifierId===remaining[i].modifierId))return null;
 }
 return pools;
}
