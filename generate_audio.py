"""Make neural Mandarin clips for every spoken text in the game: audio/<hash>.mp3 plus audio/manifest.json.

Each text gets four clips: normal and slow speed, female (Xiaoxiao) and male (Yunxi) voice.
Existing clips are kept (the file name is a hash of voice, speed and text), so a rerun only makes new ones,
and clips no longer used are deleted. Silence at both ends is trimmed so clips can be joined.

Run with a Python that has edge-tts installed, for example:
  <edge-tts venv>/bin/python generate_audio.py
Needs node (to read the texts from the game) and ffmpeg (FFMPEG env var, or on PATH).
"""
import asyncio, hashlib, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
import edge_tts

ROOT = Path(__file__).parent
OUT = ROOT / 'audio'
VOICES = ['zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural']   # female, male
RATES = ['+0%', '-25%']                                   # normal, slow
LIMIT = 6
FFMPEG = os.environ.get('FFMPEG') or shutil.which('ffmpeg') or str(Path.home() / '.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
TRIM = ('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,'
        'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.09,areverse')


def texts():
    """Every text the game can speak, read from its own data file so the game and this script agree."""
    for src in ('deck.js', 'content.js'):
        if (ROOT / src).exists():
            out = subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('./{src}').SPOKEN))"], cwd=ROOT)
            return json.loads(out)
    sys.exit('no deck.js or content.js with SPOKEN')


def name(voice, rate, text):
    return hashlib.sha1(f'{voice}|{rate}|{text}'.encode()).hexdigest()[:12] + '.mp3'


async def make(text, voice, rate, sem, stats):
    dest = OUT / name(voice, rate, text)
    if dest.exists() and dest.stat().st_size > 0:
        stats['kept'] += 1
        return
    async with sem:
        for attempt in range(4):
            try:
                with tempfile.TemporaryDirectory() as tmp:
                    raw = Path(tmp) / 'raw.mp3'
                    await edge_tts.Communicate(text, voice, rate=rate).save(str(raw))
                    p = await asyncio.create_subprocess_exec(
                        FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(raw), '-af', TRIM,
                        '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-ac', '1', str(Path(tmp) / 'out.mp3'))
                    if await p.wait() != 0:
                        raise RuntimeError('ffmpeg failed')
                    shutil.move(str(Path(tmp) / 'out.mp3'), dest)
                stats['made'] += 1
                if stats['made'] % 100 == 0:
                    print(' ', stats['made'], 'made', flush=True)
                return
            except Exception as e:
                if attempt == 3:
                    stats['failed'].append(f'{text} {voice} {rate}: {e}')
                await asyncio.sleep(1.5 * (attempt + 1))


async def main():
    OUT.mkdir(exist_ok=True)
    words = texts()
    assert len(words) == len(set(words)), 'duplicate texts'
    print(len(words), 'texts,', len(words) * 4, 'clips')
    sem, stats = asyncio.Semaphore(LIMIT), {'made': 0, 'kept': 0, 'failed': []}
    await asyncio.gather(*(make(t, v, r, sem, stats) for t in words for r in RATES for v in VOICES))
    if stats['failed']:
        print('FAILED:', *stats['failed'], sep='\n  ')
        sys.exit(1)
    # [normal female, normal male, slow female, slow male], keyed by the exact text.
    clips = {t: [name(v, r, t) for r in RATES for v in VOICES] for t in sorted(words)}
    (OUT / 'manifest.json').write_text(json.dumps({'voices': VOICES, 'rates': RATES, 'order': 'normal female, normal male, slow female, slow male', 'clips': clips}, ensure_ascii=False, indent=1) + '\n')
    used = {f for v in clips.values() for f in v}
    gone = [f for f in OUT.glob('*.mp3') if re.fullmatch(r'[0-9a-f]{12}\.mp3', f.name) and f.name not in used]
    for f in gone:
        f.unlink()
    size = sum(f.stat().st_size for f in OUT.glob('*.mp3'))
    print(f"made {stats['made']}, kept {stats['kept']}, removed {len(gone)}; {len(used)} clips, {size / 1e6:.2f} MB")


if __name__ == '__main__':
    asyncio.run(main())
