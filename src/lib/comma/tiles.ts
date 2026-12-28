// src/lib/comma/tiles.ts — Comma as a world of blinds: a tile for each country, and what its lines do (2026-12-28). Pure.
//
// A tile is a blind of upright lines, as heavy as the country was tested on the counted day; a country nobody measured
// is a dot. Two regular patterns that lie a little apart make a slow third one, as two tones that lie a little apart
// beat. So a suspicion lays a second set of lines over the first, with one line fewer, and lets it slip as fast as the
// two tones beat. A blockpage shuts the blind, in the colour of the kind of page; it stays shut for a moment and opens
// again over three quarters of a minute. A news outlet that is blocked is named on a flag beside its tile.
//
// Which tile stands where is data (src/data/comma/tiles.json, made by scripts/comma/tiles.mjs).

import tiles from '@/data/comma/tiles.json'

import { SIGN, widthOf } from './lettering'
import type { Format } from './looks'
import type { Mark } from './mark'
import { beatOf } from './voices'

type Cell = readonly [number, number]
interface Map2 {
  cols: number
  rows: number
  cells: Readonly<Record<string, readonly number[]>>
}
const MAPS: Readonly<Record<Format, Map2>> = { wide: tiles.wide, tall: tiles.tall }

/** Room around the tiles and, below them, for the line that says what plays: in px on a box of the usual width. */
const FRAME = {
  wide: { width: 1200, edge: 22, foot: 34 },
  tall: { width: 358, edge: 9, foot: 30 },
} as const

export interface World {
  format: Format
  width: number
  height: number
  cols: number
  rows: number
  /** the side of a cell, and of the blind in it */
  size: number
  inner: number
  /** the corner of the first cell */
  x0: number
  y0: number
  /** the lines of a blind, and the way from one to the next */
  lines: number
  pitch: number
  /** where the line at the foot stands */
  footY: number
}

export function worldFor(width: number, format: Format): World {
  const { cols, rows } = MAPS[format]
  const frame = FRAME[format]
  const w = Math.max(260, Math.round(width))
  const part = w / frame.width
  const edge = Math.max(8, frame.edge * part)
  const foot = frame.foot * Math.max(0.85, part)
  const size = (w - 2 * edge) / cols
  const inner = size * 0.89
  const lines = size > 30 ? 9 : 7
  // the height follows from the width alone, so the box is as high before a script has run as after
  const height = Math.round(size * rows + edge + foot)
  return { format, width: w, height, cols, rows, size, inner, x0: edge, y0: edge, lines, pitch: inner / lines, footY: height - foot * 0.36 }
}

/** The cells of a map, and one for every other code in `codes`: the free cells nearest to the lower left corner, which is
 *  ocean, in the order of the alphabet, so the same codes always find the same cells. */
export function cellsOf(format: Format, codes: Iterable<string>): Map<string, Cell> {
  const { cols, rows, cells } = MAPS[format]
  const out = new Map<string, Cell>(Object.entries(cells).map(([cc, at]) => [cc, [at[0]!, at[1]!] as const]))
  const others = [...new Set(codes)].filter((cc) => !out.has(cc)).sort()
  if (others.length === 0) return out
  const taken = new Set([...out.values()].map(([c, r]) => `${c},${r}`))
  const free: Cell[] = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!taken.has(`${c},${r}`)) free.push([c, r])
  free.sort((a, b) => a[0] + (rows - 1 - a[1]) - (b[0] + (rows - 1 - b[1])) || a[0] - b[0])
  others.forEach((cc, i) => {
    if (free[i]) out.set(cc, free[i])
  })
  return out
}

/** The corner of the blind in a cell. */
export const cornerOf = (w: World, [c, r]: Cell): { x: number; y: number } => ({
  x: w.x0 + c * w.size + (w.size - w.inner) / 2,
  y: w.y0 + r * w.size + (w.size - w.inner) / 2,
})

/** The size of a country's code on a blind that is shut, and of the smaller one in the corner while a suspicion sounds:
 *  they shrink with the tiles, but not below what can be read. */
export const codeSizes = (w: World): { shut: number; corner: number } => ({ shut: Math.max(10, w.size * 0.4), corner: Math.max(9.5, w.size * 0.3) })

/** How heavy a blind's lines are, as a share of the way from one line to the next: from a hairline at some fifty tests
 *  a day to nearly half for the country tested most, on a logarithmic scale. */
export function heaviness(tests: number, most: number): number {
  const floor = 4
  const top = Math.log(Math.max(most, Math.exp(floor + 1)))
  return 0.1 + 0.36 * Math.min(1, Math.max(0, (Math.log(Math.max(tests, 1)) - floor) / (top - floor)))
}

const rounded = (v: number, dots: number): number => Math.round(v * dots) / dots
const n = (v: number): string => String(Math.round(v * 1000) / 1000)

