import { describe, expect, it } from 'vitest'

import tiles from '@/data/comma/tiles.json'

import { COUNTRY } from './countries'
import { bellAt, markAt, T0 } from './fixture'
import { SIGN, widthOf } from './lettering'
import { LONGITUDE } from './places'
import {
  blind,
  cellsOf,
  codeSizes,
  colourAt,
  cornerOf,
  flagFor,
  heaviness,
  lately,
  LINGERS,
  OPENS,
  overlay,
  SHUTS,
  shutAt,
  slipAt,
  STAYS,
  stirAt,
  worldFor,
} from './tiles'
import { beatOf, ROWS } from './voices'

const wide = worldFor(1200, 'wide')
const tall = worldFor(358, 'tall')

describe('a country’s code on its blind', () => {
  it('can be read on every map and stays inside its cell', () => {
    for (const w of [wide, tall, worldFor(300, 'tall'), worldFor(328, 'tall'), worldFor(648, 'wide')]) {
      const { shut, corner } = codeSizes(w)
      expect(corner).toBeGreaterThanOrEqual(9.5)
      expect(shut).toBeGreaterThanOrEqual(corner)
      for (const cc of ['MM', 'GW', 'RU']) {
        expect(widthOf(cc, shut, SIGN)).toBeLessThan(w.inner)
        expect(widthOf(cc, corner, SIGN) + corner * 0.5).toBeLessThan(w.size)
      }
      // the lines that slip are still to be seen above it
      expect(corner * 1.25).toBeLessThan(w.inner * 0.65)
    }
  })
})

describe('the map', () => {
  it('gives every country one cell of its own, inside the grid, in both layouts', () => {
    for (const map of [tiles.wide, tiles.tall]) {
      const cells = Object.values(map.cells)
      expect(new Set(cells.map(String)).size).toBe(cells.length)
      for (const [c, r] of cells) {
        expect(c! >= 0 && c! < map.cols && r! >= 0 && r! < map.rows).toBe(true)
      }
    }
    expect(Object.keys(tiles.wide.cells).sort()).toEqual(Object.keys(tiles.tall.cells).sort())
  })
  it('knows a name and a longitude for every tile', () => {
    for (const cc of Object.keys(tiles.wide.cells)) {
      expect(COUNTRY[cc], cc).toBeTruthy()
      expect(LONGITUDE[cc], cc).toBeTypeOf('number')
    }
  })
  it('keeps west left of east and north above south', () => {
    const { cells } = tiles.wide
    expect(cells.US[0]!).toBeLessThan(cells.DE[0]!)
    expect(cells.DE[0]!).toBeLessThan(cells.CN[0]!)
    expect(cells.FI[1]!).toBeLessThan(cells.EG[1]!)
    expect(cells.EG[1]!).toBeLessThan(cells.ZA[1]!)
  })
  it('finds a free cell for a code it does not know, the same one every time', () => {
    const usual = cellsOf('wide', [])
    const more = cellsOf('wide', ['ZZ', 'GU', 'DE'])
    expect(more.size).toBe(usual.size + 2)
    expect(new Set([...more.values()].map(String)).size).toBe(more.size)
    expect(cellsOf('wide', ['GU', 'ZZ'])).toEqual(cellsOf('wide', ['ZZ', 'GU', 'GU']))
    for (const [cc, cell] of usual) expect(more.get(cc)).toEqual(cell)
  })
  it.each([320, 358, 639, 640, 900, 1200, 1248])('fits a box %i px wide, tiles and foot line', (width) => {
    const w = worldFor(width, width < 640 ? 'tall' : 'wide')
    const corner = cornerOf(w, [w.cols - 1, w.rows - 1])
    expect(corner.x + w.inner).toBeLessThan(w.width)
    expect(corner.y + w.inner).toBeLessThan(w.footY - 8)
    expect(w.footY).toBeLessThan(w.height)
  })
})

/** The widths of the lines in a path made of upright rectangles. */
const widths = (d: string): number[] => [...d.matchAll(/h([\d.]+)v/g)].map((m) => Number(m[1]))

