/* "Go deeper" cross-links to other EknathaLabs tools, shown at the bottom of each guide and on the home page.
 * Plain outbound links (no tracking, no scripts loaded from those sites). Hidden in print. */
(function () {
  'use strict';
  var T = {
    kubedrill: { n: 'KubeDrill', d: 'Hands-on Kubernetes practice lab', u: 'https://kubedrill.eknathalabs.com' },
    marga: { n: 'MARGA', d: 'Structured DevOps, cloud and SRE learning paths', u: 'https://marga.eknathalabs.com' },
    certs: { n: 'Certification prep', d: 'Plan and practise for cloud and Kubernetes certifications', u: 'https://certs.eknathalabs.com' },
    chaos: { n: 'ChaosLab', d: 'Practise failure scenarios and chaos engineering', u: 'https://chaoslab.eknathalabs.com' },
    arch: { n: 'ArchLab', d: 'Draw and export architecture diagrams, offline', u: 'https://arch.eknathalabs.com' },
    db: { n: 'DB Encyclopedia', d: 'Database concepts and engines at a glance', u: 'https://db.eknathalabs.com' },
    lce: { n: 'Linux Command Explainer', d: 'Understand any command and check its risk before you run it', u: 'https://linux-command-explainer.eknathalabs.com' },
    resume: { n: 'Resumelytics', d: 'Check your resume against ATS keywords, privately in your browser', u: 'https://resumelytics.eknathalabs.com' }
  };
  var MAP = {
    dr_ha: ['chaos', 'arch', 'marga'], storage_virtualization: ['lce', 'arch', 'marga'], windows_hybrid: ['certs', 'marga', 'lce'], messaging: ['arch', 'marga', 'db'], kubernetes: ['kubedrill', 'chaos', 'certs', 'marga'], helm: ['kubedrill', 'marga', 'certs'], container_lifecycle: ['kubedrill', 'lce', 'marga'],
    sre_reliability: ['chaos', 'marga', 'arch'], observability: ['chaos', 'marga', 'arch'], sre_devops_scenarios: ['chaos', 'kubedrill', 'marga'],
    linux: ['lce', 'certs', 'marga'], coding_scripting: ['lce', 'marga'], python_sre: ['lce', 'marga'], ansible: ['lce', 'marga', 'certs'], git_production: ['lce', 'marga'],
    networking: ['arch', 'marga', 'certs'], database_performance: ['db', 'marga'],
    aws: ['certs', 'arch', 'marga'], azure: ['certs', 'arch', 'marga'], gcp: ['certs', 'arch', 'marga'], openstack: ['certs', 'arch', 'marga'], terraform: ['certs', 'arch', 'marga'],
    architecture_tradeoffs: ['arch', 'marga'], system_design: ['arch', 'marga'], cicd: ['marga', 'chaos', 'lce'], devsecops_security: ['marga', 'certs', 'lce'],
    ai: ['marga', 'arch'], behavioral_star: ['resume', 'marga'], product_management: ['resume', 'marga', 'arch']
  };
  var HOME = ['marga', 'kubedrill', 'chaos', 'arch', 'certs', 'resume', 'db', 'lce'];
  var doc = document;
  var st = doc.createElement('style');
  st.textContent = '.ih-more{margin:2rem auto 1rem;max-width:1100px;padding:0 1rem}.ih-more h2{font-size:14px;font-weight:700;margin-bottom:.2rem}.ih-more p.s{font-size:12px;opacity:.7;margin-bottom:.7rem}' +
    '.ih-more .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}' +
    '.ih-more a{display:block;text-decoration:none;color:inherit;border:1px solid rgba(127,127,127,.35);border-radius:12px;padding:11px 13px;min-height:44px;background:rgba(127,127,127,.05);transition:border-color .15s,transform .15s}' +
    '.ih-more a:hover{border-color:#0F7A59;transform:translateY(-1px)}.ih-more a b{display:block;font-size:14px;color:#0F6E56}body.dark .ih-more a b{color:#4dd4a8}.ih-more a span{font-size:12px;opacity:.8}' +
    '@media print{.ih-more{display:none!important}}';
  doc.head.appendChild(st);
  function build(ids, title, sub) {
    var box = doc.createElement('section'); box.className = 'ih-more'; box.setAttribute('aria-label', title);
    var h = doc.createElement('h2'); h.textContent = title; var p = doc.createElement('p'); p.className = 's'; p.textContent = sub; box.appendChild(h); box.appendChild(p);
    var g = doc.createElement('div'); g.className = 'g';
    ids.forEach(function (id) { var t = T[id]; if (!t) return; var a = doc.createElement('a'); a.href = t.u; a.target = '_blank'; a.rel = 'noopener'; var b = doc.createElement('b'); b.textContent = t.n + ' ↗'; var s = doc.createElement('span'); s.textContent = t.d; a.appendChild(b); a.appendChild(s); g.appendChild(a); });
    box.appendChild(g); return box;
  }
  function init() {
    var file = location.pathname.split('/').pop() || 'index.html';
    if (/_guide\.html$/.test(file)) {
      var key = file.replace(/\.html$/, '').replace(/_interview_guide$|_guide$/, ''), ids = MAP[key] || ['marga', 'certs'];
      var c = doc.querySelector('.container'); var box = build(ids, 'Go deeper on EknathaLabs', 'Free tools that pair with this guide. They open on their own sites and need an internet connection.');
      if (c && c.parentNode) c.parentNode.insertBefore(box, c.nextSibling); else doc.body.appendChild(box);
    } else if (doc.getElementById('ih-more-home')) {
      var h = doc.getElementById('ih-more-home'); h.appendChild(build(HOME, 'More from EknathaLabs', 'Free, offline-first tools for learning and building. Every one is free for everyone.'));
    }
  }
  window.IHLinks = { tools: T, map: MAP };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
