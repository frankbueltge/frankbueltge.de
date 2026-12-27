// src/lib/ducking/mix.ts — the mix: what each channel's fader says, from the committed ledger (2026-11-01).
//
// Everything on the desk that carries a claim is computed here, so it can be checked without a
// browser. The rule, in three steps:
//
//   · COUNT. Every signal in Common Ground's day files is one unit of attention. A signal names a
//     field by Third Reading's rule (whole word in its label or a link title, none of the field's
//     exclusions, and where the field has required words one of those in the same text). A signal naming two fields counts half for each, so the channels and the rest
//     always add up to the day's signals, and nothing is counted twice.
//   · SHARE. A channel's share is its signals over all signals in the trailing week. The crowd is
//     what no field named. The sum is the whole ledger, so the 100 % of the desk is not a setting:
//     it is everything the charts held.
//   · LEVEL. The fader is logarithmic with a stretched top, like any desk's. The share is the
//     channel's share of the mix's power: 1 % is −20 dB. A channel at zero is at minus infinity, on
//     the floor.
//
// Holding a fader (solve) changes no count. It changes the mix for as long as the hand stays. The
// one thing a hand does that no fader shows is focusOf: the crowd is muffled as a field comes up.
import { countTest } from '@/lib/reading/attention'
import type { TrendingDay } from '@/lib/trending/types'
import type { Channel } from './round'

/** The trailing window of a fader, in days: long enough that one quiet day does not empty it. */
export const WINDOW_DAYS = 7
/** The bottom of the fader's travel, in dB. Far enough under the lowest mark that zero, which rests
 *  here, can be told from one signal in a week. */
export const FLOOR_DB = -45

/** The fader's taper: level in dB against position, top to floor. A real desk stretches the top of
 *  its travel and squeezes the bottom, because the top is where a channel can be heard, and so does
 *  this one. Each printed mark stays ten times the one below; the marks are just not evenly spaced. */
const TAPER: readonly (readonly [db: number, position: number])[] = [
  [0, 1],
  [-10, 0.62],
  [-20, 0.4],
  [-30, 0.24],
  [-40, 0.1],
  [FLOOR_DB, 0],
]

/** Where a raised field starts to draw the ear from the crowd, and where it has drawn it all. */
const FOCUS_FROM = 0.25
const FOCUS_FULL = 0.7
/** The crowd's lowpass, in Hz, with no hand on a field and with the ear fully drawn. */
const CROWD_OPEN_HZ = 5000
const CROWD_SHUT_HZ = 700

export interface Ledger {
  /** oldest first, the committed days */
  days: string[]
  /** all signals of each day */
  totals: number[]
  /** day → channel → signals, halves included */
  counts: number[][]
}

type Counted = Pick<Channel, 'terms' | 'exclude' | 'requires'>

/** One row per committed day, read once. */
export function countLedger(channels: readonly Counted[], days: readonly TrendingDay[]): Ledger {
  const tests = channels.map(countTest)
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date))
  const totals: number[] = []
  const counts = sorted.map((day) => {
    const row = channels.map(() => 0)
    let total = 0
    for (const signals of Object.values(day.signals)) {
      for (const s of signals) {
        total++
        const texts = [s.label, ...(s.links ?? []).map((l) => l.title)]
        const hits = tests.flatMap((names, c) => (texts.some(names) ? [c] : []))
        for (const c of hits) row[c]! += 1 / hits.length
      }
    }
    totals.push(total)
    return row
  })
  return { days: sorted.map((d) => d.date), totals, counts }
}

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)

/** What a span of days held: signals per channel, and all signals. */
export function spanOf(ledger: Ledger, end: number, days: number): { counts: number[]; total: number } {
  const from = Math.max(0, end - days + 1)
  const rows = ledger.counts.slice(from, end + 1)
  return {
    counts: (ledger.counts[0] ?? []).map((_, c) => sum(rows.map((r) => r[c]!))),
    total: sum(ledger.totals.slice(from, end + 1)),
  }
}

/** Day → the trailing share of every channel, with everything else as the last entry. Sums to 1. */
export function trailingShares(ledger: Ledger, window: number = WINDOW_DAYS): number[][] {
  return ledger.days.map((_, d) => {
    const { counts, total } = spanOf(ledger, d, window)
    const shares = counts.map((n) => (total ? n / total : 0))
    return [...shares, total ? 1 - sum(shares) : 1]
  })
}

