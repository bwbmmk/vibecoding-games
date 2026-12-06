// Snapshot extraction. Existing production sources are never overwritten.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root = path.resolve(import.meta.dirname, '..'), args = process.argv.slice(2);
let input = path.join(root, 'outputs', '横版射击Demo.html'), destination = path.join(root, 'src');
for(let i=0;i<args.length;i++) {
  const arg=args[i]; if(!['--input','--out-dir'].includes(arg)) throw Error('Unknown argument: '+arg);
  const value=args[++i]; if(!value||value.startsWith('--')) throw Error('Missing '+arg+' value');
  if(arg==='--input') input=path.resolve(root,value); else destination=path.resolve(root,value);
}
const names=['index.template.html','styles.css','game.js'];
if(names.some(n=>fs.existsSync(path.join(destination,n)))) throw Error('Extraction refused: destination already contains source files. Choose a new --out-dir; production src is protected.');
const buffer=fs.readFileSync(input), html=buffer.toString('utf8');
const styleOpen=html.indexOf('<style>'),styleClose=html.indexOf('</style>'),scriptOpen=html.indexOf('<script>'),scriptClose=html.lastIndexOf('</script>');
if(styleOpen<0||styleClose<styleOpen||scriptOpen<styleClose||scriptClose<scriptOpen||html.indexOf('<script>',scriptOpen+1)!==-1) throw Error('Expected one ordered inline style and script');
const styleStart=styleOpen+7,scriptStart=scriptOpen+8,styles=html.slice(styleStart,styleClose),game=html.slice(scriptStart,scriptClose);
const template=html.slice(0,styleStart)+'__STYLE__'+html.slice(styleClose,scriptStart)+'__SCRIPT__'+html.slice(scriptClose);
if(template.split('__STYLE__').length!==2||template.split('__SCRIPT__').length!==2) throw Error('Ambiguous extraction markers');
const restored=template.replace('__STYLE__',()=>styles).replace('__SCRIPT__',()=>game);
if(!buffer.equals(Buffer.from(restored))) throw Error('Byte-exact extraction verification failed');
fs.mkdirSync(destination,{recursive:true});
for(const [name,content] of [['index.template.html',template],['styles.css',styles],['game.js',game]])fs.writeFileSync(path.join(destination,name),content);
const manifest={input,bytes:buffer.length,sha256:crypto.createHash('sha256').update(buffer).digest('hex'),roundtripExact:true,scope:'snapshot only; extracted script includes all existing modules; do not append rogue2 again'};
fs.writeFileSync(path.join(destination,'extraction.json'),JSON.stringify(manifest,null,2)+'\n');console.log(JSON.stringify({destination,...manifest},null,2));
