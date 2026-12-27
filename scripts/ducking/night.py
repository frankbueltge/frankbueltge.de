#!/usr/bin/env python3
"""Record Ducking's night: the crowd and the two runs, from the newest days of Common Ground.

A headline is, below, any entry of a chart that names a field: a newspaper's, a prediction market's question, a post, the
title of an encyclopedia page. The page calls them entries.

The voices that say where each field stands belong to a briefing and are recorded when one arrives (voices.py). What
this records belongs to the ledger, and is a day old a day later:

  the crowd   eight voices at once, reading a random sample of the newest week's entries that name no field;
  the week    headlines that named a field, one at a time, each read by that field's voice on a day it was counted;
              a day lasts as long as its headlines take;
  the whole   the same over every day since the first, in a minute and a half however many days that has become: the days
              between pass quickly, and the run stands still on a day while its headlines are read.

Until 2026-12-27 the crowd and one run over eight weeks were recorded with a briefing. When briefings stopped landing in
November the crowd went on reading a week of November until Christmas, and the run went on for forty days without a word.

  python scripts/ducking/night.py           # the newest day of the ledger, unless it is recorded already
  python scripts/ducking/night.py --plan    # print what would be read, and stop

Writes public/ducking/night/<day>/ and keeps the night before it, so that a page opened before a deploy still finds its
recordings. .github/workflows/ducking-night.yml runs this right after the ledger.
"""
import html
import json
import random
import re
import shutil
import sys

import numpy as np

import voices
from voices import RATE, ROOT, encode, field_test, fold, lang_of, levelled, readable, speech_rms, to_db, trimmed

LEDGER = ROOT / 'src/data/trending'
ROUNDS = ROOT / 'src/data/ducking/rounds'
OUT = ROOT / 'public/ducking/night'
KEEP = 2              # nights that stay: this one and the one before
MIX_KBPS = 56         # AAC, stereo: the crowd and the two runs carry several voices at once
REST_WEEK = 7
REST_PERIOD = 100.0   # seconds before the crowd repeats
REST_MARGIN = 0.3     # audio kept on both sides of the loop, so encoder padding never falls inside it
REST_MAX_CHARS = 64
REST_SPEEDS = (0.94, 1.06)
WEEK_HEADLINES = 12
WHOLE_SECONDS = 90.0
WHOLE_HEADLINES = 13
HEADLINE_SHORT = 72   # characters: short ones are read first
HEADLINE_SECONDS = 5  # what one takes at most: a field gets no more than its voice has time for
HEADLINE_SPEED = 1.08
DAY_AT_LEAST = 4.0    # seconds of a day of the week that has little to read
DAY_OPENS = 0.45      # before a day's first headline, while the faders move
DAY_CLOSES = 0.3
PASSING_AT_LEAST = 0.05  # seconds a day of the whole record takes that has nothing to read
OVERLAP = 0.15        # how far a headline may run into the next: with two voices at once fewer came back when transcribed
# These charts list things by name: apps, games, code, coins, shares, products, songs, podcasts and books. A name stays on
# such a chart for weeks, so it would be picked before the news.
SILENT = {'apple_music', 'apple_podcasts', 'appstore', 'coingecko', 'github', 'github_trending', 'huggingface',
          'openlibrary', 'producthunt', 'pypi', 'steam', 'stocktwits'}


def spoken_form(label):
    """The label as it is spoken: without markup a feed left in it, and without a bracket at its end."""
    plain = html.unescape(re.sub(r'</?[a-z][^<>]*>', '', label, flags=re.I))
    return re.sub(r'\s*\([^)]*\)\s*$', '', plain).strip()


def aloud(text):
    """What the voice is given: a hashtag as its words. The page shows the text as the chart had it."""
    return re.sub(r'#(\w+)', lambda m: m[1].replace('_', ' '), text)


def opening(label):
    """The first words of a headline. Two bets on one question differ only in their date, and one voice reads one."""
    return tuple(fold(label).split()[:5])


