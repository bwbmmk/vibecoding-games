import sys, json, time
sys.path.insert(0, r"C:\Users\MR\Desktop\云\review\ux-work")
from cdp import launch, evaluate
URL = "file:///C:/Users/MR/Desktop/云/work/build-rogue2.html"
p, ws = launch(URL, width=1366, height=768)
try:
    ws.call('Page.enable')
    ws.call('Page.addScriptToEvaluateOnNewDocument', {'source': "window.__errors=[];addEventListener('error',e=>window.__errors.push(String(e.message||e.error)));addEventListener('unhandledrejection',e=>window.__errors.push('rej:'+String(e.reason)));"})
    ws.call('Page.navigate', {'url': URL})
    time.sleep(1.2)
    print('errors', json.dumps(evaluate(ws, "window.__errors"), ensure_ascii=False))
    print('ui', json.dumps(evaluate(ws, "(()=>({hub:!!document.getElementById('ex-hub'),overlay:!!document.getElementById('ex-overlay'),launch:document.getElementById('launch-game').textContent,version:save.version}))()"), ensure_ascii=False))
    print('setup', json.dumps(evaluate(ws, "(()=>{exOpenSetup();return {text:document.getElementById('ex-panel').textContent.slice(0,80),hidden:document.getElementById('ex-overlay').hidden};})()"), ensure_ascii=False))
finally:
    p.terminate(); time.sleep(0.3)
