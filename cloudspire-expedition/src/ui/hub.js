/* Current lobby routes and explicit run-abandon confirmation. */
let EX_HUB_RETURN=null,EX_ABANDON=null;
let EX_MODAL_BLOCK=null,EX_MODAL_FOCUS=null;
function exModalRelease(restoreFocus=false){
 if(EX_MODAL_BLOCK){for(const [node,inert]of EX_MODAL_BLOCK.nodes)node.inert=inert;EX_MODAL_BLOCK=null;}
 if(restoreFocus){if(EX_MODAL_FOCUS?.isConnected)EX_MODAL_FOCUS.focus?.();EX_MODAL_FOCUS=null;}
}
function exModalFocusable(ov){return Array.from(ov.querySelectorAll('button,input,select,textarea,summary,a[href],[tabindex]')).filter(e=>!e.disabled&&!e.hidden&&e.tabIndex>=0&&(!e.getClientRects||e.getClientRects().length));}
function exModalMount(ov,focus=true){
 if(typeof document.createElement!=='function')return;
 if(!EX_MODAL_FOCUS)EX_MODAL_FOCUS=document.activeElement;
 exModalRelease();const nodes=[];
 for(let node=ov;node.parentElement;node=node.parentElement)for(const sibling of Array.from(node.parentElement.children||[]))if(sibling!==node&&sibling.id!=='runtime-error'){nodes.push([sibling,sibling.inert]);sibling.inert=true;}
 EX_MODAL_BLOCK={overlay:ov,nodes};ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('tabindex','-1');
 const title=ov.querySelector('h2');if(title){title.id='ex-panel-heading';ov.setAttribute('aria-labelledby',title.id);}
 if(focus)(exModalFocusable(ov)[0]||ov).focus?.();
}
function exModalFocus(e){const ov=EX_MODAL_BLOCK?.overlay;if(ov&&!ov.hidden&&!ov.contains(e.target))(exModalFocusable(ov)[0]||ov).focus?.();}
function exModalKeydown(e){
 const ov=EX_MODAL_BLOCK?.overlay;if(!ov||ov.hidden)return;
 if(e.key==='Escape'||e.code==='Escape'){e.preventDefault();if(EX_ABANDON)exCancelAbandon();else if(ov.querySelector('[data-ex-close]'))exHide();return;}
 if(e.key!=='Tab')return;
 const nodes=exModalFocusable(ov),first=nodes[0]||ov,last=nodes.at(-1)||ov;
 if(!nodes.length||!ov.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first).focus?.();}
}
function exOpenHubPage(name){
 if(state!=='title'||EX_ABANDON)return false;
 EX_HUB_RETURN=null;if(menuOpen)closeMenu();exHide();
 if(name==='expedition')exOpenSetup();else if(name==='collection')exOpenCollection();else if(name==='archives')exOpenArchives();else return false;return true;
}
function exOpenArchives(){
 if(state!=='title')return false;
 const rows=(save.runHistory||[]).map(r=>`<article class="ex-history"><strong>${r.win?'完成远征':'远征结束'} · ${r.stage}/9</strong><span>${EX_DIFFS[r.difficulty].name} · 种子 ${r.seed} · ${formatTime(r.elapsed)}</span><span>核心 +${r.cores} · 金币 +${r.coins}</span><small>${r.boons.length?r.boons.map(id=>EX_BOONS.find(b=>b.id===id)?.name||'').join(' · '):'无词条'}</small></article>`).join('');
 exShow(`<div class="ex-kicker">ARCHIVES</div><h2>档案</h2><div class="ex-stats"><span>完成远征<b>${save.stats.rogueWins||0}</b></span><span>累计击杀<b>${save.stats.kills||0}</b></span><span>最佳远征<b>${save.stats.bestRunTime?formatTime(save.stats.bestRunTime):'--'}</b></span></div><div class="ex-actions"><button data-ex-archive="codex">敌人与Boss图鉴</button><button data-ex-archive="achievements">成就</button><button data-ex-archive="updates">更新记录</button></div><h3>最近远征</h3><p>最多保留最近20次记录；每次出发重新构筑。</p><div class="ex-history-list">${rows||'<p>尚无已结算的远征。</p>'}</div><div class="ex-actions"><button data-ex-close="1">返回大厅</button></div>`);return true;
}
function exAbandonRun(){
 if(!EX_RUN||EX_RUN.mode==='campaign'||EX_RUN.status!=='active'||state==='saveerror')return false;
 if(state==='playing')pause();
 EX_ABANDON={id:EX_RUN.id,revision:EX_RUN.revision||0,origin:state,confirmed:false};
 const token=exFlowToken();
 exShow(`<div class="ex-kicker">放弃确认</div><h2>结束本次远征？</h2><p>本局词条、武器、改装与道具将清空。已获得的核心与永久解锁保留；当前废料按20%折算金币。取消后回到原来的暂停或待选页面。</p><div class="ex-actions"><button data-ex-cancelabandon="1">取消，保留本局</button><button class="ex-danger" data-ex-confirmabandon="${token}">确认放弃并结算</button></div>`);return true;
}
function exConfirmAbandon(token){
 const pending=EX_ABANDON;if(!pending||pending.confirmed||!EX_RUN||EX_RUN.status!=='active'||EX_RUN.id!==pending.id||(EX_RUN.revision||0)!==pending.revision||token!==exFlowToken())return false;
 pending.confirmed=true;exFinishRun(false);
 if(EX_RUN.status==='active')return false;
 EX_ABANDON=null;return true;
}
function exCancelAbandon(){
 const pending=EX_ABANDON;if(!pending||pending.confirmed)return false;EX_ABANDON=null;
 if(!EX_RUN||EX_RUN.id!==pending.id||(EX_RUN.revision||0)!==pending.revision)return false;
 if(['route','reward','weapon','shop'].includes(pending.origin))exRenderPending();else exHide();return true;
}
