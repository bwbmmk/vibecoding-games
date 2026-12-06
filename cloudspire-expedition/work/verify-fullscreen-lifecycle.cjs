const assert=require('node:assert/strict'),{makeGame}=require('./harness-run-v4.cjs');
function fixture(){
 const g=makeGame();g.run("exNewRun('27112','standard','assault','rifle');fixtureEnterStage()");
 const stage=g.elements.stage,app=g.elements.app,timers=[],requests=[];
 for(const e of [stage,app]){e.appendChild=node=>{node.parentElement=e};const set=new Set();e.classList={add:k=>set.add(k),remove:k=>set.delete(k),contains:k=>set.has(k)};e.requestFullscreen=()=>new Promise((resolve,reject)=>requests.push({resolve,reject,target:e}));}
 const doc=g.sandbox.document,query=doc.querySelector;doc.querySelector=s=>s==='.viewport-fullscreen'?[stage,app].find(e=>e.classList.contains('viewport-fullscreen'))||null:query(s);
 doc.exitFullscreen=async()=>{doc.fullscreenElement=null};g.sandbox.setTimeout=fn=>(timers.push(fn),timers.length);
 return {g,doc,stage,app,timers,requests};
}
(async()=>{
 let n=0;
 for(const ending of ['timeout','reject','success']){
  const f=fixture(),p=f.g.run('toggleFullscreen()');assert.equal(f.stage.classList.contains('viewport-fullscreen'),true);
  f.g.run('toLobby()');
  if(ending==='timeout')f.timers.at(-1)();else if(ending==='reject')f.requests[0].reject(Error('denied'));else{f.doc.fullscreenElement=f.stage;f.requests[0].resolve();}
  await p;assert.equal(f.stage.classList.contains('viewport-fullscreen'),false,ending);assert.equal(f.doc.fullscreenElement,null,ending);assert.equal(f.g.run('state'),'title');n++;
 }
 for(const ending of ['timeout','reject','success']){
  const f=fixture(),p=f.g.run('toggleFullscreen()');await f.g.run('toggleFullscreen()');
  if(ending==='timeout')f.timers.at(-1)();else if(ending==='reject')f.requests[0].reject(Error('denied'));else{f.doc.fullscreenElement=f.stage;f.requests[0].resolve();}
  await p;assert.equal(f.stage.classList.contains('viewport-fullscreen'),false,ending);assert.equal(f.doc.fullscreenElement,null,ending);n++;
 }
 for(const ending of ['timeout','reject','success']){
  const f=fixture(),p=f.g.run('toggleFullscreen()');f.g.run("exNewRun('27113','standard','assault','rifle');fixtureEnterStage()");
  if(ending==='timeout')f.timers.at(-1)();else if(ending==='reject')f.requests[0].reject(Error('denied'));else{f.doc.fullscreenElement=f.stage;f.requests[0].resolve();}
  await p;assert.equal(f.stage.classList.contains('viewport-fullscreen'),false,ending);assert.equal(f.doc.fullscreenElement,null,ending);assert.equal(f.g.run('EX_RUN.seed'),27113);n++;
 }
 const f=fixture(),p=f.g.run('toggleFullscreen()');f.requests[0].reject(Error('denied'));await p;assert.equal(f.stage.classList.contains('viewport-fullscreen'),true);assert.equal(f.g.elements['exit-full'].textContent,'退出全屏');await f.g.run('toggleFullscreen()');assert.equal(f.stage.classList.contains('viewport-fullscreen'),false);n++;
 const lobby=fixture();lobby.g.run("toLobby()");const pending=lobby.g.run('toggleFullscreen()');assert.equal(lobby.app.classList.contains('viewport-fullscreen'),true);lobby.g.run("exNewRun('27114','standard','assault','rifle');fixtureEnterStage()");assert.equal(lobby.app.classList.contains('viewport-fullscreen'),false);assert.equal(lobby.stage.classList.contains('viewport-fullscreen'),true);lobby.doc.fullscreenElement=lobby.app;lobby.requests[0].resolve();await pending;assert.equal(lobby.doc.fullscreenElement,null);assert.equal(lobby.stage.classList.contains('viewport-fullscreen'),true);n++;
 const nested=fixture();let exits=0;nested.doc.fullscreenElement=nested.stage;nested.doc.exitFullscreen=async()=>{nested.doc.fullscreenElement=++exits===1?nested.app:null};await nested.g.run('toggleFullscreen()');assert.equal(exits,2);assert.equal(nested.doc.fullscreenElement,null);n++;
 const host=fixture(),overlay={parentElement:null};host.g.sandbox.layoutOverlay=overlay;const body={appendChild(e){e.parentElement=this}};host.doc.body=body;host.stage.appendChild=e=>{e.parentElement=host.stage};host.doc.fullscreenElement=host.stage;host.g.run('exPlaceOverlay(layoutOverlay)');assert.equal(overlay.parentElement,host.stage);host.doc.fullscreenElement=null;host.stage.classList.add('viewport-fullscreen');host.g.run('exPlaceOverlay(layoutOverlay)');assert.equal(overlay.parentElement,host.stage);host.stage.classList.remove('viewport-fullscreen');host.g.run('exPlaceOverlay(layoutOverlay)');assert.equal(overlay.parentElement,body);n++;
 const route=fixture();route.g.run('toLobby()');const pendingRoute=route.g.run('toggleFullscreen()');route.g.run("exNewRun('28113','standard','assault','rifle');exEnterStage()");assert.equal(route.g.run('state'),'route');assert.equal(route.app.classList.contains('viewport-fullscreen'),true);assert.equal(route.stage.classList.contains('viewport-fullscreen'),false);assert.equal(route.g.elements['ex-overlay'].parentElement,route.app);route.requests[0].reject(Error('late denial'));await pendingRoute;route.g.run('exChooseRoute(EX_OFFERS[0].id)');assert.equal(route.g.run('state'),'playing');assert.equal(route.app.classList.contains('viewport-fullscreen'),false);assert.equal(route.stage.classList.contains('viewport-fullscreen'),true);n++;
 console.log(n+' fullscreen pending/reject/timeout/late-success/lifecycle groups passed');
})().catch(e=>{console.error(e);process.exitCode=1});
