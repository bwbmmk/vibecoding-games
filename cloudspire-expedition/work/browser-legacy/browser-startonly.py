import sys,time,json
sys.path.insert(0,r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch,evaluate
p,ws=launch("file:///C:/Users/MR/Desktop/云/work/build-rogue2.html",width=1366,height=768)
try:
    time.sleep(1.0)
    print('load',evaluate(ws,"typeof EX_RUN"))
    print('setup',evaluate(ws,"(()=>{exOpenSetup();return document.getElementById('ex-overlay').hidden;})()"))
    print('start',evaluate(ws,"(()=>{document.querySelector('[data-ex-start]').click();return state;})()"))
finally:
    p.terminate();time.sleep(0.4)
