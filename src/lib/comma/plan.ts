// src/lib/comma/plan.ts — which deviations of a block sound, when, in which row, how heavy and how long (2026-11-14;
// a file of its own since 2026-12-28, so that a recorded block can be laid out on the server as well). Pure.
//
// The rules are those of rule.ts, layer by layer: the six kinds of page share one limit per country, each deeper voice
// has its own (src/lib/comma/voices.ts). What has sounded before a block counts as well, so the limit holds across the
// blocks a listener hears in a row.

import { WEB_TEST, type Deviation } from './block'
import { GROUPS } from './groups'
import { balance, commaSeconds, ruleOfDay, ruleOfVoice, tideLevel, voiceLevel, type DayCounts, type Rule } from './rule'
import { rowOfVoice, ROWS, VOICE_FULL_SHARE, VOICE_GAP_SECONDS, VOICE_SILENT_SHARE, VOICE_STRETCH, voiceOfRow, voiceOfTest, VOICES } from './voices'

/** The weights of a counted day: one rule for the pages, one for each deeper voice. */
export interface Rules {
  pages: Rule | null
  voices: readonly (Rule | null)[]
}

export const rulesOf = (day: DayCounts | null): Rules => ({
  pages: ruleOfDay(day),
  voices: VOICES.map((voice) => ruleOfVoice(day, voice.id, VOICE_SILENT_SHARE, VOICE_FULL_SHARE)),
})

/** What has sounded lately, layer by layer: the pages first, then each deeper voice. */
export type Heard = { cc: string; at: number }[][]
export const nothingHeard = (): Heard => Array.from({ length: 1 + VOICES.length }, () => [])

/** A deviation that sounds: its moment of the broadcast (ms), its row, its layer, its country's weight and how long
 *  its tone lasts. */
export type Planned = Deviation & { at: number; row: number; layer: number; weight: number; seconds: number }

/** What a block sounds like when it plays in the slot that begins at `slot`, from the moment `from` on. */
export function planOf(deviations: readonly Deviation[], slot: number, from: number, rules: Rules, heard: Heard = nothingHeard()): Planned[] {
  const memoryOf = (layer: number): Map<string, number[]> => {
    const memory = new Map<string, number[]>()
    for (const h of heard[layer] ?? []) memory.set(h.cc, [...(memory.get(h.cc) ?? []), h.at])
    return memory
  }
  const placed = (keep: (d: Deviation) => boolean, row: (d: Deviation) => number, layer: number) =>
    deviations
      .filter(keep)
      .map((d) => ({ ...d, at: slot + d.s * 1000, row: row(d), layer }))
      .filter((d) => d.at >= from)
  const items: Planned[] = balance(placed((d) => d.test === WEB_TEST, (d) => d.group, 0), rules.pages, memoryOf(0)).map((d) => ({
    ...d,
    seconds: commaSeconds(d.weight),
  }))
  VOICES.forEach((_, voice) => {
    const own = placed((d) => voiceOfTest(d.test) === voice, () => rowOfVoice(voice), voice + 1)
    for (const d of balance(own, rules.voices[voice] ?? null, memoryOf(voice + 1), VOICE_GAP_SECONDS)) {
      items.push({ ...d, seconds: commaSeconds(d.weight) * VOICE_STRETCH })
    }
  })
  return items.sort((a, b) => a.at - b.at)
}

/** How loud each row's organ tone is at a moment of the broadcast: as loud as the world asked in this hour of the
 *  counted day. */
export const levelsAt = (day: DayCounts | null, world: number): number[] =>
  Array.from({ length: ROWS }, (_, row) => (row < GROUPS.length ? tideLevel(day, row, world) : voiceLevel(day, voiceOfRow(row)?.id ?? '', world)))
