"""Play the built game. Usage: play.py <shots folder> <voices folder> modes|voice|edge|audio"""
import sys,json,re,threading,functools,http.server
from pathlib import Path
from playwright.sync_api import sync_playwright
shots,voices,part=Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3]
page_url=(Path(__file__).parent.parent/'index.html').resolve().as_uri()
# Words reach the test either as device speech or as a recorded clip; both land in said. Clips are not really played here.
SPY="""window.said=[];window.clips=[];speechSynthesis.speak=u=>said.push(u.text);speechSynthesis.cancel=()=>{};
{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!this.dataset.say)return play.call(this);said.push(this.dataset.say);clips.push(this.src);this.dispatchEvent(new Event('playing'));return Promise.resolve()}}"""
LISTS=dict(pairs="PAIRS.flatMap(p=>[p.a,p.b])",one="ONE",two="TWO",tonepairs="Object.values(TONE_PAIRS).flat()",sandhi="SANDHI")
errors=[]
def open_(b,init='',size=(375,667),**k):
    c=b.new_context(viewport=dict(width=size[0],height=size[1]),**k);g=c.new_page();g.set_default_timeout(8000)
    g.on('pageerror',lambda e:errors.append(str(e)));g.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    g.add_init_script(SPY+init);g.goto(page_url);return g
def fit(g,what):
    w,h=g.evaluate("[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]")
    assert w<=0,(what,'too wide',w)
    if h>0:print('  scrolls',h,'px:',what)
