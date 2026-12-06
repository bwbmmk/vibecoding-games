import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
export const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
export function assemble(root, { extra = true, metadata = true, timestamp } = {}) {
  if(!extra)throw new Error('Core-only output is no longer runnable after module extraction');
  const configBytes = fs.readFileSync(path.join(root, 'build.config.json'));
  const config = JSON.parse(configBytes.toString('utf8'));
  const sources = [{ path: 'build.config.json', bytes: configBytes.length, sha256: sha256(configBytes) }];
  const read = name => {
    const buffer = fs.readFileSync(path.join(root, name));
    sources.push({ path: name, bytes: buffer.length, sha256: sha256(buffer) });
    return buffer.toString('utf8');
  };
  const template = read(config.template), styles = (Array.isArray(config.styles)?config.styles:[config.styles]).map(read).join('\n');
  let embeddedStyles = styles;
  for (const [marker, name] of Object.entries(config.styleImages || {})) {
    if (styles.split(marker).length !== 2) throw new Error(`Expected exactly one style marker ${marker}`);
    const image = fs.readFileSync(path.join(root, name));
    sources.push({ path: name, bytes: image.length, sha256: sha256(image) });
    embeddedStyles = embeddedStyles.replace(marker, `data:image/webp;base64,${image.toString('base64')}`);
  }
  for (const marker of ['__STYLE__', '__SCRIPT__']) {
    if (template.split(marker).length !== 2) throw new Error(`Expected exactly one ${marker}`);
  }
  const modules = extra ? config.modules : config.modules.slice(0, 1);
  const code = modules.map(read).join(config.separator);
  const content = template.replace('__STYLE__', () => embeddedStyles).replace('__SCRIPT__', () => code);
  const contentHash = sha256(content);
  // Checked-in release epoch is a reproducible input, not the wall-clock build time.
  const time = timestamp ?? (process.env.SOURCE_DATE_EPOCH !== undefined ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000).toISOString() : config.sourceDateEpoch);
  if (!Number.isFinite(Date.parse(time))) throw new Error('Invalid build timestamp');
  const iso = new Date(time).toISOString();
  if (metadata && content.split('</head>').length !== 2) throw new Error('Expected one head close tag');
  const html = metadata ? content.replace('</head>', `<!-- build:${iso} sha256:${contentHash.slice(0, 12)} -->\n</head>`) : content;
  return { html, content, manifest: { schema: 1, timestamp: iso, timestampMeaning: 'release input; fixed by config, --timestamp or SOURCE_DATE_EPOCH', hashMeaning: 'contentSha256 excludes build comment; artifactSha256 hashes final UTF-8 file', contentSha256: contentHash, artifactSha256: sha256(html), bytes: Buffer.byteLength(html), modules, sources } };
}
