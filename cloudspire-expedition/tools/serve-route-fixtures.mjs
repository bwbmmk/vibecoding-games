// Local route transaction controls; never part of the shipping HTML.
import fs from 'node:fs';
import http from 'node:http';
const controls=`<aside id="qa-route-controls" style="position:fixed;right:0;top:0;z-index:100000;background:#fff;color:#111;padding:8px;font:14px system-ui"><b>QA 路线事务夹具</b><button id="qa-route-write">模拟主档写入失败</button><button id="qa-route-complete">完成当前关卡（合成）</button></aside><script>
const qaRouteSet=localStorage.setItem.bind(localStorage);let qaRouteFail=false;localStorage.setItem=(key,value)=>{if(qaRouteFail&&key==='untitled_pixel_shooter_save_v3')throw Error('QA main save refused');return qaRouteSet(key,value)};
document.getElementById('qa-route-write').onclick=()=>{qaRouteFail=!qaRouteFail;document.getElementById('qa-route-write').textContent=qaRouteFail?'恢复主档写入':'模拟主档写入失败'};
document.getElementById('qa-route-complete').onclick=()=>{if(state==='playing')exCompleteStage()};
const qaFatal=document.createElement('button');qaFatal.id='qa-route-fatal';qaFatal.textContent='模拟运行异常';qaFatal.onclick=()=>Runtime.fail(Error('QA modal failure'));document.getElementById('qa-route-controls').appendChild(qaFatal);
setInterval(()=>{const qa=document.getElementById('qa-route-controls'),overlay=document.getElementById('ex-overlay'),host=overlay&&!overlay.hidden?overlay:document.body;if(qa.parentElement!==host)host.appendChild(qa);qa.inert=false;},100);
</script>`;
http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(fs.readFileSync(new URL('../outputs/横版射击Demo.html',import.meta.url),'utf8').replace('</body>',(req.url==='/preview'?'':controls)+'</body>'));}).listen(8814,'127.0.0.1',()=>console.log('Route QA http://127.0.0.1:8814/'));
