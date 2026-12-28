// src/lib/comma/dial.ts — Comma as the dial of a world receiver (2026-12-28). Pure.
//
// Eight wave bands, one for each kind of page and each deeper voice. The stations printed on a band are countries heard
// there in the house's recording (src/lib/comma/preview.ts), chosen from the one heard most down, as long as a name finds
// room at its place from west to east. A suspicion makes its station flutter as fast as its two tones beat, and the magic
// eye closes with it, as it did when two stations lay too close together. A blockpage burns its station red. A country
// that is not printed on a band lights up below its scale while it is heard. The needle goes to whoever has just
// answered.

import { dialName } from './countries'
import { DIAL, fitTo, widthOf } from './lettering'
import type { Format } from './looks'
import type { Mark } from './mark'
import { LONGITUDE } from './places'
import { beatOf, ROWS } from './voices'

const FACE = {
  wide: { width: 1200, height: 690, edge: 38, head: 108, foot: 52, eye: 34, big: 34, small: 15, name: 16.5, label: 12, ticks: 90 },
  tall: { width: 358, height: 610, edge: 16, head: 96, foot: 44, eye: 27, big: 25, small: 13, name: 13, label: 10.5, ticks: 30 },
} as const

export interface Station {
  cc: string
  name: string
  /** where the name begins, and how wide it is */
  x: number
  width: number
}
export interface Band {
  row: number
  /** the middle of the band's own name, of its stations, of its scale, and of a name below the scale */
  labelY: number
  y: number
  scaleY: number
  guestY: number
  stations: Station[]
}
export interface Dial {
  format: Format
  width: number
  height: number
  /** the ends of the scales */
  left: number
  right: number
  /** from where to where the needle reaches */
  top: number
  bottom: number
  /** type sizes: the station that answers, the line below it, a station, a band's name */
  big: number
  small: number
  name: number
  label: number
  ticks: number
  eye: { x: number; y: number; r: number }
  headY: number
  footY: number
  bands: Band[]
  /** where a country lies between the ends of the scales */
  at: (cc: string) => number
}

/** For each band the countries on it, the one heard most first, each with how often. */
export type Stations = readonly (readonly (readonly [string, number])[])[]

/** Where the countries lie on a scale, 0 to 1: a good part by longitude and the rest by their order from west to east,
 *  so that the world keeps its shape and Europe is not one heap. */
export function westToEast(codes: Iterable<string>): (cc: string) => number {
  const lons = [...new Set([...codes].map((cc) => LONGITUDE[cc] ?? 0))].sort((a, b) => a - b)
  const last = Math.max(1, lons.length - 1)
  return (cc) => {
    const lon = LONGITUDE[cc] ?? 0
    const exact = lons.indexOf(lon)
    const rank = Math.min(last, exact >= 0 ? exact : lons.filter((v) => v < lon).length)
    return Math.min(1, Math.max(0, 0.42 * Math.min(1, Math.max(0, (lon + 118) / 262)) + 0.58 * (rank / last)))
  }
}

export function dialFor(width: number, format: Format, stations: Stations): Dial {
  const face = FACE[format]
  const w = Math.max(260, Math.round(width))
  const part = w / face.width
  const type = Math.max(0.78, Math.min(1.15, part))
  const height = Math.round(face.height * part)
  const edge = face.edge * Math.max(0.6, Math.min(1.3, part))
  const head = face.head * type
  const foot = face.foot * type
  const band = (height - head - foot) / ROWS
  const name = Math.min(face.name * type, band * 0.3)
  const left = edge
  const right = w - edge
  const place = westToEast(stations.flatMap((list) => list.map(([cc]) => cc)))
  const at = (cc: string): number => left + place(cc) * (right - left)
  const r = face.eye * type
  return {
    format,
    width: w,
    height,
    left,
    right,
    top: head - 4 * type,
    bottom: height - foot + 4 * type,
    big: face.big * type,
    small: face.small * type,
    name,
    label: Math.max(9.5, Math.min(face.label * type, band * 0.22)),
    ticks: face.ticks,
    eye: { x: w - edge - r, y: head / 2, r },
    headY: head / 2,
    footY: height - foot * 0.42,
    bands: Array.from({ length: ROWS }, (_, row) => {
      const middle = head + band * (row + 0.5)
      const printed: Station[] = []
      for (const [cc] of stations[row] ?? []) {
        const text = dialName(cc)
        const wide = widthOf(text, name, DIAL)
        const x = placed(at(cc), wide, left, right)
        if (printed.every((s) => x > s.x + s.width + name * 0.8 || x + wide < s.x - name * 0.8)) printed.push({ cc, name: text, x, width: wide })
      }
      return { row, labelY: middle - band * 0.35, y: middle - band * 0.03, scaleY: middle + band * 0.22, guestY: middle + band * 0.41, stations: printed.sort((a, b) => a.x - b.x) }
    }),
    at,
  }
}

