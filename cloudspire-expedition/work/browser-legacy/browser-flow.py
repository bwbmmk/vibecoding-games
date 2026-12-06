import sys, json, time
sys.path.insert(0, r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch, evaluate
URL = "file:///C:/Users/MR/Desktop/云/work/build-rogue2.html"
p, ws = launch(URL, width=1366, height=768)
try:
    ws.call('Emulation.setDeviceMetricsOverride', {'width':1366,'height':768,'deviceScaleFactor':1,'mobile':False})
    time.sleep(0.8)
    print('start', evaluate(ws, """(()=>{exOpenSetup();document.querySelector('[data-ex-start]').click();return JSON.stringify({state,stage:EX_RUN.stageIndex,level:level.name});})()"""))
    time.sleep(0.4)
    print('clear', evaluate(ws, """(()=>{boss.dead=true;player.x=level.exitX+10;for(let i=0;i<15;i++)update(1/60);return JSON.stringify({state,stage:EX_RUN.stageIndex,overlay:!document.getElementById('ex-overlay').hidden,offers:EX_OFFERS.map(b=>b.id)});})()"""))
    print('choose', evaluate(ws, """(()=>{document.querySelector('[data-ex-boon]').click();return JSON.stringify({state,stage:EX_RUN.stageIndex,level:level.name,boons:EX_RUN.boons,overlayHidden:document.getElementById('ex-overlay').hidden});})()"""))
    time.sleep(0.3)
    print('hud', evaluate(ws, """(()=>{const h=document.getElementById('ex-hud');return JSON.stringify({hud:h.textContent,display:h.style.display,hp:player.hp});})()"""))
finally:
    p.terminate(); time.sleep(0.3)
