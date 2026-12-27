// src/components/ducking/glass.ts — the type on the glass (2026-12-27). Browser only, and it claims nothing: figure.ts
// guesses a size from the number of characters, and this measures the guess and takes it down until nothing is cut.
import { setVars } from '@/lib/dataviz/runtime'
import { LEADING, typeSize } from '@/lib/ducking/figure'

/** The smallest type, in pixels: with its name above a sentence, and with the name run into it. */
const LEAST = 13
const LEAST_RUN_IN = 12
/** The largest, as a part of the glass's height. */
const MOST = 0.25
/** The line above a sentence that says whose it is, and what stands between two sentences, in pixels. */
const WHO_LINE = 20
const BETWEEN = 3

export interface Room {
  width: number
  height: number
}

/** Sets the sentences that are up as large as the room allows. Alone, a sentence has its name above it. Beside another, or
 *  where that line is needed for the sentence itself, the name runs into it. What does not fit at the smallest size is cut
 *  to equal parts, which happens to two long sentences on a small phone. */
export function setType(view: HTMLElement, up: readonly HTMLElement[], characters: number, room: Room): void {
  if (up.length === 0) return
  const most = Math.max(LEAST, room.height * MOST)
  const between = BETWEEN * (up.length - 1)
  const fits = (runIn: boolean, least: number): boolean => {
    view.toggleAttribute('data-run-in', runIn)
    let size = typeSize(characters, room.width, room.height - (runIn ? between : WHO_LINE), least, most)
    for (; size >= least; size--) {
      setVars(view, { '--du-type': `${size}px`, '--du-rows': 'none' })
      if (up.reduce((sum, line) => sum + line.offsetHeight, between) <= room.height) return true
    }
    return false
  }
  if (up.length === 1 && fits(false, LEAST)) return
  if (fits(true, LEAST_RUN_IN)) return
  setVars(view, { '--du-rows': String(Math.max(1, Math.floor((room.height - between) / up.length / (LEAST_RUN_IN * LEADING)))) })
}
