import sys, json, time
sys.path.insert(0, r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch, evaluate
URL = "file:///C:/Users/MR/Desktop/云/work/build-rogue2.html"
p, ws = launch(URL, width=1366, height=768)
try:
    ws.call('Emulation.setDeviceMetricsOverride', {'width':1366,'height':768,'deviceScaleFactor':1,'mobile':False})
    time.sleep(1.0)
    print(json.dumps(evaluate(ws, """(()=>{
      const hub=document.getElementById('ex-hub');
      const launch=document.getElementById('launch-game');
      return {title:document.title, hub:!!hub, hubText:hub&&hub.textContent.slice(0,120),
        launchText:launch&&launch.textContent, overlay:!!document.getElementById('ex-overlay'),
        saveVersion:(typeof save!=='undefined'?save.version:null), exRun:(typeof EX_RUN!=='undefined'?!!EX_RUN:null),
        bodyClass:document.body.className, errors:window.__errors||null};
    })()"""), ensure_ascii=False))
    print(json.dumps(evaluate(ws, """(()=>{exOpenSetup();const ov=document.getElementById('ex-overlay');return {hidden:ov.hidden,text:ov.textContent.slice(0,160),selects:ov.querySelectorAll('select').length};})()"""), ensure_ascii=False))
    print(json.dumps(evaluate(ws, """(()=>{document.querySelector('[data-ex-start]').click();return {state:(typeof state!=='undefined'?state:null),stage:(typeof EX_RUN!=='undefined'&&EX_RUN?EX_RUN.stageIndex:null),level:(typeof level!=='undefined'?level.name:null),hp:(typeof player!=='undefined'&&player?player.hp:null)};})()"""), ensure_ascii=False))
    time.sleep(0.5)
    evaluate(ws, "for(let i=0;i<10;i++){if(typeof update==='function')update(1/60)}")
    print(json.dumps(evaluate(ws, """(()=>({state:state,hp:player.hp,exHud:document.getElementById('ex-hud')&&document.getElementById('ex-hud').textContent}))()"""), ensure_ascii=False))
finally:
    p.terminate(); time.sleep(0.3)