/** The lines of a blind as one outline, `wide` each, on whole dots of the screen (`dots` to a px), so that all of them
 *  are equally black. */
export function blind(w: World, corner: { x: number; y: number }, wide: number, dots = 2): string {
  const y = rounded(corner.y, dots)
  const high = rounded(w.inner, dots)
  if (wide >= w.pitch * 0.999) return `M${n(rounded(corner.x, dots))},${n(y)}h${n(high)}v${n(high)}h${n(-high)}Z`
  const own = Math.max(1 / dots, rounded(wide, dots))
  let d = ''
  for (let i = 0; i < w.lines; i++) d += `M${n(rounded(corner.x + w.pitch * (i + 0.5) - own / 2, dots))},${n(y)}h${n(own)}v${n(high)}h${n(-own)}Z`
  return d
}

/** The second set of lines, around the blind's own corner: one line fewer over the same width, and one more at the side,
 *  so that it can slip by the way from one line to the next and close up again. */
export function overlay(w: World, wide: number): { d: string; step: number } {
  const step = w.inner / (w.lines - 1)
  const own = Math.max(wide, w.pitch * 0.3) * 1.2
  let d = ''
  for (let i = -1; i < w.lines; i++) d += `M${n(step * (i + 0.5) - own / 2)},0h${n(own)}v${n(w.inner)}h${n(-own)}Z`
  return { d, step }
}

/** Seconds: how fast a blind shuts, how long it stays shut, when it is open again. */
export const SHUTS = 0.18
export const STAYS = 6
export const OPENS = 45
const smooth = (t: number): number => t * t * (3 - 2 * t)
/** How far a blind is shut `age` seconds after its bell: 1 is shut, 0 is open. */
export function shutAt(age: number): number {
  if (age < 0 || age >= OPENS) return 0
  if (age < SHUTS) return age / SHUTS
  if (age < STAYS) return 1
  return 1 - smooth((age - STAYS) / (OPENS - STAYS))
}
/** In its last seconds the colour goes too, so that nothing snaps back. */
export const colourAt = (age: number): number => Math.max(0, Math.min(1, (OPENS - age) / 8))

/** Seconds a suspicion is still seen after its tone has ended. */
export const LINGERS = 22
/** How strongly the second set of lines stands there, `age` seconds after the tone began: strong while it sounds, the
 *  stronger the heavier it weighs; then faint, and fading. */
export function stirAt(age: number, seconds: number, weight: number): number {
  if (age < 0) return 0
  if (age < seconds) return Math.min(1, age / 0.15) * (0.55 + 0.45 * weight)
  return Math.max(0, 1 - (age - seconds) / LINGERS) * (0.16 + 0.4 * weight)
}
/** How far the second set of lines has slipped, 0 to 1 of the way from one line to the next: once around with every
 *  beat of the two tones. When the tone is over it rests halfway. */
export const slipAt = (age: number, seconds: number, row: number): number => (age >= 0 && age < seconds ? (age * beatOf(row)) % 1 : 0.5)

export interface Lately {
  bell: Mark | null
  comma: Mark | null
  /** the one a click leads to: the last blockpage while its blind is not open again, otherwise whatever came last */
  last: Mark
}
/** What each country did last, up to a moment. */
export function lately(marks: readonly Mark[], now: number): Map<string, Lately> {
  const out = new Map<string, Lately>()
  for (const m of marks) {
    if (m.at > now) continue
    const was = out.get(m.cc)
    const bell = m.kind === 'bell' ? m : (was?.bell ?? null)
    const comma = m.kind === 'comma' ? m : (was?.comma ?? null)
    out.set(m.cc, { bell, comma, last: bell && now - bell.at < OPENS * 1000 ? bell : m })
  }
  return out
}

/** Seconds an outlet's name stands beside its tile. */
export const FLAG = 7

export interface Flag {
  key: string
  x: number
  y: number
  width: number
  height: number
  px: number
  text: string
}
/** The flag with an outlet's name: to the right of its tile, to the left where the box ends, and above or below it where
 *  neither side has the room. */
export function flagFor(w: World, corner: { x: number; y: number }, key: string, text: string): Flag {
  const px = Math.max(12, w.size * 0.4)
  const width = widthOf(text, px, SIGN) + px * 1.1
  const right = corner.x + w.inner
  const flag = { key, width, height: w.inner, px, text }
  if (right + width <= w.width - 3) return { ...flag, x: right - 0.5, y: corner.y }
  if (corner.x - width >= 3) return { ...flag, x: corner.x - width + 0.5, y: corner.y }
  const above = corner.y - w.inner >= 3
  return { ...flag, x: Math.max(3, Math.min(w.width - 3 - width, corner.x)), y: corner.y + (above ? -w.inner : w.inner) }
}
