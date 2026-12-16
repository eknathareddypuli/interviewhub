#!/usr/bin/env node
// Idempotently adds PWA/SEO head tags, JSON-LD and the shared UI scripts to every page.
// Usage (repo root): node tools/inject_ui.mjs
import fs from 'node:fs';
const SITE = 'https://interviewhub.eknathalabs.com';
const data = JSON.parse(fs.readFileSync('data/questions.json', 'utf8'));
const guideQs = {}; for (const g of data.guides) guideQs[g.file] = g.questions.map(q => ({ n: q.n, q: String(q.q).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&') }));
const PAGES = fs.readdirSync('.').filter(f => f.endsWith('.html') && f !== 'offline.html').sort();
const DEFAULT_DESC = {
  'index.html': '3,900+ DevOps, SRE, Platform and Cloud interview questions across 29 guides, with spoken answers, daily drill, flashcards and mock interviews. Free, offline and private.',
  'search.html': 'Search every question and answer across all InterviewHub guides. Works offline.',
  'diagrams.html': 'Browse 670+ architecture and flow diagrams from the InterviewHub guides.',
  'decision_trees.html': 'Click-through troubleshooting decision trees for Kubernetes, networking and production incidents.',
  'resume_mapper.html': 'Paste your resume and see which interview questions you are most likely to face. Runs in your browser.',
  'mock.html': 'Paste a job description, get a tailored mock interview, answer by voice or video, and get a scorecard, skill gaps and a 7-day plan.',
  'drill.html': 'A 10-card daily interview drill with spaced repetition, plus flashcards for any guide.'
};
const FAST = new Set(['kubernetes', 'ai', 'terraform', 'helm', 'gcp', 'aws', 'azure', 'cicd', 'devsecops_security', 'observability', 'ansible', 'openstack', 'container_lifecycle', 'windows_hybrid', 'messaging']);
const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['te', 'తెలుగు'], ['ta', 'தமிழ்'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം']];
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const strip = (h, a, b) => h.replace(new RegExp(`${a}[\\s\\S]*?${b}\\n?`, 'g'), '');

function normalize(html) {            // the four older guides are bare fragments with no doctype/head/body
  if (/<!DOCTYPE/i.test(html.slice(0, 200)) && /<body/i.test(html)) return html;
  const hdr = html.indexOf('<header'); if (hdr < 0) return html;
  const head = html.slice(0, hdr), rest = html.slice(hdr);
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n${head.trim()}\n</head>\n<body>\n${rest.trimEnd()}\n</body>\n</html>\n`;
}
function titleOf(h) { const m = /<title>([\s\S]*?)<\/title>/i.exec(h); return m ? m[1].replace(/&amp;/g, '&').trim() : 'InterviewHub'; }
function descOf(h, f) { const m = /<meta name="description" content="([^"]*)"/i.exec(h); return m ? m[1] : (DEFAULT_DESC[f] || 'InterviewHub: DevOps, SRE and cloud interview preparation.'); }

let changed = 0;
for (const f of PAGES) {
  let h = fs.readFileSync(f, 'utf8'), orig = h;
  h = normalize(h);
  h = strip(h, '<!--ih-head-->', '<!--/ih-head-->'); h = strip(h, '<!--ih-scripts-->', '<!--/ih-scripts-->');
  const isGuide = /_guide\.html$/.test(f), title = titleOf(h), desc = descOf(h, f), canon = `${SITE}/${f === 'index.html' ? '' : f}`;
  const tags = [];
  if (!/<meta name="description"/i.test(h)) tags.push(`<meta name="description" content="${esc(desc)}">`);
  if (!/rel="canonical"/i.test(h)) tags.push(`<link rel="canonical" href="${canon}">`);
  if (!/<meta name="viewport"/i.test(h)) tags.push('<meta name="viewport" content="width=device-width, initial-scale=1.0">');
  tags.push('<link rel="manifest" href="manifest.webmanifest">', '<meta name="theme-color" content="#0F7A59">', '<link rel="icon" href="icons/favicon.svg" type="image/svg+xml">', '<link rel="icon" href="icons/favicon-32.png" sizes="32x32" type="image/png">', '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">',
    '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="InterviewHub"><meta name="apple-mobile-web-app-status-bar-style" content="default">',
    `<meta property="og:type" content="website"><meta property="og:site_name" content="InterviewHub by EknathaLabs"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canon}"><meta property="og:image" content="${SITE}/icons/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${SITE}/icons/og-image.png">`);
  if (isGuide && guideQs[f]) {
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: title, description: desc, url: canon, numberOfItems: guideQs[f].length, inLanguage: 'en', isAccessibleForFree: true, publisher: { '@type': 'Organization', name: 'EknathaLabs', url: 'https://eknathalabs.com' }, itemListElement: guideQs[f].map((q, i) => ({ '@type': 'ListItem', position: i + 1, name: q.q, url: `${canon}#card-${q.n}` })) };
    tags.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`);
  } else if (f === 'index.html') {
    tags.push(`<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'InterviewHub', url: SITE + '/', description: desc, publisher: { '@type': 'Organization', name: 'EknathaLabs', url: 'https://eknathalabs.com' }, potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: SITE + '/search.html?q={search_term_string}' }, 'query-input': 'required name=search_term_string' } })}</script>`);
  }
  const headBlock = `<!--ih-head-->\n${tags.join('\n')}\n<!--/ih-head-->\n`;
  if (/<\/head>/i.test(h)) h = h.replace(/<\/head>/i, headBlock + '</head>'); else throw new Error('no </head> in ' + f);
  const scripts = ['motion.js', 'palette.js', 'pwa.js']; if (isGuide || f === 'index.html') scripts.unshift('progress.js'); if (isGuide || f === 'index.html') scripts.push('links.js');
  const own = { 'mock.html': ['progress.js'], 'drill.html': ['progress.js'] };       // pages that load these themselves
  const list = scripts.filter(s => !(own[f] || []).includes(s) && !(h.includes(`src="${s}"`) && !h.includes('<!--ih-scripts-->')));
  const block = `<!--ih-scripts-->\n${list.map(s => `<script src="${s}" defer></script>`).join('\n')}\n<!--/ih-scripts-->\n`;
  const i18n = h.lastIndexOf('<script src="i18n.js"');
  if (i18n >= 0) h = h.slice(0, i18n) + block + h.slice(i18n); else h = h.replace(/<\/body>/i, block + '</body>');
  // static language picker so the header has its final size at first paint (i18n.js adopts it)
  h = strip(h, '<!--ih-lang-->', '<!--/ih-lang-->');
  h = h.replace(/(<(?:button|a)\b[^>]*\bid="(?:dm-btn|dm|theme)")/, '<!--ih-lang--><select class="lang-pick" aria-label="Language">' + LANGS.map(l => `<option value="${l[0]}">${l[1]}</option>`).join('') + '</select><!--/ih-lang-->$1');
  if (isGuide) {   // defer data scripts (document order is preserved) and mark the main landmark
    h = h.replace(/<script src="([^"\/][^"]*\.js)"><\/script>/g, '<script src="$1" defer></script>');   // defer data scripts
    h = h.replace(/<html lang="en"(?! class)>/, '<html lang="en" class="ih-guide">');
    h = h.replace(/<div class="(wrap|container)">/, '<div class="$1" role="main">');
  }
  // freshness note on fast-moving guides (idempotent)
  h = strip(h, '<!--ih-fresh-->', '<!--/ih-fresh-->');
  if (isGuide && FAST.has(f.replace(/(_interview)?_guide\.html$/, ''))) {
    h = h.replace(/<div class="toolbar">/, `<!--ih-fresh--><p class="ih-fresh" role="note">Last reviewed Dec 2026. Versions, features and product names in this area change quickly: check the current official documentation before relying on a specific detail.</p><!--/ih-fresh-->\n<div class="toolbar">`);
  }
  if (h !== orig) { fs.writeFileSync(f, h); changed++; }
}
console.log(`inject_ui: ${PAGES.length} pages processed, ${changed} changed`);
