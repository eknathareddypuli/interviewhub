// Fails if sw-precache.js is stale or lists missing files.   node tests/precache.test.mjs
import fs from 'node:fs'; import vm from 'node:vm'; import { execSync } from 'node:child_process';
const read = () => { const sb = { self: {} }; vm.createContext(sb); vm.runInContext(fs.readFileSync('sw-precache.js', 'utf8'), sb); return sb.self; };
const before = read(); execSync('node tools/build_sw.mjs', { stdio: 'pipe' }); const after = read(); let bad = 0;
const t = (n, c) => { console.log((c ? 'PASS ' : 'FAIL ') + n); if (!c) bad++; };
t('sw-precache.js is up to date (run: node tools/build_sw.mjs)', before.IH_VERSION === after.IH_VERSION);
t('every listed file exists', after.IH_ALL.every(f => fs.existsSync(f)));
t('core includes shell pages', ['index.html', 'drill.html', 'mock.html', 'offline.html', 'manifest.webmanifest', 'pwa.js'].every(f => after.IH_CORE.includes(f)));
t('all guides + data are in the full list', fs.readdirSync('.').filter(f => /_guide\.html$/.test(f)).every(f => { const k = f.replace(/_interview_guide\.html$|_guide\.html$/, ''); return [f, `spoken/${k}.js`, `docs/${k}.js`, `diagrams/${k}.js`].filter(x => fs.existsSync(x)).every(x => after.IH_ALL.includes(x)); }));
t('sw.js and tests are not cached', !after.IH_ALL.some(f => /^(sw\.js|tests\/|tools\/|node_modules\/)/.test(f)));
process.exit(bad ? 1 : 0);
