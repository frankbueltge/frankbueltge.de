// src/lib/briefing/derive.ts — what the site makes of a briefing (2026-11-01). Pure: files in, files out.
//
// A new briefing reaches three places by itself: a round of Third Reading, a round of Ducking and new
// seeds on Common Ground's watchlist. Each keeps what is its own: Third Reading its question and its
// consent, Ducking its crowd and its fixed channels, the watchlist everything already on it.
import type { Round as ReadingRound } from '@/lib/reading/round'
import type { Round as DuckingRound } from '@/lib/ducking/round'
import type { Briefing, BriefingLine, BriefingMatter } from './briefing'
import { FIELDS, type FieldId } from './map'

/** The days of Common Ground a round of Third Reading reads attention over. */
export const ATTENTION_DAYS = 30

/** One voice per field, each used once. By field since 2026-11-02, when two fields joined the map: given by
 *  place, the voice of every field after them would have moved, and a fader is to sound the same from round to
 *  round. The eleven keep the voices of the round after cycle 011. */
export const DESK_VOICES: Readonly<Record<FieldId, string>> = {
  war: 'af_heart', hunger: 'bm_george', poverty: 'af_nicole', economy: 'bf_lily', inequality: 'bf_emma', power: 'am_michael',
  climate: 'af_bella', nature: 'bm_daniel', health: 'am_puck', displacement: 'af_aoede', democracy: 'am_fenrir',
  information: 'bm_fable', ai: 'af_sarah',
}

export interface WatchEntry {
  added: string
  aliases: string[]
  note: string
  origin: string
  slug: string
  term: string
  wikipedia_article: string | null
}

const daysBefore = (day: string, days: number): string => {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString().slice(0, 10)
}

const title = (b: Briefing): string => `Briefing after cycle ${b.id.slice(-3)} — what the world is pressing on`

/** A round of Third Reading: the briefing's matters and estimates under the template's question. */
export function toReadingRound(b: Briefing, url: string, template: ReadingRound): ReadingRound {
  return {
    $contract: template.$contract,
    id: b.id,
    briefing: { title: title(b), written: b.written, url },
    attention_window: { from: daysBefore(b.written, ATTENTION_DAYS - 1), to: b.written },
    consent_version: template.consent_version,
    question: template.question,
    pairs_per_reading: Math.min(template.pairs_per_reading, (b.matters.length * (b.matters.length - 1)) / 2),
    estimates_per_reading: Math.min(template.estimates_per_reading, b.estimates.length),
    matters: b.matters.map((m) => ({
      id: m.id,
      short: m.short,
      title: m.title,
      gist: m.gist,
      quiet_rank: m.quiet_rank,
      terms: m.terms,
      ...(m.exclude ? { exclude: m.exclude } : {}),
    })),
    estimates: b.estimates,
  }
}

const MONTH = '(?:January|February|March|April|May|June|July|August|September|October|November|December)'
const DATES = new RegExp(`\\b\\d{1,2}(?:(?: to | and |–)\\d{1,2})? ${MONTH}(?: \\d{4})?\\b|\\b(?:19|20)\\d{2}\\b`, 'g')

/** What a line leads with: its first number that is no date or, where it holds none, its first date. */
export function leadOf(text: string): string | null {
  const figure = /(?<![\p{L}\d.,])\d+(?:[.,]\d+)*(?![\p{L}\d])/u.exec(text.replace(DATES, ' '))?.[0]
  return figure ?? text.match(DATES)?.[0] ?? null
}

/** The matters a field's voice reads: those the map has not told already. A matter whose first line leads with
 *  a figure one of the map's lines leads with is the same news twice. */
const untold = (map: readonly BriefingLine[], matters: readonly BriefingMatter[]): BriefingMatter[] => {
  const told = new Set(map.map((l) => leadOf(l.text)))
  return matters.filter((m) => {
    const lead = leadOf(m.lines[0]!.text)
    return lead === null || !told.has(lead)
  })
}

/** A round of Ducking: one channel per field of the map, the same from round to round, so that a fader can be
 *  read across time. Its voice reads where the field stands, in the map's own lines, then the first line of each
 *  of the briefing's matters in it. Primary sources first.
 *
 *  Until 2026-12-27 a voice read every line of every matter. The briefings nearly doubled in five weeks, from ten
 *  minutes of speech to twenty, and the round after cycle 015 was the last one light enough to land. Read this way a
 *  voice has five lines at most, whatever a briefing grows to, and nobody holds a fader for longer. A matter's later
 *  lines lean on its first ("Of these …"), so none of them is ever read without it. */
export function toDuckingRound(b: Briefing, url: string, template: DuckingRound): DuckingRound {
  return {
    $contract: template.$contract,
    id: b.id,
    briefing: { title: title(b), written: b.written, url },
    checked: b.checked.on,
    channels: FIELDS.map((f) => {
      const line = b.map?.find((l) => l.field === f.id)
      const matters = untold(line?.lines ?? [], b.matters.filter((m) => m.field === f.id))
      const sources = [...(line?.sources ?? []), ...matters.flatMap((m) => m.sources)]
      return {
        id: f.id,
        strip: f.strip,
        title: f.name,
        terms: [...f.terms],
        ...('exclude' in f ? { exclude: [...f.exclude] } : {}),
        ...('requires' in f ? { requires: [...f.requires] } : {}),
        voice: DESK_VOICES[f.id],
        lines: [...(line?.lines ?? []), ...matters.map((m) => m.lines[0]!)],
        sources: sources
          .filter((s, n) => sources.findIndex((o) => o.url === s.url) === n)
          .sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'primary' ? -1 : 1))
          .map(({ label, url: href }) => ({ label, url: href })),
      }
    }),
    rest: { ...template.rest, seed: Number(b.id.slice(-3)) },
  }
}

/** The watchlist with the briefing's matters added. A matter already on it is left as it is. */
export function withMatters(b: Briefing, list: readonly WatchEntry[]): WatchEntry[] {
  const known = new Set(list.flatMap((e) => [e.slug, e.term.toLowerCase(), ...e.aliases.map((a) => a.toLowerCase())]))
  const added = b.matters
    .filter((m) => !known.has(m.id) && !m.terms.some((t) => known.has(t.toLowerCase())))
    .map((m) => ({
      added: b.written,
      aliases: m.terms.slice(1),
      note: `Editorial seed, ${b.written}: a matter of the ecology's briefing after cycle ${b.id.slice(-3)} (${m.short}).`,
      origin: 'editorial',
      slug: m.id,
      term: m.terms[0]!,
      wikipedia_article: null,
    }))
  return [...list, ...added]
}
