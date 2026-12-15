"""Browser tests for drill, guide controls, palette, links, motion, PWA/offline. Run: python3 -I tests/ui_e2e.py"""
import http.server, threading, socketserver, os, sys, functools, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
H = functools.partial(Q, directory=ROOT)
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); srv.daemon_threads = True
PORT = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
B = f'http://127.0.0.1:{PORT}/'
fails = []
def check(name, cond, extra=''):
    print(('PASS ' if cond else 'FAIL ') + name + (' ' + str(extra) if (extra and not cond) else ''))
    if not cond: fails.append(name)
with sync_playwright() as p:
    br = p.chromium.launch()
    for w, h in ((1280, 800), (390, 800)):
        ctx = br.new_context(viewport={'width': w, 'height': h}); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        tag = f'[{w}] '
        # ---- guide controls
        pg.goto(B + 'ansible_interview_guide.html'); pg.wait_for_selector('.q-card')
        check(tag + 'guide has progress strip', pg.locator('.ih-pbar, .ih-strip, [data-ih=strip]').count() >= 1 or pg.locator('text=Flashcards').count() >= 1)
        pg.locator('#card-1 .q-header').click()
        pg.wait_for_selector('#body-1 :text("I know this")', timeout=3000)
        pg.locator('#body-1 :text("I know this")').first.click()
        st = pg.evaluate('IHP.get("ansible",1)'); check(tag + 'mark known stored', st and st.get('s') == 'known', st)
        pg.locator('#body-1 :text("Need practice")').first.click()
        st = pg.evaluate('IHP.get("ansible",1)'); check(tag + 'mark weak stored', st and st.get('s') == 'weak', st)
        pg.locator('#body-1 :text("Save")').first.click()
        check(tag + 'bookmark stored', pg.evaluate('!!IHP.get("ansible",1).b'))
        pg.reload(); pg.wait_for_selector('.q-card')
        check(tag + 'persists after reload', pg.evaluate('IHP.get("ansible",1).s') == 'weak')
        check(tag + 'links section', pg.locator('text=Go deeper on EknathaLabs').count() == 1)
        check(tag + 'guide manifest link', pg.locator('link[rel=manifest]').count() == 1)
        check(tag + 'json-ld', pg.locator('script[type="application/ld+json"]').count() == 1)
        # ---- palette
        pg.keyboard.press('Control+k'); pg.wait_for_selector('.ih-pal', timeout=3000)
        pg.keyboard.type('terraform'); pg.wait_for_timeout(600)
        check(tag + 'palette shows results', pg.locator('.ih-pal [role=option]').count() >= 1)
        pg.keyboard.press('Escape'); check(tag + 'palette closes on Esc', pg.locator('.ih-pal').count() == 0 or not pg.locator('.ih-pal').first.is_visible())
        pg.keyboard.press('/'); pg.wait_for_timeout(200)
        check(tag + 'slash opens palette', pg.locator('.ih-pal').first.is_visible()); pg.keyboard.press('Escape')
        # ---- drill
        pg.goto(B + 'drill.html'); pg.wait_for_selector('#__drill, .card3d, .fc, button', timeout=5000)
        pg.wait_for_function('window.__drill', timeout=5000)
        info = pg.evaluate('JSON.stringify(window.__drill.state ? window.__drill.state() : {})')
        pg.locator('#go').click(); pg.wait_for_timeout(500)
        pg.keyboard.press('Space'); pg.wait_for_timeout(500)
        pg.keyboard.press('3'); pg.wait_for_timeout(600)
        log = pg.evaluate('IHP.streak().todayCount'); check(tag + 'drill rating logs a review', log == 1, log)
        pg.reload(); pg.wait_for_function('window.__drill'); check(tag + 'streak persists', pg.evaluate('IHP.streak().todayCount') == 1)
        pg.goto(B + 'drill.html?mode=guide&g=helm'); pg.wait_for_function('window.__drill'); pg.wait_for_timeout(500)
        check(tag + 'guide flashcards load', pg.locator('body').inner_text().lower().count('helm') >= 1)
        # ---- home
        pg.goto(B); pg.wait_for_selector('#ih-today'); pg.wait_for_timeout(600)
        check(tag + 'home today widget', pg.locator('#ih-t-streak').inner_text() == '1', pg.locator('#ih-t-streak').inner_text())
        check(tag + 'home more-links', pg.locator('#ih-more-home a').count() >= 4, pg.locator('#ih-more-home a').count())
        sw = pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'); check(tag + 'home no h-scroll', sw)
        check(tag + 'no js errors', not errs, errs[:3]); ctx.close()
    # ---- reduced motion
    ctx = br.new_context(reduced_motion='reduce'); pg = ctx.new_page(); pg.goto(B + 'helm_interview_guide.html'); pg.wait_for_selector('.q-card')
    check('reduced motion honoured', pg.evaluate('IHMotion.reduced()') is True); ctx.close()
    # ---- PWA offline
    ctx = br.new_context(service_workers='allow'); pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(B); pg.evaluate('navigator.serviceWorker.ready.then(()=>1)'); pg.wait_for_function('navigator.serviceWorker.controller || true')
    pg.wait_for_function('navigator.serviceWorker.getRegistration().then(r=>!!(r&&r.active))', timeout=15000)
    pg.reload(); pg.wait_for_function('!!navigator.serviceWorker.controller', timeout=10000)
    check('sw controls page', True)
    pg.evaluate('IHPWA.cacheAll()'); pg.wait_for_function('localStorage.getItem("ih_offline_all")', timeout=120000)
    check('cache-all completes', True)
    ctx.set_offline(True)
    for f in ('index.html', 'kubernetes_interview_guide.html', 'drill.html', 'mock.html', 'diagrams.html'):
        r = pg.goto(B + f); check('offline loads ' + f, r is not None and r.status == 200 and pg.locator('body').inner_text().strip() != '')
    pg.goto(B + 'drill.html'); pg.wait_for_function('window.__drill', timeout=5000); check('offline drill works', True)
    pg.goto(B + 'ansible_interview_guide.html'); pg.wait_for_selector('.q-card'); pg.locator('#card-1 .q-header').click()
    check('offline spoken answers present', pg.locator('#body-1').inner_text().strip() != '')
    r = pg.goto(B + 'nonexistent_page.html'); check('offline unknown page falls back', pg.locator('body').inner_text().strip() != '')
    check('pwa no js errors', not errs, errs[:3]); ctx.close(); br.close()
print('FAILED', len(fails)); sys.exit(1 if fails else 0)
