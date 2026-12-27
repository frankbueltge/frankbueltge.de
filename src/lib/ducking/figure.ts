// src/lib/ducking/figure.ts — the geometry of the desk (2026-11-01; a built console since 2026-12-27). The island draws
// what this says. A fader is a track with a cap on it, lying on a phone and standing on a wide screen; along the
// track both are the same, so nothing here knows which way it runs.

/** The position a pointer means, `at` pixels from the quiet end of a track, reading a cap by its middle. The cap never
 *  leaves the track, so what it can travel is the track less its own length. */
export const positionAlong = (at: number, track: number, cap: number): number =>
  track > cap ? Math.min(1, Math.max(0, (at - cap / 2) / (track - cap))) : 0

/** How far from the quiet end of the track the middle of a cap stands, in pixels. */
export const middleOf = (position: number, track: number, cap: number): number => cap / 2 + position * (track - cap)

/** A position as tenths, hundredths and thousandths. The page allows no style attribute, so before a script runs a mark
 *  says where it stands in three data attributes and the stylesheet adds them up. The very top is ten tenths. */
export function digitsOf(position: number): [tenths: number, hundredths: number, thousandths: number] {
  const n = Math.round(Math.min(1, Math.max(0, position)) * 1000)
  return n === 1000 ? [10, 0, 0] : [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10]
}

/** The marks of the scale, in percent. Each is ten times the one below; under the last is the floor, zero. */
export const SCALE: readonly { share: number; label: string }[] = [
  { share: 1, label: '100 %' },
  { share: 0.1, label: '10' },
  { share: 0.01, label: '1' },
  { share: 0.001, label: '.1' },
  { share: 0.0001, label: '.01' },
  { share: 0, label: '0' },
]

/** The longest name the tape has room for beside a fader. */
export const TAPE_MAX = 11

/** Where the map's name for a strip is too long for the tape, or says less than the field. The map calls this one
 *  "Information and manipulation", and it counts what is said about journalists: under the second word alone, the
 *  death of one stood there as manipulation (2026-12-27). */
const TAPE: Record<string, string> = {
  war: 'War',
  economy: 'Debt & work',
  power: 'Power',
  information: 'Information',
  ai: 'AI',
}

/** What is written on the tape for a channel. It is the channel's name everywhere on the page. */
export const tapeOf = (id: string, strip: string): string => TAPE[id] ?? strip.charAt(0) + strip.slice(1).toLowerCase()

/** How strongly the crowd's words show for its fader's position: as faint as the voices are quiet, and a
 *  little steeper than the fader, so that the floor is empty. */
export const inkOf = (position: number): number => position ** 2.6

/** How strongly a field's sentence shows: by how far it stands above its place in the record, because at rest the glass belongs
 *  to the crowd. Two thirds of the mix are enough for the whole of it: what can be heard clearly has to be read clearly. */
export const sentenceInk = (position: number, resting: number): number => Math.min(1, Math.max(0, inkOf(position) - inkOf(resting)) * 1.35)

/** Under this a sentence leaves the glass altogether, so the quiet ones do not pile up. */
export const INK_FLOOR = 0.03

/** How many sentences the glass has room for. With the crowd held down every field comes up at once. */
const SENTENCES = 4

/** The sentences that are shown: the loudest, in the order of the desk. */
export const loudest = <T extends { ink: number }>(said: readonly T[], most = SENTENCES): T[] => {
  if (said.length <= most) return [...said]
  const least = [...said].sort((a, b) => b.ink - a.ink)[most - 1]!.ink
  return said.filter((one) => one.ink >= least).slice(0, most)
}

/** What stays of the crowd's words when the ear is drawn from them entirely: enough to know that it is still talking. */
const CROWD_LEFT = 0.12
/** The ink at which they are gone: the crowd pulled back to about one percent leaves the glass to what it covered. */
const CROWD_GONE = 0.1
export const crowdInk = (position: number, focus: number): number =>
  (Math.max(0, inkOf(position) - CROWD_GONE) / (1 - CROWD_GONE)) * (1 - (1 - CROWD_LEFT) * focus)

/** Where an entry of the crowd stands along its row of the glass: 0 at the left edge, 1 at the right, always the same for
 *  the same words. Every voice has a row of its own, so no two can print over each other. */
export function driftOf(text: string): number {
  let h = 7
  for (const sign of text) h = (h * 31 + sign.codePointAt(0)!) >>> 0
  return (h % 997) / 996
}

/** Width of a character of the house grotesque and height of a line, both in the size of the type, and what is lost where
 *  lines break before the edge. */
const GLYPH = 0.56
export const LEADING = 1.2
const RAGGED = 0.86

/** The size of type, in pixels, at which a sentence should fill a box. A guess from its length, a pixel or two out: what is
 *  shown is measured in the browser and taken down from here (src/components/ducking/glass.ts). */
export function typeSize(characters: number, width: number, height: number, least = 13, most = 44): number {
  const fit = Math.sqrt((Math.max(0, width) * Math.max(0, height)) / (Math.max(1, characters) * GLYPH * LEADING)) * RAGGED
  return Math.floor(Math.min(most, Math.max(least, fit)))
}

/** How many segments a ladder of lights has. */
export const LIGHTS = 24
/** Lifts speech into the ladder's range. */
const LADDER_GAIN = 4.5
/** What a ladder loses in a second once the sound under it has stopped. */
const LADDER_FALL = 1.6

/** How far up its ladder an amplitude lights, 0 to 1, in whole segments. It rises at once and falls slowly. */
export function ladderOf(amplitude: number, before: number, seconds: number): number {
  return Math.max(Math.min(1, (Math.max(0, amplitude) * LADDER_GAIN) ** 0.5), before - seconds * LADDER_FALL, 0)
}
export const litOf = (ladder: number): number => Math.round(ladder * LIGHTS) / LIGHTS

/** A finger that rests this long beside a cap has taken the fader, and one that has moved this far has said what it wants. */
export const CLAIM_MS = 100
const SLOP = 6

/** What a finger means that came down beside the cap of a lying fader. The page scrolls the other way, so a swipe down the
 *  page must not throw a fader, and a hold must not be lost to a scroll. */
export function intentOf(along: number, across: number, ms: number): 'wait' | 'take' | 'scroll' {
  if (Math.max(Math.abs(along), Math.abs(across)) > SLOP) return Math.abs(along) >= Math.abs(across) ? 'take' : 'scroll'
  return ms >= CLAIM_MS ? 'take' : 'wait'
}

/** A filled lane across the record: the fields' joint share, day by day, scaled to its own peak. */
export function lanePath(shares: readonly number[], width: number, height: number): string {
  if (shares.length < 2) return ''
  const peak = Math.max(...shares) || 1
  const x = (i: number) => (i / (shares.length - 1)) * width
  const y = (v: number) => height - (v / peak) * (height - 2)
  const top = shares.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' L')
  return `M0 ${height} L${top} L${width} ${height}Z`
}