def read_ledger(days):
    """Per day, every signal as its source, its label and all texts the count reads."""
    for day in days:
        signals = json.load(open(LEDGER / f'{day}.json'))['signals']
        yield [(source, s['label'], [s['label']] + [link['title'] for link in (s.get('links') or [])])
               for source, rows in sorted(signals.items()) for s in rows]


def crowd_labels(ledger, tests, seed):
    """A seeded random order of the week's distinct entries that name no field, and what became of the others."""
    pool, seen, tally = [], set(), {'labels': 0, 'long': 0, 'stopped': 0, 'unreadable': 0}
    for signals in ledger[-REST_WEEK:]:
        for _, raw, texts in signals:
            # the label as it will be spoken counts too: cut of its bracket it may lose a false friend
            # ("… (film)") and name a field after all (src/lib/ducking/voices.test.ts holds the page to this)
            label = spoken_form(raw)
            if any(test(t) for test in tests for t in [*texts, label]):
                continue
            key = fold(label)
            if key in seen or len(label) < 3:
                continue
            seen.add(key)
            tally['labels'] += 1
            if len(label) > REST_MAX_CHARS:
                tally['long'] += 1
            elif voices.unsayable_script(label):
                tally['unreadable'] += 1
            elif voices.UNSAYABLE.search(label):
                tally['stopped'] += 1
            else:
                pool.append(label)
    random.Random(seed).shuffle(pool)
    return pool, tally


def headline_pools(ledger, tests):
    """Per field, in the order they came up: the readable headlines that name it themselves, with every day one stood on
    a chart (a day twice, if on two), and how many signals named the field at all. A headline that names two fields goes
    to the one named less often, or the wide words of the loud field would take the few headlines of the quiet one."""
    counted, found = [0] * len(tests), {}
    for d, signals in enumerate(ledger):
        for source, raw, texts in signals:
            named = [c for c, test in enumerate(tests) if any(test(t) for t in texts)]
            for c in named:
                counted[c] += 1
            label = spoken_form(raw)
            if not named or source in SILENT or not readable(label):
                continue
            itself = [c for c in named if tests[c](label)]
            if itself:
                found.setdefault(fold(label), (label, itself, []))[2].append(d)
    pools = [[] for _ in tests]
    for label, itself, on in found.values():
        pools[min(itself, key=lambda c: counted[c])].append((label, on))
    return counted, pools


