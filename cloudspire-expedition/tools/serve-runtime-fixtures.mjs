// Explicit fault-injection UI for local compatibility QA; excluded from the build.
import http from 'node:http';
import fs from 'node:fs';
const controls=`<aside id="qa-runtime" style="position:fixed;bottom:0;right:0;z-index:300000;background:#fff;color:#111;padding:8px;font:14px system-ui"><b>QA 兼容故障夹具</b><button id="qa-fallback">禁用弹窗/下载/复制API</button><button id="qa-frame">下帧绘制异常</button><button id="qa-rejection">未处理Promise异常</button></aside><script>
document.getElementById('qa-fallback').onclick=()=>{document.getElementById('menu-dialog').showModal=undefined;window.Blob=undefined;try{Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined})}catch{}document.getElementById('qa-fallback').textContent='API已禁用';};
document.getElementById('qa-frame').onclick=()=>{draw=()=>{throw Error('QA render failure')};};
document.getElementById('qa-rejection').onclick=()=>{Promise.reject(Error('QA async failure'));};
const menuFault=document.createElement('button');menuFault.id='qa-menu-error';menuFault.textContent='QA 菜单内全局异常';menuFault.onclick=()=>{throw Error('QA native menu failure')};document.getElementById('diagnostics-tools').appendChild(menuFault);
</script>`;
http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store');let page=fs.readFileSync(new URL('../outputs/横版射击Demo.html',import.meta.url),'utf8');if(req.url==='/boot-fault')page=page.replace('loadSettings();\nloadSave();',"throw Error('QA boot failure');\nloadSettings();\nloadSave();").replace('loadSettings();\r\nloadSave();',"throw Error('QA boot failure');\nloadSettings();\nloadSave();");res.end(page.replace('</body>',controls+'</body>'));}).listen(8813,'127.0.0.1',()=>console.log('Runtime QA http://127.0.0.1:8813/'));
