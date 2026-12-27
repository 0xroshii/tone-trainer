"""Join the source files into index.html (the public page) and dist/tone-trainer.html (one offline file).
index.html lists the recorded clips in audio/ (made by generate_audio.py) for Mandarin, Thai, and Greek.
The offline file has no clips and always uses the device's own voice."""
import base64
import json
from pathlib import Path

r = Path(__file__).parent
page = (r / 'app.html').read_text()
for mark, name in (
    ('PLAYER', 'clips.js'),
    ('DECK', 'deck.js'),
    ('PACK_TH', 'packs/th-TH.js'),
    ('PACK_EL', 'packs/el-GR.js'),
    ('PITCH', 'pitch.js'),
    ('SHARED', 'shared.js'),
    ('MAIN', 'main.js'),
):
    assert page.count(f'/*{mark}*/') == 1, f'missing marker /*{mark}*/'
    page = page.replace(f'/*{mark}*/', (r / name).read_text())

assert page.count('/*CLIPS*/') == 1

def load_clips(manifest_path):
    if not manifest_path.exists():
        return {}
    clips = json.loads(manifest_path.read_text())['clips']
    missing = [f for v in clips.values() for f in v if not (r / 'audio' / f).exists()]
    assert not missing, f'{len(missing)} clips in {manifest_path.name} are missing, run generate_audio.py'
    return clips

clips_zh = load_clips(r / 'audio' / 'manifest.json')
clips_th = load_clips(r / 'audio' / 'manifest-th.json')
clips_el = load_clips(r / 'audio' / 'manifest-el.json')

clips_map = {'zh-CN': clips_zh, 'th-TH': clips_th, 'el-GR': clips_el}
clips_script = (
    'const CLIPS = (() => { const m = '
    + json.dumps(clips_map, ensure_ascii=False, separators=(',', ':'))
    + '; try { const p = new URLSearchParams(location.search).get("lang"); if (m[p]) return m[p]; } catch (e) {} return m["zh-CN"]; })();'
)
online = page.replace('/*CLIPS*/', clips_script)

art = 'assets/headphones.webp'
assert page.count(art) == 1
data = base64.b64encode((r / art).read_bytes()).decode('ascii')
offline = page.replace('/*CLIPS*/', 'const CLIPS = {};').replace(art, 'data:image/webp;base64,' + data)

head = '''<meta name="description" content="Hear a Mandarin word, pick its tone, then say it and see the shape of your voice.">
<meta property="og:title" content="Tone Trainer">
<meta property="og:description" content="Hear a Mandarin word, pick its tone, then say it and see the shape of your voice.">
<meta property="og:image" content="https://0xroshii.github.io/tone-trainer/icon.png">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
'''
assert page.count('<title>') == 1
online = online.replace('<title>', head + '<title>')
(r / 'index.html').write_text(online)
(r / 'dist').mkdir(exist_ok=True)
(r / 'dist/tone-trainer.html').write_text(offline)
print('index.html:', len(online.encode()), 'bytes, clip texts:', {k: len(v) for k, v in clips_map.items()})
print('dist/tone-trainer.html:', len(offline.encode()), 'bytes')
