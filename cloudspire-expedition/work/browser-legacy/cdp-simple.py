import sys,time,json
sys.path.insert(0,r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch,evaluate
p,ws=launch("file:///C:/Users/MR/Desktop/云/work/build-rogue2.html",width=420,height=880)
try:
    print('launched')
    time.sleep(1)
    print(evaluate(ws,"document.title"))
    print(evaluate(ws,"typeof EX_RUN"))
finally:
    p.terminate();time.sleep(0.3)
