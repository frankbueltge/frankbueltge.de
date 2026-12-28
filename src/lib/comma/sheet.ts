// src/lib/comma/sheet.ts — Comma as a score that writes itself: where everything stands on the page (2026-12-28). Pure.
//
// The eight tones have a pitch, so they can be written down. A page is a grand staff, several systems of it; time runs
// along a system and on into the next. A blockpage is a diamond with a stem on its tone's place in the staff; a suspicion
// is a comma there, larger the heavier it weighs, with a line as long as it sounds. What is written stays where it was
// written. When the pen comes to the last system it goes on in the first, and the system ahead of it is always blank, so
// that nobody takes the oldest stretch for the newest. A system begins at a round moment of the broadcast, never at the
// moment somebody came in, so two people who look at the same time see the same page.
//
// A page keeps its proportions, like paper: the page the server draws and the page a script lays out for the window have
// the same shape, and nothing below them jumps.

import { hhmmss } from './clock'
import { LYRIC, TITLE, widthOf } from './lettering'
import type { Format } from './looks'
import { turnAt, type Mark, type Turn } from './mark'

/** The pages: their size in px, their systems, the seconds in a system, and a bar line every so many seconds. The
 *  seconds of a system divide a block of the broadcast, so a block always begins with a system. */
export const PAPER = {
  wide: { width: 1200, height: 960, systems: 6, seconds: 50, bar: 10 },
  tall: { width: 358, height: 600, systems: 5, seconds: 15, bar: 5 },
} as const

/** The pitch each row is written on: the scale step, counted from C0 (seven to an octave), and its sign. The tones are
 *  harmonics of A1 and not the piano's: written is the nearest note, with half a sharp for the eleventh harmonic, which
 *  lies halfway between two of them. */
export const PITCHES: readonly { step: number; sign: '' | 'sharp' | 'half-sharp' }[] = [
  { step: 26, sign: '' }, // A3, the fourth harmonic: politics, news, rights
  { step: 28, sign: 'sharp' }, // C sharp 4, the fifth
  { step: 30, sign: '' }, // E4, the sixth
  { step: 32, sign: '' }, // G4, the seventh
  { step: 34, sign: '' }, // B4, the ninth
  { step: 36, sign: 'half-sharp' }, // D5 and a quarter tone, the eleventh
  { step: 23, sign: '' }, // E3, the third: messengers
  { step: 19, sign: '' }, // A2, the second: ways around a block
]
/** The bass staff begins this many gaps below the top line of the treble staff, and ends BOTTOM gaps below it. */
export const BASS = 9
export const BOTTOM = BASS + 4
const F5 = 38
const A3 = 26
const C4 = 28
/** Where a scale step stands, in gaps between two lines below the top line of the treble staff. */
export const placeOfStep = (step: number): number => (step >= C4 ? (F5 - step) / 2 : BASS + (A3 - step) / 2)
export const placeOf = (row: number): number => placeOfStep((PITCHES[row] ?? PITCHES[0]!).step)
/** A note between the staves needs a short line of its own. */
export const needsLedger = (row: number): boolean => placeOf(row) === 5

export interface Sheet {
  format: Format
  width: number
  height: number
  systems: number
  seconds: number
  bar: number
  /** the space between two lines of a staff */
  gap: number
  /** where the staves begin and end */
  left: number
  right: number
  /** where the first second of a system stands, and how wide a second is */
  first: number
  second: number
  /** the top line of the first system, and the way from one system to the next */
  top: number
  step: number
  /** type sizes: the title, the lines beside it, the names under a system, the times above it */
  title: number
  side: number
  /** the baselines of the title and of the lines beside it; on a phone they stand below it */
  titleY: number
  sideY: number
  lyric: number
  stamp: number
  /** how many lines of names fit under a system without reaching the next one's time */
  lanes: number
}

/** Before the music a system has its clefs, two signs and the held chord: this many gaps. */
const HEAD = 9.6
/** After the last second the staff goes on for a notehead. */
const TAIL = 1.5
/** A name's line below the staff, in type sizes: the first, and from there to the next. */
const FIRST_LANE = 1.18
const NEXT_LANE = 1.05

