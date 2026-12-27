"""Make neural audio clips for every spoken text in the game.

Supports Mandarin (zh-CN, default -> audio/<hash>.mp3 + audio/manifest.json),
Thai (th-TH -> audio/th/<hash>.mp3 + audio/manifest-th.json),
and Greek (el-GR -> audio/el/<hash>.mp3 + audio/manifest-el.json).

Each text gets four clips: normal and slow speed, female and male voice.
Existing clips are kept (the file name is a hash of voice, speed and text), so a rerun only makes new ones,
and clips no longer used in that language's directory are deleted. Silence at both ends is trimmed.

Run with a Python that has edge-tts installed, for example:
  uv run --no-project --with edge-tts python generate_audio.py --lang th-TH
Needs node (to read the texts from the game) and ffmpeg (FFMPEG env var, or on PATH).
"""
import argparse, asyncio, hashlib, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
import edge_tts

ROOT = Path(__file__).parent
RATES = ['+0%', '-25%']                                   # normal, slow
LIMIT = 4
FFMPEG = os.environ.get('FFMPEG') or shutil.which('ffmpeg') or str(Path.home() / '.hermes/tools/ffmpeg-9.0.1-darwin-arm64/ffmpeg')
TRIM = ('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,'
        'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.09,areverse')

LANG_CFG = {
    'zh-CN': {
        'sources': ('deck.js', 'content.js'),
        'out': ROOT / 'audio',
        'manifest': ROOT / 'audio' / 'manifest.json',
        'prefix': '',
        'voices': ['zh-CN-XiaoxiaoNeural', 'zh-CN-YunxiNeural'],
    },
    'th-TH': {
        'sources': ('packs/th-TH.js',),
        'out': ROOT / 'audio' / 'th',
        'manifest': ROOT / 'audio' / 'manifest-th.json',
        'prefix': 'th/',
        'voices': ['th-TH-PremwadeeNeural', 'th-TH-NiwatNeural'],
    },
    'el-GR': {
        'sources': ('packs/el-GR.js',),
        'out': ROOT / 'audio' / 'el',
        'manifest': ROOT / 'audio' / 'manifest-el.json',
        'prefix': 'el/',
        'voices': ['el-GR-AthinaNeural', 'el-GR-NestorasNeural'],
    },
}


def texts(cfg):
    """Every text the game can speak, read from its own data file so the game and this script agree."""
    for src in cfg['sources']:
        if (ROOT / src).exists():
            out = subprocess.check_output(['node', '-e', f"console.log(JSON.stringify(require('./{src}').SPOKEN))"], cwd=ROOT)
            return json.loads(out)
    sys.exit(f"no source file with SPOKEN among {cfg['sources']}")


def name(voice, rate, text):
    return hashlib.sha1(f'{voice}|{rate}|{text}'.encode()).hexdigest()[:12] + '.mp3'


