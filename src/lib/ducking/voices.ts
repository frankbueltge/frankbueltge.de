// src/lib/ducking/voices.ts — what the desk says, and when: the books beside its recordings (2026-11-01).
//
// Two scripts write two kinds of book. scripts/ducking/voices.py records the readings of a round once, when a briefing
// arrives (public/ducking/<round>/voices.json). scripts/ducking/night.py records what belongs to the ledger, the crowd
// and the two runs through the days, every night (public/ducking/night/<day>/night.json). The desk reads both to know
// what each channel is saying at this moment, because a channel's words are shown as well as heard. Pure, so a test can
// hold them to the round and to the ledger.

export interface Cue {
  /** start, seconds into the recording */
  t: number
  /** duration, seconds */
  d: number
  text: string
  /** which of the crowd's voices speaks it */
  v?: number
}

export interface VoiceFile {
  file: string
  /** seconds before the channel repeats */
  period: number
  /** a hash of the lines it was rendered from */
  digest?: string
  /** the power of its speech as rendered, in dB, the same on every channel */
  level: number
  cues: Cue[]
}

/** The readings of a round, by channel. */
export interface VoiceBook {
  round: string
  model: string
  channels: Record<string, VoiceFile>
}

export interface CrowdFile extends VoiceFile {
  /** seconds of audio kept before and after the loop */
  margin: number
  /** the week whose entries it reads */
  from: string
  to: string
  voices: number
  /** what became of the week's distinct labels that name no field */
  sample: { labels: number; long: number; stopped: number; unreadable: number; spoken: number }
}

/** One entry of a chart that named a field, spoken by the field's voice in a run. */
export interface RunCue extends Cue {
  /** the channel's id */
  c: string
  /** a day it was counted on */
  on: string
}

/** A run through the days as one recording: entries of the charts that named a field, each on a day it was counted. */
export interface RunFile {
  file: string
  /** the first and last day it covers, and how many they are */
  from: string
  to: string
  days: number
  /** the second each day begins at, and how long the whole run takes */
  at: number[]
  seconds: number
  level: number
  cues: RunCue[]
  /** of the signals that named a field in those days: how many entries could be read aloud, how many were */
  sample: { signals: number; readable: number; spoken: number }
}

export interface NightBook {
  $contract: 'ducking-night/1'
  /** the newest day of the ledger when it was recorded */
  day: string
  /** the round whose terms counted it */
  round: string
  model: string
  week: RunFile
  whole: RunFile
  crowd: CrowdFile
}

/** The cue spoken at a moment of a loop, or null in a pause. Cues are in order. */
export function cueAt<Q extends Cue>(cues: readonly Q[], t: number): Q | null {
  let lo = 0
  let hi = cues.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const cue = cues[mid]!
    if (t < cue.t) hi = mid - 1
    else if (t >= cue.t + cue.d) lo = mid + 1
    else return cue
  }
  return null
}

/** The cue being spoken, or in a pause the one coming next, wrapping round the loop: a channel that
 *  is held up always has its words on the screen. */
export function cueOrNext(cues: readonly Cue[], t: number): Cue | null {
  return cueAt(cues, t) ?? cues.find((cue) => cue.t > t) ?? cues[0] ?? null
}

/** How visible a cue is at a moment: it comes up and goes away instead of blinking. 0 to 1. */
export function cueEnvelope(cue: Cue, t: number, edge = 0.18): number {
  const into = t - cue.t
  const left = cue.d - into
  return Math.max(0, Math.min(1, into / edge, left / edge))
}

/** When a voice next begins a sentence: at this moment of its loop or after it, round the end. */
export const nextCue = (cues: readonly Cue[], t: number): Cue | null => cues.find((cue) => cue.t >= t) ?? cues[0] ?? null

/** What a voice of the crowd has on the glass: the entry it is reading, or in a pause the one it read last, round the loop. */
export function lastCue(cues: readonly Cue[], t: number): Cue | null {
  let last = cues.at(-1) ?? null
  for (const cue of cues) {
    if (cue.t > t) break
    last = cue
  }
  return last
}

/** How much of an entry of the crowd still shows: all of it while it is read, then it pales, and it never quite goes until
 *  the next one takes its row. */
export function afterglow(cue: Cue, t: number, period: number): number {
  const since = ((((t - cue.t) % period) + period) % period) - cue.d
  return 0.35 + 0.65 * Math.min(1, Math.max(0, 1.3 - Math.max(0, since) * 1.6))
}

/** The entry of a run that stands on the glass: the newest that has begun, until a breath after its end. Two voices can
 *  overlap by a word, and a sentence that is replaced reads better than two that are stacked. */
export function newestAt<Q extends Cue>(cues: readonly Q[], t: number, breath = 0.12): Q | null {
  let newest: Q | null = null
  for (const cue of cues) {
    if (cue.t > t) break
    newest = cue
  }
  return newest && t < newest.t + newest.d + breath ? newest : null
}

/** What every voice of the crowd says first: the glass before a script runs, and all of it for a reader who asked for less motion. */
export const firstWords = (crowd: Pick<CrowdFile, 'voices' | 'cues'>): string[] =>
  Array.from({ length: crowd.voices }, (_, v) => crowd.cues.find((cue) => (cue.v ?? 0) === v)?.text ?? '')
