/* Motion layer: small, purposeful animations. Everything is disabled when the device asks for reduced motion.
 * CSS + Web Animations only, no libraries. Exposes window.IHMotion { countUp, ring, burst, vibrate, reduced }. */
(function () {
  'use strict';
  if (window.IHMotion) return;
  var doc = document, mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function reduced() { return !!mq.matches; }

  var css =
    '@view-transition{navigation:auto}' +
    '@media (prefers-reduced-motion:no-preference){' +
    '::view-transition-old(root),::view-transition-new(root){animation-duration:.18s}' +
    '.q-body.open{animation:ihDown .22s ease-out}' +
    '@keyframes ihDown{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}' +
    'body.ih-anim #qList .q-card:nth-child(-n+10){animation:ihIn .32s ease both}' +
    'body.ih-anim #qList .q-card:nth-child(2){animation-delay:.03s}body.ih-anim #qList .q-card:nth-child(3){animation-delay:.06s}body.ih-anim #qList .q-card:nth-child(4){animation-delay:.09s}body.ih-anim #qList .q-card:nth-child(5){animation-delay:.12s}body.ih-anim #qList .q-card:nth-child(n+6){animation-delay:.15s}' +
    '@keyframes ihIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
    '.chevron{transition:transform .2s}' +
    'body.ih-anim a.card{animation:ihIn .4s ease both}body.ih-anim a.card:nth-child(3n+2){animation-delay:.05s}body.ih-anim a.card:nth-child(3n){animation-delay:.1s}' +
    'button:not(:disabled):active,.btn:not(:disabled):active,.chip:active,.ih-b:active{transform:scale(.97)}' +
    '.dg-svg.ih-armed .ih-n{opacity:0}.dg-svg.ih-go .ih-n{animation:ihPop .42s cubic-bezier(.2,.8,.3,1) both;animation-delay:var(--d,0s)}' +
    '@keyframes ihPop{from{opacity:0;transform:translateY(5px) scale(.97)}to{opacity:1;transform:none}}' +
    '.dg-svg.ih-armed .ln.ih-d{stroke-dasharray:1;stroke-dashoffset:1}.dg-svg.ih-go .ln.ih-d{animation:ihDraw .55s ease-out both;animation-delay:var(--d,0s)}' +
    '@keyframes ihDraw{from{stroke-dashoffset:1;opacity:.4}to{stroke-dashoffset:0;opacity:1}}' +
    '.ih-skel{position:relative;overflow:hidden;background:rgba(127,127,127,.15);border-radius:8px;min-height:1em}' +
    '.ih-skel::after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);animation:ihShim 1.2s infinite}' +
    '@keyframes ihShim{to{transform:translateX(100%)}}' +
    '.ih-pulse{animation:ihPulse 1.4s infinite}@keyframes ihPulse{0%{box-shadow:0 0 0 0 rgba(29,158,117,.45)}70%{box-shadow:0 0 0 12px rgba(29,158,117,0)}100%{box-shadow:0 0 0 0 rgba(29,158,117,0)}}' +
    '}' +
    '@media (prefers-reduced-motion:reduce){::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation:none!important}*{scroll-behavior:auto!important}}';
  var st = doc.createElement('style'); st.setAttribute('data-ih', 'motion'); st.textContent = css; doc.head.appendChild(st);

  // ---- diagrams: stagger in once, when first visible ----
  var io = null;
  function arm(svg) {
    if (svg.__ihArmed || reduced()) return; svg.__ihArmed = true;
    var kids = svg.querySelectorAll('rect.b, text, .ln, .ar, g > rect, g > text'), i = 0, seen = new Set();
    Array.prototype.forEach.call(kids, function (k) {
      if (seen.has(k)) return; seen.add(k); k.classList.add('ih-n'); k.style.setProperty('--d', Math.min(i * 0.022, 0.7).toFixed(3) + 's'); i++;
      if (/(^|\s)ln(\s|$)/.test(k.getAttribute('class') || '') && !k.getAttribute('stroke-dasharray') && !/dash/.test(k.getAttribute('class') || '') && k.tagName.toLowerCase() !== 'text') { k.setAttribute('pathLength', '1'); k.classList.add('ih-d'); }
    });
    svg.classList.add('ih-armed');
    if (!('IntersectionObserver' in window)) { svg.classList.add('ih-go'); return; }
    io = io || new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { requestAnimationFrame(function () { e.target.classList.add('ih-go'); }); io.unobserve(e.target); } }); }, { threshold: 0.25 });
    io.observe(svg);
  }
  function scanDiagrams() { if (reduced()) return; doc.querySelectorAll('.dg-svg:not(.ih-armed)').forEach(arm); }
  var t = null, mo = new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) if (m[i].addedNodes.length) { clearTimeout(t); t = setTimeout(scanDiagrams, 60); return; } });
  function init() { if (!reduced()) { doc.body.classList.add('ih-anim'); setTimeout(function () { doc.body.classList.remove('ih-anim'); }, 900); } scanDiagrams(); mo.observe(doc.body, { childList: true, subtree: true }); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();

  // ---- helpers ----
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function countUp(el, to, ms, fmt) {
    to = +to || 0; fmt = fmt || function (v) { return String(Math.round(v)); };
    if (reduced() || !window.requestAnimationFrame) { el.textContent = fmt(to); return; }
    var t0 = null; function f(ts) { if (t0 == null) t0 = ts; var p = Math.min(1, (ts - t0) / (ms || 800)); el.textContent = fmt(to * ease(p)); if (p < 1) requestAnimationFrame(f); } requestAnimationFrame(f);
  }
  function ring(el, pct, color, ms, onTick) {
    function paint(v) { el.style.background = 'conic-gradient(' + color + ' ' + (v * 3.6) + 'deg, var(--border,#ddd) 0)'; if (onTick) onTick(v); }
    if (reduced() || !window.requestAnimationFrame) { paint(pct); return; }
    var t0 = null; function f(ts) { if (t0 == null) t0 = ts; var p = Math.min(1, (ts - t0) / (ms || 900)); paint(pct * ease(p)); if (p < 1) requestAnimationFrame(f); } requestAnimationFrame(f);
  }
  function burst(host, n) {
    if (reduced() || !host) return; var c = ['#0F7A59', '#D6A800', '#185FA5', '#C0453F', '#7F77DD'], r = host.getBoundingClientRect(); n = n || 16;
    for (var i = 0; i < n; i++) {
      var p = doc.createElement('i'), a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 70;
      p.style.cssText = 'position:fixed;z-index:5000;pointer-events:none;width:7px;height:7px;border-radius:2px;left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;background:' + c[i % c.length];
      doc.body.appendChild(p);
      if (p.animate) { var a1 = p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + (Math.sin(a) * d + 24) + 'px) rotate(' + Math.random() * 540 + 'deg)', opacity: 0 }], { duration: 850, easing: 'cubic-bezier(.2,.8,.3,1)' }); a1.onfinish = (function (p) { return function () { p.remove(); }; })(p); } else p.remove();
    }
  }
  function vibrate(ms) { if (!reduced() && navigator.vibrate) { try { navigator.vibrate(ms || 8); } catch (e) {} } }
  doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.rec,[data-haptic]'); if (b) vibrate(12); }, true);

  window.IHMotion = { countUp: countUp, ring: ring, burst: burst, vibrate: vibrate, reduced: reduced, scanDiagrams: scanDiagrams };
})();
