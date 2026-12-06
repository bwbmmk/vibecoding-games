import sys, json, time
sys.path.insert(0, r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch, evaluate
URL="file:///C:/Users/MR/Desktop/云/work/build-rogue2.html"
def run(w,h,touch=False):
    p,ws=launch(URL,width=min(w,1900),height=min(h,1000))
    try:
        ws.call('Emulation.setDeviceMetricsOverride',{'width':w,'height':h,'deviceScaleFactor':1,'mobile':touch})
        if touch: ws.call('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':5})
        time.sleep(0.8)
        print(w,h,'lobby',evaluate(ws,"""(()=>{const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};return {vp:[innerWidth,innerHeight],hub:r(document.getElementById('ex-hub')),scrollH:document.documentElement.scrollHeight,oldEntries:[...document.querySelectorAll('[data-menu=shop],[data-menu=upgrade],[data-menu=modes]')].map(e=>e.hidden)};})()"""))
        print(w,h,'combat',evaluate(ws,"""(()=>{exOpenSetup();document.querySelector('[data-ex-start]').click();const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]};return {vp:[innerWidth,innerHeight],stage:r(document.getElementById('stage')),world:r(document.getElementById('game')),hud:r(document.getElementById('combat-hud')),controls:r(document.querySelector('.combat-controls')),exHud:r(document.getElementById('ex-hud')),header:getComputedStyle(document.querySelector('header')).display,body:document.body.className};})()"""))
    finally:
        p.terminate();time.sleep(0.4)
run(1366,768)
run(375,812,True)
