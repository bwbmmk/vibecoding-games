// Interior traversal owns a separate clock and collision map while the exterior is suspended.
if(!update.handlesAnnex){
 const updateExterior=update;
 update=function(dt){
  if(!annexSession&&state==='playing'&&tryAnnexDoor()){pressed.clear();return;}
  const inside=annexSession,interact=inside&&annexUp(),before=tick;
  const result=updateExterior(dt);
  if(inside&&inside===annexSession&&state==='playing'&&tick!==before)advanceAnnexObjective(interact);
  return result;
 };
 update.handlesAnnex=true;
}
Runtime.bind(()=>{keys.clear();pressed.clear();if(state==='playing')state='paused';try{stopMusic();}catch{}},()=>({state,storageAvailable,saveWriteLocked,run:EX_RUN?{stageIndex:EX_RUN.stageIndex,status:EX_RUN.status,phase:EX_RUN.phase}:null}));
try {
/* All catalog, game and storage definitions exist before the only startup read. */
loadSettings();
loadSave();
selectedLevel = Math.max(0, save.unlocked - 1);
refreshLobby();
reset(selectedLevel);
exInjectUI();
if (save.activeRun) exLoadRun();
exRenderHub();
const helpButton=document.getElementById('help');if(helpButton)helpButton.onclick=()=>openMenu('guide');
try { window.addEventListener('resize', exRotateTick); exRotateTick(); } catch {}
showMigrationNotice();
requestAnimationFrame(loop);

}catch(error){Runtime.fail(error,'boot');}