const placed = (middle: number, width: number, left: number, right: number): number => Math.max(left, Math.min(right - width, middle - width / 2))

/** Seconds a blockpage burns at full, and until it has gone out. */
export const BURNS = 4
export const GOES_OUT = 30
/** For so long nothing takes a blockpage's place on the dial, neither its own country's suspicions nor a neighbour. */
export const STANDS = BURNS + 4
/** Seconds a suspicion is still seen after its tone. */
export const DIES = 5

/** How strongly a station burns, `age` seconds after its bell. */
export const burnAt = (age: number): number => (age < 0 ? 0 : age < BURNS ? 1 : Math.max(0, 1 - (age - BURNS) / (GOES_OUT - BURNS)))
/** The beat of the two tones, 0 to 1. */
export const beatAt = (age: number, row: number): number => 0.5 + 0.5 * Math.cos(2 * Math.PI * beatOf(row) * age)
/** How strongly a station flutters: with every beat while the tone sounds, the stronger the heavier it weighs; then it
 *  dies away. `beat` is beatAt, or a fixed value where nothing may move. */
export function flutterAt(age: number, seconds: number, weight: number, beat: number): number {
  if (age < 0) return 0
  if (age < seconds) return (0.35 + 0.65 * beat) * (0.4 + 0.6 * weight)
  return Math.max(0, 1 - (age - seconds) / DIES) * 0.4 * weight
}

export interface OnAir {
  mark: Mark
  row: number
  name: string
  x: number
  width: number
  y: number
  /** not printed on its band: it stands below the scale while it is heard */
  guest: boolean
}
/** The stations that light up at a moment, one for each country and band: a blockpage while it burns, otherwise the last
 *  suspicion. Of two names below a scale that would touch, the later one stands there, unless the earlier one is a
 *  blockpage that has just rung: proof does not give way to a suspicion next to it. */
export function onAir(dial: Dial, marks: readonly Mark[], now: number): OnAir[] {
  const lit = new Map<string, Mark>()
  for (const m of marks) {
    const age = (now - m.at) / 1000
    if (age < 0 || age >= (m.kind === 'bell' ? GOES_OUT : m.seconds + DIES)) continue
    const here = `${m.g} ${m.cc}`
    const was = lit.get(here)
    // a bell burns brighter than the suspicions that follow it; only its afterglow gives way
    if (was?.kind === 'bell' && m.kind === 'comma' && now - was.at < STANDS * 1000) continue
    lit.set(here, m)
  }
  const out: OnAir[] = []
  const stands = (m: Mark): number => (m.kind === 'bell' && now - m.at < STANDS * 1000 ? 1 : 0)
  for (const m of [...lit.values()].sort((a, b) => stands(b) - stands(a) || b.at - a.at)) {
    const band = dial.bands[m.g]
    if (!band) continue
    const printed = band.stations.find((s) => s.cc === m.cc)
    if (printed) {
      out.push({ mark: m, row: m.g, name: printed.name, x: printed.x, width: printed.width, y: band.y, guest: false })
      continue
    }
    const name = dialName(m.cc)
    const width = widthOf(name, dial.name, DIAL)
    const x = placed(dial.at(m.cc), width, dial.left, dial.right)
    if (out.some((o) => o.guest && o.row === m.g && x < o.x + o.width + dial.name * 0.6 && x + width > o.x - dial.name * 0.6)) continue
    out.push({ mark: m, row: m.g, name, x, width, y: band.guestY, guest: true })
  }
  return out.sort((a, b) => a.mark.at - b.mark.at)
}

