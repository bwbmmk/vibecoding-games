import fs from 'node:fs';
import path from 'node:path';
import { assemble } from './lib/build-core.mjs';
const root = path.resolve(import.meta.dirname, '..'), args = process.argv.slice(2), options = {};
let outPath = path.join(root, 'outputs', '横版射击Demo.html'), check = false;
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--no-extra') throw new Error('Core-only output is no longer runnable after module extraction; use the complete build');
  else if (arg === '--no-metadata') options.metadata = false;
  else if (arg === '--check') check = true;
  else if (arg === '--out' || arg === '--timestamp') {
    const value = args[++i]; if (!value || value.startsWith('--')) throw new Error(`Missing ${arg} value`);
    if (arg === '--out') outPath = path.resolve(root, value); else options.timestamp = value;
  } else throw new Error(`Unknown argument: ${arg}`);
}
const result = assemble(root, options);
if (check) {
  if (!fs.existsSync(outPath) || fs.readFileSync(outPath, 'utf8') !== result.html) throw new Error('Built artifact differs from checked-in sources/config');
} else {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, result.html);
  fs.writeFileSync(outPath + '.build.json', JSON.stringify(result.manifest, null, 2) + '\n');
}
console.log(JSON.stringify({ out: outPath, checked: check, ...result.manifest }, null, 2));
