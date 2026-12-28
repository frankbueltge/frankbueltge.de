import { describe, expect, it } from 'vitest'

import { places } from './feed'
import { markAt, T0 } from './fixture'
import { AUDIBLE_WEIGHT, isListed, markOf, outletOf, REMEMBERED_MS, remembered, SHOWN_MS, slotAt, turnAt, turnsSince, type Mark, type Turn } from './mark'
import type { Planned } from './plan'
import { onPage, sheetFor, systemOf, written } from './sheet'
import { SHUTS, OPENS } from './tiles'
import { GOES_OUT } from './dial'

/** a sound a second, up to `end` */
const sounded = (end: number): Mark[] => Array.from({ length: end }, (_, n) => markAt(n, { key: `m${n}`, n, seconds: 4 }))
const at = (second: number): number => T0 + second * 1000
const LINES = 8

describe('what the page remembers', () => {
  it('while it runs: as long as a picture may show it, and a little longer', () => {
    const left = remembered(sounded(2000), { sound: at(2000), picture: at(2000), list: at(2000) }, LINES)
    expect(left[0]!.at).toBeGreaterThan(at(2000) - REMEMBERED_MS - 5000)
    expect(left).toHaveLength(REMEMBERED_MS / 1000 + 3)
  })

  it('is enough for each of the three pictures', () => {
    for (const s of [sheetFor(1200, 'wide'), sheetFor(358, 'tall')]) {
      expect((s.systems - 1) * s.seconds * 1000).toBeLessThanOrEqual(SHOWN_MS)
      const now = at(1999)
      const all = sounded(2000)
      const kept = remembered(all, { sound: now, picture: now, list: now }, LINES)
      expect(written(s, kept, now).map((n) => n.mark.key)).toEqual(written(s, all, now).map((n) => n.mark.key))
      expect(onPage(s, now)[0]).toBeLessThan(systemOf(s, now))
    }
    expect((SHUTS + OPENS) * 1000).toBeLessThan(REMEMBERED_MS)
    expect(GOES_OUT * 1000).toBeLessThan(REMEMBERED_MS)
  })

  it('a held picture keeps every mark it shows, for as long as it is held', () => {
    const s = sheetFor(1200, 'wide')
    const shown = (marks: Mark[]): string[] => written(s, marks, at(600)).map((n) => n.mark.key)
    const before = shown(sounded(4000))
    expect(before.length).toBeGreaterThan(200)
    expect(shown(remembered(sounded(4000), { sound: at(4000), picture: at(600), list: at(600) }, LINES))).toEqual(before)
  })

  it('a held list keeps every line it shows', () => {
    const lines = (marks: Mark[]): (string | undefined)[] => places(marks.filter((m) => m.at <= at(300)), LINES).map((p) => p?.entry.key)
    const before = lines(sounded(4000))
    expect(before.filter(Boolean)).toHaveLength(LINES - 1)
    expect(lines(remembered(sounded(4000), { sound: at(4000), picture: at(4000), list: at(300) }, LINES))).toEqual(before)
  })
})

describe('what plays when', () => {
  const turns: Turn[] = [
    { at: at(0), source: 'tape', shift: -1000 },
    { at: at(100), source: 'live', shift: 0 },
    { at: at(900), source: 'none', shift: 0 },
    { at: at(1200), source: 'live', shift: 0 },
  ]
  it('is what the last turn before a moment says', () => {
    expect(turnAt(turns, at(50))!.source).toBe('tape')
    expect(turnAt(turns, at(100))!.source).toBe('live')
    expect(turnAt(turns, at(1000))!.source).toBe('none')
    expect(turnAt([], at(5))).toBeNull()
  })
  it('names the five minutes that play: the broadcast’s own, or those of the recorded day', () => {
    const shift = Date.UTC(2026, 11, 13, 4, 10) - (T0 + 300_000)
    const mixed: Turn[] = [
      { at: at(0), source: 'live', shift: 0 },
      { at: at(300), source: 'tape', shift },
      { at: at(420), source: 'live', shift: 0 },
      { at: at(600), source: 'none', shift: 0 },
    ]
    expect(slotAt(mixed, at(299))).toEqual({ source: 'live', from: T0 })
    expect(slotAt(mixed, at(301))).toEqual({ source: 'tape', from: Date.UTC(2026, 11, 13, 4, 10) })
    expect(slotAt(mixed, at(430))).toEqual({ source: 'live', from: at(300) })
    expect(slotAt(mixed, at(700))).toBeNull()
    expect(slotAt(mixed, at(-1))).toBeNull()
    expect(slotAt([], at(5))).toBeNull()
  })
  it('and a turn is forgotten once no picture can show what played from it', () => {
    expect(turnsSince(turns, at(200))).toEqual(turns)
    const later = turnsSince(turns, at(1000))
    expect(later[0]!.source).toBe('live')
    for (const moment of [1000 - SHOWN_MS / 1000, 800, 950, 1000]) expect(turnAt(later, at(moment))).toEqual(turnAt(turns, at(moment)))
  })
})

describe('a planned sound as a mark', () => {
  const planned = (over: Partial<Planned> = {}): Planned => ({ at: at(7), cc: 'RU', state: 'confirmed', test: 'web_connectivity', row: 0, layer: 0, weight: 1, seconds: 4, uid: '20261220121007.123456_RU_webconnectivity_0123456789abcdef', site: 'https://www.dw.com/', ...over }) as Planned
  const place = { key: 'a', n: 3, slot: T0, shift: -86_400_000 }
  it('knows when its test was run, who was blocked and where its entry is', () => {
    const mark = markOf(planned(), place)
    expect(mark).toMatchObject({ kind: 'bell', cc: 'RU', at: at(7), utc: at(7) - 86_400_000, host: 'dw.com', site: 'https://www.dw.com/', what: '', n: 3 })
    expect(mark.entry).toContain('20261220121007.123456_RU_webconnectivity')
  })
  it('names a messenger, and no machine that serves pages for others', () => {
    expect(markOf(planned({ test: 'signal', state: 'anomaly', site: '' }), place)).toMatchObject({ kind: 'comma', what: 'Signal', host: '', site: null })
    expect(outletOf('https://d1234.cloudfront.net/')).toBe('')
    expect(outletOf('https://something.duckdns.org/')).toBe('')
    expect(outletOf('https://cloudfront.example.org/')).toBe('cloudfront.example.org')
    expect(outletOf('')).toBe('')
  })
  it('is told in the list when it can be heard: every bell, and a suspicion of some weight', () => {
    expect(isListed(planned({ weight: 0 }))).toBe(true)
    expect(isListed(planned({ state: 'anomaly', weight: AUDIBLE_WEIGHT }))).toBe(true)
    expect(isListed(planned({ state: 'anomaly', weight: AUDIBLE_WEIGHT - 0.01 }))).toBe(false)
  })
})
