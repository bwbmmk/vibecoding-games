/* Four configurable quick slots keep all twelve run consumables reachable. */
const EX_DEFAULT_QUICK_ITEMS=['medkit','shield','bomb','cell'];
function exRebaseCombatResources(){
 if(EX_RUN?.phase!=='combat')return;
 EX_RUN.combatBoundary={scrap:EX_RUN.scrap,rerolls:EX_RUN.rerolls,rngState:EX_RUN.rngState,items:{...save.items},revived:!!EX_RUN.revived,boonTimers:{...exBoonTimers()},modifierScrapCarry:EX_RUN.modifierScrapCarry||0};
}
function exQuickItems(){
 // The core paints its initial HUD before the run module initializes.
 let ids;try{ids=EX_RUN?.quickItems||EX_DEFAULT_QUICK_ITEMS;}catch{ids=['medkit','shield','bomb','cell'];}
 return ids.map((id,i)=>({...ITEMS.find(it=>it.id===id),key:String(i+1)}));
}
function exOpenBackpack(selected=EX_DEFAULT_QUICK_ITEMS[0]){
 if(state!=='paused'||!exActive())return false;
 const item=ITEMS.find(it=>it.id===selected)||ITEMS[0];
 exShow(`<div class="ex-kicker">本局背包</div><h2>道具与快捷栏</h2><p>选择道具，再配置到1–4槽。返回暂停菜单、继续后按对应数字键或触控按钮使用；本局结束库存清空；刷新会连同本关起点一起回退本关消耗与道具收益。</p><div class="ex-pack-list">${ITEMS.map(it=>`<button data-ex-packselect="${it.id}">${it.name} ×${save.items[it.id]||0}</button>`).join('')}</div><h3>${item.name} · 库存 ${save.items[item.id]||0}/9</h3><p>${item.id==='loot_crate'?item.desc.replace('金币','废料'):item.desc}</p><div class="ex-mod-actions">${exQuickItems().map((it,i)=>`<button data-ex-packassign="${i}" data-ex-packitem="${item.id}">槽${i+1} · ${it.name} → ${item.name}</button>`).join('')}</div><div class="ex-actions"><button data-ex-close="1">返回暂停菜单</button></div>`);return true;
}
function exAssignQuickItem(id,slot){
 if(state!=='paused'||!exActive()||!Number.isInteger(slot)||slot<0||slot>3||!ITEMS.some(it=>it.id===id))return false;
 if(!exFlowTransition(()=>{const slots=(EX_RUN.quickItems||EX_DEFAULT_QUICK_ITEMS).slice(),old=slots.indexOf(id);if(old===slot)return false;if(old>=0)slots[old]=slots[slot];slots[slot]=id;EX_RUN.quickItems=slots;})){exOpenBackpack(id);return false;}
 renderMobileItems();exOpenBackpack(id);return true;
}
function exUseRunItem(id){
 if(state!=='playing'||!exActive()||!ITEMS.some(it=>it.id===id)||(save.items[id]||0)<=0)return false;
 if(['medkit','repair_all'].includes(id)&&player.hp>=player.maxHp||id==='cell'&&charge>=100||id==='shield'&&player.shield>=5||id==='phoenix'&&roguePhoenix||id==='reroll'&&EX_RUN.rerolls>=20)return false;
 let loot=0;
 if(!exFlowTransition(()=>{
  save.items[id]--;if(id==='reroll')EX_RUN.rerolls++;
  if(id==='loot_crate'){loot=35+Math.floor(exFlowRandom()*46);EX_RUN.scrap+=loot;const pool=ITEMS.filter(it=>!['loot_crate','reroll'].includes(it.id)&&(save.items[it.id]||0)<9);if(pool.length){const it=pool[Math.floor(exFlowRandom()*pool.length)];save.items[it.id]=(save.items[it.id]||0)+1;}}
 })){notice='道具使用未保存，库存与效果未改变';noticeTime=2;return false;}
 // Acknowledge the checkpoint transaction first; refresh restores its inventory
 // and resources together with the level start, never only a consumed count.
 if(id==='medkit')player.hp=Math.min(player.maxHp,player.hp+3);
 else if(id==='repair_all')player.hp=player.maxHp;
 else if(id==='shield'){player.shield=5;player.inv=Math.max(player.inv,5);}
 else if(id==='cell')addCharge(50);
 else if(id==='bomb'){shots=[];shake=7;for(const e of enemies)if(!e.dead&&e.x>cam-40&&e.x<cam+W+40)rogueAttackDamage(e,3);}
 else if(id==='turret_kit')rogueDeploys.push({kind:'turret',x:player.x,y:player.y+12,life:8,cool:0});
 else if(id==='slow_clock')rogueTimers.slow=7;
 else if(id==='amp')rogueTimers.amp=9;
 else if(id==='cleanse'){player.inv=Math.max(player.inv,2);shots=shots.filter(b=>Math.hypot(b.x-player.x,b.y-player.y)>220);}
 else if(id==='phoenix')roguePhoenix=true;
 else if(id==='loot_crate')score+=loot;
 burst(player.x+7,player.y+10,colors.teal,18);notice=ITEMS.find(it=>it.id===id).name+'已使用';noticeTime=2;renderMobileItems();return true;
}
