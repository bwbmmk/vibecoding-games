// All current historical checks, with full failures and immutable-artifact evidence.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { sha256 } from './lib/build-core.mjs';
const root=path.resolve(import.meta.dirname,'..'),args=process.argv.slice(2),dir=path.join(root,'work');
let reportPath=path.join(root,'review/verify-latest.json'),baseline=null,withEngineering=false;
for(let i=0;i<args.length;i++) {
 const arg=args[i];if(arg==='--engineering'){withEngineering=true;continue;}const value=args[++i];if(!['--report','--compare'].includes(arg)||!value)throw Error('Expected --report/--compare path or --engineering');
 if(arg==='--report')reportPath=path.resolve(root,value);else baseline=JSON.parse(fs.readFileSync(path.resolve(root,value),'utf8'));
}
const artifact=path.join(root,'outputs/横版射击Demo.html'),artifactSha256=sha256(fs.readFileSync(artifact));
const files=fs.readdirSync(dir).filter(f=>/^verify-.*\.cjs$/.test(f)).sort(),results=[];
let engineering=null;const artifactChanges=[];
function writeReport(){const pass=results.filter(r=>r.ok).length,report={schema:1,artifactSha256,engineering,artifactChanges,passed:pass,total:results.length,discovered:files.length,results,removedChecks:baseline?baseline.results.filter(r=>!files.includes(r.file)).map(r=>r.file):[],newFailures:results.filter(r=>r.comparison==='regression'||r.comparison==='new-check'&&!r.ok).map(r=>r.file)};fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');return report;}
if(withEngineering){const r=spawnSync(process.execPath,['tools/verify-engineering.mjs'],{cwd:root,encoding:'utf8',timeout:120000});engineering={ok:r.status===0&&!r.error,code:r.status,stdout:r.stdout||'',stderr:r.stderr||'',error:r.error?.message||null};console.log((engineering.ok?'PASS':'FAIL')+' engineering');writeReport();}
for(const file of files){
 const start=performance.now(),script=path.join(dir,file),r=spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});
 const previous=baseline?.results.find(p=>p.file===file),afterHash=sha256(fs.readFileSync(artifact));
 const row={file,scriptSha256:sha256(fs.readFileSync(script)),code:r.status,signal:r.signal,error:r.error?.message||null,ok:r.status===0&&!r.error,elapsedMs:Math.round(performance.now()-start),stdout:r.stdout||'',stderr:r.stderr||'',artifactUnchanged:afterHash===artifactSha256};
 row.comparison=!baseline?'not-compared':!previous?'new-check':previous.ok&&!row.ok?'regression':!previous.ok&&row.ok?'improved':row.ok?'still-passing':'pre-existing-failure';
 results.push(row);console.log(`${row.ok?'PASS':'FAIL'} ${file}${baseline?' ['+row.comparison+']':''}`);
 if(!row.artifactUnchanged){row.ok=false;artifactChanges.push({file,before:artifactSha256,after:afterHash});writeReport();console.error('Artifact changed; evidence saved; stopping without overwriting possible user edits: '+file);break;}
 writeReport();
}
const report=writeReport(),pass=report.passed;
console.log(`${pass}/${results.length} passed; ${results.length-pass} unresolved failures${baseline?'; '+report.newFailures.length+' regressions; '+report.removedChecks.length+' removed checks':''}`);
console.log('Full stdout/stderr and hashes: '+reportPath);
// Baseline comparison is evidence, not a waiver: unresolved failures still fail npm verify.
if(pass!==results.length||report.newFailures.length||report.removedChecks.length||artifactChanges.length||engineering?.ok===false)process.exitCode=1;