async def make(out_dir, text, voice, rate, sem, stats, alt_voice=None):
    dest = out_dir / name(voice, rate, text)
    if dest.exists() and dest.stat().st_size > 0:
        stats['kept'] += 1
        return
    async with sem:
        tries = 2
        last_err = None
        for attempt in range(tries):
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
                if stats['made'] % 25 == 0:
                    print(' ', stats['made'], 'made', flush=True)
                return
            except Exception as e:
                last_err = e
                await asyncio.sleep(1.0 * (attempt + 1))
        # Fallback 1: for -25%, apply pitch-preserving ffmpeg atempo=0.75 to the +0% clip.
        if rate == '-25%':
            base_clip = out_dir / name(voice, '+0%', text)
            if base_clip.exists() and base_clip.stat().st_size > 0:
                try:
                    with tempfile.TemporaryDirectory() as tmp:
                        p = await asyncio.create_subprocess_exec(
                            FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(base_clip),
                            '-af', f'atempo=0.75,{TRIM}',
                            '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-ac', '1', str(Path(tmp) / 'out.mp3'))
                        if await p.wait() != 0:
                            raise RuntimeError('ffmpeg atempo failed')
                        shutil.move(str(Path(tmp) / 'out.mp3'), dest)
                    stats['made'] += 1
                    stats['atempo'] += 1
                    return
                except Exception as e:
                    last_err = e
        # Fallback 2: if a specific Edge TTS voice deterministically closes 1006 on a short word,
        # reuse or synthesize with the sibling neural voice of the same language.
        if alt_voice:
            alt_clip = out_dir / name(alt_voice, rate, text)
            try:
                if alt_clip.exists() and alt_clip.stat().st_size > 0:
                    shutil.copyfile(alt_clip, dest)
                else:
                    alt_base = out_dir / name(alt_voice, '+0%', text)
                    if rate == '-25%' and alt_base.exists() and alt_base.stat().st_size > 0:
                        with tempfile.TemporaryDirectory() as tmp:
                            p = await asyncio.create_subprocess_exec(
                                FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(alt_base),
                                '-af', f'atempo=0.75,{TRIM}',
                                '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-ac', '1', str(Path(tmp) / 'out.mp3'))
                            if await p.wait() != 0:
                                raise RuntimeError('ffmpeg alt atempo failed')
                            shutil.move(str(Path(tmp) / 'out.mp3'), dest)
                    else:
                        with tempfile.TemporaryDirectory() as tmp:
                            raw = Path(tmp) / 'raw.mp3'
                            await edge_tts.Communicate(text, alt_voice, rate=rate).save(str(raw))
                            p = await asyncio.create_subprocess_exec(
                                FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(raw), '-af', TRIM,
                                '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-ac', '1', str(Path(tmp) / 'out.mp3'))
                            if await p.wait() != 0:
                                raise RuntimeError('ffmpeg alt failed')
                            shutil.move(str(Path(tmp) / 'out.mp3'), dest)
                stats['made'] += 1
                stats['alt'] += 1
                return
            except Exception as e:
                last_err = e
        stats['failed'].append(f'{text} {voice} {rate}: {last_err}')


async def run(lang):
    cfg = LANG_CFG[lang]
    out_dir = cfg['out']
    voices = cfg['voices']
    prefix = cfg['prefix']
    out_dir.mkdir(parents=True, exist_ok=True)
    words = texts(cfg)
    assert len(words) == len(set(words)), 'duplicate texts'
    print(f'[{lang}] {len(words)} texts, {len(words) * 4} clips -> {out_dir.relative_to(ROOT)}')
    sem, stats = asyncio.Semaphore(LIMIT), {'made': 0, 'kept': 0, 'atempo': 0, 'alt': 0, 'failed': []}
    # Generate +0% clips before -25% so fallbacks can reuse already-generated clips.
    for r in RATES:
        await asyncio.gather(*(make(out_dir, t, v, r, sem, stats, voices[1 - idx]) for t in words for idx, v in enumerate(voices)))
    if stats['failed']:
        print('FAILED:', *stats['failed'], sep='\n  ')
        sys.exit(1)
    # [normal female, normal male, slow female, slow male], keyed by the exact text.
    clips = {t: [prefix + name(v, r, t) for r in RATES for v in voices] for t in sorted(words)}
    cfg['manifest'].write_text(json.dumps({
        'lang': lang,
        'voices': voices,
        'rates': RATES,
        'order': 'normal female, normal male, slow female, slow male',
        'clips': clips,
    }, ensure_ascii=False, indent=1) + '\n')
    used = {Path(f).name for v in clips.values() for f in v}
    gone = [f for f in out_dir.glob('*.mp3') if re.fullmatch(r'[0-9a-f]{12}\.mp3', f.name) and f.name not in used]
    for f in gone:
        f.unlink()
    size = sum(f.stat().st_size for f in out_dir.glob('*.mp3'))
    print(f"[{lang}] made {stats['made']} (atempo: {stats['atempo']}, alt-voice: {stats['alt']}), kept {stats['kept']}, removed {len(gone)}; {len(used)} clips, {size / 1e6:.2f} MB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang', default='zh-CN', choices=tuple(LANG_CFG.keys()))
    args = ap.parse_args()
    asyncio.run(run(args.lang))


if __name__ == '__main__':
    main()
