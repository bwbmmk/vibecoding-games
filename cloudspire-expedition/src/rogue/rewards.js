/* Owns run boundary transitions. Working copies are published only after a save. */
let EX_FLOW_RETRY=null,EX_FLOW_ISSUE='';
function exFlowToken(){return EX_RUN?exHash(EX_RUN.id)+'-'+(EX_RUN.revision||0):'';}
function exFlowAccept(phase,token){return !!(EX_RUN&&EX_RUN.status==='active'&&EX_RUN.phase===phase&&state===phase&&(token===undefined||token===exFlowToken()));}
function exFlowRandom(){return (EX_RUN.rngState=(Math.imul(EX_RUN.rngState,1664525)+1013904223)>>>0)/4294967296;}
function exFlowTransition(change){
 const prior={save,run:EX_RUN,coins:totalCoins};
 save=exSaveClone(save);EX_RUN=exSaveClone(EX_RUN);
 let committed=false;
 try{
  if(change()===false)return false;
  EX_RUN.revision=(EX_RUN.revision||0)+1;exSyncLegacy();
  committed=exSaveRun();return committed;
 }finally{
  if(!committed){save=prior.save;EX_RUN=prior.run;totalCoins=prior.coins;exSyncLegacy();EX_FLOW_ISSUE='写入未成功，选择与余额未变，请重试。';}
  else {EX_FLOW_ISSUE='';exRenderHub();}
 }
}
function exFlowFailed(retry){
 EX_FLOW_RETRY={runId:EX_RUN.id,revision:EX_RUN.revision||0,action:retry};state='saveerror';keys.clear();pressed.clear();stopMusic();
 exShow('<div class="ex-kicker">尚未保存</div><h2>进度待保存</h2><p>当前步骤尚未提交，奖励和扣款未生效。请保留页面，恢复存储权限后重试。刷新将回到上次成功保存的边界。</p><button data-ex-flowretry="1">重试保存此步骤</button>');
}
function exRetryFlow(){const retry=EX_FLOW_RETRY;EX_FLOW_RETRY=null;if(!retry||state!=='saveerror'||!EX_RUN||EX_RUN.status!=='active'||EX_RUN.id!==retry.runId||(EX_RUN.revision||0)!==retry.revision)return false;retry.action();return true;}
function exPrepareReward(boss,supply=false){
 const pool=EX_BOONS.filter(b=>exBoonCount(b.id)<b.max),ids=[],lucky=EX_RUN.boons.includes('lucky');
 while(ids.length<3&&pool.length){
  const choice=exDrawBoon(pool,exFlowRandom,lucky);ids.push(choice.id);pool.splice(pool.indexOf(choice),1);
 }
 EX_RUN.phase='reward';EX_RUN.pending={kind:'reward',ids,boss:!!boss};if(supply)EX_RUN.pending.supply=true;
}
function exRewardCampaignMission(index){
 const coins=FLIGHT_STIPENDS[index]+EX_RUN.scrap;
 totalCoins+=coins;save.stats.coinsEarned+=coins;
 EX_RUN.scrap=0;EX_RUN.hp=EX_RUN.stageStartHp=EX_RUN.maxHp;
 EX_RUN.marketVersion=1;
 EX_RUN.phase='reward';
 EX_RUN.pending={kind:'reward',ids:flightTrainingIds(EX_RUN.boons,index+1),earned:coins,trained:0,credit:0,boss:index%3===2};
}
function exPrepareWeapon(){
 const pool=WEAPONS.filter(w=>![EX_RUN.primary,EX_RUN.secondary,EX_RUN.melee].includes(w.id)),ids=[];
 while(ids.length<2&&pool.length)ids.push(pool.splice(Math.floor(exFlowRandom()*pool.length),1)[0].id);
 EX_RUN.phase='weapon';EX_RUN.pending={kind:'weapon',ids};
}
function exGrantRunBoon(id){
 const b=EX_BOONS.find(b=>b.id===id);if(!b||EX_RUN.boons.filter(x=>x===id).length>=b.max)return false;
 EX_RUN.boons.push(id);if(id==='reroll')EX_RUN.rerolls++;
 exSyncLegacy();EX_RUN.maxHp=exMaxHp();EX_RUN.hp=Math.max(1,Math.min(EX_RUN.maxHp,EX_RUN.hp+(b.mods.hp||0)));return true;
}
function exAfterBoon(boss,supply=false){if(boss)exPrepareWeapon();else if(supply)exPrepareShop('supply');else exPrepareRoute();}
function exAfterWeapon(){if(EX_RUN.stageIndex===9){EX_RUN.phase='finish';EX_RUN.pending={kind:'finish'};}else exPrepareShop();}
function exCompleteStage(){
 if(!exActive()||state!=='playing'||EX_RUN.phase!=='combat')return false;
 const boss=exStage().kind==='boss';
 const committed=exFlowTransition(()=>{
  const award=id=>{if(!save.achievements.includes(id))save.achievements.push(id);};
  EX_RUN.hp=Math.max(1,player.hp);EX_RUN.stageStartHp=EX_RUN.hp;
  exEarnStageScrap(boss?30:20);const cores=EX_RUN.mode==='campaign'?0:Math.round((boss?8:3)*EX_RUN.diff.cores)+exModifierCoreBonus();EX_RUN.coresEarned+=cores;save.cores+=cores;save.stats.coresEarned+=cores;
  save.stats.clears++;save.stats.rogueStages++;
  if(damageTaken===0)award('rogue_no_hit');
  if(boss){save.stats.bossKills++;if(save.stats.bossKills>=3)award('rogue_boss3');award(['rogue_act1','rogue_act2','rogue_act3'][Math.floor(EX_RUN.stageIndex/3)]);}
  if(EX_RUN.boons.length>=10)award('rogue_boons10');if(EX_RUN.scrap>=300)award('rogue_scrap300');
  const supply=exModifierId()==='supply'&&EX_RUN.routeVersion===2;EX_RUN.modifierScrapCarry=0;delete EX_RUN.combatBoundary;EX_RUN.stageIndex++;EX_RUN.active=false;EX_RUN.routeMod=null;
  if(EX_RUN.mode==='campaign')exRewardCampaignMission(EX_RUN.stageIndex-1);
  else exPrepareReward(boss,supply);
 });
 if(!committed){exFlowFailed(()=>{state='playing';exCompleteStage();});return false;}
 archetypeCleanup();clearCombatStage();keys.clear();pressed.clear();stopMusic();cloudSfx('victory');overlay.classList.add('hidden');exResumeRunPhase();return true;
}
function exRerollRewards(token){
 if(!exFlowAccept('reward',token)||EX_RUN.mode==='campaign'||EX_RUN.rerolls<=0)return false;
 if(!exFlowTransition(()=>{const {boss,supply}=EX_RUN.pending;EX_RUN.rerolls--;exPrepareReward(boss,supply);})){exRenderPending();return false;}
 exRenderPending();return true;
}
function exChooseBoon(id,token){
 if(EX_RUN?.mode==='campaign')return flightBuy(id,token);
 if(!exFlowAccept('reward',token)||!EX_RUN.pending.ids.includes(id))return false;
 if(!exFlowTransition(()=>{
  const {boss,supply}=EX_RUN.pending;
  if(!exGrantRunBoon(id))return false;
  if(EX_RUN.mode==='campaign')exCampaignMission();else exAfterBoon(boss,supply);
 })){exRenderPending();return false;}
 exSfx('boon');exResumeRunPhase();return true;
}
function exSkipReward(token){
 if(!exFlowAccept('reward',token)||EX_RUN.mode==='campaign')return false;
 if(!exFlowTransition(()=>{const {boss,supply}=EX_RUN.pending;EX_RUN.scrap+=30;exAfterBoon(boss,supply);})){exRenderPending();return false;}
 exResumeRunPhase();return true;
}
function exChooseWeapon(id,token){
 if(!exFlowAccept('weapon',token)||!EX_RUN.pending.ids.includes(id))return false;
 if(!exFlowTransition(()=>{const w=WEAPONS.find(w=>w.id===id);EX_RUN[w.slot==='primary'?'primary':w.slot]=id;exAfterWeapon();})){exRenderPending();return false;}
 exResumeRunPhase();return true;
}
function exSkipWeapon(token){
 if(!exFlowAccept('weapon',token))return false;
 if(!exFlowTransition(()=>{EX_RUN.scrap+=40;exAfterWeapon();})){exRenderPending();return false;}
 exResumeRunPhase();return true;
}
function exOfferRoute(token){
 if(EX_RUN.phase==='route'){exRenderPending();return;}
 if(!exFlowAccept('shop',token))return false;
 if(exFlowTransition(exPrepareRoute)){exResumeRunPhase();return true;}exRenderPending();return false;
}
function exChooseRoute(id,token){
 if(!exFlowAccept('route',token))return false;
 const option=EX_RUN.pending.options.find(o=>o.id===id);if(!option)return false;
 if(!exFlowTransition(()=>{
  const stage=exStage();stage.levelId=option.levelId;stage.modifierId=option.modifierId;EX_RUN.routeMod=option.modifierId;
  if(EX_RUN.routeVersion>=1)EX_RUN.routePools[Math.floor(EX_RUN.stageIndex/3)].selected.push(id);
  else if(id==='alt')EX_RUN.alts[Math.floor(EX_RUN.stageIndex/3)]=null;
  exRouteEntryReward(option.modifierId);
  EX_RUN.phase='combat';EX_RUN.pending=null;
 })){exRenderPending();return false;}
 exResumeRunPhase();return true;
}
