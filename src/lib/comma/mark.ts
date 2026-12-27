// src/lib/comma/mark.ts — one thing that sounded in Comma: a bell for a blockpage, a comma for a suspicion.

export interface Mark {
  key: string
  /** the running number among what the list shows; -1 for a sound too faint to be listed (src/lib/comma/feed.ts) */
  n: number
  /** audio-clock seconds */
  t: number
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
