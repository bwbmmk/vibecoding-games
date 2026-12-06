// Dedicated preview controls; restore the original save explicitly after QA.
let qaDamageBackup=null;
const qaDamageButton=document.createElement('button');qaDamageButton.textContent='百分比工坊检查';
qaDamageButton.onclick=()=>{
 if(!qaDamageBackup)qaDamageBackup={raw:localStorage.getItem(SAVE_KEY),save:JSON.stringify(save),coins:totalCoins};
 toLobby();save.upgrades.power=0;save.weaponMods={};save.stageBoons={};save.character='assault';save.weapon='rifle';save.weapons=[...new Set([...save.weapons,'rifle','rail'])];totalCoins=1000;
 buyUpgrade('power');buyWeaponMod('rifle','power');rogueModWeapon='rifle';openMenu('upgrade');
 document.getElementById('qa-report').textContent='真实购买：通用1级 × 专属1级 = 1.392；基础步枪1 → 1.39；余币 '+totalCoins;
};
const qaDamageRestore=document.createElement('button');qaDamageRestore.textContent='恢复百分比测试存档';
qaDamageRestore.onclick=()=>{if(!qaDamageBackup)return;toLobby();save=JSON.parse(qaDamageBackup.save);totalCoins=qaDamageBackup.coins;if(qaDamageBackup.raw===null)localStorage.removeItem(SAVE_KEY);else localStorage.setItem(SAVE_KEY,qaDamageBackup.raw);refreshLobby();qaDamageBackup=null;document.getElementById('qa-report').textContent='百分比测试前存档已恢复';};
document.getElementById('qa-report').before(qaDamageButton,qaDamageRestore);
