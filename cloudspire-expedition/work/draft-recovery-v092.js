/* Pending selection owns the lifecycle; the dialog can always be recovered without rerolling. */
function recoverPendingDraft(explain=false){if(!rogueChoicePending||state!=='draft')return false;const dialog=document.getElementById('menu-dialog');if(!dialog.open||menuOpen!=='draft'){const note=document.getElementById('rogue-choice-note'),error=!storageAvailable&&storageIssue?note.textContent:null;renderRogueChoices();draftOpenBase('draft');if(error)note.textContent=error;document.querySelector('#rogue-choice-list button')?.focus();}document.getElementById('panel-back').textContent='请选择并保存本关强化';if(explain)document.getElementById('draft-recovery-status').textContent='本关已完成，请选择一项强化保存后继续；关闭不会跳过选择。';return true;}
const draftOpenBase=openMenu;openMenu=function(name){if(rogueChoicePending&&state==='draft'){recoverPendingDraft();return;}return draftOpenBase(name);};
const draftCloseBase=closeMenu;closeMenu=function(){if(recoverPendingDraft(true))return;return draftCloseBase();};
// The original buttons held pre-wrapper function references: explicitly rebind both.
document.getElementById('close-menu').onclick=()=>closeMenu();document.getElementById('panel-back').onclick=()=>closeMenu();
document.getElementById('menu-dialog').addEventListener('close',()=>recoverPendingDraft());
const draftUpdateBase=update;update=function(dt){recoverPendingDraft();return draftUpdateBase(dt);};

document.getElementById('menu-dialog').addEventListener('keydown',event=>{if(rogueChoicePending&&event.repeat&&(event.key==='Enter'||event.key===' '))event.preventDefault();},true);
