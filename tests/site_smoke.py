# python3 -I tests/site_smoke.py /root/interview-prep
import sys, os, re, glob
from playwright.sync_api import sync_playwright
root = sys.argv[1]; bad = 0
def chk(c, m):
    global bad
    print(('PASS ' if c else 'FAIL ') + m); bad += (not c)
pages = ['index.html', 'drill.html', 'search.html', 'diagrams.html', 'mock.html', 'resume_mapper.html', 'decision_trees.html'] + sorted(os.path.basename(f) for f in glob.glob(root + '/*_guide.html'))
with sync_playwright() as p:
    b = p.chromium.launch()
    for w, mob in ((1280, False), (390, True)):
        ctx = b.new_context(viewport={'width': w, 'height': 800}, is_mobile=mob, has_touch=mob)
        for f in pages:
            pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(f'file://{root}/{f}'); pg.wait_for_timeout(500 if 'guide' in f else 900)
            sw = pg.evaluate('document.documentElement.scrollWidth')
            fixed = pg.evaluate("(()=>{const s=document.querySelector('.lang-pick');return s?s.classList.contains('fixed'):null})()")
            ok = not errs and sw <= w
            if not ok or (fixed and not f.endswith('_guide.html')): chk(False, f'{f}@{w} errs={errs} scrollW={sw} langFixed={fixed}')
            pg.close()
        ctx.close()
    chk(True, f'{len(pages)} pages x 2 widths: no JS errors, no h-scroll, lang picker anchored')
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); pg.goto(f'file://{root}/index.html'); pg.wait_for_timeout(600)
    nav = pg.eval_on_selector_all('header nav a.hs', 'e=>e.map(x=>x.textContent.trim())'); chk(nav[:5] == ['Daily drill', 'Search', 'Diagrams', 'Mock interview', 'Resume mapper'], f'nav {nav}')
    pg.click('header nav a:has-text("Mock interview")'); pg.wait_for_timeout(500); chk(pg.url.endswith('mock.html'), 'nav opens mock.html')
    pg2 = b.new_page(viewport={'width': 390, 'height': 800}, is_mobile=True); pg2.goto(f'file://{root}/index.html'); pg2.wait_for_timeout(500)
    chk('Mock interview' in pg2.inner_text('.mnav'), 'mobile nav strip has Mock interview')
    for l in re.findall(r'href="([^"#]+\.html)', open(root + '/index.html').read()): 
        if not os.path.exists(os.path.join(root, l)): chk(False, 'missing file ' + l)
    b.close()
print('FAILED', bad); sys.exit(1 if bad else 0)
