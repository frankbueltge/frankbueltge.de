// src/lib/comma/fixture.ts — made-up marks and countries for the tests of Comma's pictures (2026-12-28). Test only.
//
// The tests never lean on the committed day or recording: both are replaced by a workflow that runs these tests on what
// it has just fetched (.github/workflows/comma-record.yml).
import type { Stations } from './dial'
import type { Mark } from './mark'
import type { Preview } from './preview'
import { ROWS } from './voices'

/** The beginning of a block, and of a system on either page of the score. */
export const T0 = Date.UTC(2026, 11, 20, 12, 10)

let count = 0
export const markAt = (second: number, over: Partial<Mark> = {}): Mark => ({
  key: `t${count++}`,
  n: 0,
  at: T0 + second * 1000,
  utc: T0 + second * 1000,
  slot: T0,
  g: 0,
  kind: 'comma',
  what: '',
  cc: 'IR',
  w: 1,
  seconds: 3.2,
  host: '',
  entry: 'https://explorer.ooni.org/m/20261220121000.123456_IR_webconnectivity_0123456789abcdef',
  site: null,
  ...over,
})
export const bellAt = (second: number, over: Partial<Mark> = {}): Mark => markAt(second, { kind: 'bell', w: 1, ...over })

/** The same run of pseudo-random numbers every time. */
export function dice(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CODES = ['IR', 'RU', 'TR', 'VE', 'IT', 'IN', 'ID', 'EG', 'KE', 'UA', 'BR', 'CN', 'US', 'KZ']
const HOSTS = ['dw.com', 'bbc.com', 'theins.ru', 'halkinsesitv1.org', 'crimea-news.info', 'a-rather-long-name-of-an-outlet.example.org', '']
/** Five busy minutes: `size` sounds in the order they come, several of them often in one second and one row. */
export function crowd(size: number, seed = 1): Mark[] {
  const roll = dice(seed)
  const one = <T,>(of: readonly T[]): T => of[Math.floor(roll() * of.length)]!
  return Array.from({ length: size }, () => {
    const bell = roll() < 0.3
    const w = bell ? 1 : roll()
    const g = bell ? Math.floor(roll() * 6) : Math.floor(roll() * 8)
    return markAt(Math.floor(roll() * 300), { kind: bell ? 'bell' : 'comma', w, g, cc: one(CODES), host: g === 0 ? one(HOSTS) : '', seconds: (1.6 + 1.6 * w) * (g > 5 ? 3 : 1) })
  }).sort((a, b) => a.at - b.at)
}

/** Five recorded minutes as the page gets them from the server, and the stations of the dial. */
export const previewFixture: Preview = { from: T0, marks: crowd(170, 2).map((m, i) => ({ ...m, key: `p${i}`, n: -1 })) }
export const stationsFixture: Stations = Array.from({ length: ROWS }, (_, row) => CODES.slice(0, row < 6 ? 12 : 4).map((cc, i) => [cc, 40 - i] as const))
