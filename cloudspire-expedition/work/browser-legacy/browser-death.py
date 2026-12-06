import sys,time,json
sys.path.insert(0,r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch,evaluate
p,ws=launch("file:///C:/Users/MR/Desktop/云/work/build-rogue2.html",width=1366,height=768)
try:
    ws.call('Emulation.setDeviceMetricsOverride',{'width':1366,'height':768,'deviceScaleFactor':1,'mobile':False})
    time.sleep(0.8)
    print('a',evaluate(ws,"(()=>{exOpenSetup();document.querySelector('[data-ex-start]').click();return state;})()"))
    print('b',evaluate(ws,"(()=>{player.hp=1;player.inv=0;player.shield=0;damage();return state;})()"))
    print('c',evaluate(ws,"(()=>({hidden:document.getElementById('ex-overlay').hidden,text:document.getElementById('ex-panel').textContent.slice(0,60)}))()"))
finally:
    p.terminate();time.sleep(0.3)
