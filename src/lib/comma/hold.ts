// src/lib/comma/hold.ts — a pointer on something that changes holds it still (2026-12-27). Pure: whoever keeps the clock
// hands every pointer event over and asks before each redraw.
//
// Visitors click what they see, while it runs. In the score and on the map a mark keeps its place, so nothing has to
// wait for a pointer there. On the dial a station is lit only while it is heard, and the list writes over its lines: these
// two wait for whoever points at something in them; the sound never waits. Two things a hold must not do: begin because
// something happened to light up beneath a pointer that lies there, and last for a pointer that was left behind.

/** How long it waits for a pointer that has stopped on something. */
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