def picks_of(counted, pools, days, seconds, headlines):
    """What is read, as (slot, day, headline, channel). Every field gets its share of the headlines, at least one if it
    has any and no more than its voice has time for, each from its own stretch of the days. The days are cut into as many
    slots as there are headlines, or one a day where the days are fewer. The quiet fields choose first: out of its stretch
    a field takes the slot with the fewest headlines so far, and of the short ones that stood on a chart then the one that
    gave the field most of its signals; among equals the newer day. So the time is filled evenly, with no pile and no hole."""
    total = sum(counted) or 1
    quotas = [min(len(pool), max(1, round(headlines * n / total)), int(seconds / HEADLINE_SECONDS)) for n, pool in zip(counted, pools)]
    slots = min(days, sum(quotas))
    load, picks = [0] * slots, []
    for c in sorted(range(len(pools)), key=lambda c: (counted[c], c)):
        pool, used = pools[c], set()
        for i in range(quotas[c]):
            low, high = i * days // quotas[c], (i + 1) * days // quotas[c]
            left = [(n, d) for n, (label, on) in enumerate(pool) if opening(label) not in used for d in set(on) if low <= d < high]
            if left:
                # a field that has only long ones reads a long one, rather than none
                n, d = min(left, key=lambda o: (len(pool[o[0]][0]) > HEADLINE_SHORT, load[o[1] * slots // days], -len(pool[o[0]][1]), -o[1], o[0]))
                slot = d * slots // days
                used.add(opening(pool[n][0]))
                load[slot] += 1
                picks.append((slot, d, pool[n][0], c))
    return sorted(picks), slots


def week_times(picks, days, lengths):
    """When each day of the week begins and when each headline does: one after the other, and a day lasts until its
    headlines are read, so that none is heard under another day's date."""
    at, starts, t = [], [], 0.0
    for day in range(days):
        at.append(t)
        t += DAY_OPENS
        for (_, d, _, _), length in zip(picks, lengths):
            if d == day:
                starts.append(t)
                t += length - OVERLAP
        t = max(at[-1] + DAY_AT_LEAST, t + OVERLAP + DAY_CLOSES)
    return at, starts, t


def whole_times(picks, days, lengths):
    """The same for the whole record: every day passes in the same moment, and one with headlines lasts longer by the time
    they take to read. The moment is what the reading leaves of a minute and a half. Until 2026-12-27 the days went on
    under the voice, so that a headline was heard, and dated on the glass, up to a week away from the date in the window."""
    stays = [0.0] * days
    for (_, d, _, _), length in zip(picks, lengths):
        stays[d] = (stays[d] or DAY_OPENS + OVERLAP + DAY_CLOSES) + length - OVERLAP
    moment = max(PASSING_AT_LEAST, (WHOLE_SECONDS - sum(stays)) / days)
    at = [d * moment + sum(stays[:d]) for d in range(days)]
    starts = []
    for i, (_, d, _, _) in enumerate(picks):
        first = i == 0 or picks[i - 1][1] != d
        starts.append(at[d] + DAY_OPENS if first else starts[-1] + lengths[i - 1] - OVERLAP)
    return at, starts, days * moment + sum(stays)


def run(k, name, days, ledger, channels, tests, headlines, out):
    """One run through the days: a stereo recording, each headline from where its field stands on the desk."""
    whole = name == 'whole'
    counted, pools = headline_pools(ledger, tests)
    picks, _ = picks_of(counted, pools, len(days), WHOLE_SECONDS, headlines)
    clips = []
    for _, _, label, c in picks:
        voice = channels[c]['voice']
        samples, _ = k.create(aloud(label), voice=voice, speed=HEADLINE_SPEED, lang=lang_of(voice))
        clips.append(trimmed(np.asarray(samples, dtype=np.float32)))
    lengths = [len(x) / RATE for x in clips]
    at, starts, seconds = (whole_times if whole else week_times)(picks, len(days), lengths)
    left, right = np.zeros(int(seconds * RATE) + RATE, dtype=np.float64), np.zeros(int(seconds * RATE) + RATE, dtype=np.float64)
    cues = []
    for (_, d, label, c), t, x in zip(picks, starts, clips):
        i = int(t * RATE)
        pan = -0.62 + 1.24 * c / max(1, len(channels) - 1)
        left[i:i + len(x)] += x * np.cos((pan + 1) * np.pi / 4)
        right[i:i + len(x)] += x * np.sin((pan + 1) * np.pi / 4)
        cues.append({'t': round(t, 2), 'd': round(len(x) / RATE, 2), 'text': label, 'c': channels[c]['id'], 'on': days[d]})
    pcm = levelled(np.stack([left, right], axis=1).astype(np.float32))
    encode(pcm, out / f'{name}.m4a', MIX_KBPS)
    print(name, len(days), 'days', len(cues), 'headlines', f'{seconds:.0f} s')
    return {'file': f'{name}.m4a', 'from': days[0], 'to': days[-1], 'days': len(days), 'seconds': round(seconds, 2),
            'at': [round(t, 2) for t in at], 'level': to_db(speech_rms(pcm)), 'cues': cues,
            'sample': {'signals': sum(counted), 'readable': sum(len(p) for p in pools), 'spoken': len(cues)}}


def crowd(k, labels, tally, week, speakers, seed, out):
    period = int(REST_PERIOD * RATE)
    left, right = np.zeros(period, dtype=np.float64), np.zeros(period, dtype=np.float64)
    rng = random.Random(seed + 1)
    cues, used = [], 0
    for track, voice in enumerate(speakers):
        pan = -0.85 + 1.7 * track / (len(speakers) - 1)
        gain = rng.uniform(0.62, 1.0)
        gl, gr = np.cos((pan + 1) * np.pi / 4) * gain, np.sin((pan + 1) * np.pi / 4) * gain
        t = int(rng.uniform(0, 2.5) * RATE)
        while t < period - RATE:
            label = labels[used % len(labels)]
            used += 1
            samples, _ = k.create(aloud(label), voice=voice, speed=rng.uniform(*REST_SPEEDS), lang=lang_of(voice))
            x = trimmed(np.asarray(samples, dtype=np.float32))
            # wrapped around the end of the period, so the loop has no seam
            where = (t + np.arange(len(x))) % period
            np.add.at(left, where, x * gl)
            np.add.at(right, where, x * gr)
            cues.append({'t': round(t / RATE, 2), 'd': round(len(x) / RATE, 2), 'text': label, 'v': track})
            t += len(x) + int(rng.uniform(0.25, 1.1) * RATE)
    pcm = levelled(np.stack([left, right], axis=1).astype(np.float32))
    level = to_db(speech_rms(pcm))
    margin = int(REST_MARGIN * RATE)
    encode(np.concatenate([pcm[-margin:], pcm, pcm[:margin]]), out / 'crowd.m4a', MIX_KBPS)
    cues.sort(key=lambda q: q['t'])
    print('crowd', len(speakers), 'voices', len(cues), 'entries', f'{REST_PERIOD:.0f} s')
    return {'file': 'crowd.m4a', 'period': REST_PERIOD, 'margin': REST_MARGIN, 'level': level, 'from': week[0], 'to': week[-1],
            'voices': len(speakers), 'sample': {**tally, 'spoken': used}, 'cues': cues}


def main():
    rounds = [json.load(open(p)) for p in ROUNDS.glob('*.json')]
    rnd = max(rounds, key=lambda r: (r['briefing']['written'], r['id']))
    channels = rnd['channels']
    days = sorted(p.stem for p in LEDGER.glob('20*.json'))
    newest = days[-1]
    out = OUT / newest
    plan = '--plan' in sys.argv
    if (out / 'night.json').exists() and not plan and '--again' not in sys.argv:
        print(newest, 'is recorded already')
        return
    seed = int(newest.replace('-', ''))
    tests = [field_test(c) for c in channels]
    ledger = list(read_ledger(days))
    labels, tally = crowd_labels(ledger, tests, seed)
    week = {'days': days[-REST_WEEK:], 'ledger': ledger[-REST_WEEK:], 'headlines': WEEK_HEADLINES}
    whole = {'days': days, 'ledger': ledger, 'headlines': WHOLE_HEADLINES}
    if plan:
        print(newest, 'counted by', rnd['id'], '\ncrowd:', len(labels), 'entries', tally, '\n  ' + '\n  '.join(labels[:24]))
        for title, r in (('week', week), ('whole', whole)):
            counted, pools = headline_pools(r['ledger'], tests)
            picks, slots = picks_of(counted, pools, len(r['days']), WHOLE_SECONDS, r['headlines'])
            print(f"\n{title}: {len(r['days'])} days in {slots} slots, {len(picks)} headlines of {sum(map(len, pools))} readable, {sum(counted)} signals")
            for _, d, label, c in picks:
                times = next(len(on) for name, on in pools[c] if name == label)
                print('  ', r['days'][d], channels[c]['strip'].ljust(14), f'{times}x', label)
        return
    k = voices.model()
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    book = {'$contract': 'ducking-night/1', 'day': newest, 'round': rnd['id'], 'model': voices.MODEL}
    for name, r in (('week', week), ('whole', whole)):
        book[name] = run(k, name, r['days'], r['ledger'], channels, tests, r['headlines'], out)
    book['crowd'] = crowd(k, labels, tally, week['days'], rnd['rest']['voices'], seed, out)
    json.dump(book, open(out / 'night.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    for old in sorted(p for p in OUT.iterdir() if p.is_dir())[:-KEEP]:
        shutil.rmtree(old)
    print('wrote', out.relative_to(ROOT), f"{sum(p.stat().st_size for p in out.iterdir()) // 1000} kB")


if __name__ == '__main__':
    main()
