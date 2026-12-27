// src/lib/comma/looks.ts — the three pictures of Comma and how the page chooses between them (2026-12-28). Pure.
//
// One broadcast, drawn in three ways: as a score that writes itself, as a world of blinds, as the dial of a receiver.
// They show the same marks at the same moment, so a visitor may change between them while the sound plays on. The choice
// stands in the address (/comma#radio), so a link can lead to a picture; nothing about it is stored.

export const LOOKS = ['score', 'world', 'radio'] as const
export type Look = (typeof LOOKS)[number]

/** The picture an address asks for: "#radio", or nothing the page knows. */
export function lookOf(hash: string): Look | null {
  const name = hash.replace(/^#/, '').toLowerCase()
  return LOOKS.find((look) => look === name) ?? null
}

/** Each picture is laid out twice, for a wide box and for a phone held upright. */
export type Format = 'wide' | 'tall'
/** Below this width of the picture's own box (px) it takes the tall layout. src/styles/comma.css hides the other one by
 *  the same number until a script has measured the box. */
export const TALL_BELOW = 640
export const formatFor = (width: number): Format => (width < TALL_BELOW ? 'tall' : 'wide')
