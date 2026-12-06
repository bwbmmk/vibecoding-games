import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {runChrome} from './run-chrome.mjs';
const prefRoot=path.resolve(import.meta.dirname,'..'),prefDir=path.join(prefRoot,'.verify');mkdirSync(prefDir,{recursive:true});
let prefHTML=readFileSync(path.join(prefRoot,'神之殇.html'),'utf8').replace('<head>','<head><script>requestAnimationFrame=()=>0;window.__prefErrors=[];window.__downloads=[];addEventListener("error",e=>__prefErrors.push(e.message));const nativeClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)__downloads.push(this.href);else nativeClick.call(this)};</script>');
const prefRunID=Date.now().toString(36);
const prefProbe=String.raw`
const PREF_RUN='__PREF_RUN__';
const prefChecks=[];
const pAssert=(v,name)=>{if(!v)throw Error(name);prefChecks.push(name);};
const pClick=id=>$(id).click();
const pChange=(id,value,type='change')=>{const node=$(id);if(typeof value==='boolean')node.checked=value;else node.value=value;node.dispatchEvent(new Event(type,{bubbles:true}));};
const pKey=(code,type='keydown',target=window)=>target.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
const pWait=()=>new Promise(resolve=>setTimeout(resolve,25));
const pImport=async data=>{const transfer=new DataTransfer();transfer.items.add(new File([typeof data==='string'?data:JSON.stringify(data)],'player.json',{type:'application/json'}));$('settings-status').textContent='';$('player-import').files=transfer.files;$('player-import').dispatchEvent(new Event('change',{bubbles:true}));for(let i=0;i<50;i++){await pWait();if(playerImportPending||$('settings-status').textContent.startsWith('未导入：'))break;}};
async function prefMain(){
  const view=new URLSearchParams(location.search).get('view');
  if(localStorage.getItem('requiem.qa.settings.phase')!==PREF_RUN){
    // This is a dedicated disposable Chrome profile, never the user's browser profile.
    for(const key of [PLAYER_BANK_KEY,SETTINGS_KEY,PROGRESS_KEY,COMPLETION_KEY,JOURNAL_KEY,'requiem.journal.v1'])localStorage.removeItem(key);
    preferences.value=defaultSettings();applyPreferences();
    pClick('settings-open');pChange('setting-music',23,'input');pChange('setting-effects',81,'input');pChange('setting-muted',true);pChange('setting-motion',true);pChange('setting-difficulty','story');
    $('binding-list').querySelector('[data-action=jump]').click();pKey('KeyK');
    localStorage.setItem('requiem.qa.settings.phase',PREF_RUN);location.reload();return;
  }
  pAssert(preferences.value.difficulty==='story'&&preferences.value.musicVolume===.23&&preferences.value.effectsVolume===.81,'真实刷新恢复难度与两类音量');
  pAssert(preferences.value.muted&&soundTouched&&!audio.enabled,'真实刷新保留静音且不自动启动声音');
  pAssert(preferences.value.bindings.jump==='KeyK'&&renderer.reducedMotion,'真实刷新恢复改键和减动态偏好');
  pClick('settings-open');pAssert($('settings-dialog').open&&$('setting-music').value==='23','设置入口与滑块恢复');
  if(view==='settings'){document.body.dataset.prefView='settings';return;}
  $('binding-list').querySelector('[data-action=action]').click();pKey('KeyK');pAssert(bindingCapture==='action'&&preferences.value.bindings.action==='KeyE'&&$('settings-status').textContent.includes('冲突')===false&&$('settings-status').textContent.includes('已用于'),'冲突按键拒绝并保留旧绑定');pKey('Escape');
  $('binding-list').querySelector('[data-action=action]').click();pKey('KeyF');pAssert($('help-dialog').textContent.includes('F 接金色记忆'),'改键同步帮助文本');
  pAssert(document.querySelector('.encounter-hint').textContent.startsWith('SPACE / ENTER'),'改跳跃键不改变对话固定翻页提示');
  $('binding-list').querySelector('[data-action=left]').click();pKey('KeyG');pAssert($('help-dialog').textContent.includes('按住 G 在地面停下'),'所有动态加入帮助段落也随改键同步');preferences.rebind('left','KeyA');applyPreferences();
  $('binding-list').querySelector('[data-action=jump]').click();window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyL',ctrlKey:true,bubbles:true,cancelable:true}));pAssert(bindingCapture==='jump'&&preferences.value.bindings.jump==='KeyK','系统组合键不录入动作绑定');pKey('Escape');
  pClick('settings-done');pAssert(!$('settings-dialog').open,'关闭设置返回菜单');
  loadLevel(DISTRICT);encounter.reset();encounter.begin('plate-healer');setMode('encounter');showEncounter();
  pKey('KeyK');pAssert(encounter.page===0,'改后的跳跃键不会误翻对话');pKey('Space');pAssert(encounter.page===1,'对话实际接受固定空格翻页');pKey('Enter');pAssert(encounter.page===2,'对话实际接受固定回车翻页');encounter.reset();setMode('menu');
  pClick('boss-hub-open');pClick('boss-final-entry');finishBattleEntry();pAssert(game.health===5&&game.level.difficulty==='story','Boss通道采用剧情难度');
  const before=game.y;pKey('Space');pAssert(game.jumpsLeft===2&&game.y===before,'旧空格跳跃绑定失效');pKey('KeyK');pAssert(game.jumpsLeft===1,'新按键真实发动跳跃');
  preferences.rebind('jump','Space');applyPreferences();const beforeButton=game.jumpsLeft,buttonKey=new KeyboardEvent('keydown',{code:'Space',bubbles:true,cancelable:true});$('settings-open').dispatchEvent(buttonKey);pAssert(!buttonKey.defaultPrevented&&game.jumpsLeft===beforeButton,'按钮上的空格保留原生激活，不透传跳跃');preferences.rebind('jump','KeyK');applyPreferences();
  pKey('KeyF');pAssert(game.finalDuel.held,'新交互键可接忆');pKey('KeyF','keyup');pAssert(!game.finalDuel.held,'松开新交互键可发还');
  pKey('KeyA');pAssert(game.finalDuel.move===-1,'默认左移可用');pKey('KeyA','keyup');pAssert(game.finalDuel.move===0,'释放左移不粘键');
  pClick('pause-button');const frozen=game.elapsed;pClick('settings-pause');pChange('setting-difficulty','standard');pAssert(game.healthCap()===5&&game.level.difficulty==='story'&&$('difficulty-pending').textContent.includes('下次'),'战斗中改难度延迟生效');
  const slider=$('setting-music');slider.focus();pKey('KeyM','keydown',slider);pAssert(preferences.value.muted&&game.elapsed===frozen,'设置输入不会触发游戏快捷键');
  pClick('settings-done');pAssert(mode==='paused','从暂停进入设置后仍回到暂停');
  game.state='dead';setMode('dead');pClick('retry');pAssert(game.health===3&&game.healthCap()===3&&game.level.difficulty==='standard','重试时标准模式恢复三格与原节奏');
  pClick('pause-button');document.querySelector('#pause-panel .return-menu').click();
  // Bank a real checkpoint; import UI must preview, not write until confirmed.
  loadLevel(LEVELS.covenant);game.checkpoint=LEVELS.covenant.checkpoints.find(x=>x>0);game.restoreCheckpoint(true);progressStore.save(game);narrative.unlock('p0');
  localStorage.setItem('requiem.creator.text.v1','creator sentinel');
  pClick('settings-open');pClick('player-export');const exported=await (await fetch(__downloads.at(-1))).json();pAssert(exported.progress.levels.covenant.checkpoint===game.checkpoint&&!JSON.stringify(exported).includes('creator sentinel'),'导出真实检查点与手记并隔离创作者文本');
  const incoming=structuredClone(exported);incoming.settings.difficulty='story';incoming.settings.musicVolume=.67;incoming.journal.ids=['p0','p1'];
  const bankBefore=localStorage.getItem(PLAYER_BANK_KEY);await pImport(incoming);pAssert(!$('player-import-confirm').hidden&&localStorage.getItem(PLAYER_BANK_KEY)===bankBefore,'导入先显示预览，尚未写入');
  if(view==='import'){$('player-import-confirm').scrollIntoView({block:'end'});document.body.dataset.prefView='import';return;}
  pClick('player-import-cancel');pAssert(localStorage.getItem(PLAYER_BANK_KEY)===bankBefore&&$('player-import-confirm').hidden,'取消导入不改存档');
  await pImport(incoming);pChange('setting-effects',80,'input');pClick('player-import-apply');pAssert($('settings-status').textContent.includes('已变化')&&localStorage.getItem(PLAYER_BANK_KEY)===bankBefore,'预览后数据变化拒绝旧预览');
  await pImport(incoming);const nativeWrite=journalStorage.storage.setItem.bind(journalStorage.storage);const storeObject=journalStorage.storage;journalStorage.storage={getItem:key=>storeObject.getItem(key),setItem:()=>{throw Error('quota');}};
  pClick('player-import-apply');pAssert(localStorage.getItem(PLAYER_BANK_KEY)===bankBefore&&preferences.value.difficulty==='standard'&&$('settings-status').textContent.includes('未替换'),'写入失败不部分覆盖存档或内存');journalStorage.storage=storeObject;
  pClick('player-import-apply');pAssert(mode==='menu'&&preferences.value.difficulty==='story'&&preferences.value.musicVolume===.67&&narrative.count===2,'确认导入同步内存并返回菜单');pAssert(localStorage.getItem('requiem.creator.text.v1')==='creator sentinel','导入不修改创作者文本');
  pAssert(new SettingsStore(new PlayerStorage(localStorage)).value.musicVolume===.67&&new Narrative(new PlayerStorage(localStorage)).count===2,'导入后重新读取容器仍完整');pAssert(__downloads.length>=3,'导入前发起旧档备份下载');
  const savedBank=localStorage.getItem(PLAYER_BANK_KEY);for(const bad of ['not JSON',JSON.stringify({...incoming,version:99}),JSON.stringify({...incoming,journal:{version:2,ids:['<img onerror=alert(1)>']}})]){await pImport(bad);pAssert($('player-import-confirm').hidden&&localStorage.getItem(PLAYER_BANK_KEY)===savedBank,'坏档/未来档/未知ID拒绝写入');}
  pClick('bindings-reset');pAssert(preferences.value.bindings.jump==='Space'&&preferences.value.bindings.action==='KeyE','恢复默认按键');
  for(const damaged of [PLAYER_BANK_KEY,PROGRESS_KEY]){
    if(damaged===PROGRESS_KEY)localStorage.removeItem(PLAYER_BANK_KEY);
    localStorage.setItem(damaged,'{broken');await pImport(incoming);pAssert(!$('player-import-confirm').hidden&&$('settings-status').textContent.includes('损坏'),'现档损坏仍能预览有效完整备份 / '+damaged);
    pClick('player-import-apply');const recovery=await (await fetch(__downloads.at(-1))).json();pAssert(recovery.format==='requiem-player-recovery'&&recovery.raw[damaged]==='{broken'&&!JSON.stringify(recovery).includes('creator sentinel'),'恢复前保留原始损坏证据且隔离创作者 / '+damaged);
    pAssert(new SettingsStore(new PlayerStorage(localStorage)).value.musicVolume===.67&&snapshotPlayer(journalStorage,LEVELS).journal.ids.length===2,'损坏现档成功恢复并可重新读取 / '+damaged);
  }
  pAssert(__prefErrors.length===0,'设置与备份流程无页面异常');
  const result={ok:true,assertions:prefChecks.length,checks:prefChecks,errors:__prefErrors};const output=document.createElement('pre');output.textContent='@@PREFS@@'+JSON.stringify(result)+'@@ENDPREFS@@';document.body.append(output);
}
prefMain().catch(error=>{const output=document.createElement('pre');output.textContent='@@PREFS@@'+JSON.stringify({ok:false,error:error.message,detail:$('settings-status').textContent,pending:!!playerImportPending,stack:error.stack,checks:prefChecks,errors:__prefErrors})+'@@ENDPREFS@@';document.body.append(output);});
`;
const prefEnd=prefHTML.lastIndexOf('</script>');prefHTML=prefHTML.slice(0,prefEnd)+prefProbe.replace('__PREF_RUN__',prefRunID)+prefHTML.slice(prefEnd);const prefPath=path.join(prefDir,'player-settings.html');writeFileSync(prefPath,prefHTML);
const prefView=process.argv.find(x=>x.startsWith('--shot='))?.slice(7);const prefArgs=['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--user-data-dir='+path.join(prefDir,prefView?'preferences-shot-profile':'preferences-profile'),'--virtual-time-budget=10000','--hide-scrollbars','--window-size=960,720'];
if(prefView){if(!['settings','import'].includes(prefView))throw Error('Unknown view');const shot=path.join(prefRoot,'docs/screenshots/player-'+prefView+'-small.png');runChrome([...prefArgs,'--screenshot='+shot,pathToFileURL(prefPath).href+'?view='+prefView]);console.log(shot);}
else {const dom=runChrome([...prefArgs,'--dump-dom',pathToFileURL(prefPath).href]);const match=dom.match(/@@PREFS@@({[\s\S]*?})@@ENDPREFS@@/);if(!match)throw Error('设置校验未结束');const result=JSON.parse(match[1].replaceAll('&quot;','"').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>'));writeFileSync(path.join(prefDir,'player-settings-report.json'),JSON.stringify(result,null,2));console.log(result);if(!result.ok)process.exit(1);}
