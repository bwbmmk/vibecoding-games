const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/runtime.js','utf8');
function fixture(){
 const elements={},events={},timers=[],writes=[];let active=null;
 function element(id){if(elements[id])return elements[id];const attrs={},classes=new Set();return elements[id]={id,hidden:false,children:[],tabIndex:0,disabled:false,value:'',textContent:'',parentElement:null,
  classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},
  get open(){return Object.hasOwn(attrs,'open')},set open(v){if(v)attrs.open='';else delete attrs.open},
  setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]},getAttribute:k=>attrs[k],
  appendChild(child){child.parentElement?.children.splice(child.parentElement.children.indexOf(child),1);this.children.push(child);child.parentElement=this;return child},
  remove(){if(this.parentElement)this.parentElement.children.splice(this.parentElement.children.indexOf(this),1);this.parentElement=null},
  contains(e){return e===this||this.children.some(c=>c.contains(e))},
  focus(){active=this},select(){},getClientRects:()=>[{}],querySelectorAll(){return this.children},click(){this.clicked=true},showModal(){this.open=true},close(){this.open=false}};}
 const body=element('body'),dialog=element('menu-dialog');body.appendChild(dialog);
 const document={getElementById:element,body,head:{childNodes:[{nodeType:8,data:' build:2026-10-27 sha256:123456789abc '}]},querySelector:()=>null,createElement:()=>element('created'+Object.keys(elements).length),get activeElement(){return active},fullscreenElement:null};
 const sandbox={document,window:{innerWidth:812,innerHeight:375,addEventListener:(n,fn)=>events[n]=fn,location:{reload(){sandbox.reloaded=true}}},navigator:{},localStorage:{getItem:()=>'{untouched}',setItem:(...a)=>writes.push(a)},setTimeout:fn=>timers.push(fn),console};vm.createContext(sandbox);vm.runInContext(source,sandbox);
 return {sandbox,elements,events,timers,writes,document,element,run:s=>vm.runInContext(s,sandbox)};
}
(async()=>{
 let n=0;
 const f=fixture();f.run("Runtime.bind(()=>{window.halted=true},()=>({state:'paused'}))");f.events.error({error:Error('boom')});assert(f.sandbox.window.halted);assert(f.run('Runtime.isFailed()'));assert.equal(f.elements['runtime-error'].hidden,false);assert.equal(f.writes.length,0);assert.equal(f.run('JSON.parse(Runtime.diagnostics()).errors[0].message'),'boom');n++;
 f.events.unhandledrejection({reason:Error('async failure')});assert.equal(f.run('JSON.parse(Runtime.diagnostics()).errors.at(-1).kind'),'unhandledrejection');n++;
 for(let i=0;i<30;i++)f.events.error({message:'e'+i});assert.equal(f.run('JSON.parse(Runtime.diagnostics()).errors.length'),20);n++;
 f.run("Runtime.fail(Error('sk-abcdef Bearer SECRET https://test.invalid/?token=secret'))");const diag=f.run('Runtime.diagnostics()');assert(!diag.includes('SECRET'));assert(!diag.includes('token=secret'));assert(!diag.includes('sk-abcdef'));assert(!diag.includes('{untouched}'));n++;
 assert.equal(await f.run('Runtime.copyDiagnostics()'),false);assert.equal(f.elements['diagnostics-output'].hidden,false);assert(f.elements['diagnostics-output'].value.includes('build:'));n++;
 f.sandbox.navigator.clipboard={writeText:async t=>{f.sandbox.copied=t}};assert.equal(await f.run('Runtime.copyDiagnostics()'),true);assert.equal(f.elements['diagnostics-output'].hidden,true);n++;
 f.sandbox.navigator.clipboard.writeText=async()=>{throw Error('denied')};assert.equal(await f.run('Runtime.copyDiagnostics()'),false);n++;
 assert.equal(f.run("Runtime.downloadText('a','save.json')"),false);n++;
 let revoked=null;f.sandbox.Blob=class{};f.sandbox.URL={createObjectURL:()=> 'blob:test',revokeObjectURL:u=>revoked=u};assert.equal(f.run("Runtime.downloadText('a','save.json')"),true);f.timers.at(-1)();assert.equal(revoked,'blob:test');n++;
 const body=f.document.body,append=body.appendChild;body.appendChild=()=>{throw Error('blocked')};revoked=null;assert.equal(f.run("Runtime.downloadText('a','save.json')"),false);f.timers.at(-1)();assert.equal(revoked,'blob:test');body.appendChild=append;n++;
 f.sandbox.testFile={size:2,text:async()=> '{}'};assert.equal(await f.run('Runtime.readFile(testFile)'),'{}');n++;
 f.sandbox.testFile={size:3};f.sandbox.FileReader=class{readAsText(){this.result='old';this.onload()}};assert.equal(await f.run('Runtime.readFile(testFile)'),'old');n++;
 f.sandbox.testFile.text=async()=>{throw Error('failed')};assert.equal(await f.run('Runtime.readFile(testFile)'),'old');n++;
 f.sandbox.FileReader=class{readAsText(){this.onerror()}};await assert.rejects(f.run('Runtime.readFile(testFile)'));n++;
 f.sandbox.testFile={size:3*1024*1024,text:()=>{throw Error('must not read')}};await assert.rejects(f.run('Runtime.readFile(testFile)'));n++;
 f.sandbox.testFile={size:1};f.sandbox.FileReader=undefined;await assert.rejects(f.run('Runtime.readFile(testFile)'));n++;
 const h=fixture();
 const d=h.elements['menu-dialog'];assert.equal(h.run("Runtime.showDialog(document.getElementById('menu-dialog'))"),true);h.run("Runtime.closeDialog(document.getElementById('menu-dialog'))");assert.equal(d.open,false);n++;
 const prior=h.element('prior');prior.focus();const first=h.element('first'),last=h.element('last');d.appendChild(first);d.appendChild(last);d.showModal=()=>{throw Error('unsupported')};assert.equal(h.run("Runtime.showDialog(document.getElementById('menu-dialog'))"),false);assert(d.open);assert(d.classList.contains('dialog-fallback'));assert.equal(h.document.activeElement,first);n++;
 last.focus();let prevented=false;h.events.keydown({key:'Tab',preventDefault:()=>prevented=true});assert(prevented);assert.equal(h.document.activeElement,first);n++;
 let escaped=false;h.sandbox.closeMenu=()=>{escaped=true;h.run("Runtime.closeDialog(document.getElementById('menu-dialog'))")};h.events.keydown({key:'Escape',preventDefault(){},stopImmediatePropagation(){}});assert(escaped);assert.equal(d.open,false);assert.equal(h.document.activeElement,prior);n++;
 const stage=h.element('stage');h.document.body.appendChild(stage);h.document.fullscreenElement=stage;d.showModal=undefined;h.run("Runtime.showDialog(document.getElementById('menu-dialog'))");assert.equal(d.parentElement,stage);h.run("Runtime.closeDialog(document.getElementById('menu-dialog'))");assert.equal(d.parentElement,h.document.body);n++;
 const native=fixture();native.run("Runtime.showDialog(document.getElementById('menu-dialog'))");native.events.error({message:'menu error'});assert.equal(native.elements['menu-dialog'].open,false);assert.equal(native.elements['runtime-error'].hidden,false);assert.equal(native.writes.length,0);n++;
 const accessible=fixture(),behind=accessible.element('behind');accessible.document.body.appendChild(behind);behind.inert=false;accessible.elements['menu-dialog'].showModal=undefined;accessible.run("Runtime.showDialog(document.getElementById('menu-dialog'))");assert.equal(behind.inert,true);accessible.run("Runtime.closeDialog(document.getElementById('menu-dialog'))");assert.equal(behind.inert,false);n++;
 const noRead=fixture();noRead.sandbox.localStorage.getItem=()=>{throw Error('blocked')};noRead.elements['runtime-export'].onclick();assert.match(noRead.elements['runtime-status'].textContent,/禁止读取/);assert.equal(noRead.writes.length,0);n++;
 const {makeGame}=require('./harness-run-v4.cjs');
 const g=makeGame();g.run("exNewRun('28101','standard','assault','rifle');fixtureEnterStage();keys.add('KeyJ')");const original=JSON.stringify([...g.store]);g.run("draw=()=>{throw Error('render failed')};loop(100)");assert(g.run('Runtime.isFailed()'));assert.equal(g.run('state'),'paused');assert.equal(g.run('keys.size'),0);assert.equal(JSON.stringify([...g.store]),original);n++;
 const global=makeGame(),beforeGlobal=JSON.stringify([...global.store]);global.events.error({error:Error('global failure')});assert.equal(JSON.stringify([...global.store]),beforeGlobal);assert.equal(global.run('Runtime.isFailed()'),true);n++;
 const boot=makeGame(),beforeBoot=JSON.stringify([...boot.store]);let frames=0;boot.sandbox.requestAnimationFrame=()=>frames++;boot.run("loadSettings=()=>{};loadSave=()=>{throw Error('startup failure')}");boot.run(fs.readFileSync('src/boot.js','utf8'));assert(boot.run('Runtime.isFailed()'));assert.equal(boot.run('JSON.parse(Runtime.diagnostics()).errors.at(-1).kind'),'boot');assert.equal(frames,0);assert.equal(JSON.stringify([...boot.store]),beforeBoot);n++;
 const unreadable=fixture();unreadable.sandbox.reason={get message(){throw Error('bad getter')}};unreadable.events.unhandledrejection({reason:unreadable.sandbox.reason});assert(unreadable.run('Runtime.isFailed()'));n++;
 // Execute the actual production settings binding block in the game VM.
 const imports=makeGame(),doc=imports.sandbox.document;
 doc.createElement=()=>({append(){},appendChild(){},setAttribute(){}});doc.getElementById('page-settings').append=()=>{};doc.getElementById('lobby').before=()=>{};
 const gameSource=fs.readFileSync('src/game.js','utf8').replace(/\r\n/g,'\n'),start=gameSource.indexOf("if(typeof document.createElement==='function'){\n const pane=document.createElement('section');pane.id='save-recovery-tools';");assert(start>=0);const end=gameSource.indexOf('\n/* Fit the world',start);imports.run(gameSource.slice(start,end));delete doc.createElement;
 const beforeImport=JSON.stringify([...imports.store]),handler=imports.elements['save-import-file'].onchange;
 const deferred=()=>{let resolve;const text=new Promise(r=>resolve=r);return {file:{size:50,text:()=>text},resolve};};
 const a=deferred(),b=deferred(),pa=handler({target:{files:[a.file]}}),pb=handler({target:{files:[b.file]}});b.resolve('{"version":4,"coins":321}');await pb;a.resolve('{"version":4,"coins":40}');await pa;assert.equal(imports.run('saveImportCandidate.coins'),321);assert.equal(JSON.stringify([...imports.store]),beforeImport);n++;
 const c=deferred(),pc=handler({target:{files:[c.file]}});imports.elements['save-import-text'].value='{"version":4,"coins":77}';imports.elements['save-import-text'].oninput();imports.elements['save-import-preview-text'].onclick();c.resolve('{"version":4,"coins":99}');await pc;assert.equal(imports.run('saveImportCandidate.coins'),77);n++;
 const dfile=deferred(),pd=handler({target:{files:[dfile.file]}});await handler({target:{files:[]}});dfile.resolve('{"version":4,"coins":45}');await pd;assert.equal(imports.run('saveImportCandidate'),null);n++;
 await handler({target:{files:[{size:3*1024*1024,text:()=>{throw Error('should not read')}}]}});assert.equal(imports.run('saveImportCandidate'),null);assert.match(imports.elements['save-import-preview'].textContent,/2MB/);assert.equal(JSON.stringify([...imports.store]),beforeImport);n++;
 for(const origin of ['route','abandon']){
  const modal=fixture(),panel=modal.element('runtime-error');panel.hidden=true;
  const buttons=['runtime-reload','runtime-copy','runtime-export'].map(id=>modal.element(id));buttons.forEach(b=>panel.appendChild(b));
  modal.run("let EX_MODAL_BLOCK={origin:'"+origin+"'};let released=0;function exModalRelease(){EX_MODAL_BLOCK=null;released++}function exModalKeydown(){throw Error('obsolete modal intercepted fatal keyboard')}");
  const capture=modal.events.keydown,start=gameSource.indexOf("window.addEventListener('keydown',e=>{"),end=gameSource.indexOf("window.addEventListener('keyup'",start);assert(start>=0&&end>start);modal.run(gameSource.slice(start,end));const bubble=modal.events.keydown;
  modal.run("Runtime.fail(Error('fatal during modal'))");assert.equal(modal.run('EX_MODAL_BLOCK'),null);assert.equal(modal.run('released'),1);
  for(let i=0;i<buttons.length;i++){buttons[i].focus();let prevented=false;const event={key:'Tab',preventDefault(){prevented=true}};capture(event);bubble(event);assert.equal(prevented,i===buttons.length-1);if(i===buttons.length-1)assert.equal(modal.document.activeElement,buttons[0]);}
  buttons[0].focus();let prevented=false;const reverse={key:'Tab',shiftKey:true,preventDefault(){prevented=true}};capture(reverse);bubble(reverse);assert(prevented);assert.equal(modal.document.activeElement,buttons.at(-1));n++;
 }
 console.log(n+' runtime error/diagnostic/dialog/file fallback groups passed');
})().catch(e=>{console.error(e);process.exitCode=1});
