/* InterviewHub progress store + guide-page controls.
 * Data lives only in this browser (localStorage 'ih_prog_v1'). Nothing is uploaded.
 * Shared by drill.html, index.html, mock.html and every guide page.
 *
 * Record per question: { s:'known'|'weak', b:1 (bookmark), note:'', seen:1, due:epochDay, ivl:days, ease, reps, last:epochDay }
 * Scheduling is a simplified SM-2: Again(0) / Hard(1) / Good(2) / Easy(3).
 */
(function (root) {
  'use strict';
  var KEY = 'ih_prog_v1';
  var DAY = 86400000;
  var mem = null;

  function today(now) { var d = new Date(now == null ? Date.now() : now); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY); }
  function dayStr(n) { return new Date(n * DAY).toISOString().slice(0, 10); }
  function blank() { return { v: 1, g: {}, log: {}, daily: null }; }
  function load() {
    if (mem) return mem;
    try { var raw = root.localStorage && root.localStorage.getItem(KEY); mem = raw ? JSON.parse(raw) : blank(); } catch (e) { mem = blank(); }
    if (!mem || typeof mem !== 'object' || !mem.g) mem = blank(); if (!mem.log) mem.log = {};
    return mem;
  }
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} try { root.dispatchEvent && root.dispatchEvent(new Event('ih-progress')); } catch (e) {} }
  function reset() { mem = blank(); save(); }
  function _setStore(obj) { mem = obj && obj.g ? obj : blank(); }

  function get(key, n) { var g = load().g[key]; return (g && g[n]) || null; }
  function set(key, n, patch) {
    var s = load(), g = s.g[key] || (s.g[key] = {}), r = g[n] || (g[n] = {});
    Object.keys(patch).forEach(function (k) { if (patch[k] === null || patch[k] === undefined || patch[k] === false || patch[k] === '') delete r[k]; else r[k] = patch[k]; });
    if (!Object.keys(r).length) delete g[n];
    save(); return g[n] || null;
  }

  // ---- scheduling ----
  function schedule(rec, grade, now) {
    var t = today(now), r = rec ? JSON.parse(JSON.stringify(rec)) : {}, ease = r.ease || 2.5, ivl = r.ivl || 0, reps = r.reps || 0;
    if (grade <= 0) { reps = 0; ivl = 0; ease = Math.max(1.3, ease - 0.2); r.s = 'weak'; }
    else if (grade === 1) { reps = Math.max(1, reps); ivl = Math.max(1, Math.round((ivl || 1) * 1.2)); ease = Math.max(1.3, ease - 0.15); r.s = 'weak'; }
    else if (grade === 2) { reps += 1; ivl = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(Math.max(ivl, 1) * ease); if (ivl >= 3) r.s = 'known'; else if (r.s === 'weak' && reps >= 2) r.s = 'known'; }
    else { reps += 1; ivl = Math.max(4, Math.round(Math.max(ivl, 1) * ease * 1.3)); ease = Math.min(3, ease + 0.15); r.s = 'known'; }
    r.ivl = ivl; r.ease = Math.round(ease * 100) / 100; r.reps = reps; r.last = t; r.due = t + ivl; r.seen = 1;
    return r;
  }
  function preview(rec, grade, now) { return schedule(rec, grade, now).ivl; }
  function rate(key, n, grade, now) {
    var s = load(), g = s.g[key] || (s.g[key] = {}); g[n] = schedule(g[n], grade, now);
    var d = dayStr(today(now)); s.log[d] = (s.log[d] || 0) + 1; save(); return g[n];
  }
  function ivlLabel(d) { return d <= 0 ? '<1d' : d < 30 ? d + 'd' : d < 365 ? Math.round(d / 30) + 'mo' : (Math.round(d / 36.5) / 10) + 'y'; }

  // ---- queries ----
  function all() { var out = [], s = load(); Object.keys(s.g).forEach(function (k) { Object.keys(s.g[k]).forEach(function (n) { out.push({ key: k, n: +n, rec: s.g[k][n] }); }); }); return out; }
  function due(now) { var t = today(now); return all().filter(function (x) { return x.rec.due != null && x.rec.due <= t; }).sort(function (a, b) { return a.rec.due - b.rec.due; }); }
  function weak() { return all().filter(function (x) { return x.rec.s === 'weak'; }); }
  function bookmarks() { return all().filter(function (x) { return x.rec.b; }); }
  function stats(key, total) {
    var g = load().g[key] || {}, k = 0, w = 0, b = 0, sn = 0; Object.keys(g).forEach(function (n) { var r = g[n]; if (r.s === 'known') k++; else if (r.s === 'weak') w++; if (r.b) b++; if (r.seen || r.s) sn++; });
    return { known: k, weak: w, bookmarks: b, seen: sn, total: total || 0, pct: total ? Math.round(k / total * 100) : 0 };
  }
  function streak(now) {
    var s = load(), t = today(now), n = 0, d = t;
    if (!s.log[dayStr(t)]) d = t - 1;           // today not done yet: streak continues from yesterday
    while (s.log[dayStr(d)]) { n++; d--; }
    var best = 0, run = 0, days = Object.keys(s.log).sort(), prev = null;
    days.forEach(function (x) { var v = Math.floor(Date.parse(x) / DAY); run = prev != null && v === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = v; });
    return { current: n, best: Math.max(best, n), doneToday: !!s.log[dayStr(t)], todayCount: s.log[dayStr(t)] || 0 };
  }
  function lastDays(n, now) { var s = load(), t = today(now), out = []; for (var i = n - 1; i >= 0; i--) out.push({ day: dayStr(t - i), n: s.log[dayStr(t - i)] || 0 }); return out; }
  function markWeakFromMock(key, n) { var r = get(key, n); if (r && (r.s === 'known')) return; set(key, n, { s: 'weak', due: r && r.due != null ? Math.min(r.due, today()) : today(), seen: 1 }); }

  var api = { KEY: KEY, today: today, dayStr: dayStr, load: load, save: save, reset: reset, get: get, set: set, schedule: schedule, preview: preview, rate: rate, ivlLabel: ivlLabel, all: all, due: due, weak: weak, bookmarks: bookmarks, stats: stats, streak: streak, lastDays: lastDays, markWeakFromMock: markWeakFromMock, _setStore: _setStore };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.IHP = api;

  // ================= guide page UI =================
  var file = (root.location && root.location.pathname.split('/').pop()) || '';
  if (!/_guide\.html$/.test(file)) return;
  var key = file.replace(/\.html$/, '').replace(/_interview_guide$|_guide$/, '');
  var doc = root.document;

  var st = doc.createElement('style');
  st.textContent =
    '.ih-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:12px 0 4px;padding-top:10px;border-top:1px dashed rgba(127,127,127,.35)}' +
    '.ih-b{font:inherit;font-size:12px;font-weight:600;padding:5px 11px;min-height:32px;border-radius:8px;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;cursor:pointer}' +
    '.ih-b:hover{border-color:#0F7A59}.ih-b.on.k{background:#E1F5EE;border-color:#0F7A59;color:#085041}.ih-b.on.w{background:#FAEEDA;border-color:#C98A1B;color:#854F0B}.ih-b.on.s{background:#FFF4CC;border-color:#D6A800;color:#7A5B00}' +
    'body.dark .ih-b.on.k{background:#0d2a20;color:#4dd4a8}body.dark .ih-b.on.w{background:#2a2210;color:#e0a64a}body.dark .ih-b.on.s{background:#2a2510;color:#e8c84a}' +
    '.ih-note{width:100%;font:inherit;font-size:13px;padding:8px 10px;border:1px solid rgba(127,127,127,.4);border-radius:8px;background:transparent;color:inherit;min-height:64px;margin-top:6px}' +
    '.ih-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-left:6px;vertical-align:middle}.ih-known .ih-dot{background:#0F7A59}.ih-weak .ih-dot{background:#D08A1F}' +
    '.ih-star{color:#D6A800;margin-left:4px;font-size:13px}' +
    '.ih-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;font-size:12px}' +
    '.ih-top .pill{padding:3px 10px;border-radius:99px;border:1px solid rgba(127,127,127,.35)}' +
    '.ih-top a.ih-b{text-decoration:none;display:inline-flex;align-items:center}' +
    '.ih-f-weak #qList .q-card:not(.ih-weak),.ih-f-bm #qList .q-card:not(.ih-bm),.ih-f-new #qList .q-card.ih-seen{display:none}' +
    '@media print{.ih-bar,.ih-top,.ih-dot,.ih-star{display:none!important}}';
  doc.head.appendChild(st);

  function nOf(card) {
    var m = /^card-(\d+)$/.exec(card.id || ''); if (m) return +m[1];
    var q = card.querySelector('.q-num'); if (q) { var d = /(\d+)/.exec(q.textContent); if (d) return +d[1]; }
    var b = card.querySelector('[id^="b"]'); if (b) { var e = /^b(\d+)$/.exec(b.id); if (e) return +e[1]; }
    return null;
  }
  function paint(card, n) {
    var r = get(key, n) || {};
    card.classList.toggle('ih-known', r.s === 'known'); card.classList.toggle('ih-weak', r.s === 'weak'); card.classList.toggle('ih-bm', !!r.b); card.classList.toggle('ih-seen', !!(r.seen || r.s));
    var t = card.querySelector('.q-title'); if (!t) return;
    var dot = t.querySelector('.ih-dot'), star = t.querySelector('.ih-star');
    if ((r.s) && !dot) { dot = doc.createElement('i'); dot.className = 'ih-dot'; dot.title = r.s === 'known' ? 'Marked known' : 'Marked weak'; t.appendChild(dot); } else if (!r.s && dot) dot.remove();
    if (r.b && !star) { star = doc.createElement('span'); star.className = 'ih-star'; star.textContent = '★'; star.setAttribute('aria-label', 'Bookmarked'); t.appendChild(star); } else if (!r.b && star) star.remove();
    var bar = card.querySelector('.ih-bar'); if (bar) {
      bar.querySelector('.k').classList.toggle('on', r.s === 'known'); bar.querySelector('.w').classList.toggle('on', r.s === 'weak'); bar.querySelector('.s').classList.toggle('on', !!r.b);
      bar.querySelector('.k').setAttribute('aria-pressed', r.s === 'known'); bar.querySelector('.w').setAttribute('aria-pressed', r.s === 'weak'); bar.querySelector('.s').setAttribute('aria-pressed', !!r.b);
    }
  }
  function build(card) {
    if (card.dataset.ihp) return; var n = nOf(card); if (n == null) return; card.dataset.ihp = '1';
    var body = card.querySelector('.q-body') || card; var bar = doc.createElement('div'); bar.className = 'ih-bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Track this question');
    function btn(cls, txt, title) { var b = doc.createElement('button'); b.type = 'button'; b.className = 'ih-b ' + cls; b.textContent = txt; b.title = title; return b; }
    var k = btn('k', '✓ I know this', 'Mark as known'), w = btn('w', '⚑ Need practice', 'Add to your weak list (comes back in the daily drill)'), s = btn('s', '★ Save', 'Bookmark'), nt = btn('n', '✎ Note', 'Add a private note');
    k.onclick = function () { var r = get(key, n) || {}; if (r.s === 'known') set(key, n, { s: null }); else { var due = Math.max(r.due || 0, IHPday() + 3); set(key, n, { s: 'known', seen: 1, due: due, ivl: Math.max(3, r.ivl || 0), last: IHPday() }); } paint(card, n); updTop(); };
    w.onclick = function () { var r = get(key, n) || {}; if (r.s === 'weak') set(key, n, { s: null }); else set(key, n, { s: 'weak', seen: 1, due: IHPday(), ivl: 0, last: IHPday() }); paint(card, n); updTop(); };
    s.onclick = function () { var r = get(key, n) || {}; set(key, n, { b: r.b ? null : 1 }); paint(card, n); updTop(); };
    var ta = doc.createElement('textarea'); ta.className = 'ih-note'; ta.hidden = true; ta.placeholder = 'Your private note (stays on this device)…'; ta.setAttribute('aria-label', 'Note for question ' + n);
    ta.value = (get(key, n) || {}).note || ''; if (ta.value) ta.hidden = false;
    nt.onclick = function () { ta.hidden = !ta.hidden; if (!ta.hidden) ta.focus(); };
    ta.oninput = function () { set(key, n, { note: ta.value.trim() || null }); };
    [k, w, s, nt].forEach(function (b) { bar.appendChild(b); }); bar.appendChild(ta); body.appendChild(bar);
    var hdr = card.querySelector('.q-header'); if (hdr) hdr.addEventListener('click', function () { if (!(get(key, n) || {}).seen) set(key, n, { seen: 1 }); paint(card, n); }, true);
    paint(card, n);
  }
  function IHPday() { return today(); }
  var top = null, total = 0;
  function guideTotal() { var m = /(\d+)\s*questions/i.exec((doc.querySelector('header') || {}).textContent || '') || /\((\d+)\s*Q/.exec(doc.title); return m ? +m[1] : 0; }
  function updTop() {
    if (!top) return; total = total || guideTotal(); var s = stats(key, total);
    top.querySelector('.p-k').textContent = '✓ ' + s.known + (total ? ' / ' + total : '') + ' known'; top.querySelector('.p-w').textContent = '⚑ ' + s.weak + ' weak'; top.querySelector('.p-b').textContent = '★ ' + s.bookmarks + ' saved';
    var dc = due().filter(function (x) { return x.key === key; }).length; top.querySelector('.p-d').textContent = dc ? dc + ' due today' : '';
  }
  function setFilter(f) {
    ['ih-f-weak', 'ih-f-bm', 'ih-f-new'].forEach(function (c) { doc.body.classList.remove(c); }); if (f) doc.body.classList.add('ih-f-' + f);
    top.querySelectorAll('.ih-flt').forEach(function (b) { var on = b.getAttribute('data-f') === (f || ''); b.classList.toggle('on', on); b.classList.toggle('k', on); b.setAttribute('aria-pressed', on); });
  }
  function buildTop() {
    var anchor = doc.querySelector('.search-bar') || doc.querySelector('.container > *'); if (!anchor || top) return;
    top = doc.createElement('div'); top.className = 'ih-top'; top.setAttribute('aria-label', 'Your progress in this guide');
    function pill(c) { var p = doc.createElement('span'); p.className = 'pill ' + c; return p; }
    top.appendChild(pill('p-k')); top.appendChild(pill('p-w')); top.appendChild(pill('p-b')); top.appendChild(pill('p-d'));
    [['', 'All'], ['weak', 'Weak'], ['bm', 'Saved'], ['new', 'Unseen']].forEach(function (f) { var b = doc.createElement('button'); b.type = 'button'; b.className = 'ih-b ih-flt'; b.setAttribute('data-f', f[0]); b.textContent = f[1]; b.onclick = function () { setFilter(f[0]); }; top.appendChild(b); });
    var d = doc.createElement('a'); d.className = 'ih-b'; d.href = 'drill.html?mode=guide&g=' + key; d.textContent = '⚡ Flashcards'; d.title = 'Flashcard drill for this guide'; top.appendChild(d);
    anchor.parentNode.insertBefore(top, anchor); setFilter(''); updTop(); doc.documentElement.classList.add('ih-top-ready');
  }
  setTimeout(function () { doc.documentElement.classList.add('ih-top-ready'); }, 3000);
  function scan() { var cards = doc.querySelectorAll('.q-card'); for (var i = 0; i < cards.length; i++) build(cards[i]); buildTop(); }
  var mo = new MutationObserver(function () { clearTimeout(scan.t); scan.t = setTimeout(scan, 30); });
  function init() { var list = doc.getElementById('qList') || doc.body; mo.observe(list, { childList: true, subtree: true }); scan(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
  root.addEventListener('storage', function (e) { if (e.key === KEY) { mem = null; doc.querySelectorAll('.q-card').forEach(function (c) { var n = nOf(c); if (n != null) paint(c, n); }); updTop(); } });
})(typeof window !== 'undefined' ? window : globalThis);
