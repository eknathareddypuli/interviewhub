// node tests/mock_engine.test.mjs   (run from repo root)
import fs from 'node:fs'; import vm from 'node:vm'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url); const E = require('../mock_engine.js');
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(fs.readFileSync('mock_data.js', 'utf8'), sb);
const index = sb.window.MOCK_INDEX, skills = E.compileVocab(sb.window.MOCK_VOCAB);
let fails = 0; const t = (n, f) => { try { f(); console.log('PASS', n); } catch (e) { fails++; console.log('FAIL', n, e.message); } };
const JD = `Senior Platform Engineer\n7+ years. Kubernetes, Terraform, AWS EKS, Helm, Prometheus, CI/CD with GitHub Actions, Python automation, incident response and on-call.`;
const act = {}; E.skillMentions(JD, skills).forEach((n, i) => { if (n) act[i] = { r: 0, j: n, on: true }; });
t('jd skills detected', () => { const l = Object.keys(act).map(i => skills[i].label); for (const s of ['Kubernetes', 'Terraform', 'Helm']) assert.ok(l.includes(s), s + ' in ' + l); assert.ok(Object.keys(act).length >= 6); });
t('seniority + title', () => { assert.equal(E.seniority(JD), 'senior'); assert.equal(E.jdTitle(JD), 'Senior Platform Engineer'); });
for (const f of Object.keys(E.FORMATS)) t('plan ' + f, () => {
  const p = E.buildPlan(index, skills, act, f, 7, { seniority: 'senior' }); const mix = E.FORMATS[f].mix; const want = mix.tech + mix.scn + mix.beh;
  assert.ok(p.items.length >= want, `items ${p.items.length} < ${want}`); assert.equal(new Set(p.items.map(x => x.qi)).size, p.items.length, 'dupes');
  const k = {}; p.items.forEach(x => k[x.kind] = (k[x.kind] || 0) + 1); assert.ok((k.beh || 0) >= mix.beh); assert.ok((k.tech || 0) >= mix.tech);
  if (f === 'screen') assert.ok(p.items.slice(0, 3).some(x => x.skills.some(s => act[s])), 'JD-relevant first');
});
t('plan differs by seed', () => { const a = E.buildPlan(index, skills, act, 'deep', 1).items.map(x => x.qi).join(), b = E.buildPlan(index, skills, act, 'deep', 2).items.map(x => x.qi).join(); assert.notEqual(a, b); });
t('plan without skills still works', () => { const p = E.buildPlan(index, skills, {}, 'screen', 3); assert.ok(p.items.length >= 6); });
const model = 'A Kubernetes Deployment manages ReplicaSets and performs rolling updates. Use readiness probes, maxUnavailable and maxSurge, then roll back with kubectl rollout undo if the new version fails. Monitor error rate with Prometheus alerts.';
const good = 'A Deployment manages ReplicaSets so Kubernetes can do rolling updates. First I set maxSurge and maxUnavailable so capacity never drops, because a bad version should not take traffic. I add readiness probes so pods only get traffic when healthy. If error rate goes up in Prometheus I run kubectl rollout undo for a fast rollback. For example, in production we cut failed deploys by 40 percent with canary steps. The trade-off is slower releases versus a smaller blast radius. Finally I add alerts on error rate and write a runbook.';
const bad = 'um so basically i think it is like you know um a thing that runs pods and uh it just updates them basically';
const gA = E.analyze({ transcript: good, durationSec: 50, kind: 'tech', model, skills }), bA = E.analyze({ transcript: bad, durationSec: 20, kind: 'tech', model, skills });
t('good > bad', () => { assert.ok(gA.pct >= 70, 'good ' + gA.pct); assert.ok(bA.pct <= 35, 'bad ' + bA.pct); assert.ok(gA.pct - bA.pct >= 35); });
t('fillers counted', () => { assert.ok(bA.metrics.fillerTotal >= 6, bA.metrics.fillerTotal); assert.ok(bA.metrics.hedgedOpening); assert.equal(gA.metrics.fillerTotal, 0); });
t('wpm', () => { assert.ok(gA.metrics.wpm > 100 && gA.metrics.wpm < 200, gA.metrics.wpm); });
t('coverage lists', () => { assert.ok(gA.covered.length > bA.covered.length); assert.ok(bA.missed.length >= 5); assert.ok(gA.tips.length < 2); assert.ok(bA.tips.length >= 1); });
t('empty transcript safe', () => { const a = E.analyze({ transcript: '', durationSec: 0, kind: 'tech', model, skills }); assert.equal(a.pct, 0); assert.ok(a.tips[0].includes('empty')); });
t('typed answer (no duration)', () => { const a = E.analyze({ transcript: good, durationSec: 0, kind: 'tech', model, skills }); assert.equal(a.metrics.wpm, null); assert.ok(a.pct >= 60); });
const star = 'At my last company our team had a recurring outage during peak traffic. My role was to own reliability for the checkout service. I decided to add load shedding, I built a canary pipeline and I wrote the runbook. As a result incidents dropped by 70 percent and we shipped faster. I learned to involve product earlier and next time I would add chaos tests.';
t('STAR behavioral', () => { const a = E.analyze({ transcript: star, durationSec: 55, kind: 'beh', model: '', skills }); assert.equal(a.metrics.starHits, 4); assert.ok(a.pct >= 65, a.pct); const w = E.analyze({ transcript: 'We worked together as a team and it went fine in the end I guess and everyone was happy with how it all worked out for us', durationSec: 30, kind: 'beh', skills }); assert.ok(w.pct < a.pct - 25); assert.ok(w.tips.some(x => /STAR|Say "I"/.test(x))); });
t('long pauses penalised', () => { const a = E.analyze({ transcript: good, durationSec: 62, kind: 'tech', model, skills, longPauses: 5 }), b = E.analyze({ transcript: good, durationSec: 62, kind: 'tech', model, skills, longPauses: 0 }); assert.ok(a.scores.communication <= b.scores.communication); assert.ok(a.tips.some(x => /silences/.test(x))); });
t('session summary + gaps + plan', () => {
  const plan = E.buildPlan(index, skills, act, 'screen', 5, { seniority: 'senior' });
  const items = plan.items.map((x, i) => ({ ...x, transcript: i % 2 ? good : bad, analysis: i < 5 ? E.analyze({ transcript: i % 2 ? good : bad, durationSec: i % 2 ? 62 : 20, kind: x.kind === 'beh' ? 'beh' : 'tech', model, skills }) : null }));
  const session = { title: 'x', format: 'screen', label: 'x', items, skillsActive: act };
  const s = E.summarize(session, index, skills);
  assert.equal(s.answered, 5); assert.ok(s.pct > 0 && s.pct < 100); assert.ok(s.bySkill.length === Object.keys(act).length);
  assert.ok(s.bySkill.some(x => x.status === 'untested' || x.status === 'weak')); assert.ok(s.plan.length >= 2, 'plan days ' + s.plan.length);
  assert.equal(s.plan[s.plan.length - 1].focus, 'Re-test'); assert.ok(s.plan[0].qs.length >= 3);
  const asked = new Set(items.map(x => x.qi)); s.plan.forEach(d => d.qs.forEach(q => assert.ok(!asked.has(q.qi), 'already asked in plan')));
  assert.ok(E.reportText(session, s).includes('7-day plan')); assert.ok(E.promptFor(session, s).includes('Transcript:'));
});
t('summary with nothing answered', () => { const s = E.summarize({ items: [{ qi: 0, skills: [], q: 'x' }], skillsActive: {} }, index, skills); assert.equal(s.answered, 0); });