export interface Behind {
  row: number
  cc: string
  x: number
  width: number
  mark: Mark | null
  lit: boolean
}
/** What stands behind each name printed on the glass: the mark it shows while it is lit, afterwards the last one that was
 *  heard there and is still remembered, and none where nothing was. So a name can be followed at any time, and whoever
 *  reaches for one that is just going out still gets it. */
export function behind(dial: Dial, lit: readonly OnAir[], marks: readonly Mark[], now: number): Behind[] {
  const last = new Map<string, Mark>()
  for (const m of marks) if (m.at <= now) last.set(`${m.g} ${m.cc}`, m)
  const shown = new Map(lit.filter((o) => !o.guest).map((o) => [`${o.row} ${o.mark.cc}`, o.mark]))
  return dial.bands.flatMap((band) =>
    band.stations.map(({ cc, x, width }) => {
      const here = `${band.row} ${cc}`
      return { row: band.row, cc, x, width, mark: shown.get(here) ?? last.get(here) ?? null, lit: shown.has(here) }
    }),
  )
}

/** Where the needle should stand: at the last country that was heard; in the middle before the first. */
export function aimOf(dial: Dial, last: Mark | null): number {
  if (!last) return (dial.left + dial.right) / 2
  const printed = dial.bands[last.g]?.stations.find((s) => s.cc === last.cc)
  if (printed) return printed.x + printed.width / 2
  const width = widthOf(dialName(last.cc), dial.name, DIAL)
  return placed(dial.at(last.cc), width, dial.left, dial.right) + width / 2
}
/** The needle on its way, `seconds` after it stood at `from`: quickly at first, then settling. */
export const glide = (from: number, aim: number, seconds: number): number => aim + (from - aim) * Math.exp(-Math.max(0, seconds) * 7)

/** How far the magic eye is open, 0 (shut) to 1: half open at rest, closing with the beat of a suspicion, the further
 *  the heavier it weighs, and shut for a moment by a blockpage. */
export function eyeAt(marks: readonly Mark[], now: number, beat: (age: number, row: number) => number = beatAt): number {
  let heaviest: Mark | null = null
  for (const m of marks) {
    const age = (now - m.at) / 1000
    if (age < 0) continue
    if (m.kind === 'bell' && age < 0.7) return 0.04
    if (m.kind === 'comma' && age < m.seconds && (!heaviest || m.w > heaviest.w)) heaviest = m
  }
  return heaviest ? 1 - 0.86 * heaviest.w * beat((now - heaviest.at) / 1000, heaviest.g) : 1
}
/** The lit part of the eye: a disc with a wedge of shadow at its foot, half the eye wide when it is open. */
export function eyeShape(cx: number, cy: number, r: number, open: number): string {
  const half = (Math.PI / 2) * Math.min(1, Math.max(0.02, open)) * 0.62
  const n = (v: number): number => Math.round(v * 100) / 100
  const x = (a: number): number => n(cx + r * Math.sin(a))
  const y = (a: number): number => n(cy + r * Math.cos(a))
  return `M${n(cx)},${n(cy)}L${x(half)},${y(half)}A${n(r)},${n(r)} 0 1 0 ${x(-half)},${y(-half)}Z`
}

/** The big line at the head: who has just answered and, if there is room, which outlet or messenger it is about. What
 *  finds no room beside the country is the beginning of the line below. */
export function headline(dial: Dial, mark: Mark, kind: string): { name: string; beside: string; below: string } {
  const room = dial.eye.x - dial.eye.r - dial.left - dial.big * 0.6
  const name = fitTo(dialName(mark.cc), dial.big, room, DIAL)
  const about = mark.host || mark.what
  const used = widthOf(name, dial.big, DIAL)
  if (about && used + dial.big * 0.5 + widthOf(about, dial.big, DIAL) <= room) return { name, beside: about, below: fitTo(kind, dial.small, room, DIAL) }
  return { name, beside: '', below: fitTo(about ? `${about} · ${kind}` : kind, dial.small, room, DIAL) }
}
