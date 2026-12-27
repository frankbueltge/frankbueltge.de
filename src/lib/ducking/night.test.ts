// What a night recorded has to hold to: the crowd names no field, an entry in a run names its own, and no two
// are read at once. The night's workflow runs this before it commits.
//
// It must never ask for the newest day: a deploy runs every test, so a night that failed would hold back the
// whole site; the page prints how old its recordings are, and the workflow opens an issue. And it asks only for
// what scripts/ducking/night.py guarantees, never for a length or a count that the day's news decides.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { countTest } from '@/lib/reading/attention'
import { readNight } from './desk-data'
import type { Round } from './round'
import { firstWords } from './voices'

const rounds = Object.values(import.meta.glob('../../data/ducking/rounds/*.json', { eager: true, import: 'default' })) as Round[]
const night = readNight()
const dir = join(process.cwd(), 'public/ducking/night', night.day)
/** The round that counted it, which a newer one may have replaced since. */
const round = rounds.find((r) => r.id === night.round)!
/** The days the ledger holds. A night it failed is missing here, so a date alone does not say which day of a run it is. */
const ledger = readdirSync(join(process.cwd(), 'src/data/trending')).flatMap((f) => /^(\d{4}-\d\d-\d\d)\.json$/.exec(f)?.[1] ?? []).sort()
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
    // a rare peak is rounded off after levelling, so they are not equal to the last digit
    expect(Math.max(...levels) - Math.min(...levels)).toBeLessThan(0.5)
  })

  it('and every recording of the desk is signed the way each player opens it', () => {
    // scripts/ducking/voices.py, sign(): one WebKit turned away the very same sound under ffmpeg's own signature.
    const all = readdirSync(join(process.cwd(), 'public/ducking'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.m4a'))
    expect(all.length).toBeGreaterThan(3)
    for (const f of all) expect(readFileSync(join(process.cwd(), 'public/ducking', f)).toString('latin1', 4, 28), f).toBe('ftypM4A \0\0\0\0M4A mp42isom')
  })
})

describe.each(runs)('%s', (_, run) => {
  const channelOf = new Map(round.channels.map((c) => [c.id, c]))

  it('reads entries that name their field, on channels of the desk', () => {
    expect(run.cues.length).toBeGreaterThan(0)
    for (const q of run.cues) expect(countTest(channelOf.get(q.c)!)(q.text), `${q.c}: ${q.text}`).toBe(true)
  })

  it('reads each entry once, on a day of the run', () => {
    expect(new Set(run.cues.map((q) => q.text)).size).toBe(run.cues.length)
    for (const q of run.cues) expect(q.on >= run.from && q.on <= run.to, q.on).toBe(true)
  })

  it('reads one entry at a time, so that each can be understood', () => {
    run.cues.forEach((q, i) => {
      const before = run.cues[i - 1]
      if (before) expect(q.t, q.text).toBeGreaterThan(before.t + before.d - 0.2)
    })
  })

  it('gives every day a beginning, in order, and reads the last entry to its end', () => {
    expect(run.at).toHaveLength(run.days)
    expect(run.at[0]).toBe(0)
    for (let d = 1; d < run.days; d++) expect(run.at[d]!).toBeGreaterThan(run.at[d - 1]!)
    const last = run.cues.at(-1)!
    expect(last.t + last.d).toBeLessThan(run.seconds)
    expect(run.at.at(-1)!).toBeLessThan(run.seconds)
  })

  it('counts what it could read, and says so', () => {
    const { signals, readable, spoken } = run.sample
    expect(spoken).toBe(run.cues.length)
    expect(readable).toBeGreaterThanOrEqual(spoken)
    expect(signals).toBeGreaterThanOrEqual(readable)
  })
})

describe('the runs', () => {
  it('are a week, in which every entry is heard under the date it was counted on', () => {
    const { week } = night
    expect(week.days).toBe(7)
    for (const q of week.cues) {
      const d = ledger.indexOf(q.on) - ledger.indexOf(week.from)
      expect(q.t, q.text).toBeGreaterThanOrEqual(week.at[d]!)
      expect(q.t + q.d, q.text).toBeLessThanOrEqual(week.at[d + 1] ?? week.seconds)
    }
  })

  it('and everything since the first day, in no less than a minute and a half', () => {
    expect(night.whole.days).toBeGreaterThan(night.week.days)
    expect(night.whole.seconds).toBeGreaterThanOrEqual(90)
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

  it('puts words on every row of the glass before a script runs', () => {
    for (const words of firstWords(crowd)) expect(words).not.toBe('')
  })
})
