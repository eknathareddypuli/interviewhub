/* Fast search from anywhere: Ctrl/Cmd+K (or "/") opens a command palette on every page.
 * Searches all question titles across every guide, plus pages and a few commands.
 * The question index (mock_data.js, ~400 KB) loads on first open and is cached by the service worker.
 * No network calls to third parties. */
(function () {
  'use strict';
  if (window.__ihPal) return; window.__ihPal = true;
  var doc = document, data = null, loading = false, open = false, items = [], sel = 0, lastFocus = null, recent = [];
  var BASE = (function () { var s = doc.currentScript; return s && s.src ? s.src.replace(/[^\/]*$/, '') : ''; })();
  try { recent = JSON.parse(localStorage.getItem('ih_pal_recent') || '[]'); } catch (e) { recent = []; }

  var PAGES = [
    ['Home — all guides', 'index.html', 'home portal guides'], ['Daily drill (10 cards)', 'drill.html', 'daily drill flashcards spaced repetition streak'],
    ['Flashcards for a guide', 'drill.html?mode=guide', 'flashcards cards guide'], ['Weak list drill', 'drill.html?mode=weak', 'weak practice drill'],
    ['Mock interview from a job description', 'mock.html', 'mock interview jd voice video'], ['Full-text search', 'search.html', 'search find full text'],
    ['Architecture diagrams gallery', 'diagrams.html', 'diagrams architecture svg'], ['Resume → questions mapper', 'resume_mapper.html', 'resume cv mapper'], ['Decision trees (troubleshooting)', 'decision_trees.html', 'decision trees troubleshooting']
  ];
  var css = doc.createElement('style');
  css.textContent =
    '#ih-pal-fab{position:fixed;left:12px;bottom:12px;z-index:900;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border-radius:99px;border:1px solid rgba(127,127,127,.4);background:#fff;color:#1a1a1a;font:600 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.12)}' +
    '#ih-pal-fab kbd{font:600 11px/1 inherit;border:1px solid rgba(127,127,127,.5);border-radius:5px;padding:2px 5px;color:#5f6368}' +
    'body.dark #ih-pal-fab{background:#1a1d1f;color:#e8eaec;border-color:#3a3f43}body.dark #ih-pal-fab kbd{color:#9aa1a9}' +
    '#ih-pal-fab:hover{border-color:#0F7A59}#ih-pal-fab:focus-visible{outline:2px solid #0F7A59;outline-offset:2px}' +
    '.ih-pal-back[hidden]{display:none!important}.ih-pal-back{position:fixed;inset:0;z-index:3000;background:rgba(10,12,14,.55);display:flex;align-items:flex-start;justify-content:center;padding:8vh 12px 12px}' +
    '.ih-pal{width:100%;max-width:640px;max-height:80vh;display:flex;flex-direction:column;background:#fff;color:#1a1a1a;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}' +
    'body.dark .ih-pal{background:#1a1d1f;color:#e8eaec}' +
    '.ih-pal input{width:100%;font:inherit;font-size:17px;padding:16px 18px;border:0;border-bottom:1px solid rgba(127,127,127,.3);background:transparent;color:inherit;outline:none}' +
    '.ih-pal ul{list-style:none;margin:0;padding:6px;overflow-y:auto;flex:1}' +
    '.ih-pal li{display:flex;gap:10px;align-items:baseline;padding:9px 12px;border-radius:9px;cursor:pointer;font-size:14px;min-height:44px;align-items:center}' +
    '.ih-pal li[aria-selected=true]{background:#E1F5EE;color:#0F6E56}body.dark .ih-pal li[aria-selected=true]{background:#0d2a20;color:#4dd4a8}' +
    '.ih-pal li .t{flex:1;overflow-wrap:anywhere}.ih-pal li .g{font-size:11px;font-weight:600;opacity:.75;white-space:nowrap;border:1px solid rgba(127,127,127,.4);border-radius:99px;padding:1px 8px}' +
    '.ih-pal li mark{background:#FFF0A8;color:inherit;border-radius:2px}body.dark .ih-pal li mark{background:#5a4d10}' +
    '.ih-pal .h{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;opacity:.6;padding:8px 12px 2px;pointer-events:none;min-height:0}' +
    '.ih-pal .f{display:flex;gap:12px;flex-wrap:wrap;justify-content:space-between;padding:8px 14px;border-top:1px solid rgba(127,127,127,.25);font-size:11px;opacity:.75}' +
    '.ih-pal .f a{color:inherit}.ih-pal .e{padding:18px;text-align:center;opacity:.7;font-size:14px}' +
    '.ih-skip{position:absolute;left:8px;top:-60px;z-index:4000;background:#0F7A59;color:#fff;padding:10px 14px;border-radius:8px;font:600 14px sans-serif;text-decoration:none}.ih-skip:focus{top:8px}' +
    '@media(max-width:640px){#ih-pal-fab span.lbl,#ih-pal-fab kbd{display:none}#ih-pal-fab{width:48px;height:48px;padding:0;justify-content:center;font-size:18px}body.ih-has-bar #ih-pal-fab{bottom:84px}.ih-pal-back{padding:0}.ih-pal{max-width:none;max-height:100%;height:100%;border-radius:0}}' +
    '@media print{#ih-pal-fab,.ih-pal-back,.ih-skip{display:none!important}}';
  doc.head.appendChild(css);

  var fab = doc.createElement('button'); fab.id = 'ih-pal-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Search all questions (Ctrl+K)'); fab.title = 'Search all questions (Ctrl+K or /)';
  fab.innerHTML = '<span aria-hidden="true">🔍</span><span class="lbl">Search</span><kbd>Ctrl K</kbd>';
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) fab.querySelector('kbd').textContent = '⌘K';
  function mount() {
    doc.body.appendChild(fab);
    var main = doc.querySelector('.container,main'); if (main) { if (!main.id) main.id = 'ih-main'; var sk = doc.createElement('a'); sk.className = 'ih-skip'; sk.href = '#' + main.id; sk.textContent = 'Skip to content'; doc.body.insertBefore(sk, doc.body.firstChild); }
  }
  if (doc.body) mount(); else doc.addEventListener('DOMContentLoaded', mount);
  fab.onclick = function () { openPal(); };

  var back, input, list, foot;
  function build() {
    back = doc.createElement('div'); back.className = 'ih-pal-back'; back.hidden = true;
    var box = doc.createElement('div'); box.className = 'ih-pal'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Search all questions');
    input = doc.createElement('input'); input.type = 'text'; input.placeholder = 'Search all 3,700+ questions, pages and commands…'; input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-controls', 'ih-pal-list'); input.setAttribute('aria-label', 'Search'); input.autocomplete = 'off'; input.spellcheck = false;
    list = doc.createElement('ul'); list.id = 'ih-pal-list'; list.setAttribute('role', 'listbox');
    foot = doc.createElement('div'); foot.className = 'f'; foot.innerHTML = '<span>↑↓ move · Enter open · Esc close · <b>&gt;</b> commands</span><a id="ih-pal-ft" href="search.html">Full-text search ↗</a>';
    box.appendChild(input); box.appendChild(list); box.appendChild(foot); back.appendChild(box); doc.body.appendChild(back);
    back.addEventListener('mousedown', function (e) { if (e.target === back) closePal(); });
    input.addEventListener('input', function () { sel = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Enter') { e.preventDefault(); choose(sel); } else if (e.key === 'Escape') { e.preventDefault(); closePal(); }
      else if (e.key === 'Tab') { e.preventDefault(); move(e.shiftKey ? -1 : 1); }
    });
    list.addEventListener('mousemove', function (e) { var li = e.target.closest('li[data-i]'); if (li && +li.getAttribute('data-i') !== sel) { sel = +li.getAttribute('data-i'); paint(); } });
    list.addEventListener('click', function (e) { var li = e.target.closest('li[data-i]'); if (li) choose(+li.getAttribute('data-i')); });
  }
  function loadData(cb) {
    if (window.MOCK_INDEX) { data = window.MOCK_INDEX; return cb(); } if (loading) return; loading = true;
    var s = doc.createElement('script'); s.src = BASE + 'mock_data.js'; s.onload = function () { data = window.MOCK_INDEX; loading = false; cb(); }; s.onerror = function () { loading = false; render(); }; doc.head.appendChild(s);
  }
  function openPal() { if (open) return; if (!back) build(); open = true; lastFocus = doc.activeElement; back.hidden = false; doc.documentElement.style.overflow = 'hidden'; input.value = ''; sel = 0; render(); input.focus(); loadData(render); }
  function closePal() { if (!open) return; open = false; back.hidden = true; doc.documentElement.style.overflow = ''; if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }
  window.IHPalette = { open: openPal, close: closePal, _search: search };

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hl(text, toks) { var out = esc(text); toks.forEach(function (t) { if (t.length < 2) return; var re = new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'); out = out.replace(re, function (m, a, off, str) { return /&[a-z]*$/i.test(str.slice(0, off)) ? m : '<mark>' + a + '</mark>'; }); }); return out; }
  function norm(s) { return s.toLowerCase().replace(/[^a-z0-9+#.\/ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }

  function commands() {
    var c = [];
    c.push({ type: 'cmd', t: 'Toggle dark mode', run: function () { var b = doc.querySelector('#dm-btn,#dm,#theme,.dm-btn'); if (b) b.click(); } });
    if (window.IHPWA && window.IHPWA.canInstall && window.IHPWA.canInstall()) c.push({ type: 'cmd', t: 'Install InterviewHub as an app', run: function () { window.IHPWA.install(); } });
    if (window.IHPWA) c.push({ type: 'cmd', t: 'Download everything for offline use', run: function () { window.IHPWA.cacheAll(); } });
    c.push({ type: 'cmd', t: 'Start today\'s 10-minute drill', href: 'drill.html' });
    return c;
  }
  function search(q, d) {
    d = d || data; q = norm(q); var toks = q.split(' ').filter(Boolean), out = [];
    if (!d || !toks.length) return out; var P = window.IHP, st = P && P.load ? P.load() : null;
    for (var i = 0; i < d.q.length; i++) {
      var r = d.q[i], g = d.g[r[0]], title = r[2].toLowerCase(), hay = title + ' ' + g[1].toLowerCase() + ' ' + g[2], sc = 0, ok = true;
      for (var k = 0; k < toks.length; k++) {
        var t = toks[k], p = hay.indexOf(t); if (p < 0) { ok = false; break; }
        sc += title.indexOf(t) === 0 ? 4 : (title.indexOf(' ' + t) >= 0 ? 3 : (title.indexOf(t) >= 0 ? 2 : 1));
      }
      if (!ok) continue; if (toks.length > 1 && title.indexOf(q) >= 0) sc += 4;
      if (st && st.g[g[2]] && st.g[g[2]][r[1]]) { var rec = st.g[g[2]][r[1]]; if (rec.b) sc += 1.5; if (rec.s === 'weak') sc += 1; }
      sc -= title.length / 400; out.push({ type: 'q', s: sc, r: r, g: g });
    }
    out.sort(function (a, b) { return b.s - a.s; }); return out;
  }
  function render() {
    var raw = input ? input.value : '', cmdOnly = raw.charAt(0) === '>', q = cmdOnly ? raw.slice(1) : raw, toks = norm(q).split(' ').filter(Boolean); items = [];
    var html = '', idx = 0;
    function row(it, label, tag) { it.i = idx; items.push(it); html += '<li role="option" id="ih-opt-' + idx + '" data-i="' + idx + '"><span class="t">' + label + '</span>' + (tag ? '<span class="g">' + esc(tag) + '</span>' : '') + '</li>'; idx++; }
    function head(t) { html += '<li class="h" role="presentation">' + t + '</li>'; }
    if (!toks.length) {
      if (!cmdOnly && recent.length) { head('Recent'); recent.slice(0, 5).forEach(function (r) { row({ type: 'link', href: r.href }, esc(r.t), r.g); }); }
      if (!cmdOnly) { head('Go to'); PAGES.forEach(function (p) { row({ type: 'link', href: p[1] }, esc(p[0])); }); }
      head('Commands'); commands().forEach(function (c) { row(c, esc(c.t)); });
      var P = window.IHP; if (!cmdOnly && P && P.due) { var n = P.due().length; if (n) { head('Today'); row({ type: 'link', href: 'drill.html' }, n + ' card' + (n > 1 ? 's' : '') + ' due for review', 'Drill'); } }
    } else {
      var cm = commands().filter(function (c) { return toks.every(function (t) { return c.t.toLowerCase().indexOf(t) >= 0; }); });
      var pg = cmdOnly ? [] : PAGES.filter(function (p) { var h = (p[0] + ' ' + p[2]).toLowerCase(); return toks.every(function (t) { return h.indexOf(t) >= 0; }); });
      if (pg.length) { head('Pages'); pg.slice(0, 4).forEach(function (p) { row({ type: 'link', href: p[1] }, hl(p[0], toks)); }); }
      if (cm.length) { head('Commands'); cm.forEach(function (c) { row(c, hl(c.t, toks)); }); }
      if (!cmdOnly) {
        if (!data) { html += '<li class="e" role="presentation">Loading the question index…</li>'; }
        else { var res = search(q).slice(0, 40); if (res.length) { head('Questions (' + res.length + (res.length === 40 ? '+' : '') + ')'); res.forEach(function (x) { row({ type: 'q', href: x.g[0] + '#card-' + x.r[1], title: x.r[2], gname: x.g[1] }, hl(x.r[2], toks), x.g[1]); }); } else if (!pg.length && !cm.length) html += '<li class="e" role="presentation">No question title matches. Try the full-text search below.</li>'; }
      }
    }
    list.innerHTML = html; var ft = doc.getElementById('ih-pal-ft'); if (ft) ft.href = 'search.html' + (toks.length ? '?q=' + encodeURIComponent(q.trim()) : '');
    if (sel >= items.length) sel = Math.max(0, items.length - 1); paint();
  }
  function paint() { var lis = list.querySelectorAll('li[data-i]'); for (var i = 0; i < lis.length; i++) lis[i].setAttribute('aria-selected', String(+lis[i].getAttribute('data-i') === sel)); var cur = list.querySelector('li[aria-selected=true]'); if (cur) { input.setAttribute('aria-activedescendant', cur.id); if (cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' }); } }
  function move(d) { if (!items.length) return; sel = (sel + d + items.length) % items.length; paint(); }
  function choose(i) {
    var it = items[i]; if (!it) return;
    if (it.type === 'q') { recent = [{ href: it.href, t: it.title, g: it.gname }].concat(recent.filter(function (r) { return r.href !== it.href; })).slice(0, 8); try { localStorage.setItem('ih_pal_recent', JSON.stringify(recent)); } catch (e) {} }
    closePal();
    if (it.run) { it.run(); return; }
    var cur = location.pathname.split('/').pop() || 'index.html', tgt = it.href.split('#')[0].split('?')[0];
    location.href = it.href; if (cur === tgt && it.href.indexOf('#') >= 0) setTimeout(function () { location.reload(); }, 0);
  }
  doc.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open ? closePal() : openPal(); }
    else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !open) { e.preventDefault(); openPal(); }
    else if (e.key === 'Escape' && open) closePal();
  });
})();
