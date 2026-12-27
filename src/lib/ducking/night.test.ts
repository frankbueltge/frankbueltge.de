// What a night recorded has to hold to: the crowd names no field, a headline names its own, and no voice
// speaks over itself. The night's workflow runs this before it commits.
//
// It must never ask for the newest day. A deploy runs every test, so a night that failed would hold back the
// whole site; the page prints how old its recordings are, and the workflow opens an issue.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countTest } from '@/lib/reading/attention'
import { readNight } from './desk-data'
import type { Round } from './round'
import { placeOf, secondsOf } from './voices'

const rounds = Object.values(import.meta.glob('../../data/ducking/rounds/*.json', { eager: true, import: 'default' })) as Round[]
const night = readNight()
const dir = join(process.cwd(), 'public/ducking/night', night.day)
/** The round that counted it, which a newer one may have replaced since. */
const round = rounds.find((r) => r.id === night.round)!
const runs = [
  ['the last week', night.week],
  ['the whole record', night.whole],
] as const

describe('a night', () => {
  it('was counted by a round that is still in the repository, and ends on its own day', () => {
    expect(round).toBeDefined()
    expect([night.week.to, night.whole.to, night.crowd.to]).toEqual([night.day, night.day, night.day])
  })

  it('has its three recordings, at one loudness', () => {
    for (const file of [night.week, night.whole, night.crowd]) expect(existsSync(join(dir, file.file)), file.file).toBe(true)
    const levels = [night.week, night.whole, night.crowd].map((f) => f.level)
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(0.1)
  })
})

describe.each(runs)('%s', (_, run) => {
  const channelOf = new Map(round.channels.map((c) => [c.id, c]))

  it('reads headlines that name their field, on channels of the desk', () => {
    expect(run.cues.length).toBeGreaterThan(0)
    for (const q of run.cues) expect(countTest(channelOf.get(q.c)!)(q.text), `${q.c}: ${q.text}`).toBe(true)
  })

  it('reads each headline once, on a day of the run, and no voice over itself', () => {
    expect(new Set(run.cues.map((q) => q.text)).size).toBe(run.cues.length)
    for (const q of run.cues) expect(q.on >= run.from && q.on <= run.to, q.on).toBe(true)
    for (const id of channelOf.keys()) {
      const own = run.cues.filter((q) => q.c === id)
      for (let i = 1; i < own.length; i++) expect(own[i]!.t).toBeGreaterThanOrEqual(own[i - 1]!.t + own[i - 1]!.d)
    }
  })

  it('never has more than two voices at once, so that a headline can be understood', () => {
    // the book rounds to hundredths of a second
    for (const q of run.cues) expect(run.cues.filter((o) => o.t <= q.t && q.t + 0.02 < o.t + o.d).length, q.text).toBeLessThanOrEqual(2)
  })

  it('gives every day its time, and reads the last headline to the end', () => {
    const seconds = secondsOf(run)
    expect(seconds).toBeGreaterThanOrEqual(run.days * run.day)
    for (const q of run.cues) expect(q.t + q.d).toBeLessThan(seconds)
  })

  it('counts what it could read, and says so', () => {
    const { signals, readable, spoken } = run.sample
    expect(spoken).toBe(run.cues.length)
    expect(readable).toBeGreaterThanOrEqual(spoken)
    expect(signals).toBeGreaterThanOrEqual(readable)
  })
})

describe('the runs', () => {
  it('are a week, and everything since the first day in about a minute and a half', () => {
    expect(night.week.days).toBe(7)
    expect(night.whole.days).toBeGreaterThan(night.week.days)
    expect(night.whole.days * night.whole.day).toBeCloseTo(90, 0)
  })
})

describe('the crowd', () => {
  const { crowd } = night

  it('is read by all of the round’s voices, in order and inside the loop', () => {
    expect(crowd.voices).toBe(round.rest.voices.length)
    expect(new Set(crowd.cues.map((q) => q.v)).size).toBe(crowd.voices)
    const starts = crowd.cues.map((q) => q.t)
    expect(starts).toEqual([...starts].sort((a, b) => a - b))
    for (const t of starts) expect(t >= 0 && t < crowd.period).toBe(true)
  })

  it('accounts for every label of its week', () => {
    const { labels, long, stopped, unreadable, spoken } = crowd.sample
    expect(spoken).toBe(crowd.cues.length)
    expect(spoken).toBeLessThanOrEqual(labels - long - stopped - unreadable)
  })

  it('names no field', () => {
    // The rule itself, not five words of one week: nothing read here names a field of the round, by the
    // same test the count uses. Until 2026-11-13 this looked for fixed words, 'chatgpt' among them; since
    // 2026-11-02 the AI field takes a mention of AI only beside a harm, so a product name belongs here,
    // and one in the sample kept the round after cycle 013 from landing for three days.
    const fields = round.channels.map((c) => countTest(c))
    for (const q of crowd.cues) expect(fields.some((names) => names(q.text)), q.text).toBe(false)
  })

  it('places a label the same way every time, inside the screen', () => {
    for (const cue of crowd.cues) {
      const [x, y] = placeOf(cue)
      expect(x >= 0 && x < 1 && y >= 0 && y < 1, cue.text).toBe(true)
      expect(placeOf(cue)).toEqual([x, y])
    }
  })
})
