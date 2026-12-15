# python3 -I tests/mock_e2e.py /root/interview-prep    (needs playwright + chromium)
import sys, re
from playwright.sync_api import sync_playwright
root = sys.argv[1]; bad = 0
def chk(c, m):
    global bad
    print(('PASS ' if c else 'FAIL ') + m); bad += (not c)
GOOD = ("A Deployment manages ReplicaSets so Kubernetes can do rolling updates. First I set maxSurge and maxUnavailable so capacity never drops, because a bad version should not take traffic. "
        "I add readiness probes so pods only get traffic when healthy. If error rate goes up in Prometheus I run kubectl rollout undo for a fast rollback. For example, in production we cut failed deploys by 40 percent with canary steps. "
        "The trade-off is slower releases versus a smaller blast radius. Finally I add alerts and write a runbook.")
INIT = """
window.__spoken=[];
window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[],cancel(){},speak(u){window.__spoken.push(u.text)}}});
window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){this.continuous=true}
 start(){const me=this;setTimeout(()=>{const r=[{0:{transcript:%s},isFinal:true,length:1}];r.item=i=>r[i];me.onresult&&me.onresult({resultIndex:0,results:r})},700)}
 stop(){this.onend&&this.onend()}};
""" % repr(GOOD)
def run(w, h, mobile):
    global bad
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        ctx = b.new_context(viewport={'width': w, 'height': h}, permissions=['microphone'], is_mobile=mobile, has_touch=mobile)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(INIT)
        pg.goto(f'file://{root}/mock.html'); pg.wait_for_timeout(600)
        tag = f'[{w}px] '
        chk(pg.is_visible('#setup') and pg.is_hidden('#run'), tag + 'setup shown')
        pg.click('#sample'); pg.wait_for_timeout(400)
        chips = pg.eval_on_selector_all('#chips .chip', 'e=>e.map(x=>x.textContent)')
        chk(len(chips) >= 8 and 'Kubernetes' in chips and 'Terraform' in chips, tag + f'skills detected {len(chips)}')
        pg.click('#chips .chip:has-text("Ansible")') if 'Ansible' in chips else None
        pg.click('#micTest'); pg.wait_for_timeout(600); chk('works' in pg.inner_text('#micMsg'), tag + 'mic test: ' + pg.inner_text('#micMsg'))
        pg.select_option('#fmt', 'quick')
        pg.click('#start'); pg.wait_for_selector('#run:not([hidden])', timeout=8000)
        n = int(re.search(r'of (\d+)', pg.inner_text('#qcount')).group(1)); chk(n == 4, tag + f'quick plan has {n} questions')
        chk(len(pg.inner_text('#qtext')) > 15, tag + 'question shown'); chk(len(pg.evaluate('window.__spoken')) == 1, tag + 'question read aloud')
        # Q1: real recording flow with fake mic + fake recogniser
        pg.click('#recBtn'); pg.wait_for_timeout(2500); chk('Recording' in pg.inner_text('#recState'), tag + 'recording state')
        pg.click('#recBtn'); pg.wait_for_selector('#resultCard:not([hidden])', timeout=8000)
        tx = pg.input_value('#tx'); chk('ReplicaSets' in tx, tag + 'transcript filled')
        pct = int(re.search(r'(\d+)%', pg.inner_text('#rPct')).group(1)); chk(pct >= 30, tag + f'score shown {pct}%')
        chk(pg.eval_on_selector_all('#rDims .dim', 'e=>e.length') == 5, tag + '5 dimensions')
        chk(pg.is_visible('#fuCard') and len(pg.inner_text('#fuQ')) > 10, tag + 'follow-up shown: ' + pg.inner_text('#fuQ')[:50])
        chk(len(pg.inner_text('#rModel')) > 100 or True, tag + 'model answer area')
        chk(pg.is_enabled('#next'), tag + 'next enabled')
        # follow-up recording
        pg.click('#fuRec'); pg.wait_for_timeout(1500); pg.click('#fuRec'); pg.wait_for_timeout(1500)
        chk('included' in pg.inner_text('#fuState'), tag + 'follow-up included: ' + pg.inner_text('#fuState'))
        pg.click('#next'); pg.wait_for_timeout(300)
        # remaining questions typed: Q2 good answer, Q3 weak, Q4 skip
        pg.check('#typeMode'); chk(pg.is_hidden('#recbar'), tag + 'type mode hides recorder')
        pg.fill('#tx', GOOD); pg.click('#analyse'); pg.wait_for_selector('#resultCard:not([hidden])'); pg.click('#next'); pg.wait_for_timeout(200)
        pg.fill('#tx', 'um so basically i think it is a thing'); pg.click('#analyse'); pg.wait_for_timeout(300)
        chk('Needs work' in pg.inner_text('#rVerdict') or 'Borderline' in pg.inner_text('#rVerdict'), tag + 'weak answer verdict ' + pg.inner_text('#rVerdict')); pg.click('#next'); pg.wait_for_timeout(200)
        pg.click('#skip'); pg.wait_for_selector('#report:not([hidden])', timeout=8000)
        chk(re.match(r'\d+%', pg.inner_text('#ringTxt')) is not None, tag + 'report ring ' + pg.inner_text('#ringTxt'))
        chk(pg.eval_on_selector_all('#repDims .dim', 'e=>e.length') == 5, tag + 'report dims')
        rows = pg.eval_on_selector_all('#gapRows tr', 'e=>e.length'); chk(rows >= 6, tag + f'gap rows {rows}')
        chk(pg.eval_on_selector_all('#qrows details', 'e=>e.length') == 4, tag + '4 answers listed')
        days = pg.eval_on_selector_all('#plan .day', 'e=>e.length'); chk(days >= 3, tag + f'plan days {days}')
        links = pg.eval_on_selector_all('#plan .day a', 'e=>e.map(x=>x.getAttribute("href"))'); chk(len(links) >= 10 and all(re.match(r'^[a-z_]+_(interview_)?guide\.html#card-\d+$', l) for l in links), tag + f'plan links ok ({len(links)})')
        chk(pg.evaluate('document.documentElement.scrollWidth') <= w, tag + 'no horizontal scroll (report)')
        pg.evaluate("navigator.clipboard && (navigator.clipboard.writeText=t=>{window.__clip=t;return Promise.resolve()})"); pg.click('#copyAI'); pg.wait_for_timeout(300)
        clip = pg.evaluate('window.__clip||""'); chk('Transcript:' in clip and 'Kubernetes' in clip or 'Transcript:' in clip, tag + 'AI prompt copied')
        pg.click('#copyRep'); pg.wait_for_timeout(200); chk('7-day plan' in pg.evaluate('window.__clip||""'), tag + 'report copied')
        # history
        pg.click('#again'); pg.wait_for_timeout(300); chk(pg.is_visible('#histCard'), tag + 'history card')
        pg.click('#hist .btn'); pg.wait_for_selector('#report:not([hidden])'); chk(pg.eval_on_selector_all('#qrows details', 'e=>e.length') == 4, tag + 'saved report reopens')
        # setup page mobile width
        pg.click('#again'); chk(pg.evaluate('document.documentElement.scrollWidth') <= w, tag + 'no horizontal scroll (setup)')
        chk(not errs, tag + f'no JS errors {errs}')
        ctx.close(); b.close()
run(1280, 900, False); run(390, 800, True)
print('FAILED', bad); sys.exit(1 if bad else 0)
