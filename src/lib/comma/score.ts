// src/lib/comma/score.ts — the geometry of Comma's live score (2026-11-13). Pure: the island measures its box and asks
// here where every mark goes, so the drawing can be checked without a browser.
//
// The score is drawn in the box's own pixels: a row for each kind of page and, set a little apart below them, a row
// for each deeper voice (src/lib/comma/voices.ts). On a wide box the row names stand in a column on the left and the
// score shows the last WIDE_SECONDS; on a narrow one (a phone) the names stand above their rows, the score takes the
// whole width and shows the last NARROW_SECONDS, so a mark keeps roughly the same speed across the screen.

import { GROUPS } from './groups'
import { ROWS } from './voices'

/** Below this the row names (with their colour dots) no longer fit beside the score, so they move above their rows. */
export const NARROW_BELOW = 760
export const WIDE_SECONDS = 45
export const NARROW_SECONDS = 24
/** below this weight a suspicion is barely audible, so the score draws it faint and the tally leaves it out */
export const AUDIBLE_WEIGHT = 0.25

export interface Layout {
  width: number
  height: number
  left: number
  right: number
  top: number
  row: number
  /** the extra room between the last kind of page and the first deeper voice */
  deep: number
  seconds: number
  namesAbove: boolean
}

export function layoutFor(width: number): Layout {
  const w = Math.max(280, Math.round(width))
  const namesAbove = w < NARROW_BELOW
  // room above the first row for its labels (three steps of them on a wide box) and, above those, the line that
  // marks a stretch played from the recording
  const top = namesAbove ? 48 : 62
  const row = namesAbove ? 54 : 46
  return {
    width: w,
    height: top + row * ROWS + Math.round(row * 0.45) - (namesAbove ? 6 : 0),
    left: namesAbove ? 10 : 230,
    right: w - 10,
    top,
    row,
    deep: Math.round(row * 0.45),
    seconds: namesAbove ? NARROW_SECONDS : WIDE_SECONDS,
    namesAbove,
  }
}

/** Where a moment `t` (audio-clock seconds) stands when the clock reads `now`: the newest at the right edge. */
export const xOf = (l: Layout, now: number, t: number): number => l.right - ((now - t) / l.seconds) * (l.right - l.left)
export const yOf = (l: Layout, row: number): number => l.top + row * l.row + (row >= GROUPS.length ? l.deep : 0)
/** The thin rule between the pages and the deeper voices. */
export const dividerY = (l: Layout): number => Math.round((yOf(l, GROUPS.length - 1) + yOf(l, GROUPS.length)) / 2) + (l.namesAbove ? -4 : 6)
/** One second of asking, as wide as a second is on this box, less a hair of air. */
export const bandWidth = (l: Layout): number => Math.max(1, (l.right - l.left) / l.seconds - 1)
/** A label near the right edge turns to the left of its mark, so it is never cut off. */
export const labelEnd = (l: Layout, x: number, chars: number): boolean => x + 8 + chars * 7 > l.width - 4
export const visible = (l: Layout, now: number, t: number, length = 0): boolean => t <= now && t + length >= now - l.seconds
export const weightTier = (w: number): 1 | 2 | 3 | 4 => (w >= 0.75 ? 4 : w >= 0.5 ? 3 : w >= AUDIBLE_WEIGHT ? 2 : 1)

/** Labels of marks close together on one row step aside, so two blockpages in the same second stay readable. Takes
 *  the marks in time order, each with where it stands, how long its label is, and whether the label turns to the
 *  left of its mark (near the right edge it does, `labelEnd`), and answers each one's step: the first of three on
 *  which the label's own span is still free. Until 2026-11-14 a label was only compared with the one before it and
 *  taken to run to the right, so a long label that turned left could cover an earlier one. */
export function stagger(marks: readonly { row: number; x: number; chars: number; turn?: boolean }[]): number[] {
  const steps = 3
  const taken = new Map<number, { from: number; to: number }[][]>()
  return marks.map((m) => {
    const width = m.chars * 7
    const from = m.turn ? m.x - 8 - width : m.x + 8
    const span = { from: from - 6, to: from + width + 6 }
    const rows = taken.get(m.row) ?? Array.from({ length: steps }, () => [] as { from: number; to: number }[])
    taken.set(m.row, rows)
    let step = rows.findIndex((spans) => spans.every((other) => span.to <= other.from || span.from >= other.to))
    // all three are taken here: the one that holds the fewest labels
    if (step < 0) step = rows.reduce((best, spans, at) => (spans.length < rows[best]!.length ? at : best), 0)
    rows[step]!.push(span)
    return step
  })
}

/** The line along the top that marks a stretch played from the recording, and its label above it. */
export const TAPE_LINE_Y = 15
export const TAPE_LABEL_Y = 10

/** Where a blockpage's label stands: above the row on a wide box, below it on a phone (the name is above there). */
export const bellLabelY = (l: Layout, y: number, step: number): number => (l.namesAbove ? y + 24 + step * 12 : y - 9 - step * 12)

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** The room a click may miss a mark by, in the direction it moves and behind it. Behind there is more: the marks move
 *  to the left, so whoever aims at where one stood a second ago clicks to its right. */
export const AHEAD = 12
export const behind = (l: Layout): number => Math.max(28, Math.ceil((l.right - l.left) / l.seconds))
/** So far below a row's line runs the border between its diamonds and its bars. */
const BORDER = 8

export interface Target {
  key: string
  row: number
  kind: 'bell' | 'comma'
  /** where the mark itself begins and ends; the same for a diamond */
  x0: number
  x1: number
}

/** What may be clicked for each mark (2026-12-27). The diamonds of a row and its bars each have a lane, and the lanes
 *  of all rows tile the height of the score, so a click never reaches another row. Within a lane every mark gets a
 *  box around it, and two that stand close share the room between them at its middle: no box covers another mark. */
export function hitBoxes(l: Layout, marks: readonly Target[]): Map<string, Box> {
  const lanes = new Map<string, Target[]>()
  for (const m of marks) {
    const lane = `${m.kind}-${m.row}`
    lanes.set(lane, [...(lanes.get(lane) ?? []), m])
  }
  const between = (a: Target, b: Target): number => (a.x1 < b.x0 ? (a.x1 + b.x0) / 2 : b.x0)
  const boxes = new Map<string, Box>()
  for (const lane of lanes.values()) {
    const inOrder = [...lane].sort((a, b) => a.x0 - b.x0 || a.x1 - b.x1)
    inOrder.forEach((m, i) => {
      const before = inOrder[i - 1]
      const after = inOrder[i + 1]
      const from = Math.max(0, m.x0 - AHEAD, before ? between(before, m) : 0)
      const to = Math.min(l.width, m.x1 + behind(l), after ? between(m, after) : l.width)
      const border = yOf(l, m.row) + BORDER
      const half = l.row / 2
      boxes.set(m.key, { x: from, y: m.kind === 'bell' ? border - half : border, width: Math.max(0, to - from), height: half })
    })
  }
  return boxes
}
