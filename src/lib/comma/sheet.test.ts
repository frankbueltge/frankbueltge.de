import { describe, expect, it } from 'vitest'

import { BLOCK_MS } from './clock'
import { bellAt, crowd, markAt, T0 } from './fixture'
import { LYRIC, TITLE, widthOf } from './lettering'
import { turnAt, type Turn } from './mark'
import {
  bars,
  beginOf,
  BOTTOM,
  drawingOrder,
  FADE_MS,
  isLeaving,
  lyrics,
  needsLedger,
  onPage,
  PAPER,
  penAt,
  PITCHES,
  placeOf,
  rowOf,
  sheetFor,
  staffY,
  stamps,
  systemOf,
  written,
  xOf,
  type Sheet,
} from './sheet'
import { F0 } from './groups'
import { ROWS, rowHarmonic } from './voices'

const wide = sheetFor(1200, 'wide')
const tall = sheetFor(358, 'tall')
const every: [string, Sheet][] = [
  ['wide', wide],
  ['narrow and wide', sheetFor(700, 'wide')],
  ['tall', tall],
  ['small and tall', sheetFor(300, 'tall')],
]
const live: Turn[] = [{ at: T0, source: 'live', shift: 0 }]

describe('the pitches', () => {
  /** C0 to B0 in semitones above C0, for the scale steps */
  const WHITE = [0, 2, 4, 5, 7, 9, 11]
  const hz = (step: number, sign: string): number => {
    const semitone = Math.floor(step / 7) * 12 + WHITE[step % 7]! + (sign === 'sharp' ? 1 : sign === 'half-sharp' ? 0.5 : 0)
    return 440 * 2 ** ((semitone - 57) / 12)
  }
  it('are written where they sound: each within a third of a semitone of its organ tone', () => {
    expect(PITCHES).toHaveLength(ROWS)
    PITCHES.forEach(({ step, sign }, row) => {
      const cents = 1200 * Math.log2((F0 * rowHarmonic(row)) / hz(step, sign))
      expect(Math.abs(cents), `row ${row}`).toBeLessThan(35)
    })
  })
  it('stand on the right line or space: A3 on the top line of the bass staff, C sharp below the treble staff', () => {
    expect(PITCHES.map((_, row) => placeOf(row))).toEqual([9, 5, 4, 3, 2, 1, 10.5, 12.5])
    expect(PITCHES.map((_, row) => needsLedger(row))).toEqual([false, true, false, false, false, false, false, false])
  })
})

describe('the page', () => {
  it.each(every)('%s: keeps the proportions of its paper, and everything inside it', (_, s) => {
    const paper = PAPER[s.format]
    expect(s.height / s.width).toBeCloseTo(paper.height / paper.width, 2)
    expect(staffY(s, s.systems - 1) + BOTTOM * s.gap + s.lyric * 1.5).toBeLessThan(s.height)
    expect(xOf(s, s.seconds) + s.gap).toBeLessThanOrEqual(s.right)
    expect(s.right).toBeLessThan(s.width)
    expect(s.gap).toBeGreaterThan(2.5)
  })
  it('begins a system at a round moment, and a block of the broadcast with a system', () => {
    for (const s of [wide, tall]) {
      expect(BLOCK_MS % (s.seconds * 1000)).toBe(0)
      expect(beginOf(s, systemOf(s, T0))).toBe(T0)
      expect(s.seconds % s.bar).toBe(0)
      expect(bars(s)).toHaveLength(s.seconds / s.bar - 1)
    }
  })
  it('goes on in the first row after the last, and always leaves the next one blank', () => {
    for (const s of [wide, tall]) {
      for (let i = 0; i < 3 * s.systems; i++) {
        const now = T0 + i * s.seconds * 1000 + 700
        const rows = onPage(s, now).map((system) => rowOf(s, system))
        expect(new Set(rows).size).toBe(s.systems - 1)
        expect(rows.at(-1)).toBe(penAt(s, now).row)
        expect(rows).not.toContain((penAt(s, now).row + 1) % s.systems)
      }
    }
  })
  it('lets the oldest system fade just before it is cleared, and no other', () => {
    const end = T0 + wide.seconds * 1000
    const oldest = systemOf(wide, T0) - (wide.systems - 2)
    expect(isLeaving(wide, oldest, end - FADE_MS - 1)).toBe(false)
    expect(isLeaving(wide, oldest, end - FADE_MS)).toBe(true)
    expect(isLeaving(wide, oldest + 1, end - 1)).toBe(false)
  })
  it('moves the pen evenly along the system', () => {
    const a = penAt(wide, T0)
    const b = penAt(wide, T0 + 25_000)
    const c = penAt(wide, T0 + 49_999)
    expect(a.x).toBe(wide.first)
    expect(b.x - a.x).toBeCloseTo(c.x - b.x, 1)
    expect(c.x).toBeLessThan(wide.right)
  })
})

