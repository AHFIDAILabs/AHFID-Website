/**
 * Runs after `next build`. Reads the exported offline page, collects every content-hashed asset it needs
 * (scripts, styles, and fonts referenced from those styles), and writes out/sw.js from sw-src/sw.js with:
 *   - PRECACHE: the offline page plus those assets
 *   - VERSION: a hash of that list and of the worker source, so the worker changes only when the app shell
 *     or the worker logic changes (not when site content is republished).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
const template = fs.readFileSync(path.join(root, 'sw-src', 'sw.js'), 'utf8');

const offlineHtmlPath = path.join(out, 'offline', 'index.html');
if (!fs.existsSync(offlineHtmlPath)) throw new Error('out/offline/index.html missing: build the /offline route first');
const html = fs.readFileSync(offlineHtmlPath, 'utf8');

const assets = new Set();
const grab = (text, base) => {
  for (const m of text.matchAll(/(?:href|src)="(\/_next\/static\/[^"?#]+)/g)) assets.add(m[1]);
  return base;
};
grab(html);

// Fonts and other files referenced from the stylesheets
for (const css of [...assets].filter((a) => a.endsWith('.css'))) {
  const file = path.join(out, css);
  if (!fs.existsSync(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const ref = m[1];
    if (ref.startsWith('data:') || /^https?:/.test(ref)) continue;
    const resolved = ref.startsWith('/') ? ref : path.posix.normalize(path.posix.join(path.posix.dirname(css), ref));
    if (resolved.startsWith('/_next/static/') && fs.existsSync(path.join(out, resolved))) assets.add(resolved);
  }
}

// Scripts that the offline page loads dynamically are listed inside the page payload as strings too
for (const m of html.matchAll(/\/?(_next\/static\/[A-Za-z0-9_\-./]+\.(?:js|css|woff2))/g)) assets.add(`/${m[1]}`);

const precache = ['/offline/', '/icons/icon-192.png', ...[...assets].sort()].filter((u) => u === '/offline/' || fs.existsSync(path.join(out, u)));
const version = crypto.createHash('sha1').update(JSON.stringify(precache)).update(template).digest('hex').slice(0, 12);

const built = template
  .replace('/*__PRECACHE__*/[]', JSON.stringify(precache, null, 2))
  .replace("'/*__VERSION__*/dev'", JSON.stringify(version));
if (built === template) throw new Error('sw template placeholders not found');
fs.writeFileSync(path.join(out, 'sw.js'), built);
console.log(`[sw] wrote out/sw.js: version ${version}, ${precache.length} precached files`);
