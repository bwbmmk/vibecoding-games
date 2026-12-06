/* Dispatching a resumed phase may enter combat or commit a pending settlement. */
function exResumeRunPhase(){
 if(!EX_RUN)return;
 if(EX_RUN.phase==='combat'){exHide();exEnterStage();return;}
 if(EX_RUN.phase==='finish'){exHide();EX_ENDED=false;exFinishRun(true);return;}
 exRenderPending();
}
/* Rendering choices never advances a phase, draws random numbers, or saves. */
function exRenderPending(){
 if(!EX_RUN||!['mission','reward','weapon','shop','route'].includes(EX_RUN.phase))return;
 const pending=EX_RUN.pending,token=exFlowToken();state=EX_RUN.phase;
 keys.clear();pressed.clear();overlay.classList.add('hidden');
 const step=' data-ex-step="'+token+'"',issue=EX_FLOW_ISSUE?'<p role="alert">'+EX_FLOW_ISSUE+'</p>':'';
 let html='';
 if(state==='mission'&&EX_RUN.mode==='campaign'){
  const mission=EX_CAMPAIGN_MISSIONS[EX_RUN.stageIndex];
  const talents=[...new Set(EX_RUN.boons)].map(id=>{
   const boon=EX_BOONS.find(entry=>entry.id===id);
   const count=EX_RUN.boons.filter(entry=>entry===id).length;
   return `<span>${boon.name}${count>1?' ×'+count:''}</span>`;
  }).join('');
  html=`<div class="brief-spread" data-chapter="${Math.floor(EX_RUN.stageIndex/3)}"><div class="chapter-plate district-print" style="${skyPrintPosition(EX_RUN.stageIndex)}" aria-hidden="true"></div><div class="brief-leaf"><div class="ex-kicker">${mission.chapter} · 主线 ${EX_RUN.stageIndex+1}/${EX_CAMPAIGN_MISSIONS.length}</div>
   <h2>${mission.title}</h2><p class="ex-sub">${mission.brief}</p>
   <p class="brief-progress">金币 ${totalCoins}　·　已训练 ${EX_RUN.boons.length} 级　·　已完成 ${EX_RUN.stageIndex}/9</p>
   <h3>当前目标</h3><p>${mission.objective}</p>
   <p class="ex-field-note"><b>${SKY_DISTRICTS[EX_RUN.stageIndex][0]}</b> · 沿桥墩翻上高层，再从悬闸底部穿过。击败菱标守卫后，在检修门前按 ↑ 进入独立密室。室内有巡逻守卫。阀门会打击或迟滞同层敌人，按房间目标取宝后可从亮灯门返回。</p><p class="ex-field-note"><b>可选补给</b> · 高处有${SUPPLY_TYPES[MISSION_SUPPLIES[EX_RUN.stageIndex]].name}，靠近可${SUPPLY_TYPES[MISSION_SUPPLIES[EX_RUN.stageIndex]].reward}。</p>${mission.gear?`<p class="ex-sub">通关后可购买${WEAPONS.find(w=>w.id===mission.gear).name}。</p>`:''}
   <div class="ex-build"><b>已习得天赋</b>${talents||'<span>通关后可在补给站购买战技</span>'}</div>
   
   <div class="ex-actions"><button data-ex-mission="1"${step}>前往${LEVELS[mission.levelId].name} →</button>${EX_RUN.stageIndex?'<button data-flight-reopen="1"'+step+'>返回补给站</button>':''}<button class="ex-ghost" data-ex-home="1">返回大厅</button></div></div></div>`;
 }else if(state==='reward'&&EX_RUN.mode==='campaign'){
  html=flightMarketHtml(step);
 }else if(state==='reward'){
  EX_OFFERS=pending.ids.map(id=>EX_BOONS.find(b=>b.id===id));
  html=`<div class="ex-kicker">${pending.boss?'Boss 奖励':'关卡奖励'} · 已完成 ${EX_RUN.stageIndex}/9</div><h2>选择一项强化</h2><p class="ex-sub">本局有效，死亡或放弃后消失。废料 ${EX_RUN.scrap} · 核心 +${EX_RUN.coresEarned}</p><div class="ex-cards">${EX_OFFERS.map(b=>`<button class="ex-card-btn" data-ex-boon="${b.id}"${step}><span class="ex-rarity ${b.rarity}">${({common:'普通',rare:'稀有',epic:'史诗',legendary:'传说'})[b.rarity]}</span><strong>${b.name}</strong><span>${b.desc}</span><span class="ex-boon-preview">${exBoonPreview(b)}</span><small>${[...new Set([b.school,...b.tags])].join(' · ')} · ${EX_RUN.boons.filter(id=>id===b.id).length}/${b.max} → ${EX_RUN.boons.filter(id=>id===b.id).length+1}/${b.max}</small></button>`).join('')}</div><div class="ex-actions">${EX_RUN.rerolls>0?`<button data-ex-reroll="1"${step}>重掷（剩余 ${EX_RUN.rerolls}）</button>`:''}<button class="ex-ghost" data-ex-skip="1"${step}>跳过并 +30 废料</button></div>`;
 }else if(state==='weapon'){
  EX_OFFERS=pending.ids.map(id=>WEAPONS.find(w=>w.id===id));
  html=`<div class="ex-kicker">Boss 战利品</div><h2>选择一把武器</h2><p class="ex-sub">仅替换对应槽位，本局有效。所有武器均可在远征中发现。</p><div class="ex-cards">${EX_OFFERS.map(w=>`<button class="ex-card-btn" data-ex-weapon="${w.id}"${step}><span class="ex-rarity rare">${({primary:'主武器',secondary:'副武器',melee:'近战'})[w.slot]}</span><strong>${w.name}</strong><span>${w.desc}</span><small>伤害 ${w.dmg.toFixed(2)} · 间隔 ${w.rate}s</small></button>`).join('')}</div><div class="ex-actions"><button class="ex-ghost" data-ex-skip="1"${step}>跳过并 +40 废料</button></div>`;
 }else if(state==='shop'&&pending.shopVersion===1){
  EX_OFFERS=pending.stock;html=exMerchantHtml(step);
 }else if(state==='shop'){
  EX_OFFERS=pending.quotes.map(q=>({...EX_SHOP.find(o=>o.id===q.id),price:q.price}));
  html=`<div class="ex-kicker">补给站 · 废料 ${EX_RUN.scrap}</div><h2>整备</h2><p class="ex-sub">只强化本局；满级或无收益时不会收费。</p><div class="ex-cards">${EX_OFFERS.map(o=>`<button class="ex-card-btn" data-ex-shop="${o.id}"${step} ${EX_RUN.scrap<o.price||!exShopAvailable(o.id)?'disabled':''}><span class="ex-rarity rare">${o.price} 废料</span><strong>${o.name}</strong><span>${o.desc}</span>${['power','cycle','utility'].includes(o.id)?'<small>当前 '+(EX_RUN.weaponMods[EX_RUN.primary]?.[o.id]||0)+'/3</small>':''}</button>`).join('')}</div><div class="ex-actions"><button class="ex-ghost" data-ex-shopleave="1"${step}>离开补给站</button></div>`;
 }else if(state==='route'){
  EX_OFFERS=pending.options.map(o=>({...o,mod:exModifierDefinition(o.modifierId)}));
  html=`<div class="ex-kicker">路线选择 · 第 ${exActNo()} 幕</div><h2>选择下一段区域</h2><p class="ex-sub">${EX_RUN.routeVersion>=1?`本幕第 ${EX_RUN.stageIndex%3+1} 次选择 · ${pending.options.length} 选 1；未选区域保留原修饰。`:'旧远征路线'}候选与修饰已保存，刷新后保持不变。</p><div class="ex-cards">${EX_OFFERS.map(o=>`<button class="ex-card-btn" data-ex-route="${o.id}"${step}><span class="ex-rarity rare">${o.mod.name}</span><strong>${LEVELS[o.levelId].name}</strong><span>${o.mod.desc}</span><small>${EX_RUN.routeVersion===2?'风险与收益本关有效':'选定路线 +10 废料'}</small></button>`).join('')}</div>`;
 }
 exShow(html+issue);
}
