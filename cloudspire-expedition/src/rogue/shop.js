/* Sole owner of versioned run merchants. Legacy five-service saves remain readable. */
const EX_SHOP = [
 {id:'heal',name:'应急维修',desc:'恢复 3 格装甲',cost:40},
 {id:'power',name:'火力改装',desc:'当前主武器伤害 +16%（最多 3 级）',cost:50},
 {id:'cycle',name:'动作回路',desc:'当前主武器攻击间隔 -8%（最多 3 级）',cost:50},
 {id:'utility',name:'弹道导轨',desc:'当前主武器弹速 +10% / 寿命 +8%（最多 3 级）',cost:50},
 {id:'boon',name:'数据词条',desc:'随机获得普通至史诗词条',cost:60}
];
function exShopPrice(o,run=EX_RUN){return Math.max(10,Math.round(o.cost*(run.boons.includes('discount')?.8:1)));}
function exPrepareLegacyShop(origin='act'){EX_RUN.phase='shop';EX_RUN.pending={kind:'shop',quotes:EX_SHOP.map(o=>({id:o.id,price:exShopPrice(o)}))};if(origin==='supply')Object.assign(EX_RUN.pending,{origin,source:EX_RUN.stageIndex-1,destination:exStage()?.kind==='boss'?'boss':'route'});}
function exLegacyShopAvailable(id){
 if(id==='heal')return EX_RUN.hp<EX_RUN.maxHp;
 if(['power','cycle','utility'].includes(id))return (EX_RUN.weaponMods[EX_RUN.primary]?.[id]||0)<3;
 return id==='boon'&&EX_BOONS.some(b=>b.rarity!=='legendary'&&EX_RUN.boons.filter(x=>x===b.id).length<b.max);
}
function exLegacyBuyShop(id,token){
 if(!exFlowAccept('shop',token))return false;
 const quote=EX_RUN.pending.quotes.find(q=>q.id===id);
 if(!quote||EX_RUN.scrap<quote.price||!exLegacyShopAvailable(id))return false;
 if(!exFlowTransition(()=>{
  EX_RUN.scrap-=quote.price;
  if(id==='heal')EX_RUN.hp=Math.min(EX_RUN.maxHp,EX_RUN.hp+3);
  else if(['power','cycle','utility'].includes(id)){const mods=EX_RUN.weaponMods[EX_RUN.primary]||(EX_RUN.weaponMods[EX_RUN.primary]={});mods[id]=(mods[id]||0)+1;}
  else{const pool=EX_BOONS.filter(b=>b.rarity!=='legendary'&&EX_RUN.boons.filter(x=>x===b.id).length<b.max);exGrantRunBoon(pool[Math.floor(exFlowRandom()*pool.length)].id);}
  exPrepareLegacyShop(EX_RUN.pending.origin||'act');
 })){exRenderPending();return false;}
 exSfx('purchase');exRenderPending();return true;
}
const EX_MERCHANT_RARITIES={
 common:['rifle','shotgun','burst','pistol','revolver','micro','knife','baton','saber','backup_scatter','triad','quickblade'],
 rare:['bankshot','tide','incinerator','glacier','venom','stitcher','skipjack','ripplegun','torchgun','coldshot','dartgun','suture','mirrorblade','medicblade','dynamo','frostaxe','emberblade','toxic_sickle','tesla_fork','rushblade','hookblade','target_spear','gilded_axe','serrated','long_glaive'],
 epic:['rail','seeker','grenadier','lance','satellite','minelayer','returner','arc_caster','fork','auger','sonar','cluster_rig','bloodline','wisp','flaregun','lightpen','halo','seedgun','discgun','sparkgun','twingun','borer','clapgun','pocket_cluster','siphon','blast_hammer','aegis_blade','executioner','arc_whip','bloodfang','twinblade'],
 legendary:['capacitor','singularity','flashcap','earthbreaker']
};
const EX_ITEM_RARITIES={common:['medkit','cell'],rare:['shield','bomb','slow_clock','amp','cleanse','reroll'],epic:['repair_all','turret_kit','loot_crate'],legendary:['phoenix']};
const EX_MERCHANT_PRICES={weapon:{common:30,rare:45,epic:65,legendary:90},item:{common:15,rare:25,epic:40,legendary:60}};
const EX_MERCHANT_SLOTS=['primary','secondary','melee'],EX_MERCHANT_TRACKS=['power','cycle','utility'];
function exProductRarity(kind,id){return Object.keys(kind==='weapon'?EX_MERCHANT_RARITIES:EX_ITEM_RARITIES).find(r=>(kind==='weapon'?EX_MERCHANT_RARITIES:EX_ITEM_RARITIES)[r].includes(id));}
function exProductPrice(kind,id,discount=false){return Math.round(EX_MERCHANT_PRICES[kind][exProductRarity(kind,id)]*(discount?.8:1));}
function exMerchantServiceIds(){return ['heal',...EX_MERCHANT_SLOTS.flatMap(s=>EX_MERCHANT_TRACKS.map(t=>'mod-'+s+'-'+t))];}
function exMerchantServicePrice(id,discount=false){return Math.round((id==='heal'?40:50)*(discount?.8:1));}
function exDrawShopStock(prior=[]){
 const excluded=new Set([...prior.map(o=>o.kind+':'+o.id),...[EX_RUN.primary,EX_RUN.secondary,EX_RUN.melee].map(id=>'weapon:'+id)]),sold=prior.filter(o=>o.sold),discount=EX_RUN.boons.includes('discount');
 const stock=[];
 for(let slot=0;slot<3;slot++){
  const old=sold.find(o=>o.slot==='stock-'+slot);if(old){stock.push({...old});continue;}
  let kind=slot===2?'item':'weapon',pool=(kind==='weapon'?WEAPONS:ITEMS).filter(o=>!excluded.has(kind+':'+o.id)&&(kind==='weapon'||(save.items[o.id]||0)<9));
  if(!pool.length){kind='weapon';pool=WEAPONS.filter(w=>!excluded.has('weapon:'+w.id));}
  const product=pool[Math.floor(exFlowRandom()*pool.length)];excluded.add(kind+':'+product.id);
  stock.push({slot:'stock-'+slot,kind,id:product.id,rarity:exProductRarity(kind,product.id),price:exProductPrice(kind,product.id,discount),sold:false});
 }
 return stock;
}
function exPrepareShop(origin='act'){
 const discount=EX_RUN.boons.includes('discount');
 EX_RUN.phase='shop';EX_RUN.pending={kind:'shop',shopVersion:1,shopId:EX_RUN.id+'-shop-'+EX_RUN.stageIndex+'-'+origin,discount,rerolled:false,stock:exDrawShopStock(),quotes:exMerchantServiceIds().map(id=>({id,price:exMerchantServicePrice(id,discount)}))};
 if(origin==='supply')Object.assign(EX_RUN.pending,{origin,source:EX_RUN.stageIndex-1,destination:exStage()?.kind==='boss'?'boss':'route'});
}
function exMerchantAction(id){
 if(['power','cycle','utility'].includes(id))id='mod-primary-'+id;
 return id;
}
function exShopAvailable(id){
 if(EX_RUN.pending.shopVersion!==1)return exLegacyShopAvailable(id);
 id=exMerchantAction(id);const p=EX_RUN.pending,stock=p.stock.find(o=>o.slot===id);
 if(stock)return !stock.sold&&(stock.kind==='weapon'?EX_RUN[WEAPONS.find(w=>w.id===stock.id).slot]!==stock.id:(save.items[stock.id]||0)<9);
 if(id==='reroll-stock')return !p.rerolled&&p.stock.some(o=>!o.sold);
 if(id==='heal')return EX_RUN.hp<EX_RUN.maxHp;
 const match=id.match(/^mod-(primary|secondary|melee)-(power|cycle|utility)$/);return !!match&&(EX_RUN.weaponMods[EX_RUN[match[1]]]?.[match[2]]||0)<3;
}
function exBuyShop(id,token){
 if(!exFlowAccept('shop',token))return false;
 if(EX_RUN.pending.shopVersion!==1)return exLegacyBuyShop(id,token);
 id=exMerchantAction(id);const p=EX_RUN.pending,offer=p.stock.find(o=>o.slot===id),quote=p.quotes.find(o=>o.id===id),price=id==='reroll-stock'?20:offer?.price??quote?.price;
 if(!Number.isFinite(price)||EX_RUN.scrap<price||!exShopAvailable(id))return false;
 if(!exFlowTransition(()=>{
  EX_RUN.scrap-=price;const pending=EX_RUN.pending,stock=pending.stock.find(o=>o.slot===id);
  if(stock){stock.sold=true;if(stock.kind==='weapon'){const w=WEAPONS.find(w=>w.id===stock.id);EX_RUN[w.slot]=w.id;}else save.items[stock.id]=(save.items[stock.id]||0)+1;}
  else if(id==='reroll-stock'){pending.stock=exDrawShopStock(pending.stock);pending.rerolled=true;}
  else if(id==='heal')EX_RUN.hp=Math.min(EX_RUN.maxHp,EX_RUN.hp+3);
  else{const [,slot,track]=id.match(/^mod-(primary|secondary|melee)-(power|cycle|utility)$/),wid=EX_RUN[slot],mods=EX_RUN.weaponMods[wid]||(EX_RUN.weaponMods[wid]={});mods[track]=(mods[track]||0)+1;}
 })){exRenderPending();return false;}
 exSfx('purchase');exRenderPending();return true;
}
function exNormalizeMerchant(p,run){
 if(p.shopVersion!==1||p.shopId!==run.id+'-shop-'+run.stageIndex+'-'+(p.origin||'act')||typeof p.rerolled!=='boolean'||p.discount!==run.boons.includes('discount')||!Array.isArray(p.stock)||p.stock.length!==3||!Array.isArray(p.quotes)||p.quotes.length!==10)return null;
 const seen=new Set(),stock=[];
 for(let i=0;i<3;i++){const o=p.stock[i],catalog=o?.kind==='weapon'?WEAPONS:o?.kind==='item'?ITEMS:null;
  if(!saveRecord(o)||o.slot!=='stock-'+i||!catalog?.some(x=>x.id===o.id)||typeof o.sold!=='boolean'||seen.has(o.kind+':'+o.id)||o.rarity!==exProductRarity(o.kind,o.id)||o.price!==exProductPrice(o.kind,o.id,p.discount))return null;
  seen.add(o.kind+':'+o.id);stock.push({slot:o.slot,kind:o.kind,id:o.id,rarity:o.rarity,price:o.price,sold:o.sold});
 }
 const ids=exMerchantServiceIds(),quotes=[];for(let i=0;i<ids.length;i++){const q=p.quotes[i];if(!saveRecord(q)||q.id!==ids[i]||q.price!==exMerchantServicePrice(q.id,p.discount))return null;quotes.push({id:q.id,price:q.price});}
 return {kind:'shop',shopVersion:1,shopId:p.shopId,discount:p.discount,rerolled:p.rerolled,stock,quotes};
}
function exShopWeaponStats(w,run=EX_RUN){
 const m=run?.weaponMods[w.id]||{},r=exBoonStats(run?.boons||[]),damage=w.dmg*(1+.16*(m.power||0))*(1+r.power+(w.slot==='melee'?r.meleePower:0)),interval=Math.max(w.slot==='melee'?.12:.045,w.rate*(1-.08*(m.cycle||0))*Math.max(.5,1-r.haste));
 if(w.slot==='melee')return {damage,interval,range:w.reach+3*(m.utility||0)+r.reach,dps:damage/interval,capacity:0,reload:0,pellets:1,burst:1};
 const handling=gunHandling({...w,rate:interval}),burst=w.burst||1,pellets=w.pellets||1,last=(handling.capacity-1)%burst,cycle=(Math.ceil(handling.capacity/burst)-1)*interval+last*.06+Math.max(handling.reload,interval-last*.06);
 return {damage,interval,range:(w.speed||0)*(1+.1*(m.utility||0))*(w.life||0)*(1+.08*(m.utility||0)),dps:damage*pellets*handling.capacity/cycle,capacity:handling.capacity,reload:handling.reload,pellets,burst};
}
function exMerchantHtml(step){
 const p=EX_RUN.pending,slots={primary:'主武器',secondary:'副武器',melee:'近战'},rarities={common:'普通',rare:'稀有',epic:'史诗',legendary:'传说'},fmt=n=>Number(n.toFixed(2));
 const viewId=exHash(p.shopId),panel=document.getElementById('ex-panel');
 const expanded=panel?.querySelector('[data-ex-shop-view]')?.dataset.exShopView===String(viewId)
  ?new Set(Array.from(panel.querySelectorAll('details[open][data-ex-shop-section]'),el=>el.dataset.exShopSection)):new Set();
 const product=o=>{
  const w=o.kind==='weapon'?WEAPONS.find(w=>w.id===o.id):null,it=w||ITEMS.find(it=>it.id===o.id),current=w?WEAPONS.find(x=>x.id===EX_RUN[w.slot]):null,a=w?exShopWeaponStats(current):null,b=w?exShopWeaponStats(w):null;
  const comparison=w?`<details data-ex-shop-section="${w.id}" ${expanded.has(w.id)?'open':''}><summary>对比当前装备</summary><dl><dt>理论持续输出${w.slot==='melee'?'':'（计换弹）'}</dt><dd>${fmt(a.dps)} → ${fmt(b.dps)}</dd><dt>${w.slot==='melee'?'触及距离':'理论飞行距离'}</dt><dd>${fmt(a.range)} → ${fmt(b.range)}</dd>${w.slot==='melee'?`<dt>单击 / 动作间隔</dt><dd>${fmt(b.damage)} / ${fmt(b.interval)}秒</dd>`:`<dt>弹匣 / 换弹</dt><dd>${a.capacity} / ${fmt(a.reload)}秒 → ${b.capacity} / ${fmt(b.reload)}秒</dd><dt>每发弹片 / 连发</dt><dd>${b.pellets} / ${b.burst}</dd>`}</dl><small>估算以全部命中为准，未计暴击、条件词条和特殊伤害。</small>${w.id==='minelayer'?'<p>锚雷落点45–180，武装后29范围感应。</p>':''}</details>`:'';
  return `<article class="ex-shop-product"><span class="ex-rarity ${o.rarity}">${rarities[o.rarity]} · ${w?slots[w.slot]:'道具'}</span>${w?weaponPreviewSVG(w.id):`<div class="ex-item-icon">${it.icon}</div>`}<h3>${it.name}</h3><p>${it.desc}</p><small>${w?'替换 '+current.name:'库存 '+(save.items[it.id]||0)+'/9'}</small>${comparison}<button data-ex-shop="${o.slot}"${step} ${o.sold||EX_RUN.scrap<o.price||!exShopAvailable(o.slot)?'disabled':''}>${o.sold?'已售出':`购买 · ${o.price} 废料`}</button></article>`;
 };
 const services=EX_MERCHANT_SLOTS.map(slot=>`<section class="ex-shop-mod"><h3>${slots[slot]} · ${WEAPONS.find(w=>w.id===EX_RUN[slot]).name}</h3><div class="ex-mod-actions">${EX_MERCHANT_TRACKS.map(track=>{const id='mod-'+slot+'-'+track,q=p.quotes.find(q=>q.id===id),level=EX_RUN.weaponMods[EX_RUN[slot]]?.[track]||0;return `<button data-ex-shop="${id}"${step} ${level>=3||EX_RUN.scrap<q.price?'disabled':''}>${({power:'伤害',cycle:'动作',utility:'弹道'})[track]} ${level}/3 · ${q.price}</button>`;}).join('')}</div></section>`).join('');
 const heal=p.quotes.find(q=>q.id==='heal');
 return `<div class="ex-kicker" data-ex-shop-view="${viewId}">${p.origin==='supply'?'额外补给站':'幕间商店'} · 废料 ${EX_RUN.scrap}</div><h2>整备商店</h2><div class="ex-shop-stock">${p.stock.map(product).join('')}</div><details class="ex-shop-upgrades" data-ex-shop-section="upgrades" ${expanded.has('upgrades')?'open':''}><summary>改装当前武器</summary>${services}</details><div class="ex-actions"><button data-ex-shop="heal"${step} ${EX_RUN.scrap<heal.price||!exShopAvailable('heal')?'disabled':''}>${EX_RUN.hp>=EX_RUN.maxHp?'装甲已满':`维修 +${fmt(Math.min(3,EX_RUN.maxHp-EX_RUN.hp))} · ${heal.price} 废料`}</button><button data-ex-shop="reroll-stock"${step} ${EX_RUN.scrap<20||!exShopAvailable('reroll-stock')?'disabled':''}>${p.rerolled?'已重掷':'重掷货架 · 20 废料'}</button><button class="primary" data-ex-shopleave="1"${step}>离开补给站 →</button></div>`;
}