/** Where a fader stands for a share: 0 is the floor, 1 is the whole mix. */
export function toPosition(share: number): number {
  if (share <= 0) return 0
  const db = 10 * Math.log10(share)
  for (let i = 1; i < TAPER.length; i++) {
    const [lowDb, low] = TAPER[i]!
    const [highDb, high] = TAPER[i - 1]!
    if (db >= lowDb) return Math.min(1, low + ((db - lowDb) / (highDb - lowDb)) * (high - low))
  }
  return 0
}

/** The share a fader position means. The floor itself is zero: only a hand lifts it off. */
export function toShare(position: number): number {
  if (position <= 0) return 0
  const p = Math.min(1, position)
  for (let i = 1; i < TAPER.length; i++) {
    const [lowDb, low] = TAPER[i]!
    const [highDb, high] = TAPER[i - 1]!
    if (p >= low) return 10 ** ((lowDb + ((p - low) / (high - low)) * (highDb - lowDb)) / 10)
  }
  return 0
}

/** The two ways the desk plays: the last week, a day at a time, and every day since the record began. */
export type RunId = 'week' | 'whole'

/** Seconds the faders take from one day to the next while the desk plays. A day shorter than this is all glide. */
export const GLIDE_SECONDS = 1.2

/** A day shorter than this is only passed on the way to another. */
const SEEN_SECONDS = 0.7

/** Where a run through the days stands after `t` seconds, given the second each day begins at: the day it has reached, how
 *  far through that day it is, and the shares its faders glide through on their way from the day before, until they rest on
 *  this one. What lies between two days is the path of the motion, not a measurement; the desk prints the day's own share.
 *  For a reader who asked for less motion nothing glides, and the desk waits on the last day that stayed long enough to be read. */
export function runAt(rows: readonly (readonly number[])[], t: number, at: readonly number[], seconds: number, still = false): { d: number; through: number; shares: number[] } {
  const length = (d: number) => (at[d + 1] ?? seconds) - at[d]!
  let d = rows.length - 1
  while (d > 0 && at[d]! > t) d--
  if (still) {
    while (d > 0 && length(d) < SEEN_SECONDS) d--
    return { d, through: 0, shares: [...rows[d]!] }
  }
  const lasts = length(d)
  const into = Math.max(0, t - at[d]!)
  const f = Math.min(1, into / Math.min(lasts, GLIDE_SECONDS))
  const from = rows[Math.max(0, d - 1)]!
  return { d, through: Math.min(1, into / lasts), shares: rows[d]!.map((v, c) => from[c]! + (v - from[c]!) * f) }
}

/** Closer than this, in fader travel, a moving fader has arrived. */
const ARRIVED = 0.004

/** What a fader stands for right now: where it is, until it has arrived at what the mix says. */
export const standing = (position: number, target: number): number =>
  Math.abs(toPosition(target) - position) < ARRIVED ? target : toShare(position)

/** How far a hand has drawn the ear from the crowd, 0 to 1, from the positions of the held fields.
 *  Listening closely to one person blurs the room; this is that, and it changes no level. */
export function focusOf(positions: readonly number[]): number {
  const t = Math.min(1, Math.max(0, (Math.max(0, ...positions) - FOCUS_FROM) / (FOCUS_FULL - FOCUS_FROM)))
  return t * t * (3 - 2 * t)
}

/** The crowd's lowpass for a focus, in Hz. */
export const crowdCutoff = (focus: number): number => CROWD_OPEN_HZ * (CROWD_SHUT_HZ / CROWD_OPEN_HZ) ** focus

/** The longest line the lower edge of the glass has room for on a phone, in characters. */
export const CAPTION_MAX = 60

/** What stands on the lower edge of the glass while the desk plays. */
export const PLAY_CAPTION: Record<RunId, string> = {
  week: 'The last week, day by day · the crowd is held back',
  whole: 'Every day so far · the crowd is held back',
}

/** The line on the lower edge of the glass: what the crowd is, and what a hand is doing to it. `resting` is the crowd's share with no
 *  hand on the desk: a fader that is only touched has moved nothing yet, and one that is pulled back lets the crowd grow. */