describe('a blind', () => {
  it('is heavier the more a country was tested, and never closes by being tested', () => {
    const most = 210_000
    const steps = [0, 3, 50, 500, 5000, 50_000, most].map((n) => heaviness(n, most))
    steps.forEach((v, i) => i && expect(v).toBeGreaterThanOrEqual(steps[i - 1]!))
    expect(steps[0]).toBeGreaterThan(0.05)
    expect(steps.at(-1)).toBeLessThan(0.5)
    expect(heaviness(20, 20)).toBeLessThan(0.5)
  })
  it('has lines of one width, none thinner than a dot of the screen', () => {
    for (const dots of [1, 2, 3]) {
      for (const share of [0.01, 0.1, 0.3, 0.46]) {
        const lines = widths(blind(wide, { x: 10.3, y: 7.7 }, wide.pitch * share, dots))
        expect(lines).toHaveLength(wide.lines)
        expect(new Set(lines).size).toBe(1)
        expect(lines[0]).toBeGreaterThanOrEqual(1 / dots - 0.001)
      }
    }
  })
  it('is one surface when it is shut', () => {
    expect(widths(blind(wide, { x: 0, y: 0 }, wide.pitch))).toHaveLength(1)
    expect(widths(blind(tall, { x: 0, y: 0 }, tall.pitch))[0]).toBeCloseTo(tall.inner, 0)
  })
})

describe('a blockpage shuts the blind', () => {
  it('at once, for a while, and slowly opens again', () => {
    expect(shutAt(-0.1)).toBe(0)
    expect(shutAt(SHUTS)).toBe(1)
    expect(shutAt(STAYS - 0.1)).toBe(1)
    expect(shutAt(25)).toBeGreaterThan(0.2)
    expect(shutAt(25)).toBeLessThan(0.8)
    expect(shutAt(OPENS)).toBe(0)
    for (let age = STAYS; age < OPENS; age += 0.5) expect(shutAt(age + 0.5)).toBeLessThanOrEqual(shutAt(age))
  })
  it('and its colour is gone when it is open', () => {
    expect(colourAt(1)).toBe(1)
    expect(colourAt(OPENS)).toBe(0)
  })
})

describe('a suspicion lets a second set of lines slip', () => {
  it('as fast as its two tones beat, whatever the row', () => {
    for (let row = 0; row < ROWS; row++) {
      const once = 1 / beatOf(row)
      expect(slipAt(once / 4, 10, row)).toBeCloseTo(0.25)
      expect(slipAt(once * 1.5, 10, row)).toBeCloseTo(0.5)
    }
  })
  it('one line fewer over the same width, and closing up at the sides when it slips', () => {
    const { d, step } = overlay(wide, wide.pitch * 0.2)
    expect(step * (wide.lines - 1)).toBeCloseTo(wide.inner)
    expect(widths(d)).toHaveLength(wide.lines + 1)
  })
  it('stronger the heavier it weighs, faint once the tone is over, gone after that', () => {
    expect(stirAt(1, 3, 0.9)).toBeGreaterThan(stirAt(1, 3, 0.2))
    expect(stirAt(4, 3, 0.9)).toBeLessThan(stirAt(1, 3, 0.9))
    expect(stirAt(3 + LINGERS, 3, 1)).toBe(0)
    expect(slipAt(9, 3, 0)).toBe(0.5)
  })
})

describe('what a tile leads to', () => {
  const bell = bellAt(10, { cc: 'RU' })
  const later = markAt(20, { cc: 'RU' })
  it('is the blockpage while its blind is not open again, then what came last', () => {
    expect(lately([bell, later], T0 + 5000).size).toBe(0)
    expect(lately([bell, later], T0 + 30_000).get('RU')).toMatchObject({ bell, comma: later, last: bell })
    expect(lately([bell, later], T0 + (10 + OPENS) * 1000).get('RU')!.last).toBe(later)
  })
})

describe('the flag with an outlet’s name', () => {
  it('is always inside the box, beside its tile or right above it', () => {
    const names = ['dw.com', 'halkinsesitv1.org', 'a-rather-long-name-of-an-outlet.example.org']
    for (const w of [wide, tall, worldFor(300, 'tall')]) {
      for (const cell of cellsOf(w.format, []).values()) {
        const corner = cornerOf(w, cell)
        for (const name of names) {
          const flag = flagFor(w, corner, 'k', name)
          expect(flag.x).toBeGreaterThanOrEqual(2.5)
          expect(flag.x + flag.width).toBeLessThanOrEqual(w.width - 2.5)
          expect(flag.y).toBeGreaterThanOrEqual(0)
          expect(flag.y + flag.height).toBeLessThan(w.footY)
          expect(widthOf(name, flag.px, SIGN)).toBeLessThan(flag.width)
          const beside = flag.y === corner.y
          if (beside) expect(flag.x >= corner.x + w.inner - 1 || flag.x + flag.width <= corner.x + 1).toBe(true)
        }
      }
    }
  })
})
