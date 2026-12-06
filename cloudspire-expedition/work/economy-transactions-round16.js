/* A purchase commits its cost and reward in the same protected save write. */
let economyBusy=false,economyMessage='';
function economyRefresh(){walletNote();refreshLobby();renderShop();renderUpgrade();renderMobileItems();}
function economyStatus(message){economyMessage=message;for(const id of ['economy-shop-status','economy-upgrade-status']){const el=document.getElementById(id);if(el)el.textContent=message;}}
function economyTransaction(action,args){
 if(economyBusy)return false;
 if(state!=='title'){economyStatus('请返回大厅后购买或调整装备。');return false;}
 if(saveWriteLocked){economyStatus('存档已保护，购买未执行。请在设置中恢复存档。');return false;}
 const original=save,before=JSON.stringify(save),coins=totalCoins,hp=player?{hp:player.hp,maxHp:player.maxHp}:null,basePersist=persist,baseSound=sound,sounds=[];
 let result,changed=false,error=false;economyBusy=true;
 try{
  persist=function(){save.coins=totalCoins;return true;};sound=function(...args){sounds.push(args);};
  result=action(...args);changed=totalCoins!==coins||JSON.stringify(save)!==before;
 }catch{error=true;}
 finally{persist=basePersist;sound=baseSound;}
 if(!error&&changed&&!basePersist())error=true;
 if(error){const prior=JSON.parse(before);for(const key of Object.keys(original))delete original[key];Object.assign(original,prior);save=original;totalCoins=coins;if(player&&hp){player.hp=hp.hp;player.maxHp=hp.maxHp;}economyBusy=false;economyRefresh();economyStatus('购买未保存，金币、装备与升级已回滚。请检查设置中的存档状态后重试。');return false;}
 economyBusy=false;if(changed){economyRefresh();economyStatus('已保存：金币与购买结果一并提交。');for(const args of sounds)baseSound(...args);return result===undefined?true:result;}
 economyStatus('未发生购买或装备变化；请检查余额、库存和升级上限。');return false;
}
// Original DOM callbacks resolve these function bindings at click time.
const economyUpgradeBase=buyUpgrade;buyUpgrade=function(...args){return economyTransaction(economyUpgradeBase,args);};
const economyWeaponModBase=buyWeaponMod;buyWeaponMod=function(...args){return economyTransaction(economyWeaponModBase,args);};
const economyEquipBase=equipWeapon;equipWeapon=function(...args){return economyTransaction(economyEquipBase,args);};chooseWeapon=equipWeapon;
const economyCharacterBase=chooseCharacter;chooseCharacter=function(...args){return economyTransaction(economyCharacterBase,args);};
const economyItemBase=buyItem;buyItem=function(...args){return economyTransaction(economyItemBase,args);};
function mountEconomyStatus(){if(typeof document.createElement!=='function')return;for(const [page,id]of [['page-shop','economy-shop-status'],['page-upgrade','economy-upgrade-status']]){const parent=document.getElementById(page);if(parent&&!document.getElementById(id)){const el=document.createElement('p');el.id=id;el.className='panel-note';el.setAttribute('role','status');el.setAttribute('aria-live','polite');parent.prepend(el);}}}
mountEconomyStatus();