export function captionOf(holding: readonly { name: string; share: number }[], crowdHeld: boolean, crowd: number, resting = crowd): string {
  const share = printOf(crowd)
  const moved = share === printOf(resting) ? 0 : crowd - resting
  if (crowdHeld) return `The crowd held at ${share}${moved < 0 ? ' · what was loud gets louder' : moved > 0 ? ' · the fields give way' : ''}`
  if (holding.length === 0) return `The crowd is everything else on the web’s charts: ${share}`
  const held =
    holding.length === 1 ? `${holding[0]!.name} ${printOf(holding[0]!.share)}`
    : holding.length === 2 ? `${holding[0]!.name} and ${holding[1]!.name}`
    : `${holding.length} fields`
  return `${held} · the crowd ${moved < 0 ? 'gives way to' : moved > 0 ? 'grows to' : 'stays at'} ${share}`
}

/** What the glass says for a moment after a hand has let go: from the share it left the channel at, to the one the record has. */
export const releaseNote = (name: string, from: number, to: number): string => `${name} ${to > from ? 'rises' : 'falls'} back to ${printOf(to)}`

/** The level of a share in dB, for the page's prose and table; minus infinity at zero. */
export const toDb = (share: number): number => (share > 0 ? 10 * Math.log10(share) : -Infinity)

/** The amplitude of a channel: its share is a share of power. */
export const toGain = (share: number): number => Math.sqrt(Math.max(0, share))

/**
 * The mix with hands on it. A held channel takes the share its fader says; everything not held
 * shares what is left, in the measured proportions, so the sum stays whole. Hands that ask for more
 * than the whole are scaled down to it. A channel that measured zero gets nothing from the room
 * that opens, unless a hand lifts it.
 */
export function solve(base: readonly number[], held: readonly (number | null)[]): number[] {
  const asked = sum(held.map((h) => h ?? 0))
  const free = sum(base.map((b, c) => (held[c] === null || held[c] === undefined ? b : 0)))
  const room = Math.max(0, 1 - asked)
  return base.map((b, c) => {
    const h = held[c]
    if (h !== null && h !== undefined) return asked > 1 ? h / asked : h
    return free > 0 ? (b * room) / free : 0
  })
}

/** A share as the desk prints it: as many digits as it takes to not round a quiet field away. */
export function fmtShare(share: number): string {
  if (share <= 0) return '0'
  const pct = share * 100
  if (pct >= 10) return `${pct.toFixed(1)} %`
  if (pct >= 1) return `${pct.toFixed(2)} %`
  return `${pct.toPrecision(2)} %`
}

/** Under this a share on the desk is nothing: it is what a hand at the top leaves of a field, never a count. */
const NOTHING = 5e-6

/** A share as a fader prints it. Two hands can squeeze a field to a millionth of a percent, which is a figure of the
 *  arithmetic and not of the record, so the desk says zero. The page's table prints what was counted, with fmtShare. */
export const printOf = (share: number): string => (share < NOTHING ? '0' : fmtShare(share))

/** A count that may hold halves, without a trailing ".0". */
export const fmtCount = (n: number): string => (Number.isInteger(n) ? n.toLocaleString('en-GB') : n.toFixed(1))

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** The weekday of a ledger day. The days are UTC days, whatever the reader's clock says. */
export const weekdayOf = (iso: string): string => WEEKDAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()]!

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** A ledger day in words, for the glass: "Tuesday 22 December". */
export const dayInWords = (iso: string): string => `${weekdayOf(iso)} ${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`

/** Whole days from one ledger day to another. */
export const daysBetween = (from: string, to: string): number => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

export interface Fresh {
  part: string
  says: string
  late: boolean
}

/** How old each part of the desk is, printed on it since 2026-12-27: until then a crowd of mid-November went on reading
 *  under faders of December, and nothing on the desk said so. The three are renewed on their own clocks, so they are
 *  dated one by one, and what has fallen behind says by how much. */
export function freshness(latest: string, night: string, briefing: string, superseded: boolean): Fresh[] {
  const behind = daysBetween(night, latest)
  return [
    { part: 'Faders', says: `the week to ${latest}`, late: false },
    { part: 'Crowd and playback', says: behind > 1 ? `recorded ${night}, ${behind} days behind the faders` : `recorded ${night}`, late: behind > 1 },
    { part: 'Voices', says: superseded ? `the briefing of ${briefing}, and a newer one is out` : `the briefing of ${briefing}`, late: superseded },
  ]
}
