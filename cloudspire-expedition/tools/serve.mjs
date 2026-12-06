import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const artifact=path.resolve(import.meta.dirname,'../outputs/横版射击Demo.html');
http.createServer((req,res)=>{
 if(req.url!=='/'&&req.url!=='/index.html'){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(artifact));
}).listen(8810,'127.0.0.1',()=>console.log('http://127.0.0.1:8810/'));
