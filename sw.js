/* InterviewHub service worker.
 * - Install: precaches the app shell (home, search, drill, mock, diagrams, shared scripts, indexes).
 * - Site files (everything listed in IH_HASH): cache-first. Safe because IH_VERSION changes whenever any file changes (tools/build_sw.mjs),
 *   so a new service worker (and a fresh cache) ships with every deploy. Unchanged files are copied, not refetched.
 * - Other pages: network-first with a 3.5 s timeout, then the saved copy, then offline.html.
 * - "CACHE_ALL" message downloads every guide, spoken answer, doc link set and diagram for full offline use.
 * Cross-origin requests (counter, CDN model download) are never touched. */
importScripts('sw-precache.js');
const NAME = 'ih-' + self.IH_VERSION, META = 'ih-meta', META_KEY = './__ih_meta';
const scope = self.registration.scope;
const abs = u => new URL(u, scope).href;

async function readMeta() { try { const c = await caches.open(META), r = await c.match(META_KEY); return r ? await r.json() : null; } catch (e) { return null; } }
async function writeMeta(m) { const c = await caches.open(META); await c.put(META_KEY, new Response(JSON.stringify(m), { headers: { 'content-type': 'application/json' } })); }
async function put(cache, url) { const res = await fetch(url, { cache: 'reload' }); if (!res.ok) throw new Error(url + ' ' + res.status); await cache.put(url, res); }

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const meta = await readMeta(), next = await caches.open(NAME), prev = meta && meta.name !== NAME ? await caches.open(meta.name) : null;
    const wanted = new Set(self.IH_CORE);
    if (prev) for (const req of await prev.keys()) { const p = new URL(req.url).pathname.replace(new URL(scope).pathname, ''); if (self.IH_HASH[p]) wanted.add(p); }   // re-save what the user already had
    const jobs = [...wanted];
    let i = 0; async function worker() { while (i < jobs.length) { const p = jobs[i++], u = abs(p); try { if (prev && meta.hashes[p] === self.IH_HASH[p]) { const old = await prev.match(u); if (old) { await next.put(u, old); continue; } } await put(next, u); } catch (err) { if (self.IH_CORE.includes(p)) throw err; } } }
    await Promise.all([worker(), worker(), worker(), worker()]);
    await writeMeta({ name: NAME, hashes: self.IH_HASH });
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('ih-') && k !== NAME && k !== META) await caches.delete(k); await self.clients.claim(); })());
});

const base = new URL(scope).pathname;
function rel(url) { let p = url.pathname; if (p.startsWith(base)) p = p.slice(base.length); return p === '' ? 'index.html' : p; }
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (req.headers.has('range')) return;
  const r = rel(url); if (r === 'sw.js' || r === 'sw-precache.js') return;
  if (self.IH_HASH[r]) { e.respondWith(locked(req, r)); return; }                 // version-locked site file: cache-first
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) { e.respondWith(page(req)); return; }
  e.respondWith(asset(req));                                                        // everything else (e.g. PDFs): cache-first, fill on demand
});
async function locked(req, r) {
  const cache = await caches.open(NAME), c = await cache.match(abs(r));
  if (c) return c;
  try { const res = await fetch(req); if (res && res.ok && res.status === 200) cache.put(abs(r), res.clone()).catch(() => {}); return res; }
  catch (e) { if (req.mode === 'navigate') { const off = await cache.match(abs('offline.html')); if (off) return off; } return new Response('', { status: 504, statusText: 'Offline' }); }
}
async function page(req) {
  const cache = await caches.open(NAME), u = new URL(req.url);
  try { return await Promise.race([fetch(req), new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3500))]); }
  catch (e) { const c = await cache.match(u.origin + u.pathname, { ignoreSearch: true }); if (c) return c; const off = await cache.match(abs('offline.html')); return off || new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain' } }); }
}
async function asset(req) {
  const cache = await caches.open(NAME), c = await cache.match(req);
  if (c) return c;
  try { const res = await fetch(req); if (res && res.ok && res.status === 200) cache.put(req, res.clone()).catch(() => {}); return res; }
  catch (e) { return new Response('', { status: 504, statusText: 'Offline' }); }
}
async function broadcast(msg) { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg); }
async function cacheAll() {
  const cache = await caches.open(NAME), todo = [];
  for (const p of self.IH_ALL) if (!(await cache.match(abs(p)))) todo.push(p);
  const total = self.IH_ALL.length; let done = total - todo.length, i = 0, failed = 0; await broadcast({ type: 'PROGRESS', done, total });
  async function worker() { while (i < todo.length) { const p = todo[i++]; try { await put(cache, abs(p)); } catch (e) { failed++; } done++; if (done % 8 === 0 || done === total) await broadcast({ type: 'PROGRESS', done, total }); } }
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  await broadcast({ type: 'DONE', total, failed, version: self.IH_VERSION });
}
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  else if (d.type === 'CACHE_ALL') e.waitUntil(cacheAll());
  else if (d.type === 'STATUS') e.waitUntil((async () => { const cache = await caches.open(NAME); let n = 0; for (const p of self.IH_ALL) if (await cache.match(abs(p))) n++; (e.source || (await self.clients.matchAll())[0]).postMessage({ type: 'STATUS', cached: n, total: self.IH_ALL.length, version: self.IH_VERSION }); })());
});
