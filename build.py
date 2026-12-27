"""Join the source files into index.html (the public page) and dist/tone-trainer.html (one offline file).
index.html lists the recorded clips in audio/ (made by generate_audio.py). The offline file has no clips
and always uses the device's own Mandarin voice."""
import base64
import json
from pathlib import Path
r = Path(__file__).parent
page = (r/'app.html').read_text()
for mark, name in (('PLAYER', 'clips.js'), ('DECK', 'deck.js'), ('PITCH', 'pitch.js'), ('SHARED', 'shared.js'), ('MAIN', 'main.js')):
    assert page.count(f'/*{mark}*/') == 1
    page = page.replace(f'/*{mark}*/', (r/name).read_text())
assert page.count('/*CLIPS*/') == 1
man = r/'audio'/'manifest.json'
clips = json.loads(man.read_text())['clips'] if man.exists() else {}
missing = [f for v in clips.values() for f in v if not (r/'audio'/f).exists()]
assert not missing, f'{len(missing)} clips in the manifest are missing, run generate_audio.py'
online = page.replace('/*CLIPS*/', 'const CLIPS = ' + json.dumps(clips, ensure_ascii=False, separators=(',', ':')) + ';')
art = 'assets/headphones.webp'
assert page.count(art) == 1
data = base64.b64encode((r/art).read_bytes()).decode('ascii')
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
(r/'index.html').write_text(online)
(r/'dist').mkdir(exist_ok=True)
(r/'dist/tone-trainer.html').write_text(offline)
print('index.html:', len(online.encode()), 'bytes,', len(clips), 'clip texts')
print('dist/tone-trainer.html:', len(offline.encode()), 'bytes')
