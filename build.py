"""Join the source files into index.html (the public page) and dist/tone-trainer.html (one offline file)."""
from pathlib import Path
r = Path(__file__).parent
page = (r/'app.html').read_text()
for mark, name in (('DECK', 'deck.js'), ('PITCH', 'pitch.js'), ('SHARED', 'shared.js'), ('MAIN', 'main.js')):
    assert page.count(f'/*{mark}*/') == 1
    page = page.replace(f'/*{mark}*/', (r/name).read_text())
head = '''<meta name="description" content="Hear a Mandarin word, pick its tone, then say it and see the shape of your voice.">
<meta property="og:title" content="Tone Trainer">
<meta property="og:description" content="Hear a Mandarin word, pick its tone, then say it and see the shape of your voice.">
<meta property="og:image" content="https://0xroshii.github.io/tone-trainer/icon.png">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
'''
assert page.count('<title>') == 1
(r/'index.html').write_text(page.replace('<title>', head + '<title>'))
(r/'dist').mkdir(exist_ok=True)
(r/'dist/tone-trainer.html').write_text(page)
print(len(page), 'characters')
