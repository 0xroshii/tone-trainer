"""Play the built game. Usage: play.py <shots folder> <voices folder> modes|voice|edge"""
import sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
shots,voices,part=Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3]
page_url=(Path(__file__).parent.parent/'index.html').resolve().as_uri()
SPY="""window.said=[];speechSynthesis.speak=u=>said.push(u.text);speechSynthesis.cancel=()=>{};"""
errors=[]
def open_(b,init='',size=(375,667),**k):
    c=b.new_context(viewport=dict(width=size[0],height=size[1]),**k);g=c.new_page();g.set_default_timeout(8000)
    g.on('pageerror',lambda e:errors.append(str(e)));g.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    g.add_init_script(SPY+init);g.goto(page_url);return g
def fit(g,what):
    w,h=g.evaluate("[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]")
    assert w<=0,(what,'too wide',w)
    if h>0:print('  scrolls',h,'px:',what)
def reply(g,right=True):
    word=g.evaluate("said[said.length-1]")
    w=g.evaluate("h=>[...PAIRS.flatMap(p=>[p.a,p.b]),...ONE,...TWO].find(w=>w.hz===h)",word)
    if g.locator('[data-act=pair]').count():
        for b in g.locator('[data-act=pair]').all():
            if (b.inner_text().split('\n')[0]==w['py'].replace('.',''))==right:b.click();break
    else:
        for i,t in enumerate(w['t']):
            n=t if right else (1 if t!=1 else 4)
            g.click(f'[data-act=tone][data-i="{i}"][data-n="{n}"]')
    assert g.locator('b.good' if right else 'b.bad').count()==1,(word,right)
    return w
with sync_playwright() as p:
    if part=='modes':
        b=p.chromium.launch(args=['--mute-audio'])
        for size in((375,667),(1280,800),(320,568)):
            g=open_(b,size=size);fit(g,f'home {size}');g.screenshot(path=shots/f'home-{size[0]}.png')
            for m in('pairs','one','two'):
                g.click(f'[data-mode={m}]');fit(g,f'{m} question {size}');g.screenshot(path=shots/f'q-{m}-{size[0]}.png')
                for i in range(10):
                    reply(g,i%5!=1);fit(g,f'{m} answer {size}')
                    if i==1:g.screenshot(path=shots/f'a-{m}-{size[0]}.png')
                    g.click('[data-act=next]')
                assert g.locator('h1').inner_text()=='8 of 10';fit(g,'results');g.click('[data-act=home]')
            s=json.loads(g.evaluate("localStorage.getItem('tone-trainer.v1')"));assert s['rounds']==3 and s['modes']['two']==[8,10],s
            g.click('summary');g.screenshot(path=shots/f'mytones-{size[0]}.png');assert g.evaluate("[...document.querySelectorAll('button')].every(b=>[...b.children].every(c=>c.getBoundingClientRect().right<=b.getBoundingClientRect().right))"),'text leaves its button';g.reload();assert g.locator('.mode',has_text='8 of 10 right').count()==3,g.locator('.mode').all_inner_texts()
    if part=='voice':
        # Each word is fed in as the microphone; the drawn line and the comment must suit the tone.
        for hz,want in(('猫','right shape'),('钱','right shape'),('狗','right shape'),('去','right shape')):
            f=voices/f'Shelley_Chinese_China_mainland_-{hz}.wav';assert f.exists(),f
            b=p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',f'--use-file-for-fake-audio-capture={f}%noloop','--mute-audio'])
            g=open_(b);g.evaluate("h=>{const w=ONE.find(w=>w.hz===h);ONE.length;Math.random=()=>0}",hz)
            i=g.evaluate("h=>ONE.findIndex(w=>w.hz===h)",hz);g.evaluate("i=>{let n=0;Math.random=()=>n++?0:(i+.5)/32}",i)
            g.click('[data-mode=one]');w=reply(g);assert w['hz']==hz,(w,hz)
            g.click('[data-act=rec]');g.wait_for_selector('[data-act=stop]');g.wait_for_timeout(1500);g.click('[data-act=stop]')
            g.wait_for_selector('[data-act=mine]');t=g.locator('.verdict').first.inner_text();print(' ',w['py'],'|',t);fit(g,'after recording')
            g.screenshot(path=shots/f'voice-{w["t"][0]}.png');assert want in t
            assert g.locator('.chart path[stroke="#c4204f"]').first.bounding_box()['width']>150,'line not visible'
            g.click('[data-act=next]');assert not g.locator('[data-act=mine]').count();b.close()
    if part=='edge':
        b=p.chromium.launch(args=['--mute-audio'])
        g=open_(b,"Object.defineProperty(MediaDevices.prototype,'getUserMedia',{value:()=>Promise.reject(new DOMException('x','NotAllowedError'))});")
        g.click('[data-mode=pairs]');reply(g);g.click('[data-act=rec]');g.get_by_text('microphone is blocked').wait_for();g.click('[data-act=next]')
        g=open_(b,"Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});");g.click('[data-mode=one]');reply(g);g.click('[data-act=leave]');g.get_by_text('not saving progress').wait_for()
        g=open_(b,"try{localStorage.setItem('tone-trainer.v1','{\"weight\":5,\"modes\":null}')}catch(e){}");g.click('[data-mode=two]');reply(g)
        b.close();b=p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio'])
        g=open_(b);g.click('[data-mode=one]');reply(g);g.click('[data-act=rec]');g.wait_for_selector('[data-act=stop]');g.click('[data-act=next]');g.wait_for_timeout(600);assert g.locator('[data-act=tone]').count()==4
        w=p.webkit.launch();d={k:v for k,v in p.devices['iPhone 13'].items() if k!='default_browser_type'};c=w.new_context(**d);g=c.new_page();g.on('pageerror',lambda e:errors.append('webkit '+str(e)));g.goto(page_url)
        g.click('[data-mode=two]');g.click('[data-act=tone][data-i="0"][data-n="1"]');g.click('[data-act=tone][data-i="1"][data-n="1"]');g.wait_for_selector('.chart');fit(g,'iphone');g.screenshot(path=shots/'webkit.png')
assert not errors,errors
print('PASS',part)
