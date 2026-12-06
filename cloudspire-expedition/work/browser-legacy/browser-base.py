import sys, json, time
sys.path.insert(0, r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch, evaluate
URL="file:///C:/Users/MR/Desktop/云/work/build-check.html"
p,ws=launch(URL,width=1366,height=768)
try:
    ws.call('Emulation.setDeviceMetricsOverride',{'width':1366,'height':768,'deviceScaleFactor':1,'mobile':False})
    time.sleep(0.8)
    print(evaluate(ws,"""(()=>{begin(0);const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};return {vp:[innerWidth,innerHeight],stage:r(document.getElementById('stage')),world:r(document.getElementById('game')),hud:r(document.getElementById('combat-hud')),controls:r(document.querySelector('.combat-controls'))};})()"""))
finally:
    p.terminate();time.sleep(0.4)
