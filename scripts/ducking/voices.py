#!/usr/bin/env python3
"""Render the voices of a Ducking round (src/data/ducking/rounds/<round>.json).

Each channel is one voice reading its lines, sentence by sentence, so the page knows which sentence is being spoken at
any moment. A round is a briefing's, so this runs when one arrives. The crowd and the headlines belong to the ledger and
are recorded every night by night.py, which borrows its tools from here, as the ill-tempered week does. Nothing here
calls a service and nothing is paid for: the voices are Kokoro-82M (open weights, Apache 2.0), run locally.

Setup, once:
  uv venv .venv-voices --python 3.12
  uv pip install --python .venv-voices/bin/python kokoro-onnx soundfile numpy
  # kokoro-v1.0.onnx and voices-v1.0.bin from the kokoro-onnx model release, paths in
  # KOKORO_MODEL and KOKORO_VOICES

Run:
  python scripts/ducking/voices.py after-cycle-011         # all channels
  python scripts/ducking/voices.py after-cycle-011 war     # only these

It encodes with afconvert on a Mac and with ffmpeg anywhere else. Writes public/ducking/<round>/, and
the page's guard (src/lib/ducking/voices.test.ts) turns red if a line changes without a new render.
A new briefing renders itself: .github/workflows/briefing-round.yml runs this with a round's id.
"""
import functools
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent.parent
MODEL = 'Kokoro-82M v1.0'
RATE = 24000
GAP = 0.55            # seconds between two sentences of a reading
TAIL = 1.3            # seconds of silence before a reading starts again; a hand may arrive right here
TAIL_STEP = 0.17      # each channel a little longer, so the loops never line up
TARGET_DB = -24.0     # every channel at the same speech power, low enough that none meets the peak limit
PEAK = 0.84
KNEE = 0.7            # a rare plosive above this is rounded off towards PEAK: at this level nobody hears it
# The AAC bitrate of a voice, in kbps: mono speech at 24 kHz. Lowered on 2026-11-02 from 48, when the desk grew from
# eleven channels to thirteen. What a round weighs is measured and reported by its workflow. Until 2026-12-27 a limit of
# six megabytes was a test, and it kept every round after cycle 015 off the site for five weeks.
VOICE_KBPS = 40
RECORD_MAX_CHARS = 96
RECORD_MIN_WORDS = 3

# What a voice cannot say: a web address, code or a formula, which it would spell out sign by sign. Nothing is
# left out for what it says. Until 2026-11-08 a stop list of words for sex, killing, death, crime and accidents,
# swear words, web addresses and the dollar sign kept headlines off the crowd and the record; since then they
# read the charts' words as they stand (docs/decision-log.md). A sum in dollars is read, and so is a cashtag; a
# formula is two dollar signs around something without a space ($k$, $O(1/N)$), unless the second one begins
# the next sum ($20-$60).
UNSAYABLE = re.compile(r'://|www\.|\\|[{}^]|\$[^$\s]+\$(?!\d)', re.I)


def unsayable_script(label):
    """A non-Latin script or an emoji, which the English voices cannot say."""
    return any((ord(c) > 0x24f and c.isalpha()) or unicodedata.category(c) == 'So' for c in label)


