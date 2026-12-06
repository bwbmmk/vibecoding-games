// Isolated manual/browser fixtures; never included in the shipped HTML.
import http from 'node:http';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{makeGame}=require('../work/harness-run-v4.cjs');
const artifact=new URL('../outputs/横版射击Demo.html',import.meta.url);
const scenarios={pure:JSON.stringify({version:4,coins:321,cores:12}),old:JSON.stringify({version:3,coins:40,weaponMods:{rifle:{power:1}}}),bad:'{broken-test-fixture'};
for(const [id,stage]of [['reward',0],['shop',2],['final',8]]){
 const g=makeGame();g.run(`exNewRun('27102','standard','assault','rifle');EX_RUN.stageIndex=${stage};fixtureEnterStage();exCompleteStage()`);
 if(id==='shop')g.run('exSkipReward();exSkipWeapon();EX_RUN.scrap=500;exSaveRun()');
 scenarios[id]=JSON.stringify(g.run('save'));
}
const fixture=`<!doctype html><meta charset="utf-8"><title>Save v4 isolated fixtures</title><h1>存档验证专用端口 8811</h1><p>仅用于合成测试档，每个按钮会备份该端口已有的测试主档，再写入夹具。流程夹具通过VM生成，并非自然通关。</p><button id="pure">载入纯 v4：321 金币</button><button id="old">载入 v3：40 金币与一级武器改装</button><button id="bad">载入损坏测试档</button><button id="reward">普通关待选奖励夹具</button><button id="shop">Boss后商店夹具：500废料</button><button id="final">末Boss奖励与结算写失败夹具</button><a href="/game">打开游戏</a><pre id="result"></pre><script>
const key='untitled_pixel_shooter_save_v3';
const fixtures=${JSON.stringify(scenarios)};
for(const id of Object.keys(fixtures))document.getElementById(id).onclick=()=>{const previous=localStorage.getItem(key);if(previous!==null)localStorage.setItem(key+'_fixture_before_'+Date.now(),previous);localStorage.setItem(key,fixtures[id]);location.href=id==='final'?'/game-fault':'/game'};
document.getElementById('result').textContent=JSON.stringify({main:localStorage.getItem(key),raw:localStorage.getItem(key+'_preserved_raw'),keys:Object.keys(localStorage)},null,2);
</script>`;
const faultUI=`<aside style="position:fixed;top:0;right:0;z-index:100000;background:#fff;color:#000;padding:8px"><b>仅测试：阻止最终结算主档写入</b> <button id="fixture-unblock" style="min-height:44px">恢复测试写入</button><span id="fixture-status">故障已启用</span></aside><script>
const fixtureSet=Storage.prototype.setItem;let fixtureBlock=true;
Storage.prototype.setItem=function(key,value){if(fixtureBlock&&key==='untitled_pixel_shooter_save_v3'){const data=JSON.parse(value);if(data.activeRun===null&&data.lastRun?.win)throw new DOMException('Synthetic settlement quota failure','QuotaExceededError')}return fixtureSet.call(this,key,value)};
document.getElementById('fixture-unblock').onclick=()=>{fixtureBlock=false;document.getElementById('fixture-status').textContent='测试写入已恢复'};
</script>`;
http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html; charset=utf-8');
 if(req.url==='/fixtures'||req.url==='/'){res.end(fixture);return;}
 if(req.url==='/game'){res.end(fs.readFileSync(artifact));return;}
 if(req.url==='/game-fault'){res.end(fs.readFileSync(artifact,'utf8').replace('</body>',faultUI+'</body>'));return;}
 res.writeHead(404);res.end('not found');
}).listen(8811,'127.0.0.1',()=>console.log('http://127.0.0.1:8811/fixtures'));
