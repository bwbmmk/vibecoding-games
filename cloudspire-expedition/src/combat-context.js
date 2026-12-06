/* Explicit encounter input, installed before reset. Terrain is never difficulty. */
let combatStageContext=null;
function setCombatStage(stage,difficulty,stageIndex=0,seed=null,campaign=false){
 if(!stage||![1,2,3].includes(stage.tier)||!['normal','boss'].includes(stage.kind)||!Number.isInteger(stage.levelId)||stage.levelId<0||stage.levelId>=LEVELS.length)throw Error('Invalid combat stage');
 if(!Number.isInteger(stageIndex)||stageIndex<0||stageIndex>8||!difficulty||!['hp','fire','warn'].every(k=>Number.isFinite(difficulty[k])&&difficulty[k]>0))throw Error('Invalid encounter scaling');
 if(seed!==null&&(!Number.isInteger(seed)||seed<0||seed>4294967295))throw Error('Invalid encounter seed');
 if(stage.kind==='boss'&&!BOSS_ARCHETYPES.some(b=>b.id===stage.bossId))throw Error('Invalid boss identity');
 combatStageContext=Object.freeze({terrainId:stage.levelId,seed,tier:stage.tier,bossId:stage.kind==='boss'?stage.bossId:null,kind:stage.kind,stageIndex,campaign,bossHp:campaign?stage.bossHp:[80,160,260][stage.tier-1],difficulty:Object.freeze({...difficulty})});
 return combatStageContext;
}
function clearCombatStage(){combatStageContext=null;}
function combatTierIndex(){return combatStageContext?(combatStageContext.tier-1)*4:levelIndex;}
function combatEnemyFloor(){if(combatStageContext?.campaign)return [3,3,4,4,5,6,6,7,8][combatStageContext.stageIndex];return combatStageContext?(combatStageContext.tier===1?([3,4,4][combatStageContext.stageIndex%3]):combatStageContext.tier===2?7:10):levelIndex+1;}
function combatEnemyIndex(){return combatEnemyFloor()-1;}
function combatBossProfile(){return combatStageContext?BOSS_ARCHETYPES.find(b=>b.id===(combatStageContext.bossId||'loader')):BOSS_ARCHETYPES[levelIndex];}
function combatBossName(){return combatStageContext?.kind==='boss'?combatBossProfile().name:level.bossName||'关卡守卫';}
function combatStageName(){return combatStageContext?'第 '+combatStageContext.tier+' 幕 · '+(combatStageContext.stageIndex+1)+'/9 · '+level.name:String(levelIndex+1).padStart(2,'0')+' / '+LEVELS.length+' · '+level.name;}
function combatBossHp(fallback){return combatStageContext?(combatStageContext.kind==='boss'?Math.max(1,Math.round(combatStageContext.bossHp*combatStageContext.difficulty.hp)):0):fallback;}
function combatDirectorConfig(){
 if(!combatStageContext)return {...DIRECTOR_INFO[levelIndex]};
 const c=combatStageContext,i=c.tier-1;
 return {level:c.stageIndex+1,tier:c.tier,terrainId:c.terrainId,bossId:c.bossId,name:LEVELS[c.terrainId].name,layout:'run-tier-'+c.tier,
  hpMultiplier:[1,1.2,1.4][i]*c.difficulty.hp,speedMultiplier:[1,1.12,1.22][i]*exModifierEnemySpeed(),fireMultiplier:(c.campaign?[1,1.08,1.16]:[1,1.12,1.25])[i]*c.difficulty.fire,
  localCap:(c.campaign?[9,11,13]:[10,14,18])[i],waveSize:[2,3,4][i],bossHp:combatBossHp(0),bossPatterns:['identity'],floorCount:level.floors.length,platformCount:level.plats.length};
}
function combatBossPressureConfig(){
 if(!combatStageContext)return {...BOSS_PRESSURE_ROUND04[levelIndex]};
 const c=combatStageContext,i=c.tier-1,warning=[1.25,1.3,1.4][i]*c.difficulty.warn;
 const styles={loader:'loader-return',furnace_king:'furnace-return',dish_array:'dish-return',stacker:'crate-nails',drill:'drill-debris',rail_engine:'rail-signal',electrode:'node-relay',carrier:'carrier-broadside',gravity_core:'polarity',prism:'prism-echo',orbital:'orbital-return',terminal:'terminal-combo'};
 return {floor:c.stageIndex+1,tier:c.tier,bossId:c.bossId,initial:1.3,preWarn:.2,idle:[1.1,.9,.75][i],recovery:[1.55,1.15,1][i],carrierRecovery:2,
  warnScale:1,minWarn:warning,secondaryWarn:warning,secondaryCount:c.kind==='boss'&&c.tier>=2?1:0,secondaryStyle:styles[c.bossId]||'none'};
}