# One text is put to every channel in turn, so the last few thousand are worth keeping.
@functools.lru_cache(maxsize=4096)
def fold(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c)[0] != 'M').lower()
    s = re.sub(r'[\-‐-―_/]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


@functools.lru_cache(maxsize=4096)
def words_of(s):
    return frozenset(re.findall(r'[^\W_]+', fold(s)))


def namer(terms):
    """Whether a text holds one of the terms as whole words. A term can only stand in a text that holds its first word,
    and that is asked first: nine texts in ten name nothing, and a whole ledger is read every night."""
    if not terms:
        return lambda text: False
    folded = [fold(t) for t in terms]
    first = [re.findall(r'[^\W_]+', t)[:1] for t in folded]
    asked = None if any(not f for f in first) else frozenset(f[0] for f in first)
    anyone = re.compile(r'(?<![^\W_])(?:' + '|'.join(map(re.escape, folded)) + r')(?![^\W_])')
    return lambda text: (asked is None or not asked.isdisjoint(words_of(text))) and anyone.search(fold(text)) is not None


def field_test(c):
    """The site's rule (src/lib/reading/attention.ts, countTest): a term as a whole word, one of the channel's
    `requires` too where it has any, none of its exclusions, all in the same text."""
    inc, exc = namer(c['terms']), namer(c.get('exclude', []))
    req = namer(c['requires']) if c.get('requires') else None
    return lambda t: inc(t) and (req is None or req(t)) and not exc(t)


def digest(lines):
    pairs = [[l['text'], l.get('say', l['text'])] for l in lines]
    return hashlib.sha256(json.dumps(pairs, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()[:16]


def trimmed(x):
    loud = np.flatnonzero(np.abs(x) > 0.004)
    return x[max(0, loud[0] - 240): loud[-1] + 480] if len(loud) else x


def speech_rms(x, frame=2400):
    """The power of the speech, all channels of it together, leaving out the pauses."""
    power = x ** 2 if x.ndim == 1 else (x ** 2).sum(axis=1)
    frames = power[: len(power) // frame * frame].reshape(-1, frame).mean(axis=1)
    return float(np.sqrt(frames[frames > frames.max() * 0.02].mean()))


def to_db(rms):
    return round(20 * float(np.log10(rms)), 2)


def levelled(x):
    x = x * 10 ** (TARGET_DB / 20) / speech_rms(x)
    over = np.abs(x) > KNEE
    x[over] = np.sign(x[over]) * (KNEE + (PEAK - KNEE) * np.tanh((np.abs(x[over]) - KNEE) / (PEAK - KNEE)))
    return x


def sign(recording):
    """Signs a recording the way every player opens it. The first box of the file names the formats it claims to be. One WebKit
    (26.5, found 2026-12-27) opens what Apple's encoder writes there and answers "Decoding failed" to what ffmpeg does, with
    the same sound behind both. The box keeps its length, so nothing after it moves."""
    data = recording.read_bytes()
    size = int.from_bytes(data[:4], 'big')
    if data[4:8] == b'ftyp' and size >= 28:
        recording.write_bytes(data[:4] + b'ftypM4A \0\0\0\0M4A mp42' + b'isom' * ((size - 24) // 4) + data[size:])


def encode(pcm, out, kbps):
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / 'x.wav'
        sf.write(wav, pcm, RATE, subtype='PCM_24')
        if shutil.which('afconvert'):
            subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', str(kbps * 1000), '-q', '127', str(wav), str(out)], check=True)
        else:
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-c:a', 'aac', '-b:a', f'{kbps}k', str(out)], check=True)
    sign(Path(out))


def lang_of(voice):
    return 'en-gb' if voice[0] == 'b' else 'en-us'


def channel(k, ch, index, out):
    parts, cues, t = [], [], 0.0
    gap = np.zeros(int(GAP * RATE), dtype=np.float32)
    for line in ch['lines']:
        samples, _ = k.create(line.get('say', line['text']), voice=ch['voice'], speed=1.0, lang=lang_of(ch['voice']))
        x = trimmed(np.asarray(samples, dtype=np.float32))
        cues.append({'t': round(t, 2), 'd': round(len(x) / RATE, 2), 'text': line['text']})
        parts += [x, gap]
        t += (len(x) + len(gap)) / RATE
    parts.append(np.zeros(int((TAIL + index * TAIL_STEP) * RATE), dtype=np.float32))
    pcm = levelled(np.concatenate(parts))
    encode(pcm, out / f"{ch['id']}.m4a", VOICE_KBPS)
    print(ch['id'], ch['voice'], f'{len(pcm) / RATE:.1f} s')
    return {'file': f"{ch['id']}.m4a", 'period': round(len(pcm) / RATE, 3), 'level': to_db(speech_rms(pcm)),
            'digest': digest(ch['lines']), 'cues': cues}


def readable(label):
    """A headline the desk can read aloud: short enough, a sentence rather than a name, and nothing a voice cannot say.
    Not a judgement of what it says (since 2026-11-08)."""
    return (len(label) <= RECORD_MAX_CHARS and len(label.split()) >= RECORD_MIN_WORDS and not UNSAYABLE.search(label)
            and not unsayable_script(label))


def model():
    home = Path.home() / '.cache/hyperframes/tts'
    return Kokoro(os.environ.get('KOKORO_MODEL', str(home / 'models/kokoro-v1.0.onnx')),
                  os.environ.get('KOKORO_VOICES', str(home / 'voices/voices-v1.0.bin')))


def main():
    round_id, only = sys.argv[1], set(sys.argv[2:])
    rnd = json.load(open(ROOT / f'src/data/ducking/rounds/{round_id}.json'))
    k = model()
    out = ROOT / f'public/ducking/{round_id}'
    if not only:
        shutil.rmtree(out, ignore_errors=True)  # a full render leaves no recording of a channel that is gone
    out.mkdir(parents=True, exist_ok=True)
    book = out / 'voices.json'
    state = json.load(open(book)) if book.exists() else {'round': round_id, 'model': MODEL, 'channels': {}}
    for i, ch in enumerate(rnd['channels']):
        if not only or ch['id'] in only:
            state['channels'][ch['id']] = channel(k, ch, i, out)
    json.dump(state, open(book, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('wrote', book.relative_to(ROOT), f'{book.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
