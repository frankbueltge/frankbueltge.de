// src/lib/comma/preview.ts — what the page shows before anyone listens: five minutes of the house's recording, in
// silence (2026-12-28). Pure.
//
// The page is laid out on the server with one recorded block, so there is a picture before a script runs and without
// one. In the window the same five minutes run by, over and over, labelled as a recording, until somebody presses
// listen. Nothing is asked of OONI for it. Which block: the one in which most news outlets are found blocked, by the
// rules the piece plays with; the page says so.

import { decodeTape, type Recording } from './block'
import { BLOCK_MS } from './clock'
import { markOf, outletOf, type Mark, type Turn } from './mark'
import { planOf, type Planned, type Rules } from './plan'
import type { Stations } from './dial'
import { ROWS } from './voices'

export interface Preview {
  /** the start of the recorded block */
  from: number
  /** what sounds in it, the seconds of a block */
  marks: Mark[]
}

const soundsOf = (recording: Recording, rules: Rules): Planned[] => planOf(recording.deviations, recording.from, recording.from, rules)

/** The outlets a block names with a bell. */
const named = (sounds: readonly Planned[]): number => new Set(sounds.filter((s) => s.state === 'confirmed').map((s) => outletOf(s.site)).filter(Boolean)).size

export function previewOf(recordings: readonly Recording[], rules: Rules): Preview | null {
  let best: { recording: Recording; sounds: Planned[]; outlets: number } | null = null
  for (const recording of recordings) {
    const sounds = soundsOf(recording, rules)
    const outlets = named(sounds)
    if (sounds.length && (!best || outlets > best.outlets)) best = { recording, sounds, outlets }
  }
  if (!best) return null
  const { from } = best.recording
  return { from, marks: best.sounds.map((item, i) => markOf(item, { key: `p${i}`, n: -1, slot: from, shift: 0 })) }
}

/** Where the picture begins: far enough into the block that the page is nearly full. */
export const BEGINS_MS = 215_000

/** The five minutes come round again and again. `pass` is how often they have run through; the marks and the source of
 *  this pass and the one before it, each at its moment of a clock that simply runs on. */
export function passOf(preview: Preview, pass: number): { marks: Mark[]; turns: Turn[] } {
  const passes = pass > 0 ? [pass - 1, pass] : [0]
  return {
    marks: passes.flatMap((p) => preview.marks.map((m) => (p === 0 ? m : { ...m, key: `${m.key}-${p}`, at: m.at + p * BLOCK_MS }))),
    turns: passes.map((p) => ({ at: preview.from + p * BLOCK_MS, source: 'tape', shift: -p * BLOCK_MS })),
  }
}

/** For each band of the dial the countries heard there in the recording, the one heard most first. */
export function stationsOf(recordings: readonly Recording[], rules: Rules): Stations {
  const bands = Array.from({ length: ROWS }, () => new Map<string, number>())
  for (const recording of recordings) {
    for (const s of soundsOf(recording, rules)) bands[s.row]!.set(s.cc, (bands[s.row]!.get(s.cc) ?? 0) + 1)
  }
  return bands.map((band) => [...band.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 26))
}

/** The recording read back from its files; one that is no recording is left out. */
export const recordingsOf = (files: readonly unknown[]): Recording[] => files.map((json) => decodeTape(json)).filter((r): r is Recording => r !== null)
