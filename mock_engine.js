/* Mock interview engine: JD parsing, interview planning, answer analysis, scorecard, gaps, 7-day plan.
   Pure functions, no DOM. Works in the browser (window.MockEngine) and in Node (module.exports) so it can be tested.
   Scores are rough practice signals from transcript heuristics, not a hiring verdict. */
(function (root) {
  'use strict';

  // ---------- helpers ----------
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(arr, rnd) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function round1(x) { return Math.round(x * 10) / 10; }
  function words(t) { return (String(t || '').toLowerCase().match(/[a-z0-9][a-z0-9'\-_.\/]*/g) || []).map(function (w) { return w.replace(/[.\-_\/']+$/, ''); }).filter(Boolean); }

  var STOP = {}; ('a an the and or but if then else of to in on at by for with from as is are was were be been being it its this that these those there here which who whom whose what when where why how i you he she we they me my our your their them us not no yes do does did done have has had having can could should would will shall may might must also just very more most some any each every other another such than so too into over under about after before between through during without within across per via using use used uses make makes made get gets got one two three first second third new like really actually basically simply usually typically often generally well still even only own same both few many much because while until since though although however therefore thing things way ways lot lots kind sort etc eg ie').split(' ').forEach(function (w) { STOP[w] = 1; });

  var FILLERS = [['um', /\bum+\b/g], ['uh', /\buh+\b/g], ['er', /\ber+m?\b/g], ['like', /\blike\b(?=,|\s+(?:i|we|you|the|a|an|so|um|uh)\b)/g], ['you know', /\byou know\b/g], ['basically', /\bbasically\b/g], ['actually', /\bactually\b/g], ['sort of', /\bsort of\b/g], ['kind of', /\bkind of\b/g], ['i mean', /\bi mean\b/g], ['literally', /\bliterally\b/g], ['right?', /\bright\?/g]];
  var HEDGE_OPEN = /^(?:\s*(?:um+|uh+|er+|so|well|okay|ok|alright|basically|like|i think|i guess|i believe|maybe|probably|let me think|that'?s a good question|good question)\b[\s,]*)+/;
  var MARKERS = ['first', 'firstly', 'second', 'secondly', 'third', 'then', 'next', 'after that', 'finally', 'lastly', 'because', 'so that', 'therefore', 'as a result', 'for example', 'for instance', 'in summary', 'to summarize', 'overall', 'step', 'the reason', 'which means', 'in practice', 'that said', 'on the other hand'];
  var TRADE = ['trade-off', 'tradeoff', 'trade off', 'versus', ' vs ', 'however', 'downside', 'drawback', 'instead of', 'depending', 'depends', 'alternatively', 'compared to', 'pros', 'cons', 'cost', 'complexity', 'latency', 'consistency', 'availability', 'overhead', 'at the expense', 'whereas', 'on the other hand', 'limitation'];
  var RISK = ['rollback', 'roll back', 'blast radius', 'failure', 'fail', 'failover', 'fallback', 'outage', 'incident', 'risk', 'canary', 'revert', 'backup', 'recover', 'recovery', 'disaster', 'degrad', 'retry', 'timeout', 'circuit breaker', 'idempotent', 'safe', 'guardrail', 'validate', 'edge case', 'mitigat', 'postmortem', 'root cause'];
  var OPS = ['monitor', 'alert', 'metric', 'slo', 'sli', 'dashboard', 'logs', 'logging', 'tracing', 'observab', 'runbook', 'on-call', 'oncall', 'pagerduty', 'prometheus', 'grafana', 'audit', 'automation', 'automate', 'pipeline', 'terraform', 'ansible', 'kubectl'];
  var EXAMPLE = ['for example', 'for instance', 'in my last', 'at my', 'in one case', 'once ', 'in production', 'i had', 'i have seen', "i've seen", 'we had', 'a time when', 'in a previous', 'in my current', 'in my role', 'on a project'];
  var REFLECT = ['learned', 'learnt', 'lesson', 'would do differently', 'next time', 'in hindsight', 'retrospective', 'postmortem', 'improved', 'since then', 'going forward', 'prevent', 'process change'];
  var STAR = {
    S: ['situation', 'context', 'when i was', 'at my', 'our team', 'we had', 'the project', 'the problem', 'there was', 'once ', 'during'],
    T: ['my role', 'responsible', 'my task', 'i needed', 'i had to', 'the goal', 'objective', 'asked to', 'owner', 'needed to'],
    A: ['i decided', 'i built', 'i wrote', 'i led', 'i created', 'i implemented', 'i proposed', 'i worked', 'i set up', 'i automated', 'i investigated', 'i ran', 'i started', 'i fixed', 'i drove', 'i coordinated', 'so i '],
    R: ['result', 'outcome', 'reduced', 'improved', 'saved', 'increased', 'decreased', 'resulted', 'ended up', 'as a result', 'percent', '%', 'down from', 'from ', 'delivered', 'shipped', 'success']
  };

  function countAny(text, list) { var n = 0, seen = {}; list.forEach(function (p) { if (text.indexOf(p) >= 0 && !seen[p]) { seen[p] = 1; n++; } }); return n; }
  function countAll(text, list) { var n = 0; list.forEach(function (p) { var i = -1; while ((i = text.indexOf(p, i + 1)) >= 0) n++; }); return n; }

  // ---------- skills ----------
  function compileVocab(vocab) { return vocab.map(function (v) { return { label: v[0], cat: v[1], re: new RegExp(v[2], (v[3] || '').replace('g', '') + 'g') }; }); }
  function skillMentions(text, skills) { return skills.map(function (s) { s.re.lastIndex = 0; var m = String(text || '').match(s.re); return m ? m.length : 0; }); }

  function seniority(jd) {
    var t = String(jd || '').toLowerCase();
    if (/\b(principal|staff|architect|head of|director|lead)\b/.test(t)) return 'senior+';
    if (/\bsenior\b|\bsr\.?\b|\b[7-9]\+?\s*years|\b1\d\+?\s*years/.test(t)) return 'senior';
    if (/\bjunior\b|\bgraduate\b|\bentry\b|\b[0-2]\+?\s*years/.test(t)) return 'junior';
    return 'mid';
  }
  function jdTitle(jd) { var l = String(jd || '').split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean)[0] || 'Job description'; return l.length > 70 ? l.slice(0, 67) + '...' : l; }

  // ---------- question ranking (same idea as the resume mapper) ----------
  function makeRanker(index, skills) {
    var N = index.q.length, df = skills.map(function () { return 0; });
    index.q.forEach(function (r) { r[3].concat(r[4]).forEach(function (i) { df[i]++; }); });
    var idf = df.map(function (d) { return Math.log((N + 1) / (d + 1)) + 1; });
    return function rank(weights) {   // weights: {skillId: w}
      var out = [];
      index.q.forEach(function (r, qi) {
        var all = [];
        r[3].forEach(function (i) { if (weights[i]) all.push(weights[i] * idf[i] * 3); });
        r[4].forEach(function (i) { if (weights[i]) all.push(weights[i] * idf[i] * 0.35); });
        if (!all.length) return;
        all.sort(function (a, b) { return b - a; });
        var sc = 0, f = 1; all.forEach(function (x) { sc += x * f; f *= 0.5; });
        out.push({ qi: qi, s: sc });
      });
      out.sort(function (a, b) { return b.s - a.s || a.qi - b.qi; });
      return out;
    };
  }

  var FORMATS = {
    screen: { label: '30-minute phone screen', mins: 30, mix: { tech: 6, scn: 1, beh: 1 }, perQ: 120 },
    deep: { label: '60-minute technical deep dive', mins: 60, mix: { tech: 8, scn: 2, beh: 2 }, perQ: 150 },
    scenario: { label: '45-minute scenario round', mins: 45, mix: { tech: 2, scn: 5, beh: 0 }, perQ: 180 },
    behavioral: { label: '30-minute behavioral round', mins: 30, mix: { tech: 0, scn: 0, beh: 6 }, perQ: 150 },
    quick: { label: '15-minute quick drill', mins: 15, mix: { tech: 4, scn: 0, beh: 0 }, perQ: 90 },
    incident: { label: '40-minute incident simulation (2 live scenarios)', mins: 40, mix: { tech: 0, scn: 0, beh: 0 }, perQ: 150, incident: true }
  };

  // ---------- incident simulation ----------
  function skillIdByLabel(skills, label) { var l = String(label).toLowerCase(); for (var i = 0; i < skills.length; i++) if (skills[i].label.toLowerCase() === l) return i; return -1; }
  function buildIncident(scenarios, index, skills, active, seed, count) {
    var rnd = mulberry32(seed || 1), on = {}; Object.keys(active || {}).forEach(function (i) { if (active[i].on) on[i] = (active[i].j ? 1.5 : 0) + (active[i].r ? 1 : 0) || 1; });
    var has = Object.keys(on).length > 0;
    var ranked = scenarios.map(function (sc, si) {
      var ids = sc.sk.map(function (l) { return skillIdByLabel(skills, l); }).filter(function (i) { return i >= 0; });
      var w = ids.reduce(function (a, i) { return a + (on[i] || 0); }, 0);
      return { si: si, sc: sc, ids: ids, w: w + rnd() * 0.9 };
    });
    if (!has) ranked.forEach(function (r) { r.w = rnd(); });
    ranked.sort(function (a, b) { return b.w - a.w; });
    var gi = -1; for (var g = 0; g < index.g.length; g++) if (index.g[g][2] === 'sre_devops_scenarios') gi = g; if (gi < 0) gi = 0;
    var items = [];
    ranked.slice(0, count || 2).forEach(function (r) {
      r.sc.stages.forEach(function (st, k) {
        items.push({ qi: -(1000 + r.si * 10 + k), kind: 'scn', gi: gi, n: 0, q: st.p, skills: r.ids.slice(), terms: st.e.slice(), model: st.m, scn: { id: r.sc.id, title: r.sc.title, intro: k === 0 ? r.sc.intro : '', stage: k + 1, of: r.sc.stages.length } });
      });
    });
    return items;
  }

  // ---------- progress across sessions ----------
  // hist: newest first, entries {t, score, format, session}. Returns oldest-first points with per-dimension means.
  function trend(hist, index, skills, format) {
    var pts = (hist || []).filter(function (h) { return !format || h.format === format; }).slice().reverse().map(function (h) {
      var dims = null; try { var sm = summarize(h.session, index, skills); if (sm.answered) dims = sm.dims; } catch (e) {}
      return { t: h.t, score: h.score, format: h.format, dims: dims };
    });
    var d = null; if (pts.length >= 2) d = pts[pts.length - 1].score - pts[0].score;
    var best = pts.reduce(function (a, p) { return Math.max(a, p.score); }, 0);
    return { points: pts, change: d, best: best };
  }

  // ---------- on-camera self review ----------
  var REVIEW = [['eye', 'Looked at the camera, not the screen or notes'], ['posture', 'Sat upright, hands calm'], ['pace', 'Paced myself and paused between points'], ['light', 'Face well lit, background tidy'], ['notes', 'Did not read from notes']];
  var REVIEW_TIPS = { eye: 'Put the camera at eye level and look at the lens when you make your main point.', posture: 'Sit upright, relax your shoulders, and keep your hands in view and still.', pace: 'Pause for a beat between points. A pause reads as confidence on video.', light: 'Face a window or lamp, and clear the background of clutter.', notes: 'Practise from bullet points, not a script. Reading makes answers sound flat.' };
  function reviewSummary(items) {
    var rated = items.filter(function (x) { return x.review && Object.keys(x.review).length; }), counts = {};
    REVIEW.forEach(function (r) { counts[r[0]] = { yes: 0, no: 0 }; });
    rated.forEach(function (x) { Object.keys(x.review).forEach(function (k) { if (counts[k]) counts[k][x.review[k] ? 'yes' : 'no']++; }); });
    var tips = REVIEW.filter(function (r) { return counts[r[0]].no > counts[r[0]].yes; }).map(function (r) { return REVIEW_TIPS[r[0]]; });
    var noteCount = items.reduce(function (a, x) { return a + (x.notes ? x.notes.length : 0); }, 0);
    return { rated: rated.length, counts: counts, tips: tips, notes: noteCount };
  }

  // ---------- planning ----------
  function buildPlan(index, skills, active, format, seed, opts) {
    opts = opts || {};
    if (format === 'incident' && opts.scenarios) return { format: format, label: FORMATS.incident.label, mins: FORMATS.incident.mins, perQ: FORMATS.incident.perQ, items: buildIncident(opts.scenarios, index, skills, active, seed, 2), seniority: opts.seniority || 'mid' };
    var fmt = FORMATS[format] || FORMATS.screen, rnd = mulberry32(seed || 1), rank = makeRanker(index, skills);
    var weights = {}; Object.keys(active).forEach(function (i) { if (active[i].on) weights[i] = (active[i].j ? 1.5 : 0) + (active[i].r ? 1 : 0) || 1; });
    var ranked = rank(weights), has = Object.keys(weights).length > 0;
    var perGuide = {}, perSkill = {}, chosen = [], used = {};
    function gKind(qi) { return index.g[index.q[qi][0]][3]; }
    function tryAdd(qi, kind, maxPerGuide, maxPerSkill) {
      var r = index.q[qi], g = r[0]; if (used[qi]) return false;
      if ((perGuide[g] || 0) >= maxPerGuide) return false;
      var top = r[3].filter(function (i) { return weights[i]; })[0];
      if (top != null && (perSkill[top] || 0) >= maxPerSkill) return false;
      used[qi] = 1; perGuide[g] = (perGuide[g] || 0) + 1; if (top != null) perSkill[top] = (perSkill[top] || 0) + 1;
      chosen.push({ qi: qi, kind: kind, gi: g, n: r[1], q: r[2], skills: r[3].concat(r[4]) }); return true;
    }
    function pick(kind, count) {
      var got = 0, pass, maxG = kind === 'tech' ? 3 : 4, maxS = 2;
      for (pass = 0; pass < 3 && got < count; pass++) {
        var pool;
        if (kind === 'beh') pool = shuffle(index.q.map(function (r, qi) { return qi; }).filter(function (qi) { return gKind(qi) === 'beh'; }), rnd);
        else pool = ranked.filter(function (x) { return gKind(x.qi) === kind; }).slice(0, 60).map(function (x) { return x.qi; });
        if (!pool.length && kind !== 'beh' && !has) pool = shuffle(index.q.map(function (r, qi) { return qi; }).filter(function (qi) { return gKind(qi) === kind; }), rnd);
        // light randomisation among near-top candidates so repeated runs differ
        if (kind !== 'beh' && pool.length > count * 2) { var head = shuffle(pool.slice(0, count * 3), rnd); pool = head.concat(pool.slice(count * 3)); }
        for (var i = 0; i < pool.length && got < count; i++) if (tryAdd(pool[i], kind, maxG + pass * 2, maxS + pass)) got++;
      }
    }
    var mix = fmt.mix, level = opts.seniority || 'mid';
    var scn = mix.scn + (level === 'senior+' && format !== 'behavioral' && format !== 'quick' ? 1 : 0);
    pick('tech', mix.tech); pick('scn', scn); pick('beh', mix.beh);
    // order: technical first (JD-central first), then scenarios, behavioral last
    var order = { tech: 0, scn: 1, beh: 2 };
    chosen.sort(function (a, b) { return order[a.kind] - order[b.kind]; });
    return { format: format, label: fmt.label, mins: fmt.mins, perQ: fmt.perQ, items: chosen, seniority: level };
  }

  // ---------- model answer key terms ----------
  function keyTerms(model, skills) {
    var text = String(model || ''), seen = {}, out = [];
    function add(t) { var k = t.toLowerCase(); if (!seen[k] && out.length < 14) { seen[k] = 1; out.push(t); } }
    if (skills) skillMentions(text, skills).forEach(function (n, i) { if (n) add(skills[i].label); });
    var toks = text.match(/[A-Za-z][A-Za-z0-9_\-.\/]{2,}/g) || [], freq = {};
    toks.forEach(function (t) {
      var lo = t.toLowerCase().replace(/[.\-_\/]+$/, '');
      if (STOP[lo] || lo.length < 4) return;
      var techy = /[\-_.\/0-9]/.test(t) || /[a-z][A-Z]/.test(t) || /^[A-Z]{2,}$/.test(t);
      freq[lo] = (freq[lo] || 0) + (techy ? 3 : 1);
    });
    Object.keys(freq).filter(function (w) { return freq[w] >= 3 || w.length >= 9; }).sort(function (a, b) { return freq[b] - freq[a] || b.length - a.length; }).forEach(add);
    return out.slice(0, 14);
  }
  function termHit(term, hay) {
    var t = term.toLowerCase(); if (hay.indexOf(t) >= 0) return true;
    var stem = t.length > 6 ? t.slice(0, t.length - 2) : t; return stem.length >= 5 && hay.indexOf(stem) >= 0;
  }

  // ---------- answer analysis ----------
  function analyze(inp) {
    var tx = String(inp.transcript || '').trim(), lo = tx.toLowerCase(), ws = words(tx), nW = ws.length;
    var kind = inp.kind || 'tech', dur = inp.durationSec > 0 ? inp.durationSec : 0, skills = inp.skills || null;
    var m = { words: nW, durationSec: dur, wpm: dur >= 10 ? Math.round(nW / (dur / 60)) : null, longPauses: inp.longPauses != null ? inp.longPauses : null, longestPause: inp.longestPause || 0 };
    // fillers
    var fillers = {}, fTotal = 0; FILLERS.forEach(function (f) { var c = (lo.match(f[1]) || []).length; if (c) { fillers[f[0]] = c; fTotal += c; } });
    m.fillers = fillers; m.fillerTotal = fTotal; m.fillerPer100 = nW ? round1(fTotal * 100 / nW) : 0;
    // opening
    var first = ws.slice(0, 25).join(' '), hedged = HEDGE_OPEN.test(lo.slice(0, 60)) && /^(?:\s*(?:um+|uh+|er+|well|basically|i think|i guess|maybe|let me think))/.test(lo);
    var terms = inp.terms && inp.terms.length ? inp.terms.slice(0, 14) : inp.model ? keyTerms(inp.model, skills) : [], hay = lo, covered = [], missed = [];
    terms.forEach(function (t) { (termHit(t, hay) ? covered : missed).push(t); });
    m.coverage = terms.length ? covered.length / terms.length : null;
    var openHit = terms.some(function (t) { return termHit(t, first); });
    m.answerFirst = !hedged && (terms.length ? openHit : nW >= 15);
    m.hedgedOpening = hedged;
    m.markers = countAny(lo, MARKERS);
    m.hasNumbers = /\b\d+(?:\.\d+)?\s*(?:%|percent|ms|s|sec|seconds|minutes|min|hours|hrs|x|gb|mb|tb|k|m|nodes|pods|clusters|services|users|requests|rps|qps|teams|engineers|people|days|weeks|months)?\b/.test(lo.replace(/\b(?:step|one|two)\s*\d\b/g, '')) && /\d/.test(lo);
    m.example = countAny(lo, EXAMPLE);
    var iSing = (lo.match(/\b(?:i|i'm|i've|i'd|i'll|my)\b/g) || []).length, wePl = (lo.match(/\b(?:we|we're|we've|we'd|our|us)\b/g) || []).length;
    m.iCount = iSing; m.weCount = wePl; m.ownership = iSing + wePl ? iSing / (iSing + wePl) : null;
    m.trade = countAny(lo, TRADE); m.risk = countAny(lo, RISK); m.ops = countAny(lo, OPS); m.reflect = countAny(lo, REFLECT);
    var star = {}, sHit = 0; ['S', 'T', 'A', 'R'].forEach(function (k) { star[k] = countAny(lo, STAR[k]) > 0; if (star[k]) sHit++; }); m.star = star; m.starHits = sHit;
    var techHits = skills ? skillMentions(tx, skills).filter(function (x) { return x > 0; }).length : 0; m.techTerms = techHits;
    // scores 0..3
    var s = {}, why = {};
    var st = 0; if (m.markers >= 3) st++; else if (m.markers >= 1 && nW >= 90) st += 0.5; if (m.answerFirst) st++; if (nW >= 60) st++;
    if (nW < 25) st = Math.min(st, 0.5);
    s.structure = clamp(Math.round(st), 0, 3);
    var dp;
    if (kind === 'beh') dp = sHit >= 4 ? 3 : sHit === 3 ? 2 : sHit === 2 ? 1 : 0;
    else { var c = m.coverage == null ? clamp((techHits - 1) / 4, 0, 1) * 0.5 : m.coverage; dp = c >= 0.5 ? 3 : c >= 0.35 ? 2 : c >= 0.2 ? 1 : 0; if (techHits >= 4 && dp < 3 && m.coverage != null && m.coverage >= 0.15) dp++; }
    if (nW < 30) dp = Math.min(dp, 1);
    s.depth = dp;
    var tr, trN = kind === 'beh' ? m.reflect + (m.risk ? 1 : 0) : m.trade + m.risk + (m.ops ? 1 : 0);
    tr = trN >= (kind === 'beh' ? 3 : 6) ? 3 : trN >= (kind === 'beh' ? 2 : 4) ? 2 : trN >= (kind === 'beh' ? 1 : 2) ? 1 : 0;
    if (nW < 30) tr = Math.min(tr, 1); s.tradeoffs = tr;
    var ev = 0; if (m.hasNumbers) ev++; if (m.example >= 1) ev++; if (m.iCount >= 2 && (m.ownership == null || m.ownership >= (kind === 'beh' ? 0.5 : 0.25))) ev++;
    if (nW < 25) ev = Math.min(ev, 1); s.evidence = ev;
    var cm = 0, okDur = dur ? (dur >= 40 && dur <= (kind === 'scn' ? 170 : 125)) : (nW >= 90 && nW <= 320);
    var okPace = m.wpm == null ? true : (m.wpm >= 100 && m.wpm <= 170);
    if (okDur) cm++; if (okPace) cm++; if (m.fillerPer100 <= 3) cm++; if (m.longPauses != null && m.longPauses > 2) cm = Math.max(0, cm - 1);
    if (nW < 20) cm = 0; s.communication = clamp(cm, 0, 3);
    var total = s.structure + s.depth + s.tradeoffs + s.evidence + s.communication;
    var pct = Math.round(total / 15 * 100);
    // coaching notes
    var tips = [], good = [];
    if (nW < 25) tips.push('Very short or empty transcript. Record again, or type your answer, so it can be scored.');
    else {
      if (m.hedgedOpening || !m.answerFirst) tips.push('Open with the answer in one sentence, then reasons, then an example. Avoid starting with "so basically" or "I think".'); else good.push('You opened with the point.');
      if (m.markers < 3) tips.push('Add signposts: "first, then, finally", "because", "for example". They make long answers easy to follow.'); else good.push('Clear signposting.');
      if (kind !== 'beh' && m.coverage != null) { if (m.coverage < 0.35) tips.push('Content gap: you missed ' + missed.slice(0, 5).join(', ') + '. Study the model answer, then retry in your own words.'); else if (m.coverage >= 0.5) good.push('Good coverage of the key points.'); }
      if (kind === 'beh') { var miss = ['S', 'T', 'A', 'R'].filter(function (k) { return !star[k]; }).map(function (k) { return { S: 'Situation', T: 'Task', A: 'Action', R: 'Result' }[k]; }); if (miss.length) tips.push('Missing STAR parts: ' + miss.join(', ') + '. End every story with a measurable result.'); else good.push('Complete STAR story.'); }
      if (s.tradeoffs < 2) tips.push(kind === 'beh' ? 'Add what you learned or would do differently.' : 'Mention trade-offs, failure modes and how you would roll back or monitor it. This is what separates senior answers.'); else good.push(kind === 'beh' ? 'Good reflection.' : 'Good trade-off and risk awareness.');
      if (!m.hasNumbers) tips.push('Add one number: scale, latency, percentage, time saved, team size.'); else good.push('Used concrete numbers.');
      if (m.iCount < 2 && kind === 'beh') tips.push('Say "I" for what you did. Interviewers score your ownership, not the team\'s.');
      if (m.wpm != null && m.wpm > 170) tips.push('Pace is fast (' + m.wpm + ' words/min). Slow down and pause between points.');
      if (m.wpm != null && m.wpm < 100) tips.push('Pace is slow (' + m.wpm + ' words/min). Prepare crisper phrasing for the key points.');
      if (m.fillerPer100 > 3) tips.push('Filler words: ' + Object.keys(fillers).map(function (k) { return k + ' ×' + fillers[k]; }).join(', ') + '. Replace them with a short silent pause.');
      if (dur && dur > (kind === 'scn' ? 170 : 125)) tips.push('Answer ran ' + Math.round(dur) + ' s. Aim for 60–120 s and let the interviewer ask follow-ups.');
      if (dur && dur < 40) tips.push('Answer was short (' + Math.round(dur) + ' s). Add the why and an example.');
      if (m.longPauses > 2) tips.push(m.longPauses + ' long silences (over 3 s). Use a bridge phrase such as "let me structure this" instead of going quiet.');
    }
    return { metrics: m, scores: s, total: total, pct: pct, verdict: verdictFor(pct), tips: tips, good: good, covered: covered, missed: missed, terms: terms };
  }
  function verdictFor(p) { return p >= 75 ? 'Strong' : p >= 60 ? 'Lean hire' : p >= 45 ? 'Borderline' : 'Needs work'; }

  var DIMS = { tech: ['Structure', 'Technical depth', 'Trade-offs & risk', 'Evidence & ownership', 'Communication'], beh: ['Structure', 'STAR completeness', 'Reflection', 'Evidence & ownership', 'Communication'] };
  var DIM_KEYS = ['structure', 'depth', 'tradeoffs', 'evidence', 'communication'];

  // ---------- session summary ----------
  function summarize(session, index, skills) {
    var items = session.items.filter(function (x) { return x.analysis; });
    var out = { answered: items.length, total: session.items.length, dims: {}, pct: 0, verdict: '—', strengths: [], weaknesses: [], bySkill: [], plan: [] };
    if (!items.length) return out;
    DIM_KEYS.forEach(function (k) { out.dims[k] = round1(items.reduce(function (a, x) { return a + x.analysis.scores[k]; }, 0) / items.length); });
    out.pct = Math.round(items.reduce(function (a, x) { return a + x.analysis.pct; }, 0) / items.length);
    out.verdict = verdictFor(out.pct);
    var labels = { structure: 'answer structure', depth: 'technical depth', tradeoffs: 'trade-offs and risk awareness', evidence: 'evidence and ownership', communication: 'delivery and pacing' };
    DIM_KEYS.slice().sort(function (a, b) { return out.dims[b] - out.dims[a]; }).forEach(function (k, i) { if (i < 2 && out.dims[k] >= 2) out.strengths.push('Strong ' + labels[k] + ' (' + out.dims[k] + '/3).'); });
    DIM_KEYS.slice().sort(function (a, b) { return out.dims[a] - out.dims[b]; }).forEach(function (k, i) { if (i < 2 && out.dims[k] < 2.2) out.weaknesses.push('Improve ' + labels[k] + ' (' + out.dims[k] + '/3).'); });
    var best = items.slice().sort(function (a, b) { return b.analysis.pct - a.analysis.pct; });
    out.best = best[0] && { q: best[0].q, pct: best[0].analysis.pct }; out.worst = best[best.length - 1] && { q: best[best.length - 1].q, pct: best[best.length - 1].analysis.pct };
    // per-skill
    var act = session.skillsActive || {}, perSkill = {};
    items.forEach(function (x) { x.skills.forEach(function (sid) { if (!act[sid]) return; (perSkill[sid] = perSkill[sid] || []).push(x.analysis.pct); }); });
    Object.keys(act).forEach(function (sid) {
      var w = (act[sid].j ? 1.5 : 0) + (act[sid].r ? 1 : 0) || 1, arr = perSkill[sid], avg = arr ? Math.round(arr.reduce(function (a, b) { return a + b; }, 0) / arr.length) : null;
      out.bySkill.push({ id: +sid, label: skills[sid].label, cat: skills[sid].cat, weight: w, n: arr ? arr.length : 0, pct: avg, status: avg == null ? 'untested' : avg >= 70 ? 'strong' : avg >= 55 ? 'ok' : 'weak' });
    });
    var ord = { weak: 0, untested: 1, ok: 2, strong: 3 };
    out.bySkill.sort(function (a, b) { return ord[a.status] - ord[b.status] || b.weight - a.weight; });
    out.plan = buildStudyPlan(out.bySkill, session, index, skills);
    return out;
  }

  function buildStudyPlan(bySkill, session, index, skills) {
    var asked = {}; session.items.forEach(function (x) { asked[x.qi] = 1; });
    var cand = bySkill.filter(function (s) { return s.status !== 'strong'; }).map(function (s) { return { s: s, pri: s.weight * (s.pct == null ? 0.6 : (100 - s.pct) / 100) }; }).sort(function (a, b) { return b.pri - a.pri; }).slice(0, 6);
    var days = [];
    cand.forEach(function (c, i) {
      var sid = c.s.id, list = [];
      var lab = skills[sid].label.toLowerCase().split(/[ \/]/)[0];
      index.q.forEach(function (r, qi) {
        if (asked[qi]) return; var inT = r[3].indexOf(sid) >= 0, inB = r[4].indexOf(sid) >= 0; if (!inT && !inB) return;
        var gl = index.g[r[0]][1].toLowerCase(), own = gl.indexOf(lab) >= 0 || (lab.length > 3 && lab.indexOf(gl.split(/[ \/]/)[0]) === 0);
        list.push({ qi: qi, sc: (inT ? 2 + 1 / Math.max(1, r[3].length) : 0.8) + (own ? 1.5 : 0) + (r[5] ? 0.3 : 0) + (index.g[r[0]][3] === 'tech' ? 0.3 : 0) });
      });
      list.sort(function (a, b) { return b.sc - a.sc || a.qi - b.qi; });
      var picks = [], gcount = {}; list.forEach(function (x) { var g = index.q[x.qi][0]; if (picks.length < 6 && (gcount[g] || 0) < 3) { gcount[g] = (gcount[g] || 0) + 1; picks.push(x.qi); } });
      days.push({ day: i + 1, focus: c.s.label, why: c.s.status === 'untested' ? 'Not tested in this mock, but the JD asks for it.' : 'Scored ' + c.s.pct + '% on this skill.', qs: picks.map(function (qi) { var r = index.q[qi]; return { qi: qi, gi: r[0], n: r[1], q: r[2], spoken: r[5] }; }) });
    });
    if (days.length) days.push({ day: days.length + 1, focus: 'Re-test', why: 'Run this same JD again, compare scores, and review the answers you recorded.', qs: [] });
    return days;
  }

  function promptFor(session, summary) {
    var L = ['You are an experienced interviewer for platform / SRE / DevOps roles. Review this mock interview. For each answer give: (1) what was strong, (2) gaps vs a strong senior answer, (3) a tighter 90-second version. Then give an overall hire / no-hire signal with reasons, the top 3 gaps, and a 7-day study plan.', '', 'Role (job description summary): ' + (session.title || ''), 'Format: ' + (session.label || ''), 'Practice score from the tool (heuristic, treat with caution): ' + summary.pct + '%', ''];
    session.items.forEach(function (x, i) {
      L.push('--- Question ' + (i + 1) + ' (' + x.kind + '): ' + x.q);
      L.push('Transcript: ' + (x.transcript || '(no answer)'));
      if (x.analysis) L.push('Measured: ' + x.analysis.metrics.words + ' words' + (x.analysis.metrics.wpm ? ', ' + x.analysis.metrics.wpm + ' wpm' : '') + ', fillers ' + x.analysis.metrics.fillerTotal + ', tool score ' + x.analysis.pct + '%');
      L.push('');
    });
    return L.join('\n');
  }

  function reportText(session, summary) {
    var L = ['Mock interview report', session.title || '', FORMATS[session.format] ? FORMATS[session.format].label : '', 'Overall practice signal: ' + summary.pct + '% (' + summary.verdict + ')  [' + summary.answered + '/' + summary.total + ' answered]', ''];
    L.push('Scores (0-3): ' + DIM_KEYS.map(function (k) { return k + ' ' + summary.dims[k]; }).join(', '));
    if (summary.strengths.length) L.push('Strengths: ' + summary.strengths.join(' '));
    if (summary.weaknesses.length) L.push('Work on: ' + summary.weaknesses.join(' '));
    L.push('', 'Per question:'); session.items.forEach(function (x, i) { L.push((i + 1) + '. ' + x.q + ' — ' + (x.analysis ? x.analysis.pct + '% (' + x.analysis.verdict + ')' : 'not answered')); });
    L.push('', 'Skill gaps:'); summary.bySkill.forEach(function (s) { L.push('- ' + s.label + ': ' + (s.pct == null ? 'not tested' : s.pct + '%') + ' [' + s.status + ']'); });
    L.push('', '7-day plan:'); summary.plan.forEach(function (d) { L.push('Day ' + d.day + ': ' + d.focus + ' — ' + d.why); d.qs.forEach(function (q) { L.push('   · ' + q.q); }); });
    return L.join('\n');
  }

  var api = { REVIEW: REVIEW, reviewSummary: reviewSummary, trend: trend, buildIncident: buildIncident, FORMATS: FORMATS, DIMS: DIMS, DIM_KEYS: DIM_KEYS, compileVocab: compileVocab, skillMentions: skillMentions, seniority: seniority, jdTitle: jdTitle, makeRanker: makeRanker, buildPlan: buildPlan, keyTerms: keyTerms, analyze: analyze, verdictFor: verdictFor, summarize: summarize, buildStudyPlan: buildStudyPlan, promptFor: promptFor, reportText: reportText, words: words };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MockEngine = api;
})(typeof window !== 'undefined' ? window : this);
