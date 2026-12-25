# Tone Trainer

**Play Live:** https://0xroshii.github.io/tone-trainer/

A Mandarin tone game for beginners. Hear a word, pick its tone, then say it and see the shape of your voice drawn over the target.

Words you miss here also come up more in the other Mandarin games on this site ([Say It First](https://0xroshii.github.io/say-it-first/), [Tone Trainer](https://0xroshii.github.io/tone-trainer/), [Delivery Run](https://0xroshii.github.io/delivery-run/)), through a list kept only in your browser.

## Highlights
- **Mix-ups:** twenty pairs that get confused, taken from the learner's own mistakes list: jiā / jiǎn, sì / shí, liù / jiǔ / liǎng, bēi / bǎi, hěn kě'ài / hěn duō māo, zhè zhī / nà zhī, qìshuǐ / qìpàoshuǐ / sūdáshuǐ, chǎogǔ / rìnèi jiāoyì, yìdiǎnr / yǒudiǎnr, zhīdao / chídào, shísì / sìshí and more.
- **One syllable** and **two syllables:** pick the tone for each. Words you miss come up more often.
- **Tone pairs:** all 20 two-syllable tone pairs (1+1 to 4+4, plus each tone before a light tone), three common words each. Every pair is scored on its own, and the **tone pair map** shows which are weak. Tap a pair to hear its words and drill it against the other pairs in its row. The 3+3 pair is said 2+3, so either answer counts there.
- **Sandhi gauntlet:** tones that change when spoken. Third before third (nǐ hǎo is said ní hǎo), 一 (yì bēi, yí ge, shíyī) and 不 (bú kèqi, bù hǎo). The answer shows the written and the spoken tones.
- **Your pitch line:** the line shows whether your voice rose, fell, dipped or stayed level. It is a guide, not a score. It is moved to the target's height because every voice is different, so it cannot tell a high level tone from a low level one.
- **Private:** recordings stay in memory for one word and are never saved or sent. Progress is saved only in your browser.

Words are spoken by recorded neural voices (Microsoft Xiaoxiao and Yunxi, at normal and slow speed) in `audio/`. Female and male take turns by word, or pick one on the home screen. If a clip cannot play, and always in the one-file offline build, the device's Mandarin (`zh-CN`) voice is used instead.

## Run Locally
```bash
python3 -m http.server 8080
```

## Develop
Words are in `deck.js`, the pitch reader in `pitch.js`, the clip player in `clips.js`, the screens in `main.js` and `app.html`. Rebuild with `python3 build.py`.

After changing words, make their clips (needs edge-tts, node and ffmpeg). Existing clips are kept:

```bash
<python with edge-tts> generate_audio.py
python3 build.py
```

Tests (macOS, using its Mandarin voices as test speech):

```bash
mkdir -p /tmp/voices /tmp/shots
node tests/voices.js /tmp/voices "Shelley (Chinese (China mainland))"
for part in modes voice edge audio; do uv run --no-project --with playwright python tests/play.py /tmp/shots /tmp/voices $part; done
```

## License
[MIT License](LICENSE)
