/* The single v4 storage owner. Migration/validation are pure; boot reads only once. */
const SAVE_MIGRATION_KEY = SAVE_KEY + '_v3_before_v4';
const SAVE_RECOVERY_CANDIDATE_KEY = SAVE_KEY + '_recovery_candidate';
let EX_MIGRATED = false;
const V3_PRICES = {
 armor:[60,140,240,380,590,920,1430,2220,3450],power:[80,180,300,470,730,1140,1770,2750,4270],
 rate:[70,160,280,440,690,1070,1660,2580,4000],magnet:[50,120,190,300,470,730,1140,1770,2750],bonus:[100,220,350,550,860,1340,2080,3230,5010],
 weapon:[40,105,170,255,385,575,865,1295,1940]
};
function initialSaveV4(){return {version:4,coins:0,cores:0,unlocks:{weapons:['rifle','pistol','knife'],armors:['assault'],boons:[],difficulties:['explore','standard']},research:{armor:0,reroll:0,scrap:0},loadout:{armorId:'assault',primary:'rifle',secondary:'pistol',melee:'knife'},stats:{runs:0,wins:0,deaths:0,kills:0,coinsEarned:0,scrapEarned:0,coresEarned:0,clears:0,noDamageClears:0,purchases:0,rogueStages:0,rogueWins:0,bossKills:0,bestRunTime:0,bestTimes:{}},codex:{enemies:{},bosses:{}},achievements:[],activeRun:null,lastRun:null,runHistory:[],upgrades:{armor:0,power:0,rate:0,magnet:0,bonus:0},weaponMods:{},stageBoons:{},items:{},unlocked:1,weapons:['rifle','pistol','knife'],characters:['assault'],character:'assault',weapon:'rifle',secondary:'pistol',melee:'knife'};}
function exSaveClone(value){return JSON.parse(JSON.stringify(value));}
function exSaveIds(value,allowed,fallback=[]){return [...new Set([...fallback,...(Array.isArray(value)?value:[])].filter(id=>typeof id==='string'&&allowed.includes(id)))];}
function exNormalizeSummary(raw){
 if(!saveRecord(raw)||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>4294967295||!EX_DIFFS[raw.difficulty])return null;
 const out={id:typeof raw.id==='string'?raw.id.slice(0,100):'',seed:raw.seed,difficulty:raw.difficulty,win:raw.win===true,boons:Array.isArray(raw.boons)?raw.boons.filter(id=>EX_BOONS.some(b=>b.id===id)).slice(0,100):[]};
 for(const [key,cap]of [['act',3],['stage',9],['hp',100],['maxHp',100],['scrap',Number.MAX_SAFE_INTEGER],['cores',Number.MAX_SAFE_INTEGER],['coins',Number.MAX_SAFE_INTEGER],['elapsed',604800],['at',Number.MAX_SAFE_INTEGER]])out[key]=saveInteger(raw[key],0,cap);
 return out;
}
function exNormalizeRun(raw){
 if(!saveRecord(raw)||raw.status!=='active'||typeof raw.id!=='string'||!raw.id||raw.id.length>100)return null;
 if(!Number.isInteger(raw.stageIndex)||raw.stageIndex<0||raw.stageIndex>9||!EX_DIFFS[raw.difficulty])return null;
 if(!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>4294967295||!Number.isInteger(raw.rngState)||raw.rngState<0||raw.rngState>4294967295)return null;
 if(!Array.isArray(raw.plan)||raw.plan.length!==9||!Array.isArray(raw.boons)||raw.boons.length>100)return null;
 const campaign=raw.mode==='campaign',fixedPlan=campaign?exCampaignPlan():null;
 const plan=[];
 for(let i=0;i<9;i++){
  const s=raw.plan[i],act=Math.floor(i/3),kind=i%3===2?'boss':'normal';
  if(!saveRecord(s)||!Number.isInteger(s.levelId)||s.kind!==kind||s.tier!==act+1)return null;
  if(campaign){
   if(s.levelId!==fixedPlan[i].levelId||s.bossId!==fixedPlan[i].bossId||s.modifierId!=null)return null;
  }else{
   if(s.levelId<act*4||s.levelId>=act*4+4)return null;
   if(kind==='boss'&&!EX_ROUTE_V1_BOSSES.slice(act*4,act*4+4).includes(s.bossId))return null;
  }
  if(s.modifierId!==undefined&&s.modifierId!==null&&!EX_MODS.some(m=>m.id===s.modifierId))return null;
  plan.push({...s,bossId:kind==='boss'?s.bossId:null,bossHp:campaign?fixedPlan[i].bossHp:[80,160,260][act]});
 }
 const counts={};for(const id of raw.boons){const b=EX_BOONS.find(b=>b.id===id);if(!b||(counts[id]=(counts[id]||0)+1)>b.max)return null;}
 for(const [field,slot]of [['primary','primary'],['secondary','secondary'],['melee','melee']])if(!WEAPONS.some(w=>w.id===raw[field]&&w.slot===slot))return null;
 if(!CHARACTERS.some(c=>c.id===raw.armorId))return null;
 for(const field of ['hp','maxHp','stageStartHp','scrap','coresEarned','rerolls','startedAt'])if(typeof raw[field]!=='number'||!Number.isFinite(raw[field])||raw[field]<0)return null;
 if(raw.maxHp<1||raw.maxHp>100||raw.hp>raw.maxHp||raw.stageStartHp>raw.maxHp||raw.rerolls>20)return null;
 const weaponMods={};if(raw.weaponMods!==undefined&&!saveRecord(raw.weaponMods))return null;
 for(const [id,mods]of Object.entries(raw.weaponMods||{})){
  if(!WEAPONS.some(w=>w.id===id)||!saveRecord(mods))return null;
  weaponMods[id]={};for(const key of ['power','cycle','utility']){const n=mods[key]??0;if(!Number.isInteger(n)||n<0||n>3)return null;weaponMods[id][key]=n;}
 }
 if(raw.boonTimers!==undefined){if(!saveRecord(raw.boonTimers))return null;for(const [k,v]of Object.entries(raw.boonTimers))if(!Object.hasOwn(EX_BOON_ZERO_TIMERS,k)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>8)return null;}
 if(raw.modifierScrapCarry!==undefined&&(typeof raw.modifierScrapCarry!=='number'||!Number.isFinite(raw.modifierScrapCarry)||raw.modifierScrapCarry<0||raw.modifierScrapCarry>=1))return null;
 if(raw.quickItems!==undefined&&(!Array.isArray(raw.quickItems)||raw.quickItems.length!==4||new Set(raw.quickItems).size!==4||!raw.quickItems.every(id=>ITEMS.some(it=>it.id===id))))return null;
 if(raw.combatBoundary!==undefined){const c=raw.combatBoundary;if(!saveRecord(c)||!Number.isSafeInteger(c.scrap)||c.scrap<0||!Number.isInteger(c.rerolls)||c.rerolls<0||c.rerolls>20||!Number.isInteger(c.rngState)||c.rngState<0||c.rngState>4294967295||typeof c.revived!=='boolean'||!saveRecord(c.items)||!ITEMS.every(it=>Number.isInteger(c.items[it.id]??0)&&(c.items[it.id]??0)>=0&&(c.items[it.id]??0)<=9)||!saveRecord(c.boonTimers)||Object.entries(c.boonTimers).some(([k,v])=>!Object.hasOwn(EX_BOON_ZERO_TIMERS,k)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>8))return null;}
 const out=exSaveClone(raw);out.plan=plan;out.weaponMods=weaponMods;out.diff={...EX_DIFFS[raw.difficulty]};out.act=Math.min(2,Math.floor(raw.stageIndex/3));out.active=false;
 if(campaign){
  const {phase,pending,stageIndex}=raw;
  if(!['mission','combat','reward','finish'].includes(phase)||raw.routeVersion!==undefined||raw.routeMod!=null)return null;
  const oldMarket=raw.marketVersion===undefined;
  if(!oldMarket&&raw.marketVersion!==1)return null;
  if(phase==='finish'&&stageIndex!==9||stageIndex===9&&!['reward','finish'].includes(phase))return null;
  if(oldMarket){
   if(raw.boons.length!==Math.min(8,stageIndex-(phase==='reward'?1:0))||!raw.boons.every(id=>EX_CAMPAIGN_TALENTS.includes(id)))return null;
  }else if(raw.boons.length>2*stageIndex+Math.max(0,Math.min(8,stageIndex)-5)||!raw.boons.every(id=>EX_CAMPAIGN_TALENTS.includes(id)||FLIGHT_TRAINING.some(row=>row[0]===id)))return null;
  if(phase==='combat' ? pending!==null : pending?.kind!==phase)return null;
  out.marketVersion=1;out.revision=saveInteger(raw.revision);
  out.pending=phase==='combat'?null:{kind:phase};
  if(phase==='mission'&&pending.trained!==undefined){
   if(!Number.isInteger(pending.trained)||pending.trained<0||pending.trained>flightTrainingLimit(stageIndex)||!Number.isSafeInteger(pending.earned)||pending.earned<0)return null;
   Object.assign(out.pending,{trained:pending.trained,earned:pending.earned});
  }
  if(phase==='reward'){
   if(stageIndex<1)return null;
   const ids=flightTrainingIds(raw.boons,stageIndex);
   if(oldMarket){
    const expected=EX_CAMPAIGN_TALENTS.filter(id=>exBoonCount(id,raw.boons)<EX_BOONS.find(b=>b.id===id).max);
    if(stageIndex===9||!Array.isArray(pending.ids)||pending.ids.length!==expected.length||expected.some((id,i)=>id!==pending.ids[i]))return null;
   }
   if(!oldMarket&&(!Number.isInteger(pending.trained)||pending.trained<0||pending.trained>flightTrainingLimit(stageIndex)||
      !Number.isSafeInteger(pending.earned)||pending.earned<0||![0,74].includes(pending.credit)))return null;
   Object.assign(out.pending,{ids,boss:stageIndex%3===0,trained:oldMarket?0:pending.trained,
    credit:oldMarket?74:pending.credit,earned:oldMarket?0:pending.earned});
  }
  return out;
 }
 const phase=raw.phase??'combat';if(!['combat','reward','weapon','shop','route','finish'].includes(phase))return null;
 if(raw.stageIndex===9&&!['reward','weapon','finish'].includes(phase))return null;
 if(phase==='finish'&&raw.stageIndex!==9)return null;
 if(phase==='weapon'&&![3,6,9].includes(raw.stageIndex))return null;
 if(phase==='shop'&&![3,6].includes(raw.stageIndex)&&!exValidSupplyShop(raw))return null;
 out.phase=phase;out.revision=saveInteger(raw.revision);out.pending=null;
 const newRoutes=raw.routeVersion!==undefined||raw.routePools!==undefined||raw.id.startsWith('run2-');
 if(newRoutes){if(raw.phase===undefined)return null;const pools=exNormalizeRoutePools(raw,plan,phase);if(!pools)return null;out.routeVersion=raw.routeVersion;out.routePools=pools;}else out.legacyRoutes=true;
 if(raw.phase===undefined)out.legacyBoundary=true;
 if(phase!=='combat'){
  const pending=raw.pending;if(!saveRecord(pending)||pending.kind!==phase)return null;
  if(phase==='reward'||phase==='weapon'){
   const catalog=phase==='reward'?EX_BOONS:WEAPONS,max=phase==='reward'?3:2;
   if(!Array.isArray(pending.ids)||pending.ids.length>max||new Set(pending.ids).size!==pending.ids.length||!pending.ids.every(id=>catalog.some(o=>o.id===id)))return null;
   if(phase==='weapon'&&pending.ids.some(id=>[raw.primary,raw.secondary,raw.melee].includes(id)))return null;
   if(phase==='reward'&&pending.ids.some(id=>raw.boons.filter(x=>x===id).length>=EX_BOONS.find(b=>b.id===id).max))return null;
   out.pending={kind:phase,ids:pending.ids.slice()};
   if(phase==='reward'){if(typeof pending.boss!=='boolean'||raw.stageIndex<1||pending.boss!==(raw.stageIndex%3===0))return null;out.pending.boss=pending.boss;if(pending.supply!==undefined){if(pending.supply!==true||!exSupplyCompleted(raw))return null;out.pending.supply=true;}if(exSupplyCompleted(raw)&&!pending.supply)return null;}
  }else if(phase==='route'){
   if(raw.stageIndex>=9||plan[raw.stageIndex].kind!=='normal'||!Array.isArray(pending.options)||pending.options.length!==(newRoutes?3-(raw.stageIndex%3):2))return null;
   const ids=new Set(),act=Math.floor(raw.stageIndex/3);out.pending={kind:phase,options:[]};
   for(const o of pending.options){if(!saveRecord(o)||!(newRoutes?out.routePools[act].candidates.some(c=>c.id===o.id):['keep','keep2','alt'].includes(o.id))||ids.has(o.id)||!Number.isInteger(o.levelId)||o.levelId<act*4||o.levelId>=act*4+4||!EX_MODS.some(m=>m.id===o.modifierId))return null;ids.add(o.id);out.pending.options.push({id:o.id,levelId:o.levelId,modifierId:o.modifierId});}
  }else if(phase==='shop'){
   if(pending.shopVersion!==undefined||pending.stock!==undefined||pending.shopId!==undefined||pending.rerolled!==undefined){const normalized=exNormalizeMerchant(pending,raw);if(!normalized)return null;out.pending=normalized;if(pending.origin!==undefined){if(!exValidSupplyShop(raw))return null;Object.assign(out.pending,{origin:'supply',source:pending.source,destination:pending.destination});}}else{
   if(!Array.isArray(pending.quotes)||pending.quotes.length!==EX_SHOP.length)return null;
   const ids=new Set();out.pending={kind:phase,quotes:[]};if(pending.origin!==undefined){if(!exValidSupplyShop(raw))return null;Object.assign(out.pending,{origin:'supply',source:pending.source,destination:pending.destination});}for(const q of pending.quotes){const o=EX_SHOP.find(o=>o.id===q?.id);if(!o||ids.has(q.id)||q.price!==exShopPrice(o,raw))return null;ids.add(q.id);out.pending.quotes.push({id:q.id,price:q.price});}
   }
  }else out.pending={kind:'finish'};
 }
 if(raw.routeMod!==undefined&&raw.routeMod!==null&&!EX_MODS.some(m=>m.id===raw.routeMod))return null;
 if(!newRoutes)out.alts=Array.from({length:3},(_,act)=>Number.isInteger(raw.alts?.[act])&&raw.alts[act]>=act*4&&raw.alts[act]<act*4+4?raw.alts[act]:null);
 return out;
}
function exNormalizeSave(input,notes=[]){
 if(!saveRecord(input)||![2,3,4].includes(input.version))throw Error('存档版本不受支持。');
 const raw=exSaveClone(input),out=initialSaveV4(),legacy=raw.version<4;
 for(const key of ['coins','cores']){out[key]=saveInteger(raw[key]);if(raw[key]!==undefined&&raw[key]!==out[key])notes.push(key+'数值已修复');}
 const weaponIds=WEAPONS.map(w=>w.id),armorIds=CHARACTERS.map(c=>c.id);
 out.unlocks.weapons=exSaveIds(legacy?raw.weapons:raw.unlocks?.weapons,weaponIds,legacy?['rifle','pistol','knife',...EX_STARTER_WEAPONS]:['rifle','pistol','knife']);
 out.unlocks.armors=exSaveIds(legacy?raw.characters:raw.unlocks?.armors,armorIds,['assault']);
 out.unlocks.boons=exSaveIds(raw.unlocks?.boons,EX_BOONS.map(b=>b.id));
 out.unlocks.difficulties=exSaveIds(raw.unlocks?.difficulties,Object.keys(EX_DIFFS),['explore','standard']);
 for(const key of ['armor','reroll','scrap'])out.research[key]=saveInteger(raw.research?.[key],0,2);
 const load=saveRecord(raw.loadout)?raw.loadout:{};
 out.loadout.armorId=out.unlocks.armors.includes(load.armorId)?load.armorId:out.unlocks.armors.includes(raw.character)?raw.character:'assault';
 for(const [field,slot,fallback]of [['primary','primary','rifle'],['secondary','secondary','pistol'],['melee','melee','knife']]){
  const id=load[field]??raw[field==='primary'?'weapon':field];out.loadout[field]=out.unlocks.weapons.includes(id)&&WEAPONS.some(w=>w.id===id&&w.slot===slot)?id:fallback;
 }
 const stats=saveRecord(raw.stats)?raw.stats:{};
 for(const key of Object.keys(out.stats))if(key!=='bestTimes')out.stats[key]=saveInteger(stats[key]);
 if(stats.bestTimes!==undefined&&!saveRecord(stats.bestTimes))notes.push('bestTimes已修复');
 if(saveRecord(stats.bestTimes))for(const [key,n]of Object.entries(stats.bestTimes))if(/^\d+$/.test(key)&&Number(key)<12&&Number.isFinite(n)&&n>=0)out.stats.bestTimes[key]=Math.min(604800,n);
 out.achievements=exSaveIds(raw.achievements,ACHIEVEMENTS.map(a=>a.id));
 for(const [key,ids]of [['enemies',ENEMY_ECOLOGY.map(e=>e.id).concat(Object.keys(SKY_FOES))],['bosses',BOSS_ARCHETYPES.map(b=>b.id)]])for(const id of ids){const n=saveInteger(raw.codex?.[key]?.[id]);if(n)out.codex[key][id]=n;}
 out.lastRun=exNormalizeSummary(raw.lastRun);out.runHistory=Array.isArray(raw.runHistory)?raw.runHistory.slice(0,20).map(exNormalizeSummary).filter(Boolean):[];
 if(legacy){
  const spent=(prices,n)=>prices.slice(0,saveInteger(n,0,9)).reduce((a,b)=>a+b,0);
  const validBoons=normalizeStageBoons(raw.stageBoons),cores=Math.min(200,Object.keys(validBoons).length*10);
  let weaponSpent=0;for(const [id,mods]of Object.entries(saveRecord(raw.weaponMods)?raw.weaponMods:{}))if(weaponIds.includes(id)&&saveRecord(mods))for(const key of ['power','cycle','utility'])weaponSpent+=spent(V3_PRICES.weapon,mods[key]);
  const weaponRefund=Math.floor(weaponSpent*.5);let upgradeRefund=0;
  const armor=saveInteger(raw.upgrades?.armor,0,9),scrap=saveInteger(raw.upgrades?.bonus,0,9);out.research.armor=Math.min(2,armor);out.research.scrap=Math.min(2,scrap);
  for(const key of Object.keys(out.upgrades)){const retained=key==='armor'?out.research.armor:key==='bonus'?out.research.scrap:0;upgradeRefund+=spent(V3_PRICES[key],raw.upgrades?.[key])-spent(V3_PRICES[key],retained);}
  let itemRefund=0;for(const item of ITEMS)itemRefund+=saveInteger(raw.items?.[item.id],0,9)*(item.price||0);
  const coins=weaponRefund+upgradeRefund+itemRefund;out.coins=Math.min(Number.MAX_SAFE_INTEGER,out.coins+coins);out.cores=Math.min(Number.MAX_SAFE_INTEGER,out.cores+cores);
  out.migration={from:input.version,coins,cores,weaponRefund,upgradeRefund,itemRefund,research:{...out.research},noticeDismissed:false};
 }else{
  if(saveRecord(raw.migration)){
   const m=raw.migration;out.migration={from:m.from===2?2:3,noticeDismissed:m.noticeDismissed===true,research:{armor:saveInteger(m.research?.armor,0,2),reroll:saveInteger(m.research?.reroll,0,2),scrap:saveInteger(m.research?.scrap,0,2)}};
   for(const key of ['coins','cores','weaponRefund','upgradeRefund','itemRefund'])out.migration[key]=saveInteger(m[key]);
  }
  out.activeRun=raw.activeRun===null||raw.activeRun===undefined?null:exNormalizeRun(raw.activeRun);
  if(saveRecord(raw.campaignComplete)){
   const completed=exNormalizeSummary(raw.campaignComplete);
   if(completed?.win&&completed.stage===9)out.campaignComplete=completed;
  }
  if(raw.activeRun!==null&&raw.activeRun!==undefined&&!out.activeRun)notes.push('损坏的本局远征已丢弃，永久进度保留');
 }
 // Transitional combat fields are a compatibility view, never a source of meta unlocks.
 out.weapons=exSaveIds(raw.weapons,weaponIds,out.unlocks.weapons);out.characters=out.unlocks.armors.slice();
 for(const [field,slot,fallback]of [['weapon','primary','rifle'],['secondary','secondary','pistol'],['melee','melee','knife']])out[field]=WEAPONS.some(w=>w.id===raw[field]&&w.slot===slot)?raw[field]:out.loadout[field==='weapon'?'primary':field]||fallback;
 out.character=armorIds.includes(raw.character)?raw.character:out.loadout.armorId;
 for(const item of ITEMS)out.items[item.id]=legacy?0:saveInteger(raw.items?.[item.id],0,9);
 return out;
}
function normalizeSave(input){return exNormalizeSave(input);}
function validSave(input){return saveRecord(input)&&[2,3,4].includes(input.version);}
function exMigrateV4(input){return exNormalizeSave(input);}
function inspectSaveText(text){
 if(typeof text!=='string'||text.length>2*1024*1024)throw Error('存档为空或超过2MB。');
 const input=JSON.parse(text.replace(/^\uFEFF/,'')),notes=[],data=exNormalizeSave(input,notes);
 return {data,repaired:notes.length>0,notes,migrated:input.version<4};
}
function preserveSaveRaw(raw){savePreservedRaw=raw;localStorage.setItem(SAVE_RAW_KEY,raw);}
function writeProtectedSave(data){
 if(saveWriteLocked)throw Error('原存档已保护');
 const next=normalizeSave(data),serialized=JSON.stringify(next),old=localStorage.getItem(SAVE_KEY);
 if(old!==null){
  let prior;try{prior=inspectSaveText(old);}catch{saveWriteLocked=true;preserveSaveRaw(old);throw Error('原档不可读取，已保护');}
  if(!prior.migrated&&!prior.repaired&&old===serialized&&localStorage.getItem(SAVE_GOOD_KEY)!==null)return next;
  if(prior.migrated||prior.repaired)preserveSaveRaw(old);
  if(prior.migrated&&localStorage.getItem(SAVE_MIGRATION_KEY)===null)localStorage.setItem(SAVE_MIGRATION_KEY,old);
  if(!prior.repaired||localStorage.getItem(SAVE_GOOD_KEY)===null)localStorage.setItem(SAVE_GOOD_KEY,JSON.stringify(prior.data));
 }else localStorage.setItem(SAVE_GOOD_KEY,serialized);
 localStorage.setItem(SAVE_KEY,serialized);return next;
}
function exCommitSaveCandidate(candidate){
 try{const next=writeProtectedSave(candidate);Object.keys(save).forEach(k=>delete save[k]);Object.assign(save,next);totalCoins=save.coins;storageAvailable=true;storageIssue='';walletNote();return true;}
 catch{storageAvailable=false;storageIssue=saveWriteLocked?'原档已保护，尚未保存':'写入失败，本次变更尚未保存';walletNote();return false;}
}
function persist(){return exCommitSaveCandidate({...save,coins:totalCoins});}
function loadSave(){
 saveWriteLocked=false;saveRecoveryNote='';
 let raw=null,priorGood=null;
 try{
  savePreservedRaw=localStorage.getItem(SAVE_RAW_KEY);priorGood=localStorage.getItem(SAVE_GOOD_KEY);
  raw=localStorage.getItem(SAVE_KEY);if(raw===null)raw=localStorage.getItem(OLD_SAVE_KEY);
  if(raw===null){
   const wallet=localStorage.getItem(LEGACY_WALLET_KEY),data=initialSaveV4();
   if(wallet!==null){raw=wallet;const parsed=JSON.parse(wallet);if(!saveRecord(parsed)||parsed.version!==1||!Number.isSafeInteger(parsed.coins)||parsed.coins<0)throw Error('旧钱包格式错误');preserveSaveRaw(wallet);if(localStorage.getItem(SAVE_MIGRATION_KEY)===null)localStorage.setItem(SAVE_MIGRATION_KEY,wallet);data.coins=parsed.coins;}
   save=data;totalCoins=data.coins;if(!persist())saveRecoveryNote='首次存档尚未写入，请检查存储权限。';
  }
  else{
   const result=inspectSaveText(raw);
   if(result.migrated||result.repaired)preserveSaveRaw(raw);
   if(result.migrated&&localStorage.getItem(SAVE_MIGRATION_KEY)===null)localStorage.setItem(SAVE_MIGRATION_KEY,raw);
   const next=writeProtectedSave(result.data);save=next;totalCoins=next.coins;storageAvailable=true;storageIssue='';
   saveRecoveryNote=result.notes.join('；');EX_MIGRATED=result.migrated;
  }
 }catch{
  saveWriteLocked=true;storageAvailable=false;storageIssue='原档已保护，尚未保存';saveRecoveryNote='存档读取或迁移失败，原档未覆盖。可导出、恢复备份，或在设置中确认新建。';
  if(raw!==null){savePreservedRaw=raw;try{preserveSaveRaw(raw);}catch{}}
  let next=initialSaveV4();
  try{if(raw!==null){const input=JSON.parse(raw);if([2,3,4].includes(input.version)){next=exNormalizeSave(input);if(input.version<4){next.coins=saveInteger(input.coins);next.cores=saveInteger(input.cores);next.research={armor:0,reroll:0,scrap:0};delete next.migration;}}}else if(priorGood!==null&&JSON.parse(priorGood).version===4)next=inspectSaveText(priorGood).data;}catch{try{if(priorGood!==null&&JSON.parse(priorGood).version===4)next=inspectSaveText(priorGood).data;}catch{}}
  save=next;totalCoins=save.coins;
 }
 walletNote();refreshLobby();refreshSaveRecovery();return !saveWriteLocked;
}
function commitSaveRecovery(data){
 if(state!=='title'){saveRecoveryNote='请先返回大厅，再恢复存档。';refreshSaveRecovery();return false;}
 try{
  const next=normalizeSave(data),raw=localStorage.getItem(SAVE_KEY);
  if(raw!==null)preserveSaveRaw(raw);
  const serialized=JSON.stringify(next);
  localStorage.setItem(SAVE_RECOVERY_CANDIDATE_KEY,serialized);
  if(localStorage.getItem(SAVE_GOOD_KEY)===null)localStorage.setItem(SAVE_GOOD_KEY,serialized);
  localStorage.setItem(SAVE_KEY,serialized);
  save=next;totalCoins=next.coins;saveWriteLocked=false;storageAvailable=true;storageIssue='';saveImportCandidate=null;++saveImportReadVersion;EX_FLOW_RETRY=null;EX_ABANDON=null;EX_HUB_RETURN=null;EX_RUN=null;if(save.activeRun)exLoadRun();saveRecoveryNote='存档已恢复；原始文件仍可导出。';walletNote();refreshLobby();exRenderHub();return true;
 }catch{saveRecoveryNote='恢复写入失败，当前进度未替换。';refreshSaveRecovery();return false;}
}
function exDiscardDamagedSave(){
 if(state!=='title'){saveRecoveryNote='请先返回大厅处理损坏存档。';refreshSaveRecovery();return false;}
 return commitSaveRecovery(initialSaveV4());
}
function exSaveRun(){
 let activeRun=null,items=save.items;
 try{
  if(EX_RUN?.status==='active'){
   const combat=EX_RUN.phase==='combat';
   const hp=Math.max(1,Math.min(EX_RUN.maxHp,combat?(EX_RUN.stageStartHp||EX_RUN.hp):EX_RUN.hp));
   const checkpoint=combat?EX_RUN.combatBoundary:null;
   items=checkpoint?.items||items;
   const candidate={...EX_RUN,hp,stageStartHp:hp,items,active:false};
   if(checkpoint){
    candidate.scrap=checkpoint.scrap;
    candidate.rerolls=checkpoint.rerolls;
    candidate.rngState=checkpoint.rngState;
    candidate.revived=checkpoint.revived;
    candidate.boonTimers=checkpoint.boonTimers;
    candidate.modifierScrapCarry=checkpoint.modifierScrapCarry??0;
   }
   activeRun=exNormalizeRun(candidate);
   if(!activeRun)throw Error('Invalid run checkpoint');
  }
 }catch{
  storageAvailable=false;storageIssue='远征状态无效，尚未保存';walletNote();return false;
 }
 const liveItems=save.items;
 if(!exCommitSaveCandidate({...save,coins:totalCoins,activeRun,items}))return false;
 if(EX_RUN?.phase==='combat'&&EX_RUN.active)save.items=liveItems;
 return true;
}
function exLoadRun(){
 EX_FLOW_RETRY=null;
 const run=exNormalizeRun(save.activeRun);if(!run){EX_RUN=null;return null;}
 if(run.legacyRoutes&&!run.legacyBoundary){saveRecoveryNote='旧 v4 远征沿用已保存路线；新远征启用每幕三选一再二选一。';refreshSaveRecovery();}
 if(run.legacyBoundary){saveRecoveryNote='旧 v4 未记录待选奖励，只能恢复已保存关卡起点；不会补发无法确认的奖励。';refreshSaveRecovery();}
 EX_RUN=run;save.character=run.armorId;save.weapon=run.primary;save.secondary=run.secondary;save.melee=run.melee;if(saveRecord(run.items))for(const item of ITEMS)save.items[item.id]=saveInteger(run.items[item.id],0,9);exSyncLegacy();return run;
}
function exClearRun(){const previous=save.activeRun;save.activeRun=null;if(!persist()){save.activeRun=previous;return false;}EX_RUN=null;exSyncLegacy();return true;}
function showMigrationNotice(){
 if(!save.migration||save.migration.noticeDismissed||!storageAvailable)return;
 const m=save.migration;
 exShow('<div class="ex-kicker">SAVE v4</div><h2>旧进度迁移完成</h2><p>获得 '+m.coins+' 金币、'+m.cores+' 核心。<br>装甲研究 '+m.research.armor+' 级、废料研究 '+m.research.scrap+' 级。<br>武器改装退还 '+m.weaponRefund+'，其它升级退还 '+m.upgradeRefund+'，道具折算 '+m.itemRefund+' 金币。<br>原始存档已保留，可在设置中导出。</p><button id="migration-dismiss">知道了</button>');
 const button=document.getElementById('migration-dismiss');if(button)button.onclick=()=>{const previous=save.migration;save.migration={...previous,noticeDismissed:true};if(!persist()){save.migration=previous;button.textContent='确认未保存，点击重试';return;}exHide();};
}
