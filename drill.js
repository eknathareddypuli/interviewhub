(function () {
  'use strict';
  var P = window.IHP, INDEX = window.MOCK_INDEX, D = window.IHDrill;
  var $ = function (id) { return document.getElementById(id); };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setDark(on) { document.body.classList.toggle('dark', on); $('dm').textContent = on ? '☀ Light' : '☾ Dark'; }
  var dk = false; try { dk = localStorage.getItem('ekn-dark') === '1'; } catch (e) {} setDark(dk);
  $('dm').onclick = function () { var on = !document.body.classList.contains('dark'); setDark(on); try { localStorage.setItem('ekn-dark', on ? '1' : '0'); } catch (e) {} };

  var guideByKey = {}; INDEX.g.forEach(function (g, i) { guideByKey[g[2]] = { i: i, file: g[0], name: g[1], kind: g[3] }; });
  var qByKey = {}; INDEX.q.forEach(function (r) { var k = INDEX.g[r[0]][2]; (qByKey[k] = qByKey[k] || {})[r[1]] = r; });
  var totals = {}; INDEX.q.forEach(function (r) { var k = INDEX.g[r[0]][2]; totals[k] = (totals[k] || 0) + 1; });
  var mode = 'daily', focus = lsGet('ih_drill_focus', null), Q = [], pos = 0, results = [], cardStart = 0, tick = null, curItem = null, flipped = false;
  var params = new URLSearchParams(location.search);
  if (params.get('mode') && /^(daily|guide|weak|bm|random)$/.test(params.get('mode'))) mode = params.get('mode');
  var gSel = params.get('g') && guideByKey[params.get('g')] ? params.get('g') : 'kubernetes';

  // ---------- home ----------
  function refresh() {
    var s = P.streak(), st = P.load(), known = 0, weak = 0, saved = 0;
    P.all().forEach(function (x) { if (x.rec.s === 'known') known++; else if (x.rec.s === 'weak') weak++; if (x.rec.b) saved++; });
    $('streakN').textContent = s.current; $('sDue').textContent = P.due().length; $('sKnown').textContent = known; $('sWeak').textContent = weak; $('sSaved').textContent = saved;
    var dots = $('dots'); dots.textContent = ''; P.lastDays(14).forEach(function (d, i, a) { var b = el('i', (d.n ? 'on' : '') + (i === a.length - 1 ? ' t' : '')); b.title = d.day + ': ' + d.n + ' cards'; dots.appendChild(b); });
  }
  function setMode(m) {
    mode = m; document.querySelectorAll('.tab').forEach(function (t) { var on = t.getAttribute('data-m') === m; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
    $('guideSel').hidden = m !== 'guide'; $('focusBox').hidden = m !== 'daily'; $('emptyCard').hidden = true;
    var T = { daily: ["Today's 10-minute drill", 'Ten cards: reviews that are due, your weak questions, then fresh ones from your focus guides. Rate each card honestly and the schedule adapts.'], guide: ['Flashcards for one guide', 'Every question in the guide, in random order. Rating a card also schedules it for review.'], weak: ['Your weak list', 'Questions you flagged "Need practice", plus any card you rated Again or Hard.'], bm: ['Saved questions', 'Everything you starred in the guides.'], random: ['Random cards', 'Ten random questions from every guide.'] }[m];
    $('pickTitle').textContent = T[0]; $('pickText').textContent = T[1]; $('goMsg').textContent = '';
    $('go').textContent = m === 'daily' ? 'Start today\'s drill' : 'Start'; refresh();
  }
  document.querySelectorAll('.tab').forEach(function (t) { t.onclick = function () { setMode(t.getAttribute('data-m')); }; });
  var gsel = $('gsel'); INDEX.g.forEach(function (g) { var o = el('option', '', g[1] + ' (' + totals[g[2]] + ')'); o.value = g[2]; gsel.appendChild(o); }); gsel.value = gSel; gsel.onchange = function () { gSel = gsel.value; };
  function renderFocus() { var box = $('focusChips'); box.textContent = ''; INDEX.g.forEach(function (g) { var on = !focus || focus[g[2]]; var c = el('button', 'chip' + (on ? ' on' : ''), g[1]); c.type = 'button'; c.setAttribute('aria-pressed', on); c.onclick = function () { if (!focus) { focus = {}; INDEX.g.forEach(function (x) { focus[x[2]] = true; }); } focus[g[2]] = !focus[g[2]]; if (!Object.keys(focus).some(function (k) { return focus[k]; })) focus = null; lsSet('ih_drill_focus', focus); renderFocus(); }; box.appendChild(c); }); }
  renderFocus();

  // ---------- speech ----------
  function speak(text) {
    if (!('speechSynthesis' in window)) return; try {
      var ss = speechSynthesis; if (ss.speaking) { ss.cancel(); return; } var sv = lsGet('ih_voice', {}) || {}, v = ss.getVoices() || [], pick = null;
      if (sv.voice) pick = v.filter(function (x) { return x.voiceURI === sv.voice || x.name === sv.voice; })[0]; if (!pick) pick = v.filter(function (x) { return /^en[-_]IN/i.test(x.lang); })[0] || v.filter(function (x) { return /^en/i.test(x.lang); })[0];
      text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g).forEach(function (s) { if (!s.trim()) return; var u = new SpeechSynthesisUtterance(s.trim()); if (pick) { u.voice = pick; u.lang = pick.lang; } u.rate = sv.rate ? +sv.rate : 1; u.pitch = sv.pitch ? +sv.pitch : 1; ss.speak(u); });
    } catch (e) {}
  }

  // ---------- spoken data ----------
  function loadSpoken(key) { if (window.SPOKEN && window.SPOKEN[key]) return Promise.resolve(); return new Promise(function (res) { var s = document.createElement('script'); s.src = 'spoken/' + key + '.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); }); }
  function dataFor(item) { var d = window.SPOKEN && window.SPOKEN[item.key] && window.SPOKEN[item.key][item.n]; return d || null; }

  // ---------- session ----------
  function today() { return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function start(extra) {
    var st = P.load(), list;
    if (mode === 'daily' && !extra) {
      var saved = st.daily && st.daily.date === today() ? st.daily : null;
      if (saved) { list = saved.ids.filter(function (x) { return !(saved.done && saved.done[x.key + ':' + x.n]); }); }
      else { list = D.buildDaily(INDEX, st, { day: today(), todayNum: P.today(), size: 10, focus: focus }); st.daily = { date: today(), ids: list.map(function (x) { return { key: x.key, n: x.n, kind: x.kind }; }), done: {} }; P.save(); }
    } else if (mode === 'daily') list = D.buildDaily(INDEX, st, { day: today() + 'x' + Date.now(), todayNum: P.today(), size: 10, focus: null });
    else list = D.buildMode(INDEX, st, mode, { day: today(), g: gSel, limit: mode === 'guide' ? 0 : 10, salt: Date.now() % 1000 });
    if (!list.length) return empty();
    var keys = {}; list.forEach(function (x) { keys[x.key] = 1; });
    $('goMsg').textContent = 'Loading cards…';
    Promise.all(Object.keys(keys).map(loadSpoken)).then(function () {
      $('goMsg').textContent = ''; Q = list.filter(function (x) { return qByKey[x.key] && qByKey[x.key][x.n]; }); if (!Q.length) return empty();
      pos = 0; results = []; $('home').hidden = true; $('tabs').hidden = true; $('end').hidden = true; $('emptyCard').hidden = true; $('run').hidden = false; show(0);
    });
  }
  function empty() {
    $('emptyCard').hidden = false; var t = { daily: ['All caught up', 'Nothing is due and you have seen every card in your focus guides. Great work. Try a random drill to keep sharp.'], weak: ['No weak questions yet', 'Flag questions as "Need practice" in the guides, or rate cards Again or Hard in a drill, and they will appear here.'], bm: ['Nothing saved yet', 'Tap ★ Save on any question in the guides.'], guide: ['No cards', 'This guide has no cards with spoken answers.'], random: ['No cards', 'Nothing to show.'] }[mode];
    $('emptyTitle').textContent = t[0]; $('emptyText').textContent = t[1]; $('extra').hidden = mode !== 'daily';
  }
  function show(i) {
    var it = Q[i], r = qByKey[it.key][it.n], g = guideByKey[it.key], d = dataFor(it), rec = P.get(it.key, it.n) || {}; curItem = it; flipped = false;
    $('cnt').textContent = 'Card ' + (i + 1) + ' of ' + Q.length; $('bar').style.width = Math.round(i / Q.length * 100) + '%';
    var pk = $('pKind'); pk.textContent = { new: 'New', review: 'Review', weak: 'Weak', guide: 'Guide', bm: 'Saved', random: 'Random' }[it.kind] || ''; pk.className = 'pill ' + (it.kind === 'new' ? 'new' : it.kind === 'review' ? 'review' : it.kind === 'weak' ? 'weak' : '');
    $('pGuide').textContent = g.name; $('qText').textContent = r[2]; $('bGuide').textContent = g.name; $('bQ').textContent = ' ' + r[2];
    $('aText').textContent = d ? d.a : 'No spoken answer for this question yet. Open it in the guide.'; var fu = d && d.f ? d.f : [], fl = $('fuList'); fl.textContent = ''; fu.forEach(function (x) { fl.appendChild(el('li', '', typeof x === 'string' ? x : (x.q || ''))); }); $('fuBox').hidden = !fu.length;
    $('open').href = g.file + '#card-' + it.n; setBm(!!rec.b);
    var fc = $('fc'); fc.classList.remove('flipped'); $('back').setAttribute('aria-hidden', 'true'); $('front').removeAttribute('aria-hidden'); $('rate').hidden = true; $('flip').hidden = false;
    for (var k = 0; k < 4; k++) $('iv' + k).textContent = P.ivlLabel(P.preview(rec.ivl != null || rec.s ? rec : null, k));
    clearInterval(tick); cardStart = Date.now(); $('timer').textContent = '0:00'; tick = setInterval(function () { var s = Math.floor((Date.now() - cardStart) / 1000); $('timer').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }, 500);
    try { speechSynthesis.cancel(); } catch (e) {} $('flip').focus({ preventScroll: true });
  }
  function setBm(on) { var b = $('bm'); b.textContent = on ? '★ Saved' : '☆ Save'; b.setAttribute('aria-pressed', on); }
  function flip() { if (flipped) return; flipped = true; $('fc').classList.add('flipped'); $('back').removeAttribute('aria-hidden'); $('front').setAttribute('aria-hidden', 'true'); $('rate').hidden = false; $('flip').hidden = true; clearInterval(tick); if (navigator.vibrate && !reduce) try { navigator.vibrate(8); } catch (e) {} var first = $('rate').querySelector('.good'); if (first) first.focus({ preventScroll: true }); }
  function rate(g) {
    if (!flipped || !curItem) return; var it = curItem; P.rate(it.key, it.n, g); results.push({ key: it.key, n: it.n, g: g, kind: it.kind });
    var st = P.load(); if (mode === 'daily' && st.daily && st.daily.date === today()) { st.daily.done = st.daily.done || {}; st.daily.done[it.key + ':' + it.n] = g; P.save(); }
    if (g === 0 && pos < Q.length) { Q.push({ key: it.key, n: it.n, kind: 'weak' }); }
    pos++; if (pos >= Q.length) return finish(); show(pos);
  }
  function finish() {
    clearInterval(tick); try { speechSynthesis.cancel(); } catch (e) {} $('run').hidden = true; $('end').hidden = false; $('bar').style.width = '100%';
    var by = [0, 0, 0, 0]; results.forEach(function (r) { by[r.g]++; }); var good = by[2] + by[3], s = P.streak();
    $('doneTitle').textContent = results.length ? (good / results.length >= 0.7 ? 'Strong session' : 'Session complete') : 'Session ended'; $('doneEmoji').textContent = good / Math.max(1, results.length) >= 0.7 ? '🎉' : '💪';
    var sum = $('sum'); sum.textContent = ''; [['Cards', results.length], ['Good/Easy', good], ['Again/Hard', by[0] + by[1]], ['Streak', s.current + ' 🔥']].forEach(function (x) { var d = el('span'); d.appendChild(el('b', '', String(x[1]))); d.appendChild(document.createTextNode(x[0])); sum.appendChild(d); });
    var wk = by[0] + by[1]; $('doneNote').textContent = wk ? wk + ' card' + (wk > 1 ? 's' : '') + ' will come back soon in your weak list.' : 'Nothing to relearn. Reviews are scheduled automatically.';
    $('more').hidden = false; refresh();
    if (!reduce && good / Math.max(1, results.length) >= 0.7) burst($('doneEmoji'));
  }
  function burst(host) { var c = ['#0F7A59', '#D6A800', '#185FA5', '#C0453F', '#7F77DD']; for (var i = 0; i < 18; i++) { var p = el('i'); var a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 70; p.style.cssText = 'position:absolute;left:50%;top:40px;width:7px;height:7px;border-radius:2px;background:' + c[i % c.length] + ';pointer-events:none;transition:transform .9s cubic-bezier(.2,.8,.3,1),opacity .9s;'; $('doneCard').appendChild(p); (function (p, a, d) { requestAnimationFrame(function () { p.style.transform = 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + 30) + 'px) rotate(' + (Math.random() * 360) + 'deg)'; p.style.opacity = '0'; }); setTimeout(function () { p.remove(); }, 1000); })(p, a, d); } }
  function home() { $('run').hidden = true; $('end').hidden = true; $('emptyCard').hidden = true; $('home').hidden = false; $('tabs').hidden = false; setMode(mode); }

  $('go').onclick = function () { start(false); };
  $('extra').onclick = function () { start(true); };
  $('flip').onclick = flip; $('fc').onclick = function (e) { if (!flipped && !e.target.closest('button,a')) flip(); };
  $('rate').addEventListener('click', function (e) { var b = e.target.closest('button[data-g]'); if (b) rate(+b.getAttribute('data-g')); });
  $('readQ').onclick = function () { speak($('qText').textContent); }; $('listen').onclick = function () { speak($('aText').textContent); };
  $('bm').onclick = function () { if (!curItem) return; var r = P.get(curItem.key, curItem.n) || {}; P.set(curItem.key, curItem.n, { b: r.b ? null : 1 }); setBm(!r.b); };
  $('quit').onclick = function () { finish(); }; $('more').onclick = function () { mode = 'daily'; start(true); }; $('homeBtn').onclick = home;
  window.addEventListener('keydown', function (e) {
    if ($('run').hidden || e.ctrlKey || e.metaKey || e.altKey || /input|select|textarea/i.test(e.target.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); if (!flipped) flip(); }
    else if (flipped && /^[1-4]$/.test(e.key)) rate(+e.key - 1); else if (e.key === 'b' || e.key === 'B') $('bm').click(); else if (e.key === 'l' || e.key === 'L') $('listen').click();
  });
  window.addEventListener('storage', refresh);
  setMode(mode); refresh();
  window.__drill = { get Q() { return Q; }, get results() { return results; } };
})();
