// Nothing else ties the readings to the round's words: a line changed without a new render turns red
// here, instead of a page that shows one sentence while a voice says another. What belongs to the
// ledger, the crowd and the runs, is held to its own rules in night.test.ts.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FIELD_IDS } from '@/lib/briefing/map'
import { CURRENT_ROUND as round, roundBehind } from './round'
import { afterglow, cueAt, cueEnvelope, cueOrNext, firstWords, lastCue, newestAt, nextCue, type VoiceBook } from './voices'

const dir = join(process.cwd(), 'public/ducking', round.id)
const book = JSON.parse(readFileSync(join(dir, 'voices.json'), 'utf8')) as VoiceBook

const digest = (lines: (typeof round.channels)[number]['lines']): string =>
  createHash('sha256')
    .update(JSON.stringify(lines.map((l) => [l.text, l.say ?? l.text])))
    .digest('hex')
    .slice(0, 16)

describe('the round', () => {
  it('seats a known voice on every channel, once', () => {
    const voices = round.channels.map((c) => c.voice)
    expect(new Set(voices).size).toBe(voices.length)
    for (const c of round.channels) {
      expect(c.terms.length, c.id).toBeGreaterThan(0)
      expect(c.sources.length, c.id).toBeGreaterThan(0)
      expect(c.lines.length, c.id).toBeGreaterThan(0)
    }
  })

  it('pins the briefing to a commit', () => {
    expect(round.briefing.url).toMatch(/\/blob\/[0-9a-f]{40}\/briefings\//)
  })

  it('gives the voice no digit to guess at', () => {
    for (const c of round.channels) {
      for (const l of c.lines) expect(l.say ?? l.text, c.id).not.toMatch(/\d/)
    }
  })
})

describe('the channels', () => {
  it('are the fields of the map, in its order, so that a fader means the same from round to round', () => {
    // the round after cycle 011 took the two fields that joined the map on 2026-11-02 the same evening
    expect(round.channels.map((c) => c.id)).toEqual(FIELD_IDS)
  })
})

describe('what the voices leave out', () => {
  // Since 2026-11-08 nothing is left out for what it says (docs/decision-log.md). The rule lives in the
  // render script and is read from there, so that it cannot change without this test seeing it.
  const script = readFileSync(join(process.cwd(), 'scripts/ducking/voices.py'), 'utf8')
  const source = /^UNSAYABLE = re\.compile\(r'([^']+)', re\.I\)$/m.exec(script)?.[1]
  const unsayable = new RegExp(source ?? '(?!)', 'i')

  it('is one rule in one script, for the crowd and the runs alike', () => {
    expect(source).toBeDefined()
    expect(script.match(/^\w+\s*=\s*re\.compile\(/gm)).toEqual(['UNSAYABLE = re.compile('])
    // the script of the night takes that rule and adds none of its own
    const night = readFileSync(join(process.cwd(), 'scripts/ducking/night.py'), 'utf8')
    expect(night).toContain('voices.UNSAYABLE.search')
    expect(night.match(/^\w+\s*=\s*re\.compile\(/gm)).toBeNull()
  })

  it('reads the charts’ words as they stand, whatever they say', () => {
    for (const headline of [
      'Nine killed in fiery Florida jet crash in West Palm Beach County',
      'Russell Brand convicted of rape and sexual assault',
      'Philippines school shooting leaves at least three dead, including gunman',
      'Pennsylvania measles deaths rise to four',
      'My mother lied and now I’m in hospital.',
      'Ofcom opens an investigation into Pornhub owner Aylo',
      'Norway makes shithouses great again',
      'North Korea gets away with $3 billion from Binance',
      'Tickets cost $20-$60',
      'Why $NVDA beat $AMD',
      'Ke$ha and A$AP Rocky tour',
      'Goodbye from Salon - Salon.com',
      'Introduction to Programming in ATS',
    ]) {
      expect(unsayable.test(headline), headline).toBe(false)
    }
  })

  it('leaves out only what a voice would spell out sign by sign', () => {
    for (const label of [
      'Gemini 4 Argon https://blog.google/innovation-and-ai/',
      'Two $\\operatorname{ReLU}$ Layers is All You Need',
      'Achieving an $O(1/N)$ Optimality Gap in Average-Reward Weakly-Coupled MDPs',
      'Beyond Best-of-$k$: Prior-Consistent DAPS for Ambiguous Nonlinear Inverse Problems',
      'A $2$-approximation for metric TSP',
      'DocuSign API endpoint /restapi/v2.1/accounts/{accountId}/envelopes search_text problem',
      'vimeo_video_player: ^1.0.3 not working on iOS',
    ]) {
      expect(unsayable.test(label), label).toBe(true)
    }
  })
})

describe('a round and the briefings after it', () => {
  it('stays current through the convening that wrote its briefing and the cycle after', () => {
    expect(roundBehind('after-cycle-011', { cycle: 11, convening: { after_cycle: 11, briefing: {} } })).toBe(false)
    expect(roundBehind('after-cycle-011', { cycle: 12 })).toBe(false)
  })

  it('falls behind once the next briefing stands, and not before', () => {
    expect(roundBehind('after-cycle-011', { cycle: 12, convening: { after_cycle: 12 } })).toBe(false)
    expect(roundBehind('after-cycle-011', { cycle: 12, convening: { after_cycle: 12, briefing: {} } })).toBe(true)
    expect(roundBehind('after-cycle-011', { cycle: 13 })).toBe(true)
  })
})

describe('the recordings', () => {
  it('holds a recording for every channel, made from the lines the round has now', () => {
    for (const c of round.channels) {
      const file = book.channels[c.id]
      expect(file, c.id).toBeDefined()
      expect(file!.digest, `${c.id}: the lines changed, run scripts/ducking/voices.py`).toBe(digest(c.lines))
      expect(file!.cues.map((q) => q.text)).toEqual(c.lines.map((l) => l.text))
      expect(existsSync(join(dir, file!.file)), c.id).toBe(true)
    }
  })

  it('levels every channel to the same power, so a fader means the same on each', () => {
    const levels = Object.values(book.channels).map((f) => f.level)
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(0.1)
  })

  it('never leaves a held channel silent for long', () => {
    for (const file of Object.values(book.channels)) {
      const last = file.cues.at(-1)!
      expect(file.period - (last.t + last.d)).toBeLessThan(4)
    }
  })

  it('keeps cues in order and inside the loop', () => {
    for (const file of Object.values(book.channels)) {
      for (const q of file.cues) {
        expect(q.t).toBeGreaterThanOrEqual(0)
        expect(q.t).toBeLessThan(file.period)
      }
      const starts = file.cues.map((q) => q.t)
      expect(starts).toEqual([...starts].sort((a, b) => a - b))
    }
  })
})

describe('reading the book', () => {
  const cues = [
    { t: 1, d: 2, text: 'one' },
    { t: 4, d: 1, text: 'two' },
  ]

  it('finds the cue being spoken, and nothing in a pause', () => {
    expect(cueAt(cues, 1.5)?.text).toBe('one')
    expect(cueAt(cues, 3.5)).toBeNull()
    expect(cueAt(cues, 4.5)?.text).toBe('two')
    expect(cueAt(cues, 9)).toBeNull()
  })

  it('shows what comes next in a pause, round the end of the loop', () => {
    expect(cueOrNext(cues, 1.5)?.text).toBe('one')
    expect(cueOrNext(cues, 3.5)?.text).toBe('two')
    expect(cueOrNext(cues, 9)?.text).toBe('one')
    expect(cueOrNext([], 1)).toBeNull()
  })

  it('brings a cue up and takes it away', () => {
    expect(cueEnvelope(cues[0]!, 1)).toBe(0)
    expect(cueEnvelope(cues[0]!, 2)).toBe(1)
    expect(cueEnvelope(cues[0]!, 3)).toBeCloseTo(0, 5)
  })

  it('finds where the next sentence begins, for a hand that takes the field', () => {
    expect(nextCue(cues, 0)?.text).toBe('one')
    expect(nextCue(cues, 1.5)?.text).toBe('two')
    expect(nextCue(cues, 4.5)?.text).toBe('one')
    expect(nextCue([], 1)).toBeNull()
  })

  it('keeps the last words of a voice of the crowd on the glass, round the loop, and lets them pale', () => {
    expect(lastCue(cues, 0.5)?.text).toBe('two')
    expect(lastCue(cues, 1.5)?.text).toBe('one')
    expect(lastCue(cues, 3.9)?.text).toBe('one')
    expect(lastCue([], 1)).toBeNull()
    expect(afterglow(cues[0]!, 2, 10)).toBe(1)
    expect(afterglow(cues[0]!, 3.6, 10)).toBeLessThan(0.7)
    expect(afterglow(cues[1]!, 0.5, 10)).toBe(0.35)
  })

  it('shows the newest entry of a run, and nothing long after its end', () => {
    const run = [{ t: 0.5, d: 2.4, text: 'a' }, { t: 2.7, d: 3, text: 'b' }]
    expect(newestAt(run, 0.2)).toBeNull()
    expect(newestAt(run, 2.6)?.text).toBe('a')
    expect(newestAt(run, 2.8)?.text).toBe('b')
    expect(newestAt(run, 5.75)?.text).toBe('b')
    expect(newestAt(run, 6)).toBeNull()
  })

  it('gives every voice of the crowd its first words, and an empty row to one that has none', () => {
    expect(firstWords({ voices: 3, cues: [{ t: 0, d: 1, text: 'x', v: 1 }, { t: 1, d: 1, text: 'y', v: 0 }, { t: 2, d: 1, text: 'z', v: 1 }] })).toEqual(['y', 'x', ''])
  })
})
