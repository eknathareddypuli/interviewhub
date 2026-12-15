#!/usr/bin/env node
// Generates sitemap.xml and robots.txt from the HTML pages present.
import fs from 'node:fs';
const SITE = 'https://interviewhub.eknathalabs.com';
const pages = fs.readdirSync('.').filter(f => f.endsWith('.html') && f !== 'offline.html').sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
const day = new Date().toISOString().slice(0, 10);
const pri = f => f === 'index.html' ? '1.0' : /_guide\.html$/.test(f) ? '0.8' : '0.6';
const url = f => f === 'index.html' ? SITE + '/' : `${SITE}/${f}`;
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(f => `  <url><loc>${url(f)}</loc><lastmod>${day}</lastmod><priority>${pri(f)}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync('robots.txt', `User-agent: *\nAllow: /\nDisallow: /tests/\nDisallow: /tools/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`sitemap.xml: ${pages.length} URLs; robots.txt written`);
