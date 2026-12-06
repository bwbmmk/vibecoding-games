// Synthetic layout controls only. They are never part of the distributable HTML.
import fs from 'node:fs';
import http from 'node:http';
import {createRequire} from 'node:module';
const {makeGame}=createRequire(import.meta.url)('../work/harness-run-v4.cjs');
const artifact=new URL('../outputs/横版射击Demo.html',import.meta.url),g=makeGame();
g.run("exNewRun('27111','standard','assault','rifle');EX_RUN.stageIndex=2;fixtureEnterStage();exSaveRun()");
const save=JSON.stringify(g.run('save'));
const start=`<!doctype html><meta charset="utf-8"><h1>HUD 合成布局验证</h1><p>只准备第三关的Boss边界；受控布局，不是自然通关。</p><button id="fixture-begin">准备Boss布局夹具</button><script>document.getElementById('fixture-begin').onclick=()=>{const key='untitled_pixel_shooter_save_v3',old=localStorage.getItem(key);if(old!==null)localStorage.setItem(key+'_fixture_before_'+Date.now(),old);localStorage.setItem(key,${JSON.stringify(save)});location.href='/game'};</script>`;
const controls=`<aside style="position:fixed;right:0;top:0;z-index:100001;padding:4px;background:#fff;color:#111;font:12px system-ui"><b>QA 合成控件</b><button id="fixture-boss" style="min-height:44px">显示Boss和长提示</button><button id="fixture-death" style="min-height:44px">模拟受击死亡</button><button id="fixture-fullscreen-deny" style="min-height:44px">模拟全屏API拒绝</button><a href="/">重置夹具</a></aside><script>
document.getElementById('fixture-boss').onclick=()=>{if(state==='title')exContinueRun();if(state!=='playing')return;document.getElementById('stage').append(document.getElementById('fixture-boss').parentElement);boss.active=true;boss.dead=false;boss.max=boss.hp=80;boss.x=player.x+260;boss.y=player.y;player.inv=120;notice='Boss锁定预警：保持移动，观察地面标记并在闪光前离开。';noticeTime=120;combatHudSync()};
document.getElementById('fixture-death').onclick=()=>{if(state!=='playing')return;modifierGod=false;player.hp=.1;player.inv=0;player.shield=0;damage();combatHudSync()};
document.getElementById('fixture-fullscreen-deny').onclick=()=>{for(const id of ['app','stage'])document.getElementById(id).requestFullscreen=()=>Promise.reject(Error('Synthetic fullscreen refusal'));document.getElementById('fixture-fullscreen-deny').textContent='已模拟全屏API拒绝'};
</script>`;
http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','no-store');if(req.url==='/'){res.end(start);return;}if(req.url==='/game'){res.end(fs.readFileSync(artifact,'utf8').replace('</body>',controls+'</body>'));return;}res.writeHead(404);res.end();}).listen(8812,'127.0.0.1',()=>console.log('http://127.0.0.1:8812/'));
