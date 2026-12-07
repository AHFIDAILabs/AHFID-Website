// Runs after `next build`: writes out/sw.js from scripts/sw.template.js with the precache lists filled in.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'out');
if (!fs.existsSync(OUT)) throw new Error('out/ not found. Run `next build` first.');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}
const files = walk(OUT).map((f) => '/' + path.relative(OUT, f).split(path.sep).join('/')).sort();

// Content-hashed build assets.
const statics = files.filter((f) => f.startsWith('/_next/static/') && !f.endsWith('.map'));

// Route HTML under its clean URL (/projects.html -> /projects, /index.html -> /).
const SKIP_HTML = new Set(['/404.html', '/_not-found.html']);
const pages = files
  .filter((f) => f.endsWith('.html') && !SKIP_HTML.has(f) && f !== '/offline.html')
  .map((f) => (f === '/index.html' ? '/' : f.replace(/\.html$/, '')));

const shell = [...new Set([...pages, '/offline.html', '/manifest.webmanifest', ...files.filter((f) => f.startsWith('/icons/'))])];

// The version changes whenever any shell file changes, which is what triggers the update notice.
const hash = crypto.createHash('sha256');
for (const u of [...statics, ...shell]) {
  const file = u === '/' ? '/index.html' : files.includes(u) ? u : `${u}.html`;
  hash.update(u);
  hash.update(fs.readFileSync(path.join(OUT, file)));
}
const version = hash.digest('hex').slice(0, 12);

const template = fs.readFileSync(path.join(root, 'scripts', 'sw.template.js'), 'utf8');
const sw = template.replace('__VERSION__', version).replace('__PRECACHE_JSON__', JSON.stringify({ static: statics, shell }));
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);

const bytes = [...statics, ...shell].reduce((n, u) => {
  const file = u === '/' ? '/index.html' : files.includes(u) ? u : `${u}.html`;
  return n + fs.statSync(path.join(OUT, file)).size;
}, 0);
console.log(`sw.js written: version ${version}, ${statics.length} static + ${shell.length} shell files, ${(bytes / 1024).toFixed(0)} KB precached`);
