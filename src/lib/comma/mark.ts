// src/lib/comma/mark.ts — one thing that sounded in Comma: a bell for a blockpage, a comma for a suspicion; what was
// playing when; and how long the page remembers it. Pure.
//
// Everything here stands on the broadcast's own clock, in milliseconds (src/lib/comma/clock.ts). Until 2026-12-28 a mark
// stood on the clock of the sound card, which begins anew with every listening and stops while a computer sleeps.

import { BLOCK_MS } from './clock'
import { hostOf } from './ooni'
import { entryLink } from './links'
import type { Planned } from './plan'
import { testLabel } from './voices'

export interface Mark {
  key: string
  /** the running number among what the list shows; -1 for a sound too faint to be listed, or one that was over before
   *  this listener came (src/lib/comma/feed.ts) */
  n: number
  /** the moment of the broadcast it sounds at */
  at: number
  /** when the test was run: the same moment for a live block, an earlier day for a recorded one */
  utc: number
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

/** Below this weight a suspicion is barely audible, so the pictures draw it faint and the list leaves it out. */
export const AUDIBLE_WEIGHT = 0.25

/** Machines that serve pages for many others: a name like that says nothing about what was blocked. */
const SERVERS = /(^|\.)(cloudfront\.net|amazonaws\.com|akamaized\.net|fastly\.net|azureedge\.net|duckdns\.org)$/

/** Only a news outlet is named; never a personal page, never porn or gambling (src/lib/comma/links.ts). */
export function outletOf(site: string): string {
  const host = site ? hostOf(site) : ''
  return SERVERS.test(host) ? '' : host
}

/** A planned sound as a mark. `shift` leads from the broadcast to the time the tests were run. */
export function markOf(item: Planned, place: { key: string; n: number; slot: number; shift: number }): Mark {
  const host = outletOf(item.site)
  return {
    key: place.key,
    n: place.n,
    at: item.at,
    utc: item.at + place.shift,
    slot: place.slot,
    g: item.row,
    kind: item.state === 'confirmed' ? 'bell' : 'comma',
    what: testLabel(item.test),
    cc: item.cc,
    w: item.weight,
    seconds: item.seconds,
    host,
    entry: entryLink(item.uid),
    site: host ? item.site : null,
  }
}

/** Whether the list tells of a sound. */
export const isListed = (item: Planned): boolean => item.state === 'confirmed' || item.weight >= AUDIBLE_WEIGHT

/** From `at` on, the broadcast plays from this source; 'none' is a stretch this page missed: the computer slept, or no
 *  block came. */
export interface Turn {
  at: number
  source: 'live' | 'tape' | 'none'
  /** from the broadcast to the time the tests were run, in milliseconds; 0 while it is live */
  shift: number
}

/** What plays at a moment: the last turn before it, or the first one for a moment before all of them. */
export const turnAt = (turns: readonly Turn[], at: number): Turn | null => turns.findLast((t) => t.at <= at) ?? turns[0] ?? null

/** The five minutes that are playing at a moment: where they come from, and when their tests were run. Null before the
 *  first turn and in a stretch the page missed. */
export function slotAt(turns: readonly Turn[], at: number): { source: 'live' | 'tape'; from: number } | null {
  const turn = turns.length && at >= turns[0]!.at ? turnAt(turns, at) : null
  if (!turn || turn.source === 'none') return null
  return { source: turn.source, from: Math.floor(at / BLOCK_MS) * BLOCK_MS + turn.shift }
}

/** The longest stretch a picture shows: the wide page of the score. */
export const SHOWN_MS = 300_000
/** A sound is remembered for as long as a picture may show it and a little longer. */
export const REMEMBERED_MS = SHOWN_MS + 45_000

/** The turns that still matter to a picture that shows the moment `picture`: what plays from the beginning of its page. */
export function turnsSince(turns: readonly Turn[], picture: number): Turn[] {
  const first = turns.findLastIndex((t) => t.at <= picture - REMEMBERED_MS)
  return turns.slice(Math.max(0, first))
}

/** The marks that may not be forgotten yet: the recent ones by the sound's clock, and whatever a held picture or list
 *  still shows. `picture` and `list` are the moments those two show; held, they stand still while the sound goes on, and
 *  a picture must not lose its marks one by one. `size` is the number of places in the list. */
export function remembered(marks: readonly Mark[], clock: { sound: number; picture: number; list: number }, size: number): Mark[] {
  const newest = marks.reduce((n, m) => (m.at <= clock.list ? Math.max(n, m.n) : n), -1)
  const end = (m: Mark): number => m.at + m.seconds * 1000
  return marks.filter(
    (m) =>
      end(m) > clock.sound - REMEMBERED_MS ||
      (m.at <= clock.picture && end(m) >= clock.picture - SHOWN_MS) ||
      (m.n >= 0 && m.n <= newest && m.n > newest - size),
  )
}