// ---- v2: incident simulation, trend, video review
vm.runInContext(fs.readFileSync('mock_scenarios.js', 'utf8'), sb); const SC = sb.window.MOCK_SCENARIOS;
t('scenario data integrity', () => {
  assert.ok(SC.length >= 8); const ids = new Set();
  for (const sc of SC) { assert.ok(!ids.has(sc.id)); ids.add(sc.id); assert.equal(sc.stages.length, 4, sc.id); assert.ok(sc.intro.length > 40);
    for (const l of sc.sk) assert.ok(skills.some(x => x.label === l), 'unknown skill ' + l);
    for (const st of sc.stages) { assert.ok(st.p.endsWith('?') && st.e.length >= 6 && st.m.length > 200, sc.id + ': ' + st.p);
      const a = E.analyze({ transcript: st.m, durationSec: 60, kind: 'scn', terms: st.e, skills }); assert.ok(a.metrics.coverage >= 0.5, sc.id + ' model covers its own terms ' + a.metrics.coverage); } }
});
t('incident plan', () => {
  const p = E.buildPlan(index, skills, act, 'incident', 11, { seniority: 'senior', scenarios: SC }); assert.equal(p.items.length, 8);
  assert.equal(new Set(p.items.map(x => x.scn.id)).size, 2); assert.deepEqual(p.items.slice(0, 4).map(x => x.scn.stage), [1, 2, 3, 4]);
  assert.ok(p.items[0].scn.intro && !p.items[1].scn.intro); assert.equal(new Set(p.items.map(x => x.qi)).size, 8);
  const lab = p.items.flatMap(x => x.skills).map(i => skills[i].label); assert.ok(lab.some(l => /Kubernetes|Terraform|Prometheus|AWS/.test(l)), 'JD-relevant scenario chosen');
  const p2 = E.buildPlan(index, skills, {}, 'incident', 12, { scenarios: SC }); assert.equal(p2.items.length, 8);
});
t('terms override scores a scenario answer', () => {
  const st = SC[0].stages[0], ans = 'First I check severity and declare an incident, appoint an incident commander and look at the dashboard and the recent deploy. Because a deploy is the likely cause, I keep rollback ready, post to the status page and communicate the blast radius to customers. For example we did this last quarter in two minutes.';
  const a = E.analyze({ transcript: ans, durationSec: 50, kind: 'scn', terms: st.e, skills }), b = E.analyze({ transcript: 'I would look at it and see what is wrong with the system and fix things as needed.', durationSec: 15, kind: 'scn', terms: st.e, skills });
  assert.ok(a.pct > b.pct + 25, a.pct + ' vs ' + b.pct); assert.deepEqual(a.terms, st.e.slice(0, 14));
});
t('trend across sessions', () => {
  const mk = (score, fmt, t0) => { const sess = { items: [{ qi: 1, skills: [], q: 'x', kind: 'tech', analysis: { pct: score, scores: { structure: 1, depth: 1, tradeoffs: 1, evidence: 1, communication: 1 } } }], skillsActive: {}, format: fmt }; return { t: t0, score, format: fmt, session: sess }; };
  const hist = [mk(70, 'screen', 3), mk(50, 'deep', 2), mk(40, 'screen', 1)];
  const tr = E.trend(hist, index, skills); assert.deepEqual(tr.points.map(p => p.score), [40, 50, 70]); assert.equal(tr.change, 30); assert.equal(tr.best, 70); assert.ok(tr.points[0].dims);
  const f = E.trend(hist, index, skills, 'screen'); assert.deepEqual(f.points.map(p => p.score), [40, 70]); assert.equal(E.trend([], index, skills).change, null);
});
t('video self-review summary', () => {
  const items = [{ review: { eye: false, posture: true, pace: true, light: true, notes: true }, notes: [{ t: 3, text: 'x' }] }, { review: { eye: false, posture: true, pace: false, light: true, notes: true }, notes: [] }, { q: 'unrated' }];
  const r = E.reviewSummary(items); assert.equal(r.rated, 2); assert.equal(r.counts.eye.no, 2); assert.equal(r.notes, 1); assert.equal(r.tips.length, 1); assert.ok(/camera/.test(r.tips[0]));
});
console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
