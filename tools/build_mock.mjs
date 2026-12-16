#!/usr/bin/env node
// Builds mock_data.js (question index + skill vocabulary) for the mock interview page.
// Usage: node tools/extract.mjs && node tools/build_mock.mjs      (run from repo root)
import fs from 'node:fs';
import vm from 'node:vm';
import { VOCAB } from './vocab.mjs';

const data = JSON.parse(fs.readFileSync('data/questions.json', 'utf8'));
const keyOf = f => f.replace(/\.html$/, '').replace(/_interview_guide$|_guide$/, '');
const spoken = {};
for (const f of fs.readdirSync('spoken')) {
  const sb = { window: {} }; vm.createContext(sb);
  vm.runInContext(fs.readFileSync(`spoken/${f}`, 'utf8'), sb);
  const [k, v] = Object.entries(sb.window.SPOKEN)[0];
  spoken[k] = new Set(Object.keys(v).map(Number));
}
const kindOf = k => ({ behavioral_star: 'beh', sre_devops_scenarios: 'scn', system_design: 'scn', architecture_tradeoffs: 'scn' }[k] || 'tech');
const shortName = {
  terraform: 'Terraform', kubernetes: 'Kubernetes', gcp: 'GCP', aws: 'AWS', azure: 'Azure', networking: 'Networking',
  linux: 'Linux', database_performance: 'Databases', container_lifecycle: 'Containers', git_production: 'Git',
  observability: 'Observability', cicd: 'CI/CD', sre_reliability: 'SRE', product_management: 'Platform PM',
  coding_scripting: 'Coding', devsecops_security: 'DevSecOps', behavioral_star: 'Behavioral',
  sre_devops_scenarios: 'Scenarios', openstack: 'OpenStack', ai: 'AI / LLM', ansible: 'Ansible', python_sre: 'Python SRE',
  dr_ha: 'DR & HA', storage_virtualization: 'Storage & Virtualization', windows_hybrid: 'Windows & Hybrid', messaging: 'Messaging', helm: 'Helm', architecture_tradeoffs: 'Architecture', system_design: 'System design'
};
const guides = data.guides.map(g => { const k = keyOf(g.file); return [g.file, shortName[k] || k, k, kindOf(k)]; });
const q = [];
data.guides.forEach((g, gi) => {
  const k = keyOf(g.file);
  for (const x of g.questions) {
    const inTitle = [], inBody = [];
    VOCAB.forEach(([, , re], id) => { if (re.test(x.q)) inTitle.push(id); else if (re.test(x.text)) inBody.push(id); });
    q.push([gi, x.n, x.q.replace(/&amp;/g, '&'), inTitle, inBody, spoken[k]?.has(Number(x.n)) ? 1 : 0]);
  }
});
const vocab = VOCAB.map(([label, cat, re]) => [label, cat, re.source, re.flags]);
const out = 'window.MOCK_INDEX=' + JSON.stringify({ g: guides, q, built: data.generated }) + ';\nwindow.MOCK_VOCAB=' + JSON.stringify(vocab) + ';\n';
fs.writeFileSync('mock_data.js', out);
console.log(`mock_data.js: ${q.length} questions, ${vocab.length} skills, ${Math.round(out.length / 1024)} KB`);
