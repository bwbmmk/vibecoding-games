/* ---------- 本地修改器 ---------- */
const MOD_BACKUP_KEY='untitled_pixel_shooter_modifier_backup_v1';
let modifierUnlocked=false,modifierGod=false,modifierRestoreArmed=false;
function modifierMessage(message){document.getElementById('mod-message').textContent=message;}
function unlockModifier(){
 const input=document.getElementById('mod-password');
 if(input.value==='76971585'){
  modifierUnlocked=true;input.value='';renderModifier();modifierMessage('已解锁。修改前请确认当前所在分组。');return true;
 }
 input.value='';modifierMessage('密码不正确，请重新输入。');return false;
}
function modifierInteger(id,label,min,max){
 const raw=String(document.getElementById(id).value).trim();const n=Number(raw);
 if(!/^\d+$/.test(raw)||!Number.isSafeInteger(n)||n<min||n>max)throw Error(label+'须为 '+min+'–'+max+' 的整数。');
 return n;
}
function modifierBackup(){
 const raw=localStorage.getItem(MOD_BACKUP_KEY);if(raw===null)return null;
 const backup=JSON.parse(raw);if(backup.version!==1||!validSave(backup.data))throw Error('备份无法读取');return backup;
}
function modifierSavedRefresh(){
 selectedLevel=Math.max(0,Math.min(selectedLevel,save.unlocked-1));walletNote();refreshLobby();renderMobileItems();
}
function renderModifier(){
 modifierRestoreArmed=false;
 document.getElementById('mod-auth').hidden=modifierUnlocked;
 document.getElementById('mod-controls').hidden=!modifierUnlocked;
 document.getElementById('mod-password').value='';
 document.getElementById('mod-restore-confirm').hidden=true;
 modifierMessage('');if(!modifierUnlocked)return;
 const lobby=state==='title',round=state==='paused';
 document.getElementById('mod-permanent').disabled=!lobby;
 document.getElementById('mod-round').disabled=!round;
 document.getElementById('mod-permanent-note').textContent=lobby?'大厅可修改，点击应用后写入当前浏览器存档。':'永久项仅在大厅可修改，请结束本局并返回大厅。';
 document.getElementById('mod-round-note').textContent=round?'仅对本局立即生效。关闭面板后保持暂停，新局自动关闭无敌。':'开始游戏并暂停后，可调整本局装甲、能量与无敌。';
 document.getElementById('mod-coins').value=totalCoins;
 document.getElementById('mod-levels').value=save.unlocked;
 document.getElementById('mod-upgrades').innerHTML=UPGRADES.map(u=>'<label>'+u.name+' <small>0–'+u.max+'</small><input id="mod-up-'+u.id+'" type="number" min="0" max="'+u.max+'" step="1" value="'+save.upgrades[u.id]+'"></label>').join('');
 document.getElementById('mod-items').innerHTML=ITEMS.map(it=>'<label>'+it.name+' <small>0–9</small><input id="mod-item-'+it.id+'" type="number" min="0" max="9" step="1" value="'+save.items[it.id]+'"></label>').join('');
 document.getElementById('mod-all-weapons').checked=save.weapons.length===WEAPONS.length;
 document.getElementById('mod-all-characters').checked=save.characters.length===CHARACTERS.length;
 document.getElementById('mod-hp').max=player?player.maxHp:5;
 document.getElementById('mod-hp').value=player?player.hp:5;
 document.getElementById('mod-energy').value=Math.floor(charge);
 document.getElementById('mod-god').checked=modifierGod;
 let backup=null;try{backup=modifierBackup();document.getElementById('mod-backup-note').textContent=backup?'已保留首次修改前备份：'+backup.data.coins+' 金币 · 解锁 '+backup.data.unlocked+' 关。':'首次应用永久修改前，会自动保存一份原始存档备份。';}
 catch{document.getElementById('mod-backup-note').textContent='备份读取失败，请检查浏览器是否允许保存。';}
 document.getElementById('mod-restore').disabled=!lobby||!backup;
}
function applyModifierSave(){
 if(!modifierUnlocked||state!=='title'){modifierMessage('请解锁修改器并返回大厅后修改永久存档。');return false;}
 try{
  const next=JSON.parse(JSON.stringify(save));
  next.coins=modifierInteger('mod-coins','金币',0,999999999);
  next.unlocked=modifierInteger('mod-levels','关卡解锁',1,3);
  for(const u of UPGRADES)next.upgrades[u.id]=modifierInteger('mod-up-'+u.id,u.name,0,u.max);
  for(const it of ITEMS)next.items[it.id]=modifierInteger('mod-item-'+it.id,it.name,0,9);
  if(document.getElementById('mod-all-weapons').checked)next.weapons=WEAPONS.map(w=>w.id);
  if(document.getElementById('mod-all-characters').checked)next.characters=CHARACTERS.map(c=>c.id);
  if(!modifierBackup())localStorage.setItem(MOD_BACKUP_KEY,JSON.stringify({version:1,savedAt:new Date().toISOString(),data:JSON.parse(JSON.stringify(save))}));
  localStorage.setItem(SAVE_KEY,JSON.stringify(next));
  save=next;totalCoins=next.coins;storageAvailable=true;storageIssue='';modifierSavedRefresh();renderModifier();
  modifierMessage('已应用并保存。金币、改造、解锁与库存已更新；修改不计为赚取金币或购买。');return true;
 }catch(error){modifierMessage('未应用修改：'+error.message);return false;}
}
function applyModifierRound(){
 if(!modifierUnlocked||state!=='paused'){modifierMessage('本局修改只能在游戏暂停时应用。');return false;}
 try{
  const hp=modifierInteger('mod-hp','当前装甲',1,player.maxHp),energy=modifierInteger('mod-energy','能量',0,100);
  player.hp=hp;charge=energy;modifierGod=document.getElementById('mod-god').checked;
  modifierMessage('本局数值已应用；无敌'+(modifierGod?'开启':'关闭')+'，关闭后仍保持暂停。');return true;
 }catch(error){modifierMessage('未应用修改：'+error.message);return false;}
}
function prepareModifierRestore(){
 if(!modifierUnlocked||state!=='title')return false;
 try{const backup=modifierBackup();if(!backup)throw Error('尚无备份');modifierRestoreArmed=true;
  document.getElementById('mod-restore-confirm').hidden=false;
  modifierMessage('确认恢复首次修改前存档？金币将变为 '+backup.data.coins+'，解锁 '+backup.data.unlocked+' 关；装备、改造、库存、成就与战绩也将恢复。');return true;
 }catch(error){modifierMessage('无法恢复：'+error.message);return false;}
}
function confirmModifierRestore(){
 if(!modifierUnlocked||!modifierRestoreArmed||state!=='title')return false;
 try{const backup=modifierBackup();if(!backup)throw Error('尚无备份');const next=normalizeSave(backup.data);
  localStorage.setItem(SAVE_KEY,JSON.stringify(next));save=next;totalCoins=next.coins;storageAvailable=true;storageIssue='';
  modifierSavedRefresh();renderModifier();modifierMessage('已恢复首次修改前存档并保存。备份仍保留，可再次恢复。');return true;
 }catch(error){modifierMessage('恢复失败，当前存档未改变：'+error.message);return false;}
}
document.getElementById('mod-auth').onsubmit=event=>{event.preventDefault();unlockModifier();};
document.getElementById('mod-apply-save').onclick=applyModifierSave;
document.getElementById('mod-apply-round').onclick=applyModifierRound;
document.getElementById('mod-restore').onclick=prepareModifierRestore;
document.getElementById('mod-restore-yes').onclick=confirmModifierRestore;
document.getElementById('mod-restore-no').onclick=()=>{modifierRestoreArmed=false;document.getElementById('mod-restore-confirm').hidden=true;modifierMessage('已取消恢复。');};
