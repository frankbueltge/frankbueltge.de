import { describe, expect, it } from 'vitest'

import { BLOCK_MS } from './clock'
import { encodeTape, type Deviation, type Recording } from './block'
import { OTHER } from './groups'
import type { Rules } from './plan'
import { BEGINS_MS, passOf, previewOf, recordingsOf, stationsOf } from './preview'
import { ROWS } from './voices'

const FROM = Date.UTC(2026, 11, 20, 4, 10)
const rules: Rules = {
  pages: { weights: new Map([['IR', 1], ['RU', 0.6], ['DE', 0]]) } as unknown as Rules['pages'],
  voices: [{ weights: new Map([['RU', 1]]) } as unknown as Rules['pages'], null],
}
const page = (s: number, cc: string, over: Partial<Deviation> = {}): Deviation => ({ s, cc, state: 'anomaly', test: 'web_connectivity', group: 0, uid: '', site: '', ...over })
const block = (hour: number, deviations: Deviation[]): Recording => ({ from: FROM + hour * 3_600_000, recorded: '2026-12-21', deviations })
const outlet = (s: number, cc: string, host: string): Deviation => page(s, cc, { state: 'confirmed', site: `https://${host}/` })

const quiet = block(0, [page(3, 'IR'), page(40, 'RU'), page(50, 'IR')])
const busy = block(1, [outlet(5, 'RU', 'dw.com'), outlet(60, 'IR', 'bbc.com'), page(80, 'IR'), page(90, 'RU', { test: 'signal', group: OTHER })])
const same = block(2, [outlet(5, 'RU', 'dw.com'), outlet(30, 'RU', 'dw.com'), outlet(60, 'RU', 'dw.com')])

describe('the five minutes the page shows before anyone listens', () => {
  it('are those in which most different outlets are found blocked', () => {
    expect(previewOf([quiet, busy, same], rules)!.from).toBe(busy.from)
    expect(previewOf([same, quiet], rules)!.from).toBe(same.from)
  })
  it('are none without a recording, or with one in which nothing sounds', () => {
    expect(previewOf([], rules)).toBeNull()
    expect(previewOf([block(3, [])], rules)).toBeNull()
  })
  it('hold what would sound, in its order, with the time and the outlet it was measured at', () => {
    const { marks } = previewOf([busy], rules)!
    expect(marks.map((m) => [m.kind, m.cc, m.host, m.utc - busy.from])).toEqual([
      ['bell', 'RU', 'dw.com', 5000],
      ['bell', 'IR', 'bbc.com', 60_000],
      ['comma', 'IR', '', 80_000],
      ['comma', 'RU', '', 90_000],
    ])
    expect(marks.every((m) => m.n === -1)).toBe(true)
    expect(new Set(marks.map((m) => m.key)).size).toBe(marks.length)
  })
  it('begin well into the block, and not so far that they end at once', () => {
    expect(BEGINS_MS).toBeGreaterThan(BLOCK_MS / 2)
    expect(BEGINS_MS).toBeLessThan(BLOCK_MS - 30_000)
  })
})

describe('and they come round again', () => {
  const preview = previewOf([busy], rules)!
  it('each time a block later on the running clock, still with the time they were measured at', () => {
    const { marks, turns } = passOf(preview, 2)
    expect(marks).toHaveLength(2 * preview.marks.length)
    expect(new Set(marks.map((m) => m.key)).size).toBe(marks.length)
    marks.forEach((m, i) => i && expect(m.at).toBeGreaterThanOrEqual(marks[i - 1]!.at))
    expect(marks[0]).toMatchObject({ at: preview.marks[0]!.at + BLOCK_MS, utc: preview.marks[0]!.utc })
    for (const turn of turns) expect(turn.at + turn.shift).toBe(preview.from)
  })
  it('without the first pass changing its marks', () => {
    expect(passOf(preview, 0).marks.map((m) => m.key)).toEqual(preview.marks.map((m) => m.key))
    expect(passOf(preview, 1).marks.slice(0, 4).map((m) => m.key)).toEqual(preview.marks.map((m) => m.key))
  })
})

describe('the stations of the dial', () => {
  it('are the countries heard on each band, the one heard most first', () => {
    const bands = stationsOf([quiet, busy, same], rules)
    expect(bands).toHaveLength(ROWS)
    expect(bands[0]).toEqual([['IR', 4], ['RU', 5]].sort((a, b) => (b[1] as number) - (a[1] as number)))
    expect(bands[6]).toEqual([['RU', 1]])
    expect(bands[7]).toEqual([])
  })
})

describe('the recording read back', () => {
  it('leaves out what is no recording', () => {
    const file = encodeTape(busy.from, busy.deviations, busy.recorded)
    const read = recordingsOf([null, 'nonsense', { v: 2 }, JSON.parse(JSON.stringify(file))])
    expect(read).toHaveLength(1)
    expect(read[0]!.deviations).toHaveLength(4)
  })
})
