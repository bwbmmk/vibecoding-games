// headless Chrome 调用的统一封装。
//
// 为什么需要它：在这台机器上直接 execFileSync 启动 chrome.exe 会偶发 EBUSY
// （文件被安全软件扫描时短暂独占），表现为验证脚本随机失败、但与被测代码无关。
// 这里做有限次退避重试，并给每次运行独立的 profile 目录，
// 避免复用默认 profile 时的锁冲突。验证结果不该被这类环境噪声左右。
import { execFileSync,spawn } from 'node:child_process';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

// Media decoders run on real worker threads. Virtual-time dump-dom can outrun
// them; wait for an explicit page completion condition using wall-clock CDP.
export async function readChromeDOMUntil(url,{profile,condition,timeoutMs=60000}={}){
  const child=spawn(CHROME,['--headless=new','--disable-gpu','--no-first-run','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,url],{stdio:['ignore','ignore','pipe'],windowsHide:true});
  let stderr='',ws;child.stderr.on('data',chunk=>stderr+=chunk);const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  try{
    for(let i=0;i<100&&!stderr.includes('DevTools listening on');i++)await sleep(100);
    const port=stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/)?.[1];if(!port)throw Error('Chrome CDP not ready');
    const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(pages.find(page=>page.type==='page').webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
    let serial=0;const pending=new Map();ws.onmessage=e=>{const response=JSON.parse(e.data);pending.get(response.id)?.(response);pending.delete(response.id);};
    const call=(method,params={})=>new Promise(resolve=>{const id=++serial;pending.set(id,resolve);ws.send(JSON.stringify({id,method,params}));});
    const deadline=Date.now()+timeoutMs;
    while(Date.now()<deadline){const response=await call('Runtime.evaluate',{expression:`(${condition})?document.documentElement.outerHTML:null`,returnByValue:true});if(response.result?.result?.value)return response.result.result.value;await sleep(100);}
    throw Error('Chrome page completion timed out');
  }finally{if(ws?.readyState===1){ws.send(JSON.stringify({id:99999,method:'Browser.close'}));ws.close();}child.kill();}
}

export function runChrome(args, tries = 6) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      return execFileSync(CHROME, args, {
        maxBuffer: 128 * 1024 * 1024,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (e) {
      last = e;
      // 退避等待：Atomics.wait 是唯一能同步 sleep 又不依赖事件循环的方式。
      if (e.code === 'EBUSY' || e.code === 'EAGAIN') {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500 * (i + 1));
        continue;
      }
      throw e;
    }
  }
  throw last;
}