describe('what is written', () => {
  const marks = crowd(260, 3)
  it('stays where it was written until its system is cleared', () => {
    for (const s of [wide, tall]) {
      const seen = new Map<string, string>()
      for (let t = 5; t < 300; t += 7) {
        const now = T0 + t * 1000
        const notes = written(s, marks, now)
        for (const note of notes) {
          const place = `${note.x} ${note.y} ${note.r}`
          expect(seen.get(note.mark.key) ?? place).toBe(place)
          seen.set(note.mark.key, place)
        }
      }
      expect(seen.size).toBe(marks.length)
    }
  })
  it('stands on its tone and at its second, never before it sounds', () => {
    const [note] = written(wide, [markAt(12, { g: 3 })], T0 + 13_000)
    expect(note).toMatchObject({ x: xOf(wide, 12), y: staffY(wide, rowOf(wide, systemOf(wide, T0))) + 3 * wide.gap })
    expect(written(wide, [markAt(12)], T0 + 11_900)).toHaveLength(0)
  })
  it('is all on the page, also many at once at the very end of a system', () => {
    for (const s of [wide, tall]) {
      const last = s.seconds - 1
      const notes = written(s, [...marks, ...Array.from({ length: 5 }, () => bellAt(last, { g: 2 }))], T0 + 299_000)
      for (const n of notes) {
        expect(n.x - n.r).toBeGreaterThan(s.left)
        expect(n.x + n.r).toBeLessThan(s.width)
      }
    }
  })
  it('puts notes of one second and one tone side by side', () => {
    const together = written(wide, [bellAt(5), bellAt(5), bellAt(5)], T0 + 6000)
    expect(together.map((n) => n.y)).toEqual([together[0]!.y, together[0]!.y, together[0]!.y])
    expect(together[1]!.x - together[0]!.x).toBeGreaterThan(2 * together[0]!.r)
    expect(together[2]!.x - together[1]!.x).toBeGreaterThan(2 * together[0]!.r)
  })
  it('draws a suspicion larger the heavier it weighs, with a line as long as its tone', () => {
    const [light, heavy] = written(wide, [markAt(5, { w: 0.2, g: 2 }), markAt(5, { w: 0.9, g: 4 })], T0 + 40_000)
    expect(heavy!.r).toBeGreaterThan(light!.r)
    expect(heavy!.lines).toHaveLength(1)
    expect(heavy!.lines[0]!.x1).toBeCloseTo(xOf(wide, 5 + 3.2))
  })
  it('lets the line grow with the pen while the tone sounds', () => {
    const now = T0 + 7000
    const [note] = written(wide, [markAt(5, { seconds: 9 })], now)
    expect(note!.lines[0]!.x1).toBeCloseTo(penAt(wide, now).x)
    expect(note!.lines[0]!.full).toBeCloseTo(xOf(wide, 14))
  })
  it('carries a long tone over into the next system', () => {
    const mark = markAt(48, { g: 7, seconds: 9 })
    const before = written(wide, [mark], T0 + 49_500)[0]!
    expect(before.lines).toHaveLength(1)
    const after = written(wide, [mark], T0 + 60_000)[0]!
    expect(after.lines).toHaveLength(2)
    expect(after.lines[1]!.row).not.toBe(after.row)
    expect(after.lines[1]!.x1).toBeCloseTo(xOf(wide, 7))
  })
  it('draws no comma over a diamond, and otherwise in the order they sounded', () => {
    let met = 0
    for (const s of [wide, tall]) {
      const notes = written(s, crowd(260, 5), T0 + 249_000)
      const order = drawingOrder(s, notes)
      expect([...order].sort((a, b) => a - b)).toEqual(notes.map((_, i) => i))
      const drawn = order.map((i) => notes[i]!)
      drawn.forEach((bell, i) => {
        if (bell.mark.kind !== 'bell') return
        for (const later of drawn.slice(i + 1)) {
          if (later.system !== bell.system || later.mark.kind === 'bell') continue
          expect(later.x - bell.x).toBeGreaterThanOrEqual(2 * s.gap)
        }
        // suspicions that sounded after it, often in the same second one line further, and are drawn before it
        met += drawn.slice(0, i).filter((n) => n.system === bell.system && notes.indexOf(n) > notes.indexOf(bell)).length
      })
      const commas = drawn.filter((n) => n.mark.kind === 'comma')
      commas.forEach((n, i) => i && expect(n.system > commas[i - 1]!.system || n.x >= commas[i - 1]!.x).toBe(true))
    }
    // the crowd does hold such pairs, or this would show nothing
    expect(met).toBeGreaterThan(0)
  })
  it('turns the stems of high notes down, so that they stay in the staff', () => {
    const notes = written(wide, Array.from({ length: 6 }, (_, g) => bellAt(3 + g * 3, { g })), T0 + 30_000)
    expect(notes.map((n) => n.up)).toEqual([true, true, true, true, false, false])
  })
})

