"""axe-core accessibility scan (WCAG 2 A/AA) on key pages, light and dark. Needs: npm i (axe-core), playwright. python3 -I tests/a11y.py"""
import http.server, threading, socketserver, os, sys, functools, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AXE = open(os.path.join(ROOT, 'node_modules/axe-core/axe.min.js')).read()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start(); B = f'http://127.0.0.1:{srv.server_address[1]}/'
PAGES = sys.argv[1:] or ['index.html', 'kubernetes_interview_guide.html', 'helm_interview_guide.html', 'behavioral_star_interview_guide.html', 'search.html', 'diagrams.html', 'decision_trees.html', 'resume_mapper.html', 'mock.html', 'drill.html', 'terraform_interview_guide.html', 'dr_ha_interview_guide.html', 'windows_hybrid_interview_guide.html', 'messaging_interview_guide.html', 'storage_virtualization_interview_guide.html']
bad = 0
with sync_playwright() as p:
    br = p.chromium.launch()
    for dark in (False, True):
        ctx = br.new_context(viewport={'width': 1100, 'height': 800}); pg = ctx.new_page()
        pg.add_init_script(f"try{{localStorage.setItem('ekn-dark','{1 if dark else 0}')}}catch(e){{}}")
        for f in PAGES:
            pg.goto(B + f); pg.wait_for_timeout(900)
            if f.endswith('_guide.html'): pg.click('#card-1 .q-header'); pg.wait_for_timeout(300)
            pg.evaluate(AXE)
            r = pg.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']},resultTypes:['violations']}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,help:v.help,ex:v.nodes.slice(0,2).map(n=>n.target.join(' ')+' :: '+(n.any[0]&&n.any[0].message||n.failureSummary||'').slice(0,140))})))")
            serious = [v for v in r if v['impact'] in ('serious', 'critical')]
            print(('FAIL ' if serious else 'PASS ') + ('dark ' if dark else 'light ') + f + f"  serious={len(serious)} other={len(r)-len(serious)}")
            for v in r: print('   ', v['impact'], v['id'], v['n'], '-', v['help']); [print('       ', e) for e in v['ex']]
            bad += len(serious)
        ctx.close()
    br.close()
print('SERIOUS VIOLATIONS', bad); sys.exit(1 if bad else 0)
