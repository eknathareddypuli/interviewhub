"""Mock interview v2: incident simulation, video mode, notes, self-review, trend, weak->drill. python3 -I tests/mock_v2_e2e.py"""
import http.server, threading, socketserver, os, sys, functools, re
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start(); B = f'http://127.0.0.1:{srv.server_address[1]}/'
bad = 0
def chk(c, m):
    global bad; print(('PASS ' if c else 'FAIL ') + m); bad += (not c)
GOOD = "First I check severity and declare an incident, appoint an incident commander and look at the dashboard and the recent deploy. Because a deploy is the likely cause I keep rollback ready, post to the status page and communicate the blast radius. For example last quarter we did this in two minutes, a 90 percent faster response. The trade-off is speed versus certainty, so I verify after rollback."
INIT = """
window.__spoken=[];window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],cancel(){},speak(u){window.__spoken.push(u.text)}}});
window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){}start(){const me=this;setTimeout(()=>{const r=[{0:{transcript:(window.__say||%s)},isFinal:true,length:1}];r.item=i=>r[i];me.onresult&&me.onresult({resultIndex:0,results:r})},500)}stop(){this.onend&&this.onend()}};
""" % repr(GOOD)
def run(w, h):
    global bad
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        ctx = b.new_context(viewport={'width': w, 'height': h}, permissions=['microphone', 'camera']); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT); tag = f'[{w}] '
        pg.goto(B + 'mock.html'); pg.click('#sample'); pg.wait_for_timeout(300)
        opts = pg.eval_on_selector_all('#fmt option', 'e=>e.map(x=>x.value)'); chk('incident' in opts, tag + 'incident format offered')
        pg.click('#camTest'); pg.wait_for_timeout(700); chk('work' in pg.inner_text('#micMsg'), tag + 'camera test: ' + pg.inner_text('#micMsg'))
        pg.select_option('#fmt', 'incident'); pg.check('#optVideo'); pg.click('#start'); pg.wait_for_selector('#run:not([hidden])', timeout=8000)
        n = int(re.search(r'of (\d+)', pg.inner_text('#qcount')).group(1)); chk(n == 8, tag + f'incident has {n} stages')
        chk('stage 1 of 4' in pg.inner_text('#qguide'), tag + 'stage label: ' + pg.inner_text('#qguide'))
        chk(pg.is_visible('#scnIntro') and 'Situation' in pg.inner_text('#scnIntro'), tag + 'situation intro shown')
        chk(pg.inner_text('#qkind') == 'Incident', tag + 'kind pill')
        # Q1: record WITH video
        pg.evaluate("window.__say = window.__mock.S.items[0].model + ' For example we cut recovery by 90 percent. The trade-off is speed versus certainty, so I verify.'")
        pg.click('#recBtn'); pg.wait_for_timeout(1800)
        chk(pg.is_visible('#selfview'), tag + 'self view visible while recording'); chk(pg.is_visible('#wave'), tag + 'waveform visible')
        chk(pg.evaluate("document.getElementById('selfview').srcObject && document.getElementById('selfview').srcObject.getVideoTracks().length") == 1, tag + 'video track attached')
        pg.click('#recBtn'); pg.wait_for_selector('#resultCard:not([hidden])', timeout=8000)
        chk(pg.is_hidden('#selfview'), tag + 'self view hidden after stop')
        S = lambda: pg.evaluate('window.__mock.S.items[0]')
        it = S(); chk(it.get('hasVideo') is True, tag + 'item flagged hasVideo'); chk(it['analysis']['pct'] >= 50, tag + f"scenario answer scored {it['analysis']['pct']}%")
        chk(len(it['analysis']['covered']) >= 5, tag + 'scenario key points matched: ' + ', '.join(it['analysis']['covered'][:4]))
        chk(it['followup']['q'].startswith('Your first mitigation'), tag + 'incident follow-up')
        # remaining: weak typed answers
        pg.check('#typeMode')
        for i in range(1, 4):
            pg.click('#next'); pg.wait_for_timeout(250); pg.fill('#tx', 'I would look at it and fix it.'); pg.click('#analyse'); pg.wait_for_selector('#resultCard:not([hidden])')
        pg.click('#finish'); pg.wait_for_selector('#report:not([hidden])', timeout=8000)
        chk(pg.is_visible('#vidCard'), tag + 'on-camera review card shown'); chk(pg.is_visible('#trendCard'), tag + 'progress card shown')
        pg.click('#qrows details:first-child summary'); pg.wait_for_timeout(300)
        vid = pg.locator('#qrows details:first-child video'); chk(vid.count() == 1, tag + 'video element in report')
        chk(pg.evaluate("document.querySelector('#qrows video').src.startsWith('blob:')"), tag + 'video has blob source')
        pg.fill('#qrows details:first-child .noteadd input', 'rushed the trade-offs'); pg.click('#qrows details:first-child .noteadd button'); pg.wait_for_timeout(200)
        chk('rushed the trade-offs' in pg.inner_text('#qrows details:first-child .notes'), tag + 'note added')
        for lab in ('Looked at the camera', 'Sat upright'):
            pg.click(f'#qrows details:first-child label:has-text("{lab}") input')
        pg.wait_for_timeout(200); chk('yes' in pg.inner_text('#vidBox'), tag + 'review summary updates: ' + pg.inner_text('#vidBox')[:80].replace('\n', ' '))
        hist = pg.evaluate("JSON.parse(localStorage.getItem('ih_mock_hist'))[0].session.items[0]")
        chk(len(hist.get('notes', [])) == 1 and hist['review'].get('eye') is True, tag + 'notes and review persisted to history')
        chk(not any(k == 'blob' for k in hist), tag + 'no blob in stored history')
        # second session -> trend with 2 points and setup trend
        pg.click('#again'); pg.select_option('#fmt', 'quick'); pg.uncheck('#optVideo'); pg.check('#optDrill'); pg.click('#start'); pg.wait_for_selector('#run:not([hidden])')
        pg.check('#typeMode')
        for i in range(4):
            pg.fill('#tx', 'it depends and I would check things.'); pg.click('#analyse'); pg.wait_for_selector('#resultCard:not([hidden])')
            if i < 3: pg.click('#next'); pg.wait_for_timeout(250)
        pg.click('#finish'); pg.wait_for_selector('#report:not([hidden])')
        chk(pg.is_visible('#drillCard'), tag + 'drill card shown'); weak = pg.evaluate('IHP.weak().length'); chk(weak >= 3, tag + f'{weak} weak items fed to drill')
        chk(pg.locator('#trendBox svg circle').count() == 2, tag + 'trend has 2 points: %d' % pg.locator('#trendBox svg circle').count())
        chk(pg.is_hidden('#vidCard'), tag + 'no video card for audio-only session')
        pg.click('#again'); chk(pg.locator('#histTrend svg').count() == 1, tag + 'setup history trend drawn')
        chk(pg.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), tag + 'no horizontal scroll')
        chk(not errs, tag + 'no JS errors ' + str(errs[:2])); b.close()
run(1280, 800); run(390, 800)
print('FAILED', bad); sys.exit(1 if bad else 0)
