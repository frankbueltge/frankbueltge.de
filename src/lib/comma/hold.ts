// src/lib/comma/hold.ts — a pointer on something that moves holds it still (2026-12-27). Pure: the island hands every
// pointer event over and asks before each redraw.
//
// Until that day a mark of the running score was no link, because a link that slides away under the pointer is hard to
// hit, and only "Freeze the score" turned the marks into links. Visitors click what they see. So the marks are links at
// any time, and the picture waits for whoever points at one; the sound never waits. Two things it must not do: stop
// because a mark happened to pass beneath a pointer that lies there, and stay stopped for a pointer left on a mark.

/** How long the picture waits for a pointer that has stopped on something. */
export const HOLD_MS = 6000
/** How long it still waits once the pointer has gone or the finger is lifted: the click itself comes after that. */
export const LET_GO_MS = 400

export interface Hold {
  until: number
  x: number
  y: number
}

export const FREE: Hold = { until: 0, x: Number.NaN, y: Number.NaN }

export interface Pointed {
  type: string
  x: number
  y: number
  /** whether the pointer is on something that can be followed */
  on: boolean
}

export function holdAfter(was: Hold, e: Pointed, at: number): Hold {
  // a browser also reports a pointer that has not moved, when something moves beneath it
  if (e.type === 'pointermove' && e.x === was.x && e.y === was.y) return was
  const gone = e.type === 'pointerup' || e.type === 'pointercancel' || e.type === 'pointerleave'
  return { x: e.x, y: e.y, until: e.on && !gone ? at + HOLD_MS : Math.min(was.until, at + LET_GO_MS) }
}

export const holding = (hold: Hold, at: number): boolean => at < hold.until

/** After a hold the picture is behind the sound. It closes the distance by halves, a redraw at a time, instead of
 *  jumping; a distance no longer than `step` (the ordinary redraw) it takes at once. */
export const catchUp = (shown: number, clock: number, step = 1.2): number => (Math.abs(clock - shown) <= step ? clock : shown + (clock - shown) / 2)
