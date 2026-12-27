// src/lib/comma/feed.ts — the list of what was just heard, so that it can be clicked while it runs (2026-12-27).
//
// Until that day the newest entry pushed the seven others down a line, about once a second: whoever aimed at an entry
// often opened the one that had slid into its place (measured on the live page: 5 of 12 clicks with a mouse, 3 of 12
// with a finger). The list has a fixed number of places instead, and an entry keeps its place until the count comes
// round to it again, like the lines of a departure board. The line that is written next is cleared first: whoever
// still aims at the entry that stood there opens nothing instead of something else, and the gap shows where the
// newest ends and the oldest begins. How old an entry is shows in its ink as well.

export interface Counted {
  /** the running number among everything the list may show; negative for what it leaves out */
  n: number
}

export interface Place<T> {
  entry: T
  /** 0 for the newest, 1 for the one before it, and so on */
  age: number
}

/** The places as they stand once `heard` has sounded: `size` of them, one of them the gap, each other one holding the
 *  newest entry whose number falls on it, or nothing yet. */
export function places<T extends Counted>(heard: readonly T[], size: number): (Place<T> | null)[] {
  const board: (Place<T> | null)[] = Array.from({ length: size }, () => null)
  const last = heard.filter((m) => m.n >= 0).sort((a, b) => b.n - a.n).slice(0, size - 1)
  last.forEach((entry, age) => {
    // newest first, and a place once taken stays taken: after a pause of the sound the numbers may have a gap
    board[entry.n % size] ??= { entry, age }
  })
  return board
}

/** Nobody aims at what was not there yet: a click that comes sooner than this after a line was written was meant for
 *  what stood there before, and opens nothing. */
export const AIM_MS = 400

/** Three steps of ink for a board of `size`: the newest, the ones still fresh, the ones about to be replaced. */
export const ageTier = (age: number, size: number): 0 | 1 | 2 => (age === 0 ? 0 : age <= size / 2 ? 1 : 2)
