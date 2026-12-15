/* PWA glue: registers the service worker, offers install, shows update / offline messages,
 * and lets people save every guide for offline use. Exposes window.IHPWA. */
(function () {
  'use strict';
  if (window.IHPWA) return;
  var doc = document, deferred = null, status = { cached: 0, total: 0, version: '' }, listeners = [], reg = null;
  var standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function emit() { listeners.forEach(function (f) { try { f(status); } catch (e) {} }); }

  var css = doc.createElement('style');
  css.textContent = '.ih-toast{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:3500;max-width:min(92vw,520px);display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-radius:12px;background:#12332a;color:#fff;font:500 14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.3)}' +
    '.ih-toast button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:7px 14px;min-height:36px;cursor:pointer;background:#0F7A59;color:#fff}.ih-toast button.x{background:transparent;color:#cfe;padding:7px 8px}' +
    '.ih-toast .bar{flex:1 1 100%;height:5px;background:rgba(255,255,255,.2);border-radius:99px;overflow:hidden}.ih-toast .bar i{display:block;height:100%;background:#4dd4a8;width:0;transition:width .2s}' +
    '.ih-off{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:3400;padding:4px 12px;border-radius:99px;background:#7a4a08;color:#fff;font:600 12px sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25)}' +
    '@media print{.ih-toast,.ih-off{display:none!important}}';
  doc.head.appendChild(css);

  function toast(html, opts) {
    opts = opts || {}; var old = doc.querySelector('.ih-toast[data-k="' + (opts.key || 'x') + '"]'); if (old) old.remove();
    var t = doc.createElement('div'); t.className = 'ih-toast'; t.setAttribute('role', 'status'); t.setAttribute('data-k', opts.key || 'x');
    var m = doc.createElement('span'); m.textContent = html; t.appendChild(m);
    (opts.buttons || []).forEach(function (b) { var bt = doc.createElement('button'); bt.type = 'button'; bt.textContent = b[0]; if (b[2]) bt.className = b[2]; bt.onclick = function () { b[1](t); }; t.appendChild(bt); });
    if (opts.bar) { var bar = doc.createElement('div'); bar.className = 'bar'; bar.appendChild(doc.createElement('i')); t.appendChild(bar); }
    doc.body.appendChild(t); if (opts.ttl) setTimeout(function () { t.remove(); }, opts.ttl); return t;
  }

  // ---- online / offline pill ----
  var pill = null;
  function net() { if (!navigator.onLine) { if (!pill) { pill = doc.createElement('div'); pill.className = 'ih-off'; pill.setAttribute('role', 'status'); pill.textContent = 'Offline: using saved copy'; doc.body.appendChild(pill); } } else if (pill) { pill.remove(); pill = null; } }
  window.addEventListener('online', net); window.addEventListener('offline', net); if (doc.body) net(); else doc.addEventListener('DOMContentLoaded', net);

  // ---- install ----
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; emit(); paintInstall(); });
  window.addEventListener('appinstalled', function () { deferred = null; lsSet('ih_installed', '1'); emit(); paintInstall(); toast('Installed. InterviewHub is now on your home screen.', { ttl: 4000, key: 'inst' }); setTimeout(cacheAll, 1500); });
  function canInstall() { return !!deferred && !standalone; }
  function install() { if (!deferred) return Promise.resolve(false); var d = deferred; deferred = null; d.prompt(); return d.userChoice.then(function (c) { emit(); paintInstall(); return c.outcome === 'accepted'; }); }
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function paintInstall() {
    var host = doc.getElementById('ih-install'); if (!host) return;
    host.textContent = ''; if (standalone) return;
    if (canInstall()) { var b = doc.createElement('button'); b.type = 'button'; b.className = 'btn pri sm ih-ibtn'; b.textContent = '⬇ Install app'; b.onclick = install; host.appendChild(b); }
    else if (isIOS) { var s = doc.createElement('span'); s.className = 'ih-ios'; s.textContent = 'To install: tap Share, then Add to Home Screen.'; host.appendChild(s); }
  }

  // ---- offline download ----
  function post(msg) { var c = navigator.serviceWorker && navigator.serviceWorker.controller; if (c) { c.postMessage(msg); return true; } if (reg && reg.active) { reg.active.postMessage(msg); return true; } return false; }
  function cacheAll() {
    if (!('serviceWorker' in navigator) || !secure) { toast('Offline saving needs the site to be opened over HTTPS.', { ttl: 5000, key: 'off' }); return false; }
    if (!post({ type: 'CACHE_ALL' })) { toast('Offline mode is still starting. Try again in a few seconds.', { ttl: 4000, key: 'off' }); return false; }
    toast('Saving everything for offline…', { key: 'off', bar: true }); return true;
  }
  function refreshStatus() { post({ type: 'STATUS' }); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type === 'PROGRESS') { status.cached = d.done; status.total = d.total; var t = doc.querySelector('.ih-toast[data-k="off"]'); if (t) { var i = t.querySelector('.bar i'); if (i) i.style.width = Math.round(d.done / d.total * 100) + '%'; t.firstChild.textContent = 'Saving for offline… ' + d.done + ' / ' + d.total; } emit(); }
    else if (d.type === 'DONE') { lsSet('ih_offline_all', d.version); status.cached = d.total - d.failed; status.total = d.total; status.version = d.version; toast(d.failed ? 'Saved with ' + d.failed + ' file(s) missing. Run it again when online.' : 'Everything is saved. InterviewHub now works fully offline.', { ttl: 5000, key: 'off' }); emit(); paintOffline(); }
    else if (d.type === 'STATUS') { status.cached = d.cached; status.total = d.total; status.version = d.version; emit(); paintOffline(); }
  });
  function paintOffline() {
    var host = doc.getElementById('ih-offline'); if (!host) return; host.textContent = '';
    if (!('serviceWorker' in navigator) || !secure) return;
    var done = status.total && status.cached >= status.total;
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = done ? '✓ Saved for offline' : '⬇ Save everything for offline (~12 MB)'; b.disabled = !!done; if (!done) b.onclick = cacheAll; host.appendChild(b);
    if (status.total) { var s = doc.createElement('span'); s.className = 'muted'; s.style.marginLeft = '8px'; s.textContent = status.cached + ' / ' + status.total + ' files'; host.appendChild(s); }
  }

  // ---- registration + update flow ----
  function register() {
    if (!('serviceWorker' in navigator) || !secure) return;
    navigator.serviceWorker.register('sw.js').then(function (r) {
      reg = r; r.update().catch(function () {});
      function watch(w) { w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) updatePrompt(w); }); }
      if (r.waiting && navigator.serviceWorker.controller) updatePrompt(r.waiting);
      r.addEventListener('updatefound', function () { if (r.installing) watch(r.installing); });
      navigator.serviceWorker.ready.then(function () { refreshStatus(); setTimeout(refreshStatus, 800); if (standalone && !lsGet('ih_offline_all')) setTimeout(cacheAll, 4000); });
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    }).catch(function () {});
    var reloading = false; navigator.serviceWorker.addEventListener('controllerchange', function () { if (reloading || !hadController) return; reloading = true; location.reload(); });
  }
  var hadController = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  function updatePrompt(worker) {
    toast('A new version of InterviewHub is ready.', { key: 'upd', buttons: [['Refresh', function () { worker.postMessage({ type: 'SKIP_WAITING' }); }], ['Later', function (t) { t.remove(); }, 'x']] });
  }

  // ---- iOS hint (once) ----
  function iosHint() { if (!isIOS || standalone || lsGet('ih_ios_hint')) return; setTimeout(function () { if (doc.querySelector('.ih-toast')) return; toast('Install: tap Share, then "Add to Home Screen" to use InterviewHub offline.', { key: 'ios', buttons: [['Got it', function (t) { lsSet('ih_ios_hint', '1'); t.remove(); }]] }); }, 6000); }

  window.IHPWA = { canInstall: canInstall, install: install, cacheAll: cacheAll, status: function () { return status; }, onStatus: function (f) { listeners.push(f); }, isStandalone: function () { return standalone; }, _toast: toast };
  function init() { paintInstall(); paintOffline(); register(); iosHint(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
