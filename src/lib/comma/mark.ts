// src/lib/comma/mark.ts — one thing that sounded in Comma: a bell for a blockpage, a comma for a suspicion; and how long
// the page remembers it.

import { BLOCK_MS } from './clock'
import { WIDE_SECONDS } from './score'

export interface Mark {
  key: string
  /** the running number among what the list shows; -1 for a sound too faint to be listed (src/lib/comma/feed.ts) */
  n: number
  /** audio-clock seconds */
  t: number
  slot: number
  g: number
  kind: 'bell' | 'comma'
  /** the messenger or tool a deeper voice's mark is about; empty for a page */
  what: string
  cc: string
  w: number
  seconds: number
  host: string
  entry: string | null
  site: string | null
}

/** A sound is remembered for a block and the widest window of the score: as long as anything on the page speaks of it
 *  while the score runs. */
export const REMEMBERED_SECONDS = BLOCK_MS / 1000 + WIDE_SECONDS

/** The marks that may not be forgotten yet: the recent ones by the sound's clock, and whatever a held picture still
 *  shows. `score` and `list` are the clocks those two show; held, they stand still while the sound goes on, and a
 *  frozen score must not lose its marks one by one. `size` is the number of places in the list. */
export function remembered(marks: readonly Mark[], clock: { sound: number; score: number; list: number }, size: number): Mark[] {
  const newest = marks.reduce((n, m) => (m.t <= clock.list ? Math.max(n, m.n) : n), -1)
  return marks.filter(
    (m) =>
      m.t + m.seconds > clock.sound - REMEMBERED_SECONDS ||
      (m.t <= clock.score && m.t + m.seconds >= clock.score - WIDE_SECONDS) ||
      (m.n >= 0 && m.n <= newest && m.n > newest - size),
  )
}
