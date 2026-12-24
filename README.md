# Tone Trainer

**Play Live:** https://0xroshii.github.io/tone-trainer/

A Mandarin tone game for beginners. Hear a word, pick its tone, then say it and see the shape of your voice drawn over the target.

Words you miss here also come up more in the other Mandarin games on this site ([Say It First](https://0xroshii.github.io/say-it-first/), [Tone Trainer](https://0xroshii.github.io/tone-trainer/), [Delivery Run](https://0xroshii.github.io/delivery-run/)), through a list kept only in your browser.

## Highlights
- **Mix-ups:** nine pairs that beginners confuse, such as jiā / jiǎn, sì / shí and liù / jiǔ.
- **One syllable** and **two syllables:** pick the tone for each. Words you miss come up more often.
- **Your pitch line:** the line shows whether your voice rose, fell, dipped or stayed level. It is a guide, not a score. It is moved to the target's height because every voice is different, so it cannot tell a high level tone from a low level one.
- **Private:** recordings stay in memory for one word and are never saved or sent. Progress is saved only in your browser.

Words are spoken by your device's Mandarin (`zh-CN`) voice.

## Run Locally
```bash
python3 -m http.server 8080
```

## Develop
Words are in `deck.js`, the pitch reader in `pitch.js`, the screens in `main.js` and `app.html`. Rebuild with `python3 build.py`.

Tests (macOS, using its Mandarin voices as test speech):

```bash
mkdir -p /tmp/voices /tmp/shots
node tests/voices.js /tmp/voices "Shelley (Chinese (China mainland))"
for part in modes voice edge; do uv run --no-project --with playwright python tests/play.py /tmp/shots /tmp/voices $part; done
```

## License
[MIT License](LICENSE)
