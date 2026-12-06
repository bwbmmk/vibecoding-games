import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=path.dirname(import.meta.filename);
const target=await fetch('http://127.0.0.1:9235/json/new?about:blank',{method:'PUT'}).then(r=>r.json());
const ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((ok,fail)=>{ ws.addEventListener('open',ok,{once:true}); ws.addEventListener('error',fail,{once:true}); });
const pending=new Map(), errors=[];
let seq=0;
ws.addEventListener('message',({data})=>{const msg=JSON.parse(data);if(msg.id){const cb=pending.get(msg.id);pending.delete(msg.id);if(msg.error)cb.reject(Error(msg.error.message));else cb.resolve(msg.result);}
 if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);
});
export function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
export async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
export async function click(selector){const point=await evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing button');el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);for(const [type,buttons] of [['mousePressed',1],['mouseReleased',0]])await call('Input.dispatchMouseEvent',{type,...point,button:'left',buttons,clickCount:1});}
export async function screenshot(name){const {data}=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});await fs.writeFile(path.join(dir,name+'.png'),Buffer.from(data,'base64'));}
export async function open(url,w=1366,h=768){await call('Runtime.enable');await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url});for(let i=0;i<50;i++){if(await evaluate("document.readyState==='complete'&&!!document.getElementById('launch-game')").catch(()=>false))return;await wait(75);}throw Error('Page did not load');}
export async function key(code,down){const key={Space:' ',ShiftLeft:'Shift',Escape:'Escape'}[code]||code.slice(-1).toLowerCase(),vk={Space:32,ShiftLeft:16,Escape:27}[code]||code.slice(-1).charCodeAt(0);return call('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key,windowsVirtualKeyCode:vk});}
export function close(){ws.close();console.log(JSON.stringify({errors}));}
if(process.argv.includes('--baseline')){
try{
 await open(pathToFileURL(path.join(dir,'baseline.html')).href);
 await screenshot('baseline-lobby');
 await click('#launch-game');await wait(100);await screenshot('baseline-brief');
 await click('[data-ex-mission]');await wait(900);await screenshot('baseline-combat');
 console.log(await evaluate("({state,level:level.name,hp:player.hp,platforms:level.floors,enemy:enemies.slice(0,4).map(e=>[e.x,e.y]),exit:level.exitX})"));
}finally{close();}
}
