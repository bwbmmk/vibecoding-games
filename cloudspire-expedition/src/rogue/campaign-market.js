/* Prices below use persistent gold. Mastery ranks belong to this campaign;
   equipment and research cores also survive its ending. */
const FLIGHT_STIPENDS = [74,86,105,108,118,145,144,154,185];
function flightTrainingLimit(stage){return stage>=6?3:2;}
const FLIGHT_TRAINING = [
  ['power',1,46],['edge',1,43],['armor',1,52],['graze',1,39],
  ['haste',1,49],['energy',2,47],['guard',3,70],['lastshot',2,82],['frost',2,78],['parry',2,48],
  ['sniper',3,64],['execute',3,88],['charge',3,62],
  ['shieldstart',4,77],['frenzy',4,76],['lifesteal',5,106],
  ['overclock',5,84],['companion',6,145],['explosive',6,135],
  ['revive',7,152],['lowhp',7,98],['precision',8,79],
  ['pierce',6,98],['crit',6,68],['thorns',7,118],['critchain',7,126],['glass',8,115]
];
const FLIGHT_STOCK = [
  ['burst','baton','runner'],['revolver','glacier','guard'],['shotgun','rushblade','disruptor'],
  ['wisp','mirrorblade','engineer'],['minelayer','frostaxe','medic'],['rail','hookblade','phantom'],
  ['arc_caster','target_spear','duelist'],['singularity','earthbreaker','anchor'],['saber','reactor','comet']
];
function flightGearPrice(item) {return Math.max(40,Math.round((item.price||180)*.36));}
function flightTrainingIds(boons,stage) {
  if(stage>=9)return [];
  return FLIGHT_TRAINING.filter(([id,at])=>stage>=at&&exBoonCount(id,boons)<EX_BOONS.find(b=>b.id===id).max).map(row=>row[0]);
}
function flightOffer(id) {
  const r=EX_RUN;
  if(typeof id!=='string')return null;
  if(id.startsWith('bench:')){
    const [,slot,axis]=id.split(':');
    if(r.stageIndex<2||r.stageIndex>=9||!['primary','secondary','melee'].includes(slot)||!['power','cycle','utility'].includes(axis))return null;
    const w=WEAPONS.find(w=>w.id===r[slot]),mods=r.weaponMods[w.id]||{};
    const used=Object.values(mods).reduce((sum,n)=>sum+n,0);
    const traits={power:'伤害 +10%',cycle:'攻击间隔 -5.5%',utility:slot==='melee'?'刀身距离 +3':'弹速 +10%、持续距离延长'};
    return {id,kind:'bench',weapon:w.id,axis,price:64+used*36,unavailable:used>=3,
      name:w.name+' · '+({power:'强化',cycle:'调速',utility:'延伸'})[axis],desc:traits[axis]+'。本次主线保留，每件武器共三处改装位，已用 '+used+'/3。'};
  }
  const rank=save.research.armor||0;
  if(id==='fieldkit'&&r.stageIndex<9)return {id,kind:'fieldkit',price:30,unavailable:(save.items.medkit||0)>=2,name:'便携维修包',desc:'在出发配给的 1 包之外再带 1 包。每包修复 3 格装甲，默认快捷键 1。'};
  if(id==='research')return {id,kind:'research',name:'基础装甲研究',price:25,currency:'核心',unavailable:rank>=2,desc:'全装甲永久 +1 格上限。研究进度 '+rank+'/2。'};
  if(id==='exchange')return {id,kind:'exchange',name:'回收旧核心',price:5,currency:'核心',desc:'出售 5 核心，收回 20 金币。'};
  if(id==='cores')return {id,price:30,unavailable:save.cores>=(2-rank)*25,name:'研究核心 ×5',desc:'永久保留。收藏中每 25 核心可提升 1 格基础装甲。',kind:'cores'};
  const training=FLIGHT_TRAINING.find(row=>row[0]===id);
  if(training&&r.pending.ids.includes(id)){
    const b=EX_BOONS.find(b=>b.id===id),rank=exBoonCount(id);
    return {id,name:b.name,desc:b.desc,price:training[2]+rank*22,kind:'training',rank,max:b.max};
  }
  if(!id.startsWith('gear:'))return null;
  const gearId=id.slice(5);
  if(!FLIGHT_STOCK.slice(0,r.stageIndex).flat().includes(gearId))return null;
  const item=WEAPONS.find(w=>w.id===gearId)||CHARACTERS.find(c=>c.id===gearId);
  const armor=!item.slot,slot=armor?'armorId':item.slot;
  const owned=save.unlocks[armor?'armors':'weapons'].includes(gearId);
  return {id,gearId,name:item.name,desc:item.desc,price:owned?0:flightGearPrice(item),owned,equipped:save.loadout[slot]===gearId,slot,kind:'gear'};
}
function flightBuy(id,token) {
  if(EX_RUN?.mode!=='campaign'||!exFlowAccept('reward',token))return false;
  const offer=flightOffer(id),p=EX_RUN.pending;
  if(!offer||offer.equipped||offer.unavailable||offer.price>(offer.currency?save.cores:totalCoins+(p.credit||0))||offer.kind==='training'&&p.trained>=flightTrainingLimit(EX_RUN.stageIndex))return false;
  if(!exFlowTransition(()=>{
    totalCoins+=EX_RUN.pending.credit||0;
    EX_RUN.pending.credit=0;
    if(offer.currency)save.cores-=offer.price;else totalCoins-=offer.price;
    if(offer.kind==='training'){
      if(!exGrantRunBoon(id))return false;
      EX_RUN.pending.trained++;
      EX_RUN.pending.ids=flightTrainingIds(EX_RUN.boons,EX_RUN.stageIndex);
    }else if(offer.kind==='bench'){
      const mods=EX_RUN.weaponMods[offer.weapon]||={power:0,cycle:0,utility:0};
      mods[offer.axis]++;
    }else if(offer.kind==='research'){
      save.research.armor++;EX_RUN.maxHp=exMaxHp();EX_RUN.hp=EX_RUN.stageStartHp=EX_RUN.maxHp;
    }else if(offer.kind==='fieldkit'){
      save.items.medkit=Math.max(1,save.items.medkit||0)+1;
    }else if(offer.kind==='exchange'){
      totalCoins+=20;
    }else if(offer.kind==='cores'){
      save.cores+=5;
    }else{
      if(!offer.owned)save.unlocks[offer.slot==='armorId'?'armors':'weapons'].push(offer.gearId);
      save.loadout[offer.slot]=EX_RUN[offer.slot]=offer.gearId;
      EX_RUN.maxHp=exMaxHp();EX_RUN.hp=EX_RUN.stageStartHp=EX_RUN.maxHp;
    }
    if(offer.price&&offer.kind!=='exchange'){
      save.stats.purchases++;
      if(save.stats.purchases>=5&&!save.achievements.includes('shopper'))save.achievements.push('shopper');
    }
  })){exRenderPending();return false;}
  const panel=document.getElementById('ex-panel'),top=panel?.scrollTop||0;
  const opened=Array.from(panel?.querySelectorAll('details')||[],el=>el.open);
  exSfx('boon');exRenderPending();
  if(panel){
    Array.from(panel.querySelectorAll('details')).forEach((el,index)=>{el.open=opened[index]||false;});
    const button=panel.querySelector('[data-flight-buy="'+id+'"]');
    if(button&&!button.disabled)button.focus?.({preventScroll:true});
    panel.scrollTop=top;
  }
  return true;
}
function flightDepart(token){
  if(EX_RUN?.mode!=='campaign'||!exFlowAccept('reward',token))return false;
  if(!exFlowTransition(()=>{
    totalCoins+=EX_RUN.pending.credit||0;
    if(EX_RUN.stageIndex===9){EX_RUN.phase='finish';EX_RUN.pending={kind:'finish'};}
    else {const {trained,earned}=EX_RUN.pending;exCampaignMission();Object.assign(EX_RUN.pending,{trained,earned});}
  })){exRenderPending();return false;}
  exResumeRunPhase();return true;
}
function flightMarketCard(id,step){
  const o=flightOffer(id);
  const disabled=o.unavailable||o.equipped||o.price>(o.currency?save.cores:totalCoins+(EX_RUN.pending.credit||0))||o.kind==='training'&&EX_RUN.pending.trained>=flightTrainingLimit(EX_RUN.stageIndex);
  const action=o.equipped?'已装备':o.owned?'装备':o.unavailable?(o.kind==='bench'?'改装位已满':o.kind==='fieldkit'?'维修包已备足':'研究储备已满'):o.price+' '+(o.currency||'金币');
  const art=o.kind==='gear'?(o.slot==='armorId'?characterPreviewSVG(o.gearId,EX_RUN.primary):weaponPreviewSVG(o.gearId)):'';
  const tags=o.kind==='training'?EX_BOONS.find(b=>b.id===id).tags:null;
  const plate=tags?(tags.includes('生存')?'armor':tags.includes('资源')?'cell':'core'):'';
  return `<button class="ex-card-btn" data-plate="${plate}" data-flight-buy="${id}" ${step} ${disabled?'disabled':''}>${art?'<i class="flight-gear-art">'+art+'</i>':''}<strong>${o.name}</strong><span>${o.desc}</span><b>${action}${o.kind==='training'?' · '+o.rank+'/'+o.max+' 级':''}</b></button>`;
}
function flightMarketHtml(step){
  const r=EX_RUN,p=r.pending,final=r.stageIndex===9,card=id=>flightMarketCard(id,step);
  const count=p.ids.length<=6?p.ids.length:4;
  const featured=p.ids.slice(-count),earlier=p.ids.slice(0,-count);
  const gear=FLIGHT_STOCK[r.stageIndex-1];
  const previous=FLIGHT_STOCK.slice(0,r.stageIndex-1).flat();
  return `<div class="reward-leaf flight-market"><div class="market-mast"><div class="district-print" style="${skyPrintPosition(r.stageIndex-1)}" aria-hidden="true"></div><div class="ex-kicker">第 ${r.stageIndex} 关结算 · ${EX_CAMPAIGN_MISSIONS[r.stageIndex-1].title}</div>
    <h2>云港补给站</h2></div><p class="ex-sub">任务津贴 +${FLIGHT_STIPENDS[r.stageIndex-1]}　·　行动所得 +${Math.max(0,(p.earned||p.credit||0)-FLIGHT_STIPENDS[r.stageIndex-1])}　·　本关入账 <b>+${p.earned||p.credit||0}</b> 金币　·　可用 <b>${totalCoins+(p.credit||0)}</b> 金币　·　核心 ${save.cores}</p>
    ${final?'':`<h3>战技训练 · 本站可购 ${flightTrainingLimit(r.stageIndex)-p.trained} 次</h3><p>本次主线持续生效。进阶训练涨价，可存钱到下一站。</p><div class="ex-cards">${featured.map(card).join('')}</div>${earlier.length?`<details><summary>基础与已开放训练 · ${earlier.length} 项</summary><div class="ex-cards">${earlier.map(card).join('')}</div></details>`:''}`}
    <h3>本关到货</h3><p>装备购买后立即装上，永久收入收藏。</p><div class="ex-cards">${gear.map(id=>card('gear:'+id)).join('')}${final?'':card('fieldkit')}</div><details><summary>研究所 · 核心交易与永久升级</summary><div class="ex-cards">${['cores','research','exchange'].map(card).join('')}</div></details>
    ${r.stageIndex>=2&&!final?`<details><summary>武器工坊 · 当前配装改造</summary><div class="ex-cards">${['primary','secondary','melee'].flatMap(slot=>['power','cycle','utility'].map(axis=>card('bench:'+slot+':'+axis))).join('')}</div></details>`:''}
    ${previous.length?`<details><summary>此前到货 · ${previous.length} 件</summary><div class="ex-cards">${previous.map(id=>card('gear:'+id)).join('')}</div></details>`:''}
    <div class="ex-actions"><button data-flight-depart="1" ${step}>${final?'完成远征':'保留余额，前往下一关'} →</button><button data-ex-home="1">返回大厅</button></div></div>`;
}

function flightReopen(token){
 if(EX_RUN?.mode!=='campaign'||!exFlowAccept('mission',token)||!EX_RUN.stageIndex)return false;
 if(!exFlowTransition(()=>{
   const {trained=0,earned=0}=EX_RUN.pending;
   EX_RUN.phase='reward';EX_RUN.pending={kind:'reward',trained,earned,credit:0,boss:EX_RUN.stageIndex%3===0,ids:flightTrainingIds(EX_RUN.boons,EX_RUN.stageIndex)};
 })){exRenderPending();return false;}
 exRenderPending();return true;
}
