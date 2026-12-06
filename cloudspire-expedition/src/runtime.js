/* Runtime services load before game initialization. No save writes or network calls. */
const Runtime = (() => {
 const errors=[],dialogStates=new WeakMap();let failed=false,halt=null,context=null;
 const el=id=>document.getElementById(id);
 const safe=value=>{try{return String(value??'').replace(/(?:https?:\/\/|file:\/\/)[^\s)]+/gi,'[source]').replace(/[A-Z]:[\\/][^\n)]+/gi,'[local path]').replace(/\b(?:sk-[\w-]+|Bearer\s+\S+)/gi,'[redacted]').slice(0,400);}catch{return '[unreadable]';}};
 const host=()=>document.fullscreenElement||document.querySelector('.viewport-fullscreen')||document.body;
 function buildInfo(){try{return Array.from(document.head?.childNodes||[]).filter(n=>n.nodeType===8).map(n=>n.data).find(t=>/^ build:/.test(t))?.trim()||'build metadata unavailable';}catch{return 'build metadata unavailable';}}
 function diagnostics(){let status={};try{status=context?.()||{};}catch{status={state:'unavailable'};}return JSON.stringify({schema:1,build:buildInfo(),failed,viewport:{width:window.innerWidth||0,height:window.innerHeight||0,dpr:window.devicePixelRatio||1},capabilities:{dialog:typeof el('menu-dialog')?.showModal==='function',blob:typeof Blob==='function'&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function',fileReader:typeof FileReader==='function'},status,errors:errors.map(e=>({...e}))},null,2);}
 async function copyText(text){try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(text);return true;}catch{return false;}}
 async function copyDiagnostics(){const text=diagnostics(),ok=await copyText(text);for(const id of ['diagnostics-output','runtime-diagnostics']){const box=el(id);if(box){box.value=text;box.hidden=ok;}}for(const id of ['diagnostics-status','runtime-status']){const note=el(id);if(note)note.textContent=ok?'诊断信息已复制。':'无法自动复制；请选中下方诊断文本手动复制。';}return ok;}
 function fail(error,kind='error'){
  let message,name;try{message=error?.message??error;name=error?.name||'Error';}catch{message='Unreadable error';name='Error';}errors.push({kind:safe(kind),message:safe(message),name:safe(name)});if(errors.length>20)errors.shift();
  failed=true;try{halt?.();}catch{}
  try{if(typeof exModalRelease==='function')exModalRelease();}catch{}
  try{const dialog=el('menu-dialog');if(dialog?.open)closeDialog(dialog);const panel=el('runtime-error');if(panel){const target=host();if(target&&panel.parentElement!==target)target.appendChild(panel);panel.hidden=false;const old=el('runtime-diagnostics');if(old){old.value='';old.hidden=true;}el('runtime-status').textContent='运行已暂停。存档未被此错误处理覆盖；重新载入将返回最近成功保存的边界。';el('runtime-reload')?.focus?.();}}catch{}
 }
 function downloadText(text,filename){
  let url=null;try{if(typeof Blob!=='function'||typeof URL==='undefined'||typeof URL.createObjectURL!=='function')return false;url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=filename;a.hidden=true;document.body.appendChild(a);try{a.click();}finally{a.remove();}return true;}catch{return false;}finally{if(url)setTimeout(()=>{try{URL.revokeObjectURL(url);}catch{}},1000);}
 }
 function manualText(text,note){const box=el('save-export-text');if(box){box.value=text;box.hidden=false;box.focus?.();box.select?.();}const status=el('save-export-status');if(status)status.textContent=note;}
 async function readFile(file){
  if(!file||!Number.isFinite(file.size)||file.size>2*1024*1024)throw Error('文件过大或无效（上限2MB）。');
  let text;
  if(typeof file.text==='function'){try{text=await file.text();}catch{ /* Try older FileReader implementations. */ }}
  if(typeof text!=='string')text=await new Promise((resolve,reject)=>{if(typeof FileReader!=='function'){reject(Error('浏览器不支持文件读取，请粘贴存档文本。'));return;}const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reader.onabort=()=>reject(Error('文件读取失败，当前存档未修改。'));try{reader.readAsText(file,'UTF-8');}catch(e){reject(e);}});
  if(typeof text!=='string'||text.length>2*1024*1024)throw Error('文件内容过大或无效。');return text;
 }
 function focusable(dialog){return Array.from(dialog.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')).filter(e=>!e.disabled&&!e.hidden&&e.tabIndex>=0&&(!e.getClientRects||e.getClientRects().length>0));}
 function closeDialog(dialog){
  const s=dialogStates.get(dialog);if(s){dialogStates.delete(dialog);dialog.classList.remove('dialog-fallback');dialog.removeAttribute('open');dialog.removeAttribute('aria-modal');s.backdrop.remove();for(const [node,inert]of s.inertNodes)node.inert=inert;if(s.parent) s.parent.appendChild(dialog);s.focus?.focus?.();return;}
  try{if(dialog.open&&typeof dialog.close==='function')dialog.close();else dialog.removeAttribute?.('open');}catch{dialog.removeAttribute?.('open');}
 }
 function showDialog(dialog){
  if(failed)return false;
  if(dialog.open)return true;
  try{if(typeof dialog.showModal!=='function')throw Error('Dialog unavailable');dialog.showModal();return true;}catch{}
  const target=host(),backdrop=document.createElement('div'),previous=document.activeElement,parent=dialog.parentElement;
  backdrop.className='dialog-fallback-backdrop';target.appendChild(backdrop);target.appendChild(dialog);const inertNodes=[];for(let node=dialog;node.parentElement;node=node.parentElement)for(const sibling of Array.from(node.parentElement.children||[]))if(sibling!==node&&sibling!==backdrop){inertNodes.push([sibling,sibling.inert]);sibling.inert=true;}dialogStates.set(dialog,{backdrop,focus:previous,parent,inertNodes});dialog.setAttribute('open','');dialog.setAttribute('aria-modal','true');dialog.setAttribute('role','dialog');dialog.classList.add('dialog-fallback');dialog.setAttribute('tabindex','-1');(focusable(dialog)[0]||dialog).focus?.();return false;
 }
 function installUI(){
  const copy=el('copy-diagnostics');if(copy)copy.onclick=copyDiagnostics;
  const retry=el('runtime-reload');if(retry)retry.onclick=()=>window.location.reload();
  const diag=el('runtime-copy');if(diag)diag.onclick=copyDiagnostics;
  const raw=el('runtime-export');if(raw)raw.onclick=()=>{try{const text=localStorage.getItem('untitled_pixel_shooter_save_v3');if(text===null){el('runtime-status').textContent='本浏览器没有可导出的主存档。';return;}if(!downloadText(text,'pixel-shooter-original-save.json')){const box=el('runtime-raw');box.value=text;box.hidden=false;el('runtime-status').textContent='下载不可用，请手动复制下方存档文本；诊断信息不包含存档内容。';}}catch{el('runtime-status').textContent='浏览器禁止读取存档；未修改本地数据。';}};
 }
 if(typeof window.addEventListener==='function'){
  window.addEventListener('error',e=>{if(e.error||e.message)fail(e.error||e.message,'error');});
  window.addEventListener('unhandledrejection',e=>fail(e.reason,'unhandledrejection'));
  window.addEventListener('keydown',e=>{const panel=el('runtime-error'),d=failed?(!panel?.hidden?panel:null):el('menu-dialog');if(!d||(!failed&&!dialogStates.has(d)))return;if(e.key==='Escape'&&!failed){e.preventDefault();e.stopImmediatePropagation?.();try{closeMenu();}catch{closeDialog(d);}return;}if(e.key!=='Tab')return;const nodes=focusable(d),first=nodes[0]||d,last=nodes.at(-1)||d;if(!nodes.length||!d.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first).focus?.();}},true);
  window.addEventListener('focusin',e=>{const panel=el('runtime-error'),d=failed?(!panel?.hidden?panel:null):el('menu-dialog');if(d&&(failed||dialogStates.has(d))&&!d.contains(e.target))(focusable(d)[0]||d).focus?.();if(!failed&&typeof exModalFocus==='function')exModalFocus(e);},true);
 }
 return {fail,diagnostics,copyDiagnostics,downloadText,manualText,readFile,showDialog,closeDialog,installUI,isFailed:()=>failed,bind:(onHalt,onContext)=>{halt=onHalt;context=onContext;}};
})();
Runtime.installUI();
