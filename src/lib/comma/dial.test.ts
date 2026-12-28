import { describe, expect, it } from 'vitest'

import { dialName } from './countries'
import {
  aimOf,
  beatAt,
  behind,
  BURNS,
  burnAt,
  dialFor,
  DIES,
  eyeAt,
  eyeShape,
  flutterAt,
  glide,
  GOES_OUT,
  headline,
  onAir,
  STANDS,
  westToEast,
  type Stations,
} from './dial'
import { bellAt, crowd, markAt, T0 } from './fixture'
import { DIAL, widthOf } from './lettering'
import { ROWS } from './voices'

const list = ['RU', 'IR', 'IN', 'BR', 'DE', 'UA', 'CA', 'EG', 'FR', 'VE', 'CN', 'KE', 'IT', 'TR', 'KZ', 'ID', 'US', 'PK', 'GB', 'AE'].map((cc, i) => [cc, 90 - i] as const)
const stations: Stations = Array.from({ length: ROWS }, (_, row) => (row < 6 ? list : list.slice(0, 5)))
const wide = dialFor(1200, 'wide', stations)
const tall = dialFor(358, 'tall', stations)

describe('the dial', () => {
  it('has a band for every row, one below the other, between the head and the foot', () => {
    for (const d of [wide, tall]) {
      expect(d.bands).toHaveLength(ROWS)
      d.bands.forEach((band, i) => {
        expect(band.labelY).toBeLessThan(band.y)
        expect(band.y).toBeLessThan(band.scaleY)
        expect(band.scaleY).toBeLessThan(band.guestY)
        if (i) expect(band.labelY - d.label / 2).toBeGreaterThan(d.bands[i - 1]!.scaleY)
      })
      expect(d.bands[0]!.labelY).toBeGreaterThan(d.eye.y + d.eye.r)
      expect(d.bands.at(-1)!.guestY).toBeLessThan(d.bottom)
      expect(d.footY).toBeLessThan(d.height)
    }
  })
  it('prints the country heard most first, and no name over another or over the edge', () => {
    for (const width of [300, 358, 500, 700, 1200, 1248]) {
      const d = dialFor(width, width < 640 ? 'tall' : 'wide', stations)
      for (const band of d.bands) {
        expect(band.stations.some((s) => s.cc === 'RU')).toBe(true)
        band.stations.forEach((s, i) => {
          expect(s.x).toBeGreaterThanOrEqual(d.left)
          expect(s.x + s.width).toBeLessThanOrEqual(d.right + 0.01)
          if (i) expect(s.x).toBeGreaterThan(band.stations[i - 1]!.x + band.stations[i - 1]!.width)
        })
      }
    }
  })
  it('runs from west to east', () => {
    const at = westToEast(list.map(([cc]) => cc))
    for (const [a, b] of [['CA', 'BR'], ['BR', 'FR'], ['FR', 'DE'], ['DE', 'UA'], ['UA', 'IR'], ['IR', 'IN'], ['IN', 'CN']] as const) expect(at(a)).toBeLessThan(at(b))
    for (const cc of ['US', 'NZ', 'RU', 'GU', 'ZZ']) {
      expect(at(cc)).toBeGreaterThanOrEqual(0)
      expect(at(cc)).toBeLessThanOrEqual(1)
    }
  })
})

describe('who is on the air', () => {
  it('a printed station lights up where it is printed, any other below the scale', () => {
    const lit = onAir(wide, [markAt(1, { cc: 'RU' }), markAt(1.2, { cc: 'NP' })], T0 + 2000)
    const printed = wide.bands[0]!.stations.find((s) => s.cc === 'RU')!
    expect(lit).toMatchObject([
      { name: 'Russia', guest: false, x: printed.x, y: wide.bands[0]!.y },
      { name: 'Nepal', guest: true, y: wide.bands[0]!.guestY },
    ])
  })
  it('of two names below a scale that would touch, the later one stands there', () => {
    const lit = onAir(wide, [markAt(1, { cc: 'NP' }), markAt(2, { cc: 'BD' })], T0 + 2500)
    const names = lit.map((o) => o.name)
    if (names.length === 1) expect(names).toEqual(['Bangladesh'])
    for (const d of [wide, tall]) {
      for (let t = 5; t < 300; t += 3) {
        const guests = onAir(d, crowd(300, 4), T0 + t * 1000).filter((o) => o.guest)
        for (const a of guests) for (const b of guests) if (a !== b && a.row === b.row) expect(a.x > b.x + b.width || b.x > a.x + a.width).toBe(true)
      }
    }
  })
  it('a blockpage burns on through the suspicions that follow it', () => {
    const bell = bellAt(1)
    const after = markAt(3)
    expect(onAir(wide, [bell, after], T0 + 4000).map((o) => o.mark)).toEqual([bell])
    expect(onAir(wide, [bell, after], T0 + 5500).map((o) => o.mark)).toEqual([bell])
    const late = markAt(15)
    expect(onAir(wide, [bell, late], T0 + 16_000).map((o) => o.mark)).toEqual([late])
  })
  it('a blockpage that has just rung keeps its place below the scale when a neighbour answers', () => {
    const bell = bellAt(1, { cc: 'NP' })
    const next = markAt(2, { cc: 'BD', seconds: 20 })
    // the two names touch: alone, the later one would stand there
    expect(onAir(tall, [markAt(1, { cc: 'NP', seconds: 20 }), next], T0 + 3000).map((o) => o.name)).toEqual(['Bangladesh'])
    expect(onAir(tall, [bell, next], T0 + 3000).map((o) => o.name)).toEqual(['Nepal'])
    expect(onAir(tall, [bell, next], T0 + (1 + STANDS) * 1000).map((o) => o.name)).toEqual(['Bangladesh'])
  })
  it('nobody before the first sound, and nobody long after the last', () => {
    expect(onAir(wide, [markAt(5)], T0 + 4000)).toEqual([])
    expect(onAir(wide, [markAt(5, { seconds: 3 })], T0 + (5 + 3 + DIES) * 1000)).toEqual([])
    expect(onAir(wide, [bellAt(5)], T0 + (5 + GOES_OUT) * 1000)).toEqual([])
  })
})