export function sheetFor(width: number, format: Format): Sheet {
  const paper = PAPER[format]
  const w = Math.max(format === 'wide' ? 480 : 260, Math.round(width))
  const height = Math.round((w * paper.height) / paper.width)
  /** how large this page is against the paper; type shrinks less than the page does */
  const part = w / paper.width
  const type = Math.max(0.72, Math.min(1.25, part))
  const title = Math.round((format === 'wide' ? 40 : 30) * type)
  const side = Math.max(format === 'wide' ? 11.5 : 11, Math.round((format === 'wide' ? 14 : 11) * type * 2) / 2)
  const top = Math.round((format === 'wide' ? 100 : 80) * Math.max(0.7, Math.min(1.25, part)))
  const step = (height - top - 8) / paper.systems
  const gap = Math.min(9, step / 19.8)
  const left = Math.round((format === 'wide' ? 58 : 26) * Math.max(0.6, Math.min(1.2, part)))
  const right = w - Math.round((format === 'wide' ? 30 : 12) * Math.max(0.6, Math.min(1.2, part)))
  const first = left + gap * HEAD
  const lyric = Math.max(10.5, Math.round(gap * 1.75 * 2) / 2)
  const stamp = Math.max(9, Math.round(gap * 1.4 * 2) / 2)
  // below the staff: the names; above the next one: its time
  const room = step - BOTTOM * gap - gap * 0.8 - stamp * 0.8
  const lanes = Math.max(1, 1 + Math.floor((room - lyric * (FIRST_LANE + 0.28)) / (lyric * NEXT_LANE)))
  return {
    format,
    width: w,
    height,
    systems: paper.systems,
    seconds: paper.seconds,
    bar: paper.bar,
    gap,
    left,
    right,
    first,
    second: (right - first - gap * TAIL) / paper.seconds,
    top,
    step,
    title,
    side,
    titleY: top * (format === 'wide' ? 0.55 : 0.44),
    sideY: top * (format === 'wide' ? 0.57 : 0.7),
    lyric,
    stamp,
    lanes,
  }
}

/** The top line of the treble staff in a system of the page. */
export const staffY = (s: Sheet, row: number): number => s.top + row * s.step
/** Where a second of a system stands. */
export const xOf = (s: Sheet, second: number): number => s.first + second * s.second
/** The bar lines of a system, each a little before its second, so that no note stands on one. */
export const bars = (s: Sheet): number[] =>
  Array.from({ length: Math.ceil(s.seconds / s.bar) - 1 }, (_, i) => xOf(s, (i + 1) * s.bar) - s.gap * 1.35)

/** The systems are counted through since the beginning of 1970; each has its row on the page. */
export const systemOf = (s: Sheet, at: number): number => Math.floor(at / (s.seconds * 1000))
export const beginOf = (s: Sheet, system: number): number => system * s.seconds * 1000
export const rowOf = (s: Sheet, system: number): number => ((system % s.systems) + s.systems) % s.systems
/** What stands on the page at a moment: the system being written and the ones before it, all but the blank one. */
export const onPage = (s: Sheet, now: number): number[] => {
  const writing = systemOf(s, now)
  return Array.from({ length: s.systems - 1 }, (_, i) => writing - (s.systems - 2) + i)
}
/** The oldest system fades for this long before it is cleared. */
export const FADE_MS = 1600
export const isLeaving = (s: Sheet, system: number, now: number): boolean =>
  system === systemOf(s, now) - (s.systems - 2) && beginOf(s, systemOf(s, now) + 1) - now <= FADE_MS

export interface Pen {
  row: number
  x: number
  /** from a little above the system to a little below it */
  y0: number
  y1: number
}
export function penAt(s: Sheet, now: number): Pen {
  const system = systemOf(s, now)
  const row = rowOf(s, system)
  const y = staffY(s, row)
  return { row, x: xOf(s, (now - beginOf(s, system)) / 1000), y0: y - s.gap * 1.2, y1: y + s.gap * (BOTTOM + 1.2) }
}

/** A piece of a suspicion's line. It grows with the pen while the tone sounds: `x1` is where it ends now, `full` where it
 *  will end. */
