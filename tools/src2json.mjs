#!/usr/bin/env node
// Builds newq/<key>.json from newq/src/<key>*.mjs. Each src module default-exports an array of tuples:
//   [tag, question, paragraph(html), [cmd lines], tip, spokenAnswer, [followups]]   (standard guides)
// or objects (special-schema guides). Usage: node tools/src2json.mjs <key>
import fs from 'node:fs';
const key = process.argv[2], outFile = process.argv[3] || `newq/${key}.json`; const dir = 'newq/src';
const files = fs.readdirSync(dir).filter(f => f.startsWith(key) && /^\d*\.?[a-z0-9_]*\.mjs$/.test(f) && (f === key + '.mjs' || /^.+_\d+\.mjs$/.test(f) && f.replace(/_\d+\.mjs$/, '') === key)).sort();
let out = [];
for (const f of files) { const m = (await import(new URL(`../${dir}/${f}`, import.meta.url))).default; for (const it of m) out.push(Array.isArray(it) ? { tag: it[0], q: it[1], p: it[2], cmds: it[3], tip: it[4], a: it[5], f: it[6] } : it); }
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
const w = out.map(x => x.a.trim().split(/\s+/).length); console.log(key, out.length, 'items from', files.join(','), 'words min/max', Math.min(...w), Math.max(...w));
