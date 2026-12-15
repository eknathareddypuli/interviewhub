/* Daily-drill queue builder. Pure functions (browser: window.IHDrill, Node: module.exports). */
(function (root) {
  'use strict';
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function seedOf(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* index: window.MOCK_INDEX ({g:[[file,name,key,kind]], q:[[gi,n,title,inTitle,inBody,spoken]]})
     store: IHP-like { g: { key: { n: rec } } }  ;  opts: { day:'YYYY-MM-DD', todayNum, size, maxNew, focus:{key:true}|null } */
  function buildDaily(index, store, opts) {
    var size = opts.size || 10, maxNew = opts.maxNew == null ? 5 : opts.maxNew, t = opts.todayNum, rnd = mulberry32(seedOf(opts.day || 'x'));
    var focus = opts.focus, items = [], used = {};
    function inFocus(key) { return !focus || focus[key]; }
    var byKey = {}; index.q.forEach(function (r) { var key = index.g[r[0]][2]; (byKey[key] = byKey[key] || []).push(r); });
    var due = [];
    Object.keys(store.g || {}).forEach(function (k) { Object.keys(store.g[k]).forEach(function (n) { var rec = store.g[k][n]; if (rec && rec.due != null && rec.due <= t) due.push({ key: k, n: +n, over: t - rec.due, weak: rec.s === 'weak' }); }); });
    due.sort(function (a, b) { return (b.weak - a.weak) || (b.over - a.over) || (a.key < b.key ? -1 : 1) || (a.n - b.n); });
    due.forEach(function (d) { if (items.length < size && !used[d.key + ':' + d.n]) { used[d.key + ':' + d.n] = 1; items.push({ key: d.key, n: d.n, kind: d.weak ? 'weak' : 'review' }); } });
    // new cards, round-robin across focus guides; first up to maxNew, then top up to the session size
    var fresh = {}, keys = Object.keys(byKey).filter(inFocus).sort();
    keys.forEach(function (k) { fresh[k] = shuffle(byKey[k].filter(function (r) { var rec = store.g && store.g[k] && store.g[k][r[1]]; return r[5] && !(rec && (rec.seen || rec.s || rec.due != null)); }), rnd); });
    var order = shuffle(keys, rnd), guard = 0;
    while (items.length < size && guard++ < 5000) {
      var progressed = false;
      for (var i = 0; i < order.length && items.length < size; i++) { var q = fresh[order[i]].shift(); if (q) { var id = order[i] + ':' + q[1]; if (!used[id]) { used[id] = 1; items.push({ key: order[i], n: q[1], kind: 'new' }); progressed = true; } } }
      if (!progressed) break;
    }
    return items;
  }

  /* simple modes: guide / weak / bookmarks / random -> list of {key,n} */
  function buildMode(index, store, mode, o) {
    o = o || {}; var rnd = mulberry32(seedOf((o.day || '') + mode + (o.g || '') + (o.salt || 0))), out = [];
    var rows = index.q.map(function (r) { return { key: index.g[r[0]][2], n: r[1], sp: r[5] }; });
    if (mode === 'guide') out = rows.filter(function (x) { return x.key === o.g && x.sp; });
    else if (mode === 'weak') out = rows.filter(function (x) { var r = store.g[x.key] && store.g[x.key][x.n]; return r && r.s === 'weak'; });
    else if (mode === 'bm') out = rows.filter(function (x) { var r = store.g[x.key] && store.g[x.key][x.n]; return r && r.b; });
    else out = rows.filter(function (x) { return x.sp; });
    out = shuffle(out, rnd); if (o.limit) out = out.slice(0, o.limit);
    return out.map(function (x) { return { key: x.key, n: x.n, kind: mode }; });
  }
  var api = { buildDaily: buildDaily, buildMode: buildMode, seedOf: seedOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IHDrill = api;
})(typeof window !== 'undefined' ? window : globalThis);