export interface Line {
  row: number
  y: number
  x0: number
  x1: number
  full: number
}

export interface Note {
  mark: Mark
  system: number
  row: number
  x: number
  y: number
  /** half the height of a diamond, the radius of a comma's head */
  r: number
  /** the stem goes up from a low note and down from a high one */
  up: boolean
  /** a suspicion's line, and a second piece of it when the tone runs on into the next system */
  lines: Line[]
}

/** Notes on the same second of the same tone stand side by side, as in any score: this many gaps apart. */
const UNISON = 2.3

/** What is written on the page: every mark that has sounded and stands in a system that is still there. */
export function written(s: Sheet, marks: readonly Mark[], now: number): Note[] {
  const page = onPage(s, now)
  const first = page[0]!
  const last = page.at(-1)!
  const pen = penAt(s, now)
  const line = (row: number, y: number, x0: number, end: number): Line => {
    const full = Math.max(x0, end)
    return { row, y, x0, x1: row === pen.row ? Math.max(x0, Math.min(full, pen.x)) : full, full }
  }
  const here = marks.filter((m) => m.at <= now && systemOf(s, m.at) >= first && systemOf(s, m.at) <= last)
  const unison = (m: Mark): string => `${m.g} ${m.at}`
  const sizes = new Map<string, number>()
  for (const m of here) sizes.set(unison(m), (sizes.get(unison(m)) ?? 0) + 1)
  const placed = new Map<string, number>()
  return here.map((mark) => {
    const system = systemOf(s, mark.at)
    const second = (mark.at - beginOf(s, system)) / 1000
    const nth = placed.get(unison(mark)) ?? 0
    placed.set(unison(mark), nth + 1)
    const row = rowOf(s, system)
    const place = placeOf(mark.g)
    const bell = mark.kind === 'bell'
    const r = bell ? s.gap * 0.98 : s.gap * (0.34 + 0.42 * mark.w)
    // several at the end of a system would run off the page: they begin further left
    const begins = Math.min(xOf(s, second), s.right - s.gap - (sizes.get(unison(mark))! - 1) * UNISON * s.gap)
    const x = begins + nth * UNISON * s.gap
    const y = staffY(s, row) + place * s.gap
    const lines: Line[] = []
    if (!bell) {
      const end = second + mark.seconds
      lines.push(line(row, y, x + r * 1.7, xOf(s, Math.min(end, s.seconds))))
      if (end > s.seconds && system + 1 <= last) {
        const next = rowOf(s, system + 1)
        lines.push(line(next, staffY(s, next) + place * s.gap, s.first - s.gap * 0.6, xOf(s, end - s.seconds)))
      }
    }
    return { mark, system, row, x, y, r, up: place > 2, lines }
  })
}

/** In which order the notes are drawn, as places in `notes`: as they sounded, but a blockpage after the suspicions that
 *  stand close enough behind it to touch it, so that no comma covers a diamond. The keyboard goes the same way. */
export function drawingOrder(s: Sheet, notes: readonly Note[]): number[] {
  const place = (n: Note): number => n.x + (n.mark.kind === 'bell' ? UNISON * s.gap : 0)
  return notes.map((_, i) => i).sort((a, b) => notes[a]!.system - notes[b]!.system || place(notes[a]!) - place(notes[b]!) || a - b)
}

export interface Lyric {
  key: string
  row: number
  x: number
  y: number
  text: string
}

/** The baseline of a line of names under a system. */
export const laneY = (s: Sheet, row: number, lane: number): number => staffY(s, row) + BOTTOM * s.gap + s.lyric * (FIRST_LANE + lane * NEXT_LANE)

/** Who was blocked, where: the outlet's name under its note, like the word under a sung one. In the order they sounded
 *  each takes the first line with room; a name that finds none is left to the list beside the picture. Since a later
 *  name never takes an earlier one's place, what stands there stays there. */
