// node tests/progress.test.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const P = require('../progress.js'); const D = require('../drill_core.js');
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(fs.readFileSync('mock_data.js', 'utf8'), sb); const index = sb.window.MOCK_INDEX;
let fails = 0; const t = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { fails++; console.log('FAIL', n, e.message); } };
const T0 = Date.UTC(2026, 11, 15, 12); const d0 = P.today(T0);
t('schedule: again/hard/good/easy', () => {
  let r = P.schedule(null, 2, T0); assert.equal(r.ivl, 1); assert.equal(r.due, d0 + 1); assert.equal(r.reps, 1);
  r = P.schedule(r, 2, T0); assert.equal(r.ivl, 3); assert.equal(r.s, 'known'); r = P.schedule(r, 2, T0); assert.ok(r.ivl >= 7, 'ivl ' + r.ivl);
  const a = P.schedule(r, 0, T0); assert.equal(a.ivl, 0); assert.equal(a.s, 'weak'); assert.equal(a.due, d0); assert.ok(a.ease < r.ease);
  const e = P.schedule(null, 3, T0); assert.ok(e.ivl >= 4 && e.s === 'known'); assert.ok(P.schedule(null, 1, T0).ivl >= 1);
  for (let i = 0, x = null; i < 30; i++) { x = P.schedule(x, 0, T0); assert.ok(x.ease >= 1.3); }
});
t('interval labels', () => { assert.equal(P.ivlLabel(0), '<1d'); assert.equal(P.ivlLabel(5), '5d'); assert.equal(P.ivlLabel(60), '2mo'); });
t('store: rate/due/weak/bookmarks/stats', () => {
  P._setStore(null); P.rate('helm', 1, 0, T0); P.rate('helm', 2, 2, T0); P.set('helm', 3, { b: 1 }); P.set('kubernetes', 5, { s: 'weak', due: d0 - 2, seen: 1 });
  assert.equal(P.get('helm', 1).s, 'weak'); assert.equal(P.get('helm', 2).s !== 'weak', true);
  const due = P.due(T0).map(x => x.key + x.n); assert.ok(due.includes('helm1') && due.includes('kubernetes5') && !due.includes('helm2'), due.join());
  assert.equal(due[0], 'kubernetes5', 'most overdue first'); assert.equal(P.weak().length, 2); assert.equal(P.bookmarks().length, 1);
  const s = P.stats('helm', 150); assert.equal(s.total, 150); assert.equal(s.weak, 1); assert.equal(s.bookmarks, 1);
  P.set('helm', 3, { b: null }); assert.equal(P.get('helm', 3), null, 'empty record removed');
});
t('streak', () => {
  P._setStore(null); const st = P.load(); for (const off of [0, 1, 2, 4]) st.log[P.dayStr(d0 - off)] = 3;
  let s = P.streak(T0); assert.equal(s.current, 3); assert.ok(s.doneToday); assert.equal(s.best, 3);
  delete st.log[P.dayStr(d0)]; s = P.streak(T0); assert.equal(s.current, 2); assert.ok(!s.doneToday, 'continues from yesterday');
  delete st.log[P.dayStr(d0 - 1)]; s = P.streak(T0); assert.equal(s.current, 0);
});
t('daily queue: size, no dupes, spoken only, due first', () => {
  P._setStore(null); const st = P.load(); P.set('helm', 7, { s: 'weak', due: d0 - 1, seen: 1 }); P.set('kubernetes', 9, { s: 'known', due: d0, seen: 1, ivl: 3 }); P.set('aws', 4, { s: 'known', due: d0 + 5, seen: 1 });
  const q = D.buildDaily(index, st, { day: '2026-12-15', todayNum: d0, size: 10 }); assert.equal(q.length, 10); assert.equal(new Set(q.map(x => x.key + ':' + x.n)).size, 10);
  assert.deepEqual(q.slice(0, 2).map(x => x.key + x.n).sort(), ['helm7', 'kubernetes9']); assert.equal(q[0].kind, 'weak'); assert.ok(!q.some(x => x.key === 'aws' && x.n === 4));
  const sp = new Set(index.q.filter(r => r[5]).map(r => index.g[r[0]][2] + ':' + r[1])); q.filter(x => x.kind === 'new').forEach(x => assert.ok(sp.has(x.key + ':' + x.n)));
  assert.equal(JSON.stringify(q), JSON.stringify(D.buildDaily(index, st, { day: '2026-12-15', todayNum: d0, size: 10 })), 'deterministic per day');
  assert.notEqual(JSON.stringify(q), JSON.stringify(D.buildDaily(index, st, { day: '2026-12-16', todayNum: d0, size: 10 })));
  const guides = new Set(q.filter(x => x.kind === 'new').map(x => x.key)); assert.ok(guides.size >= 4, 'interleaves guides: ' + guides.size);
});
t('daily queue: focus + exhausted', () => {
  P._setStore(null); const st = P.load(); const q = D.buildDaily(index, st, { day: 'x', todayNum: d0, size: 10, focus: { helm: true } }); assert.ok(q.length === 10 && q.every(x => x.key === 'helm'));
  const all = {}; index.q.forEach(r => { const k = index.g[r[0]][2]; (all[k] = all[k] || {})[r[1]] = { s: 'known', seen: 1, due: d0 + 30, ivl: 30 }; }); const none = D.buildDaily(index, { g: all }, { day: 'x', todayNum: d0, size: 10 }); assert.equal(none.length, 0);
});
t('modes', () => {
  P._setStore(null); const st = P.load(); P.set('helm', 1, { s: 'weak' }); P.set('helm', 2, { b: 1 });
  assert.equal(D.buildMode(index, st, 'weak', {}).length, 1); assert.equal(D.buildMode(index, st, 'bm', {}).length, 1);
  const g = D.buildMode(index, st, 'guide', { g: 'helm' }); assert.ok(g.length >= 140 && g.every(x => x.key === 'helm')); assert.equal(D.buildMode(index, st, 'random', { limit: 10 }).length, 10);
});
console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
