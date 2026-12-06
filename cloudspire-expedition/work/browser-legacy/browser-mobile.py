import sys, json, time
sys.path.insert(0, r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch, evaluate
URL="file:///C:/Users/MR/Desktop/云/work/build-rogue2.html"
def run(w,h,touch):
    p,ws=launch(URL,width=420,height=880)
    try:
        ws.call('Emulation.setDeviceMetricsOverride',{'width':w,'height':h,'deviceScaleFactor':1,'mobile':touch})
        if touch: ws.call('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':5})
        time.sleep(0.8)
        print(w,h,'start',evaluate(ws,"(()=>{exOpenSetup();document.querySelector('[data-ex-start]').click();return JSON.stringify({state,stage:EX_RUN.stageIndex});})()"))
        time.sleep(0.3)
        print(w,h,'death',evaluate(ws,"""(()=>{player.hp=1;player.inv=0;player.shield=0;damage();const ov=document.getElementById('ex-overlay'),pan=document.getElementById('ex-panel');const b=e=>{const r=e.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),Math.round(r.bottom)]};return JSON.stringify({state,overlayHidden:ov.hidden,panel:b(pan),vp:[innerWidth,innerHeight],buttons:[...pan.querySelectorAll('button')].map(x=>[x.textContent,b(x)])});})()"""))
    finally:
        p.terminate();time.sleep(0.4)
run(375,812,True)
run(812,375,True)
