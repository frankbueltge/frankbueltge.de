// src/components/comma/picture.ts — what the three pictures of Comma share: what they are handed, how they name a mark,
// and how their moving parts are moved (2026-12-28).
//
// React draws what stands in a picture, a few times a second and at every new mark. What moves in between, a pen, a
// needle, the beat of two tones, is set by one loop in CommaStage.tsx, which calls the picture's painter in every frame.
import type * as React from 'react'

import { countryName } from '@/lib/comma/countries'
import { dayWords, hhmmss } from '@/lib/comma/clock'
import type { Format } from '@/lib/comma/looks'
import type { Mark, Turn } from '@/lib/comma/mark'
import { rowName } from '@/lib/comma/voices'

/** Sets everything that moves to a moment of the broadcast. */
export type Painter = (now: number) => void

export interface MarkWords {
  blockpage: string
  suspicion: string
  /** what a mark leads to */
  entry: string
}

export interface PictureProps {
  id: string
  format: Format
  /** the width of the picture's box in px */
  width: number
  /** dots of the screen to a px */
  dots: number
  /** the moment shown at the last redraw, and the marks and sources up to then and a little beyond */
  now: number
  marks: readonly Mark[]
  turns: readonly Turn[]
  /** held by the visitor: every mark can be reached with the keyboard */
  frozen: boolean
  /** nothing may move: the visitor has asked for less motion */
  still: boolean
  painter: React.RefObject<Painter | null>
  /** what the picture is, for whoever cannot see it */
  label: string
  words: MarkWords
}

/** "Iran · dailymail.co.uk · politics, news, rights · blockpage · 20 December 2026, 18:12:31 UTC" */
export const markName = (m: Mark, words: MarkWords): string =>
  [countryName(m.cc), m.host || m.what, rowName(m.g), m.kind === 'bell' ? words.blockpage : words.suspicion, `${dayWords(m.utc)}, ${hhmmss(m.utc)} UTC`]
    .filter(Boolean)
    .join(' · ')

/** How many of the marks, which come in the order they sound, have sounded by `now`. */
export function soundedBy(marks: readonly Mark[], now: number): number {
  let from = 0
  let to = marks.length
  while (from < to) {
    const middle = (from + to) >> 1
    if (marks[middle]!.at <= now) from = middle + 1
    else to = middle
  }
  return from
}

/** A link to an OONI entry, as every picture sets it. `keyboard` decides whether tabbing reaches it: only in a held
 *  picture, because in a running one the marks come and go. */
export const linkTo = (href: string, name: string, keyboard: boolean) =>
  ({ href, target: '_blank', rel: 'noopener noreferrer', className: 'cm-link', 'aria-label': name, tabIndex: keyboard ? undefined : -1 }) as const

export const at2 = (v: number): number => Math.round(v * 100) / 100