export function lyrics(s: Sheet, notes: readonly Note[]): Lyric[] {
  const ends = new Map<number, number[]>()
  const out: Lyric[] = []
  for (const note of notes) {
    if (note.mark.kind !== 'bell' || !note.mark.host) continue
    const width = widthOf(note.mark.host, s.lyric, LYRIC)
    if (width > s.right - s.first) continue
    const x = Math.min(note.x - note.r, s.right - width)
    const taken = ends.get(note.system) ?? Array.from({ length: s.lanes }, () => -Infinity)
    ends.set(note.system, taken)
    const lane = taken.findIndex((end) => x > end + s.lyric * 0.7)
    if (lane < 0) continue
    taken[lane] = x + width
    out.push({ key: note.mark.key, row: note.row, x, y: laneY(s, note.row, lane), text: note.mark.host })
  }
  return out
}

export interface Stamp {
  key: string
  system: number
  x: number
  y: number
  /** hours, minutes and seconds, UTC, at which the tests of this stretch were run; with a word if they are recorded */
  text: string
  /** a stretch from the house's recording: a dashed line above the staff, from here to there */
  taped: { x0: number; x1: number } | null
}

/** The times above the systems, one at the beginning of each and one wherever the source changes within it; a stretch
 *  that plays from the recording carries the time it was recorded, and `word`. Nothing stands above a stretch the page
 *  knows nothing of, because this listener was not there yet or the computer slept. */
export function stamps(s: Sheet, turns: readonly Turn[], now: number, word: string): Stamp[] {
  const since = turns[0]?.at ?? Infinity
  const out: Stamp[] = []
  for (const system of onPage(s, now)) {
    const begins = beginOf(s, system)
    const ends = beginOf(s, system + 1)
    const from = Math.max(begins, since)
    const to = Math.min(ends, now)
    if (from > to) continue
    const y = staffY(s, rowOf(s, system)) - s.gap * 0.8
    const stretches = [from, ...turns.map((t) => t.at).filter((at) => at > from && at < to)]
    let free = s.left + s.gap * 3.7
    stretches.forEach((start, i) => {
      const turn = turnAt(turns, start)
      if (!turn || turn.source === 'none') return
      const end = stretches[i + 1] ?? to
      const tape = turn.source === 'tape'
      const text = `${hhmmss(start + turn.shift)}${tape ? ` ${word}` : ''}`
      const x = start === begins ? free : Math.max(free, xOf(s, (start - begins) / 1000))
      const x0 = x + widthOf(text, s.stamp, TITLE) + s.stamp * 0.6
      // too late in the system for a time of its own: the next one begins with it
      if (x0 > s.right) return
      free = x0
      const x1 = end >= ends ? s.right : xOf(s, (end - begins) / 1000)
      out.push({ key: `${start}`, system, x, y, text, taped: tape && x1 > x0 ? { x0, x1 } : null })
    })
  }
  return out
}

/** The held chord at the head of a system: the organ's eight tones, each on its place. */
export interface Held {
  row: number
  x: number
  y: number
  sign: '' | 'sharp' | 'half-sharp'
}
export const chord = (s: Sheet, systemRow: number): Held[] =>
  PITCHES.map(({ sign }, row) => ({ row, x: s.left + s.gap * 6.3, y: staffY(s, systemRow) + placeOf(row) * s.gap, sign }))

/** The brace to the left of a system. */
export function brace(s: Sheet, row: number): string {
  const y = staffY(s, row)
  const g = s.gap
  const x = s.left - g * 0.7
  const middle = y + (BOTTOM / 2) * g
  const n = (v: number): number => Math.round(v * 100) / 100
  return (
    `M${n(x)},${n(y)}C${n(x - g * 1.7)},${n(y + g * 2.6)} ${n(x + g * 0.7)},${n(middle - g * 2)} ${n(x - g * 1.1)},${n(middle)}` +
    `C${n(x + g * 0.7)},${n(middle + g * 2)} ${n(x - g * 1.7)},${n(y + (BOTTOM - 2.6) * g)} ${n(x)},${n(y + BOTTOM * g)}`
  )
}

/** Whether the long line fits to the right of the title; otherwise the short one stands there. */
export const fitsBeside = (s: Sheet, titleText: string, text: string): boolean =>
  s.width / 2 + widthOf(titleText, s.title, LYRIC) * 0.58 + s.side * 1.5 + widthOf(text, s.side, TITLE) < s.right
