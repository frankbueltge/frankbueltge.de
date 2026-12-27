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

/** One headline of a run, spoken by the voice of a channel. */
export interface RunCue extends Cue {
  /** the channel's id */
  c: string
  /** a day it was counted on */
  on: string
}

/** A run through the days as one recording: real headlines, each on a day it was counted. */
export interface RunFile {
  file: string
  /** the first and last day it covers, and how many they are */
  from: string
  to: string
  days: number
  /** seconds a day takes to play */
  day: number
  level: number
  cues: RunCue[]
  /** of the signals that named a field in those days: how many headlines could be read aloud, how many were */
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

/** Seconds a run takes: every day has its time, and the last headline is read to its end. */
export const secondsOf = (run: Pick<RunFile, 'days' | 'day' | 'cues'>): number =>
  Math.max(run.days * run.day, ...run.cues.map((q) => q.t + q.d + 0.6))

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

/** A stable place for a label on the screen, from its time alone. Both numbers 0 to 1. */
export function placeOf(cue: Cue): [number, number] {
  const n = Math.round(cue.t * 100)
  return [((n * 2654435761) % 4294967296) / 4294967296, ((n * 40503 * 65537 + 12345) % 4294967296) / 4294967296]
}