describe('what a printed name leads to', () => {
  const at = (marks: Parameters<typeof behind>[2], second: number, cc = 'RU'): ReturnType<typeof behind>[number] =>
    behind(wide, onAir(wide, marks, T0 + second * 1000), marks, T0 + second * 1000).find((b) => b.row === 0 && b.cc === cc)!
  it('is the mark it shows, then the last one heard there, and nothing before the first', () => {
    const bell = bellAt(5)
    const russia = { ...bell, cc: 'RU' }
    const later = markAt(8, { cc: 'RU' })
    expect(at([russia, later], 4)).toMatchObject({ mark: null, lit: false })
    // the blockpage still burns when a suspicion follows it: the link is the one that is shown
    expect(at([russia, later], 9)).toMatchObject({ mark: russia, lit: true })
    expect(at([russia, later], 14)).toMatchObject({ mark: later, lit: true })
    expect(at([russia, later], 200)).toMatchObject({ mark: later, lit: false })
    expect(at([russia, later], 200, 'IR').mark).toBeNull()
  })
  it('has every printed name once, and none of the guests', () => {
    const marks = crowd(200, 6)
    const all = behind(wide, onAir(wide, marks, T0 + 250_000), marks, T0 + 250_000)
    expect(all).toHaveLength(wide.bands.reduce((n, band) => n + band.stations.length, 0))
    expect(new Set(all.map((b) => `${b.row} ${b.cc}`)).size).toBe(all.length)
  })
})

describe('how it shines', () => {
  it('a blockpage at full, then slowly out', () => {
    expect([burnAt(-1), burnAt(0), burnAt(BURNS - 0.1), burnAt(GOES_OUT)]).toEqual([0, 1, 1, 0])
  })
  it('a suspicion with every beat, brighter the heavier, dying away after the tone', () => {
    expect(flutterAt(1, 3, 0.9, 1)).toBeGreaterThan(flutterAt(1, 3, 0.9, 0))
    expect(flutterAt(1, 3, 0.9, 0)).toBeGreaterThan(0.2)
    expect(flutterAt(1, 3, 0.2, 1)).toBeLessThan(flutterAt(1, 3, 0.9, 1))
    expect(flutterAt(3 + DIES, 3, 1, 1)).toBe(0)
    expect(beatAt(0, 2)).toBe(1)
  })
  it('the eye is open at rest, closes with a heavy suspicion and shuts at a blockpage', () => {
    expect(eyeAt([], T0)).toBe(1)
    expect(eyeAt([markAt(1, { w: 1 })], T0 + 1000)).toBeCloseTo(0.14)
    expect(eyeAt([markAt(1, { w: 0.3 }), markAt(1, { w: 0.9 })], T0 + 1000)).toBeCloseTo(1 - 0.86 * 0.9)
    expect(eyeAt([markAt(1, { w: 1 }), bellAt(1.5)], T0 + 1600)).toBeLessThan(0.1)
    expect(eyeAt([bellAt(1)], T0 + 9000)).toBe(1)
  })
  it('the lit part of the eye begins and ends at its foot, the wider apart the further it is open', () => {
    const foot = (open: number): number => Number(/L([\d.]+),/.exec(eyeShape(100, 100, 30, open))![1]) - 100
    expect(foot(1)).toBeGreaterThan(foot(0.3))
    expect(foot(0.3)).toBeGreaterThan(0)
  })
})

describe('the needle', () => {
  it('goes to whoever has just answered', () => {
    const russia = wide.bands[0]!.stations.find((s) => s.cc === 'RU')!
    expect(aimOf(wide, markAt(1, { cc: 'RU' }))).toBeCloseTo(russia.x + russia.width / 2)
    expect(aimOf(wide, null)).toBeCloseTo(600)
  })
  it('glides there without going past, and is there within a second', () => {
    let was = 0
    for (let t = 0; t < 1; t += 1 / 60) {
      const x = glide(0, 500, t)
      expect(x).toBeGreaterThanOrEqual(was)
      expect(x).toBeLessThan(500)
      was = x
    }
    expect(500 - was).toBeLessThan(1)
  })
})

describe('the line at the head', () => {
  it('fits beside the eye, whoever answers and whatever the outlet is called', () => {
    const kind = 'suspicion · politics, news, rights'
    for (const d of [wide, tall, dialFor(300, 'tall', stations)]) {
      const room = d.eye.x - d.eye.r - d.left
      for (const cc of ['VC', 'CF', 'IR', 'BA', 'ST']) {
        for (const host of ['', 'dw.com', 'a-rather-long-name-of-an-outlet.example.org']) {
          const { name, beside, below } = headline(d, markAt(1, { cc, host }), kind)
          const first = widthOf(name, d.big, DIAL) + (beside ? d.big * 0.45 + widthOf(beside, d.big, DIAL) : 0)
          expect(first).toBeLessThan(room)
          expect(widthOf(below, d.small, DIAL)).toBeLessThan(room)
          expect(dialName(cc).startsWith(name.replace('…', '').trim())).toBe(true)
          if (host) expect(`${beside} ${below}`).toContain(host.slice(0, 6))
        }
      }
    }
  })
})