describe('the names below the staff', () => {
  it.each(every)('%s: never touch each other, the page’s edge or the next system’s time, and stay where they are', (_, s) => {
    const seen = new Map<string, string>()
    for (const seed of [1, 2, 3]) {
      const marks = crowd(300, seed)
      for (let t = 20; t < 300; t += 40) {
        const names = lyrics(s, written(s, marks, T0 + t * 1000))
        for (const a of names) {
          const place = `${a.x} ${a.y}`
          expect(seen.get(a.key) ?? place).toBe(place)
          seen.set(a.key, place)
          expect(a.x).toBeGreaterThan(s.left)
          expect(a.x + widthOf(a.text, s.lyric, LYRIC)).toBeLessThanOrEqual(s.right + 0.01)
          expect(a.y).toBeGreaterThan(staffY(s, a.row) + BOTTOM * s.gap)
          expect(a.y + s.lyric * 0.28).toBeLessThan(staffY(s, a.row) + s.step - s.gap * 0.8 - s.stamp * 0.7)
          for (const b of names) {
            if (a === b || a.y !== b.y) continue
            expect(a.x + widthOf(a.text, s.lyric, LYRIC) < b.x || b.x + widthOf(b.text, s.lyric, LYRIC) < a.x).toBe(true)
          }
        }
      }
    }
    expect(seen.size).toBeGreaterThan(5)
  })
  it('name a blocked outlet only: no suspicion, and nothing where no outlet is known', () => {
    const notes = written(wide, [markAt(3, { host: 'dw.com' }), bellAt(9), bellAt(20, { host: 'bbc.com' })], T0 + 30_000)
    expect(lyrics(wide, notes).map((l) => l.text)).toEqual(['bbc.com'])
  })
})

describe('the times above the systems', () => {
  const end = (s: Sheet, text: string, x: number): number => x + widthOf(text, s.stamp, TITLE)
  it('one at the head of every system, the time its tests were run', () => {
    const now = T0 + 130_000
    expect(stamps(wide, live, now, 'recording').map((x) => x.text)).toEqual(['12:10:00', '12:10:50', '12:11:40'])
  })
  it('none above what was over before this listener’s block, and none above a stretch the page missed', () => {
    expect(stamps(wide, [], T0 + 5000, 'recording')).toEqual([])
    const turns: Turn[] = [...live, { at: T0 + 50_000, source: 'none', shift: 0 }, { at: T0 + 150_000, source: 'live', shift: 0 }]
    expect(stamps(wide, turns, T0 + 160_000, 'recording').map((x) => x.text)).toEqual(['12:10:00', '12:12:30'])
  })
  it('a recorded stretch carries the time and the word of the recording, and a line as far as it has played', () => {
    const shift = Date.UTC(2026, 11, 13, 4, 10) - T0
    const [first] = stamps(wide, [{ at: T0, source: 'tape', shift }], T0 + 30_000, 'recording')
    expect(first!.text).toBe('04:10:00 recording')
    expect(first!.taped!.x1).toBeCloseTo(xOf(wide, 30))
  })
  it.each(every)('%s: a change of source gets its own time, and no two times touch', (_, s) => {
    for (let second = 0; second < s.seconds; second += 1) {
      const turns: Turn[] = [
        { at: T0, source: 'tape', shift: -7 * 86_400_000 },
        { at: T0 + second * 1000 + 300, source: 'live', shift: 0 },
      ]
      const now = T0 + s.seconds * 1000 - 1
      const row = stamps(s, turns, now, 'recording').filter((x) => x.system === systemOf(s, T0))
      row.forEach((stamp, i) => {
        expect(end(s, stamp.text, stamp.x)).toBeLessThanOrEqual(s.right)
        if (i) expect(stamp.x).toBeGreaterThan(end(s, row[i - 1]!.text, row[i - 1]!.x))
      })
      if (row.length > 1) expect(turnAt(turns, now)!.source).toBe('live')
    }
  })
})
