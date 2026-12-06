/* Never overwrite an unreadable save as a side effect of gameplay. */
const SAVE_GOOD_KEY=SAVE_KEY+'_last_good',SAVE_RAW_KEY=SAVE_KEY+'_preserved_raw';
let saveWriteLocked=false,saveRecoveryNote='',savePreservedRaw=null,saveImportCandidate=null;
function saveRecord(v){return v!==null&&typeof v==='object'&&!Array.isArray(v);}
function saveInteger(v,fallback=0,max=Number.MAX_SAFE_INTEGER){return typeof v==='number'&&Number.isFinite(v)&&v>=0?Math.min(max,Math.floor(v)):fallback;}
const integrityNormalizeBase=normalizeSave;normalizeSave=function(data){
 const defaults=defaultSave(),input=saveRecord(data)?data:{},clean={};
 for(const k of Object.keys(defaults))if(Object.prototype.hasOwnProperty.call(input,k))clean[k]=input[k];
 clean.upgrades={};for(const u of UPGRADES)clean.upgrades[u.id]=saveInteger(input.upgrades?.[u.id],0,u.max);
 clean.stats={};for(const k of Object.keys(defaults.stats))if(k!=='bestTimes')clean.stats[k]=saveInteger(input.stats?.[k]);
 clean.stats.bestTimes={};if(saveRecord(input.stats?.bestTimes))for(const [k,t]of Object.entries(input.stats.bestTimes))if(/^(0|[1-9]\d*)$/.test(k)&&Number(k)<LEVELS.length&&typeof t==='number'&&Number.isFinite(t)&&t>=0&&t<=604800)clean.stats.bestTimes[k]=t;
 clean.items={};for(const item of ITEMS)clean.items[item.id]=saveInteger(input.items?.[item.id],0,9);
 clean.weapons=Array.isArray(input.weapons)?input.weapons.filter(x=>typeof x==='string'):[];
 clean.characters=Array.isArray(input.characters)?input.characters.filter(x=>typeof x==='string'):[];
 clean.weaponMods=saveRecord(input.weaponMods)?input.weaponMods:{};
 clean.stageBoons=saveRecord(input.stageBoons)?input.stageBoons:{};
 clean.coins=saveInteger(input.coins);clean.unlocked=Math.max(1,saveInteger(input.unlocked,1,LEVELS.length));
 clean.achievements=Array.isArray(input.achievements)?input.achievements.filter(id=>ACHIEVEMENTS.some(a=>a.id===id)):[];
 return integrityNormalizeBase({...defaults,...clean});
};
function inspectSaveText(text){
 if(typeof text!=='string'||text.length>2*1024*1024)throw Error('存档为空或超过2MB。');
 const input=JSON.parse(text.replace(/^\uFEFF/,''));if(!validSave(input))throw Error('存档版本或基础字段不受支持。');
 const data=normalizeSave(input),repaired=['stats','upgrades','items','weaponMods','stageBoons'].some(k=>input[k]!==undefined&&JSON.stringify(input[k])!==JSON.stringify(data[k]));
 return {data,repaired};
}
function preserveSaveRaw(raw){savePreservedRaw=raw;localStorage.setItem(SAVE_RAW_KEY,raw);}
function writeProtectedSave(data){
 if(saveWriteLocked)throw Error('原存档已保护');
 const next=normalizeSave(data),old=localStorage.getItem(SAVE_KEY);
 if(old!==null){
  let prior;try{prior=inspectSaveText(old);}catch{saveWriteLocked=true;savePreservedRaw=old;try{preserveSaveRaw(old);}catch{}saveRecoveryNote='本地存档异常，原档尚未覆盖。请导出原档或恢复备份。';throw Error('原存档校验失败');}
  if(prior.repaired)preserveSaveRaw(old);else localStorage.setItem(SAVE_GOOD_KEY,old);
 }
 localStorage.setItem(SAVE_KEY,JSON.stringify(next));
}
function refreshSaveRecovery(){
 const note=document.getElementById('save-recovery-note');if(note)note.textContent=saveRecoveryNote||'存档会在本浏览器保存。建议定期导出；导入会替换本地进度。';
 const banner=document.getElementById('save-recovery-banner');if(banner){banner.hidden=!saveRecoveryNote;banner.textContent=saveRecoveryNote+' 可在设置的“存档与恢复”中处理。';}
 const apply=document.getElementById('save-import-apply');if(apply)apply.disabled=!saveImportCandidate;
 if(typeof document.createElement==='function'){
  let back=document.getElementById('draft-save-recovery');if(!back&&saveWriteLocked&&state==='draft'){back=document.createElement('button');back.id='draft-save-recovery';back.textContent='返回大厅处理存档（本次强化尚未保存）';back.onclick=()=>toLobby();document.getElementById('page-draft').append(back);}if(back)back.hidden=!(saveWriteLocked&&state==='draft');
 }
}
const integrityWalletBase=walletNote;walletNote=function(){integrityWalletBase();refreshSaveRecovery();};
persist=function(){
 save.coins=totalCoins;
 if(saveWriteLocked){storageAvailable=false;storageIssue='原存档已保护，本次进度暂不写入';walletNote();return false;}
 try{
  writeProtectedSave(save);storageAvailable=true;storageIssue='';walletNote();return true;
 }catch{storageAvailable=false;storageIssue='存储写入失败，本次进度暂存';walletNote();return false;}
};
loadSave=function(){
 saveWriteLocked=false;saveRecoveryNote='';
 try{
  savePreservedRaw=localStorage.getItem(SAVE_RAW_KEY);
  const raw=localStorage.getItem(SAVE_KEY);
  if(raw!==null){
   const result=inspectSaveText(raw);save=result.data;totalCoins=save.coins;
   if(result.repaired){preserveSaveRaw(raw);saveRecoveryNote='已修复异常或缺失的存档字段，原始文件已保留供导出。';}
   persist();
  }else{
   const old=localStorage.getItem(OLD_SAVE_KEY);
   if(old!==null){const data=JSON.parse(old);if(!validV2(data))throw Error('旧存档无法识别');save=migrateV2(data);}
   else save.coins=decodeLegacy(localStorage.getItem(LEGACY_WALLET_KEY));
   totalCoins=save.coins;persist();
  }
 }catch{
  saveWriteLocked=true;storageAvailable=false;storageIssue='存档读取失败，已停止自动覆盖';
  saveRecoveryNote='原存档无法读取，已停止自动覆盖。本次进度仅暂存，可导出原档、恢复备份或导入存档。';
  try{const raw=localStorage.getItem(SAVE_KEY)??localStorage.getItem(OLD_SAVE_KEY);if(raw!==null){savePreservedRaw=raw;try{preserveSaveRaw(raw);}catch{}}const good=localStorage.getItem(SAVE_GOOD_KEY);if(good!==null){save=inspectSaveText(good).data;saveRecoveryNote='原存档无法读取，已临时载入最近备份；原档未覆盖。请在设置中确认恢复或导出。';}}catch{}
  save=normalizeSave(save);totalCoins=save.coins;
 }
 walletNote();refreshLobby();refreshSaveRecovery();
};
function prepareSaveImport(text){
 saveImportCandidate=null;const preview=document.getElementById('save-import-preview');
 try{const result=inspectSaveText(text);saveImportCandidate=result.data;if(preview)preview.textContent='待导入：金币 '+result.data.coins+'，解锁 '+result.data.unlocked+' / '+LEVELS.length+'，装备 '+result.data.weapons.length+' 件。'+(result.repaired?'异常字段将修复。':'')+'确认后替换本地进度。';}
 catch{if(preview)preview.textContent='导入文件无效，当前存档未修改。';}
 refreshSaveRecovery();return !!saveImportCandidate;
}
function commitSaveRecovery(data){
 if(state!=='title'){saveRecoveryNote='请先返回大厅，再导入或恢复存档。';refreshSaveRecovery();return false;}
 try{
  const next=normalizeSave(data),old=localStorage.getItem(SAVE_KEY);
  if(old!==null){try{const result=inspectSaveText(old);if(result.repaired)preserveSaveRaw(old);else localStorage.setItem(SAVE_GOOD_KEY,old);}catch{preserveSaveRaw(old);}}
  localStorage.setItem(SAVE_KEY,JSON.stringify(next));save=next;totalCoins=save.coins;saveWriteLocked=false;storageAvailable=true;storageIssue='';saveImportCandidate=null;saveRecoveryNote='存档已恢复并保存；原档或上一份正常存档仍可导出/恢复。';
  selectedLevel=Math.min(selectedLevel,save.unlocked-1);const preview=document.getElementById('save-import-preview');if(preview)preview.textContent='存档替换已完成。';refreshLobby();walletNote();return true;
 }catch{saveRecoveryNote='恢复写入失败，当前进度未替换。';refreshSaveRecovery();return false;}
}
function applySaveImport(){return !!saveImportCandidate&&commitSaveRecovery(saveImportCandidate);}
function restoreLastGoodSave(){try{const raw=localStorage.getItem(SAVE_GOOD_KEY);if(raw===null)throw Error('missing');return commitSaveRecovery(inspectSaveText(raw).data);}catch{saveRecoveryNote='没有可用的最近正常备份，当前存档未修改。';refreshSaveRecovery();return false;}}
function saveExportText(original=false){return original?savePreservedRaw:JSON.stringify(normalizeSave({...save,coins:totalCoins}),null,2);}
function downloadSaveFile(original=false){const text=saveExportText(original);if(text===null){saveRecoveryNote='尚无保留的异常原档。';refreshSaveRecovery();return false;}const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=original?'pixel-shooter-original-save.json':'pixel-shooter-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;}
for(const name of ['applyModifierSave','confirmModifierRestore']){
 const base=name==='applyModifierSave'?applyModifierSave:confirmModifierRestore;
 const guarded=function(...args){if(saveWriteLocked){modifierMessage('原存档处于保护状态，请先在设置中恢复或导入，避免覆盖。');return false;}return base(...args);};
 if(name==='applyModifierSave')applyModifierSave=guarded;else confirmModifierRestore=guarded;
}
document.getElementById('mod-apply-save').onclick=applyModifierSave;
document.getElementById('mod-restore-yes').onclick=confirmModifierRestore;
if(typeof document.createElement==='function'){
 const pane=document.createElement('section');pane.id='save-recovery-tools';pane.innerHTML='<h3>存档与恢复</h3><p id="save-recovery-note" role="status"></p><button id="save-export">导出当前进度</button> <button id="save-export-raw">导出保留的原始存档</button> <button id="save-restore-good">恢复最近正常备份（替换当前进度）</button><p><label>选择存档文件（仅本机读取）<input id="save-import-file" type="file" accept=".json,application/json"></label></p><p id="save-import-preview" role="status"></p><button id="save-import-apply" disabled>确认导入并替换本地进度</button>';
 document.getElementById('page-settings').append(pane);const banner=document.createElement('p');banner.id='save-recovery-banner';banner.setAttribute('role','alert');banner.hidden=true;document.getElementById('lobby').before(banner);
 document.getElementById('save-export').onclick=()=>downloadSaveFile();document.getElementById('save-export-raw').onclick=()=>downloadSaveFile(true);document.getElementById('save-restore-good').onclick=restoreLastGoodSave;document.getElementById('save-import-apply').onclick=applySaveImport;
 document.getElementById('save-import-file').onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>2*1024*1024){prepareSaveImport('');return;}try{prepareSaveImport(await file.text());}catch{prepareSaveImport('');}};
}
