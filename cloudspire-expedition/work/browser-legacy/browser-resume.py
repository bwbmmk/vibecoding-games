import sys, json, time
sys.path.insert(0, r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch, evaluate
URL="file:///C:/Users/MR/Desktop/云/work/build-rogue2.html"
p,ws=launch(URL,width=1366,height=768)
try:
    ws.call('Emulation.setDeviceMetricsOverride',{'width':1366,'height':768,'deviceScaleFactor':1,'mobile':False})
    time.sleep(0.8)
    print('start', evaluate(ws,"(()=>{exOpenSetup();document.querySelector('[data-ex-start]').click();return JSON.stringify({state,stage:EX_RUN.stageIndex});})()"))
    time.sleep(0.3)
    print('clear', evaluate(ws,"(()=>{boss.dead=true;player.x=level.exitX+10;for(let i=0;i<15;i++)update(1/60);document.querySelector('[data-ex-boon]').click();return JSON.stringify({state,stage:EX_RUN.stageIndex,active:!!save.activeRun});})()"))
    time.sleep(0.3)
    ws.call('Page.reload', {'ignoreCache': True})
    time.sleep(1.5)
    print('after reload', evaluate(ws,"(()=>{return JSON.stringify({state,saveVersion:save.version,active:!!save.activeRun,run:!!EX_RUN,stage:EX_RUN&&EX_RUN.stageIndex,hub:document.getElementById('ex-hub').textContent.slice(0,100)});})()"))
    print('continue', evaluate(ws,"(()=>{exContinueRun();return JSON.stringify({state,stage:EX_RUN.stageIndex,level:level.name});})()"))
finally:
    p.terminate();time.sleep(0.4)
