import sys,time,json
sys.path.insert(0,r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch,evaluate
p,ws=launch("file:///C:/Users/MR/Desktop/云/work/build-rogue2.html",width=1366,height=768)
try:
    ws.call('Emulation.setDeviceMetricsOverride',{'width':1366,'height':768,'deviceScaleFactor':1,'mobile':False})
    time.sleep(0.8)
    print('start',evaluate(ws,"(()=>{exOpenSetup();document.querySelector('[data-ex-start]').click();return state;})()"))
    print('show',evaluate(ws,"(()=>{exShow('<b>test</b>');return document.getElementById('ex-panel').textContent;})()"))
    print('hub',evaluate(ws,"(()=>{exRenderHub();return document.getElementById('ex-hub').textContent.slice(0,40);})()"))
    print('persist',evaluate(ws,"(()=>{persist();return save.coins;})()"))
finally:
    p.terminate();time.sleep(0.4)
