/* Session-only receipts: observe existing rewards; never award or persist here. */
let stageReceipt=null,receiptStageOpen=false;
function receiptEsc(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function captureStageReceipt(outcome){
 stageReceipt={floor:levelIndex,outcome,elapsed,kills,earned:score,wallet:totalCoins,saved:storageAvailable&&!saveWriteLocked,boonBefore:(save.stageBoons||{})[levelIndex]||null,boonAfter:null,rewards:[]};
 receiptStageOpen=false;return stageReceipt;
}
function stageReceiptMarkup(r=stageReceipt){
 if(!r)return '';
 const statuses={draft:'通关 · 等待保存强化',cleared:'通关 · 强化已确认',complete:'末关完成 · 强化已确认',dead:'挑战结束',left:'中途返回 · 本关未完成'};
 const boonName=id=>ROGUE_BOONS.find(b=>b.id===id)?.name||'尚未归档';
 const change=r.boonAfter?'<p class="receipt-boon">'+receiptEsc(boonName(r.boonBefore))+' → <b>'+receiptEsc(boonName(r.boonAfter))+'</b></p>':'';
 return '<section class="settlement-receipt" aria-label="最近单关回执"><div class="receipt-heading"><strong>第 '+String(r.floor+1).padStart(2,'0')+' 关 · '+receiptEsc(statuses[r.outcome])+'</strong><small>仅本次会话展示</small></div><div class="receipt-metrics"><span>本关收入<b>+'+r.earned+'</b></span><span>结束时钱包<b>'+r.wallet+'</b></span><span>用时<b>'+formatTime(Math.max(.1,r.elapsed))+'</b></span><span>击败<b>'+r.kills+'</b></span></div>'+change+(r.rewards.length?'<p>本次额外获得：'+r.rewards.map(receiptEsc).join(' · ')+'</p>':'')+'<p class="receipt-save '+(r.saved?'':'receipt-unsaved')+'">'+(r.saved?'结束时金币及已有永久强化已写入本地。':'以上进度仅本次会话保留，尚未成功保存；刷新可能丢失。')+'</p><p class="receipt-current">当前钱包 '+totalCoins+' · 永久强化 '+Object.keys(normalizeStageBoons(save.stageBoons)).length+' / '+LEVELS.length+(saveWriteLocked||!storageAvailable?' · 当前存档写入异常，请到设置检查':'')+'</p></section>';
}
function renderStageReceipt(){
 document.getElementById('lobby-receipt').innerHTML=stageReceiptMarkup()+(stageReceipt?'<button id="receipt-archive">查看永久强化档案 ↗</button>':'');
 document.getElementById('draft-receipt').innerHTML=state==='draft'?stageReceiptMarkup():'';
 if(stageReceipt)document.getElementById('receipt-archive').onclick=()=>openMenu('upgrade');
 if(stageReceipt&&['dead','won','paused'].includes(state)){
  const el=document.getElementById('message');el.innerHTML=el.innerHTML.replace(/<!--receipt19-->[\s\S]*?<!--end-receipt19-->/g,'')+'<!--receipt19-->'+stageReceiptMarkup()+'<!--end-receipt19-->';
 }
}
const receiptBeginBase=begin;begin=function(...args){const result=receiptBeginBase(...args);receiptStageOpen=true;return result;};
const receiptWinBase=winLevel;winLevel=function(){
 if(state!=='playing')return;
 receiptWinBase();captureStageReceipt(state==='draft'?'draft':'cleared');renderStageReceipt();
};
const receiptDamageBase=damage;damage=function(...args){const before=state,result=receiptDamageBase(...args);if(before==='playing'&&state==='dead'&&receiptStageOpen){captureStageReceipt('dead');renderStageReceipt();}return result;};
const receiptHomeBase=toLobby;toLobby=function(...args){
 if(receiptStageOpen&&['playing','paused'].includes(state))captureStageReceipt('left');
 const result=receiptHomeBase(...args);renderStageReceipt();return result;
};
const receiptChooseBase=chooseRogueBoon;chooseRogueBoon=function(index){
 if(!rogueChoicePending||state!=='draft'||!rogueOffers[index])return false;
 const floor=levelIndex,prior=(save.stageBoons||{})[floor]||null,choice=rogueOffers[index].id,
  items={...save.items},weapons=new Set(save.weapons),coins=totalCoins,earned=score;
 const result=receiptChooseBase(index);if(!result){renderStageReceipt();return result;}
 // begin(next) has already reset score; attach only the confirmed event delta.
 if(stageReceipt&&stageReceipt.floor===floor){
  stageReceipt={...stageReceipt,outcome:floor===LEVELS.length-1?'complete':'cleared',earned:earned+(totalCoins-coins),wallet:totalCoins,saved:true,boonBefore:prior,boonAfter:choice,rewards:[]};
  for(const w of WEAPONS)if(!weapons.has(w.id)&&save.weapons.includes(w.id))stageReceipt.rewards.push('武器 '+w.name);
  for(const it of ITEMS){const n=(save.items[it.id]||0)-(items[it.id]||0);if(n>0)stageReceipt.rewards.push(it.name+' ×'+n);}
  if(totalCoins>coins)stageReceipt.rewards.push('金币 +'+(totalCoins-coins));
  if(state==='playing'){notice='强化已保存：'+(ROGUE_BOONS.find(b=>b.id===choice)?.name||choice)+' · 上关收入 +'+stageReceipt.earned;noticeTime=5;}
  renderStageReceipt();
 }
 return result;
};
const receiptLobbyBase=refreshLobby;refreshLobby=function(...args){const result=receiptLobbyBase(...args);renderStageReceipt();return result;};
// Original markup bound this handler before lifecycle wrappers were installed.
document.getElementById('round-home').onclick=()=>toLobby();
const receiptShowBase=show;show=function(...args){const result=receiptShowBase(...args);if(state==='paused')renderStageReceipt();return result;};
