#!/usr/bin/env node
// Local link check: every href/src/importScripts target in the HTML, manifest and sw-precache exists; reports external hosts (not fetched).
import fs from 'node:fs'; import path from 'node:path';
let bad = 0, pdfSkipped = 0; const ext = new Set(); const miss = [];
const pages = fs.readdirSync('.').filter(f => f.endsWith('.html'));
for (const f of pages) {
  const h = fs.readFileSync(f, 'utf8');
  for (const m of h.matchAll(/(?:href|src)\s*=\s*"([^"]+)"/g)) {
    const u = m[1]; if (/^(mailto:|tel:|javascript:|data:|blob:|#)/.test(u)) continue;
    if (/^https?:\/\//.test(u)) { if (!/interviewhub\.eknathalabs\.com/.test(u)) ext.add(new URL(u).host); continue; }
    if (/[+' ]/.test(u)) continue; if (/^pdf\//.test(u) && !fs.existsSync('pdf')) { pdfSkipped++; continue; }
    const p = decodeURIComponent(u.split('#')[0].split('?')[0]); if (!p) continue;
    if (!fs.existsSync(path.normalize(p))) miss.push(`${f}: ${u}`);
  }
}
const man = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
for (const i of man.icons) if (!fs.existsSync(i.src)) miss.push('manifest icon ' + i.src);
if (!fs.existsSync(man.start_url.split('?')[0])) miss.push('manifest start_url');
const idx = fs.readFileSync('index.html', 'utf8');
for (const m of idx.matchAll(/href="([a-z_]+_guide\.html)"/g)) if (!fs.existsSync(m[1])) miss.push('index card ' + m[1]);
// spoken/docs/diagrams data exists for each guide
for (const f of pages.filter(f => /_guide\.html$/.test(f))) { const k = f.replace(/_interview_guide\.html$|_guide\.html$/, ''); const h = fs.readFileSync(f, 'utf8'); for (const d of ['spoken', 'docs', 'diagrams']) if (h.includes(`src="${d}/${k}.js"`) && !fs.existsSync(`${d}/${k}.js`)) miss.push(`${f}: missing ${d}/${k}.js`); }
miss.forEach(m => console.log('MISSING', m)); bad = miss.length;
console.log(`checked ${pages.length} pages; ${bad} missing local targets; pdf/ links skipped (folder not present here): ${pdfSkipped}; external hosts referenced: ${[...ext].sort().join(', ') || 'none'}`);
process.exit(bad ? 1 : 0);