def reply(g,right=True,mode='one'):
    word=g.evaluate("said[said.length-1]")
    w=g.evaluate(f"h=>{LISTS[mode]}.find(w=>w.hz===h)",word);assert w,(mode,word)
    if mode=='sandhi':
        t=w['t'][w['k']];g.click(f'[data-act=tone][data-i="{w["k"]}"][data-n="{t if right else (1 if t!=1 else 4)}"]')
    elif g.locator('[data-act=pair]').count():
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
            for m in('pairs','one','two','tonepairs','sandhi'):
                g.click(f'[data-mode={m}]');fit(g,f'{m} question {size}');g.screenshot(path=shots/f'q-{m}-{size[0]}.png')
                for i in range(10):
                    reply(g,i%5!=1,m);fit(g,f'{m} answer {size}')
                    if i==1:g.screenshot(path=shots/f'a-{m}-{size[0]}.png')
                    g.click('[data-act=next]')
                assert g.locator('h1').inner_text()=='8 of 10';fit(g,'results');g.click('[data-act=home]')
            s=json.loads(g.evaluate("localStorage.getItem('tone-trainer.v1')"));assert s['rounds']==5 and s['modes']['two']==[8,10] and s['modes']['sandhi']==[8,10],s
            assert sum(v[1] for v in s['cells'].values())==10 and sum(v[1] for v in s['sandhi'].values())==10,s
            g.click('summary');g.screenshot(path=shots/f'mytones-{size[0]}.png');assert g.evaluate("[...document.querySelectorAll('button')].every(b=>[...b.children].every(c=>c.getBoundingClientRect().right<=b.getBoundingClientRect().right))"),'text leaves its button';g.reload();assert g.locator('.mode',has_text='8 of 10 right').count()==5,g.locator('.mode').all_inner_texts()
            # The tone pair map: 20 cells, a cell lists its words, and drilling it stays in that row.
            g.click('[data-act=map]');assert g.locator('[data-act=cell]').count()==20;fit(g,f'map {size}')
            g.click('[data-act=cell][data-c="3-3"]');assert g.locator('[data-act=hw]').count()==3;fit(g,f'map cell {size}');g.screenshot(path=shots/f'map-{size[0]}.png')
            g.click('[data-act=hw][data-i="0"]');assert g.evaluate("said[said.length-1]")=='你好'
            g.click('[data-act=drill]')
            for i in range(10):
                w=reply(g,True,'tonepairs');assert w['cell'][0]=='3',w;g.click('[data-act=next]')
            assert g.locator('h1').inner_text()=='10 of 10';g.click('[data-act=map]');assert g.locator('[data-act=cell][data-c="3-3"]').get_attribute('aria-pressed')=='true';g.click('[data-act=home]')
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
        g.click('[data-mode=pairs]');reply(g,True,'pairs');g.click('[data-act=rec]');g.get_by_text('microphone is blocked').wait_for();g.click('[data-act=next]')
        g=open_(b,"Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}});");g.click('[data-mode=one]');reply(g);g.click('[data-act=leave]');g.get_by_text('not saving progress').wait_for()
        g=open_(b,"try{localStorage.setItem('tone-trainer.v1','{\"weight\":5,\"modes\":null}')}catch(e){}");g.click('[data-mode=two]');reply(g,True,'two')
        b.close();b=p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--mute-audio'])
        g=open_(b);g.click('[data-mode=one]');reply(g);g.click('[data-act=rec]');g.wait_for_selector('[data-act=stop]');g.click('[data-act=next]');g.wait_for_timeout(600);assert g.locator('[data-act=tone]').count()==4
        w=p.webkit.launch();d={k:v for k,v in p.devices['iPhone 13'].items() if k!='default_browser_type'};c=w.new_context(**d);g=c.new_page();g.on('pageerror',lambda e:errors.append('webkit '+str(e)));g.goto(page_url)
        g.click('[data-mode=two]');g.click('[data-act=tone][data-i="0"][data-n="1"]');g.click('[data-act=tone][data-i="1"][data-n="1"]');g.wait_for_selector('.chart');fit(g,'iphone');g.screenshot(path=shots/'webkit.png')
        g.click('[data-act=leave]');g.click('[data-mode=sandhi]');g.click('[data-act=tone] >> nth=0');g.wait_for_selector('.chart');fit(g,'iphone sandhi')
    if part=='audio':
        # Real clip playback over http, the fallback when a clip fails, and the offline file that has no clips.
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self,*a):pass
        srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(Path(__file__).parent.parent)));threading.Thread(target=srv.serve_forever,daemon=True).start()
        base=f'http://127.0.0.1:{srv.server_port}/'
        REC="""window.said=[];window.played=[];window.ended=0;speechSynthesis.speak=u=>said.push(u.text);speechSynthesis.cancel=()=>{};
        {const play=HTMLMediaElement.prototype.play,seen=new WeakSet();HTMLMediaElement.prototype.play=function(){if(this.dataset.say){played.push([this.dataset.say,this.src]);if(!seen.has(this)){seen.add(this);this.addEventListener('ended',()=>ended++)}}return play.call(this)}}"""
        b=p.chromium.launch(args=['--mute-audio','--autoplay-policy=no-user-gesture-required'])
        def page(url,route=False):
            g=b.new_context(viewport=dict(width=375,height=667)).new_page();g.set_default_timeout(8000);got=[]
            g.on('pageerror',lambda e:errors.append(str(e)));g.on('response',lambda r:got.append(r.status) if '/audio/' in r.url else None)
            if route:g.route('**/audio/*.mp3',lambda r:r.fulfill(status=404,body=''))
            g.add_init_script(REC);g.goto(url);return g,got
        g,got=page(base+'index.html');man=json.loads((Path(__file__).parent.parent/'audio/manifest.json').read_text())['clips']
        assert g.evaluate("Clips.any") and g.evaluate("Object.keys(CLIPS).length")==len(man)
        assert g.evaluate("[...new Set(SPOKEN)].every(t=>Clips.has([t]))"),'a spoken word has no clip'
        g.click('[data-mode=one]');g.wait_for_function('ended>=1');said,played=g.evaluate('[said,played]')
        assert not said and re.search(r'/audio/[0-9a-f]{12}\.mp3$',played[0][1]) and played[0][1].endswith(man[played[0][0]][0]) and got and set(got)=={200},(said,played,got)
        g.click('[data-act=slow]');g.wait_for_function('ended>=2');played=g.evaluate('played');assert played[-1][1].endswith(man[played[0][0]][2]),played
        g.click('[data-act=tone][data-i="0"][data-n="1"]');g.click('[data-act=next]');g.wait_for_function('ended>=3');played=g.evaluate('played')
        assert played[-1][1].endswith(man[played[-1][0]][1]),('the second word should use the male voice',played)
        g.click('[data-act=leave]');g.click('[data-act=voice]');g.click('[data-act=voice]');assert 'male' in g.locator('[data-act=voice]').inner_text()
        g.wait_for_timeout(1500);n=g.evaluate('ended');g.click('[data-mode=sandhi]');g.wait_for_function('n=>ended>n',arg=n);played=g.evaluate('played');assert played[-1][1].endswith(man[played[-1][0]][1]),played
        print('  clips play:',len(g.evaluate('played')),'plays, all 200, normal/slow and female/male as chosen; no device speech')
        g,got=page(base+'index.html',route=True);g.click('[data-mode=pairs]');g.wait_for_function('said.length>=1');said,played=g.evaluate('[said,played]')
        assert said==[played[0][0]] and 404 in got,(said,played,got);print('  missing clip falls back to device speech:',said)
        g,got=page((Path(__file__).parent.parent/'dist/tone-trainer.html').resolve().as_uri());assert not g.evaluate('Clips.any')
        g.click('[data-mode=two]');said,played=g.evaluate('[said,played]');assert len(said)==1 and not played,(said,played);print('  offline file uses device speech:',said)
        srv.shutdown()
assert not errors,errors
print('PASS',part)
