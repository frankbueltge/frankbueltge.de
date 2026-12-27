import { describe, expect, it } from 'vitest'
import { roundProblems, type Round as ReadingRound } from '@/lib/reading/round'
import type { Round as DuckingRound } from '@/lib/ducking/round'
import { attentionWord, briefingProblems, QUIET_FROM, type Briefing, type BriefingMatter } from './briefing'
import { ATTENTION_DAYS, DESK_VOICES, leadOf, toDuckingRound, toReadingRound, withMatters, type WatchEntry } from './derive'
import { FIELD_IDS, type FieldId, type MapLine } from './map'
import round011 from '@/data/ducking/rounds/after-cycle-011.json'

const matter = (i: number): BriefingMatter => ({
  id: `matter-${i}`,
  title: `Matter number ${String.fromCharCode(96 + i)}`,
  short: `Matter ${String.fromCharCode(96 + i)}`,
  strip: `MATTER ${String.fromCharCode(64 + i)}`,
  gist: 'Something presses on the world, and here is why.',
  field: FIELD_IDS[i - 1]!,
  quiet_rank: i <= 3 ? i : null,
  terms: [`term${String.fromCharCode(96 + i)}`, 'other name'],
  lines: [
    { text: 'A count of 1,200 by 3 May.', say: 'A count of twelve hundred by the third of May.' },
    { text: 'A sentence with no figure in it.' },
  ],
  sources: [
    { label: 'A press report', url: 'https://example.org/report', kind: 'report' },
    { label: 'The agency', url: 'https://example.org/agency', kind: 'primary' },
  ],
})

const estimate = (i: number) => ({
  id: `estimate-${i}`,
  label: 'How large',
  matter: `matter-${i}`,
  question: 'How large is it?',
  kind: 'count' as const,
  unit: 'people',
  truth: 7000 + i,
  truth_label: 'about seven thousand',
  source: { label: 'The agency', url: 'https://example.org/agency' },
})

const line = (field: MapLine['field']): MapLine => ({
  field,
  state: 'A figure of 1,200 as of 2026.',
  as_of: '2026-10',
  direction: 'worse',
  compared_with: '1,000 in 2025',
  signals: 7,
  lines: [{ text: 'A figure of 1,200.', say: 'A figure of twelve hundred.' }],
  sources: [{ label: 'The agency', url: 'https://example.org/agency', kind: 'primary' }],
})

const briefing = (): Briefing => ({
  $contract: 'briefing/2',
  id: 'after-cycle-012',
  written: '2026-11-07',
  checked: { on: '2026-11-07', claims: 60, held: 50, corrected: 8, dropped: 2 },
  map: FIELD_IDS.map(line),
  matters: Array.from({ length: 9 }, (_, i) => matter(i + 1)),
  estimates: [estimate(1), estimate(2), estimate(3)],
  fallback: 'What is the first question?',
})

const readingTemplate = {
  $contract: 'third-reading-round/1',
  consent_version: '2026-10-31',
  question: 'Which of these two should the world act on first, in the coming year?',
  pairs_per_reading: 15,
  estimates_per_reading: 3,
} as ReadingRound

const duckingTemplate = {
  $contract: 'ducking-round/1',
  rest: { strip: 'THE CROWD', voices: ['af_sarah', 'am_eric'], seed: 11 },
} as DuckingRound

describe('a briefing as data', () => {
  it('passes when every rule is kept', () => {
    expect(briefingProblems(briefing())).toEqual([])
  })

  it('holds a briefing to the map from cycle 012 on, and the two before it not', () => {
    const b = briefing()
    delete b.map
    expect(briefingProblems(b).join()).toContain('fields in order')
    expect(briefingProblems({ ...briefing(), $contract: 'briefing/1' })).toContain('contract')
    const old = { ...b, id: 'after-cycle-011', $contract: 'briefing/1' as const }
    old.matters = old.matters.map(({ field: _, ...m }) => m)
    expect(briefingProblems(old)).toEqual([])
  })

  it('refuses a third matter in one field', () => {
    const b = briefing()
    for (const m of b.matters.slice(0, 3)) m.field = 'ai'
    expect(briefingProblems(b)).toContain('3 matters in ai, at most 2')
  })

  it('refuses a briefing that leaves out a field for the third time', () => {
    const b = briefing()
    b.matters = b.matters.filter((m) => m.field !== 'inequality')
    const earlier = [FIELD_IDS.filter((f) => f !== 'inequality'), FIELD_IDS.filter((f) => f !== 'inequality')]
    expect(briefingProblems(b, earlier)).toContain('inequality stayed empty twice and has to have a matter now')
    expect(briefingProblems(b, [earlier[0]!, FIELD_IDS])).toEqual([])
  })

  it('refuses a file nobody checked', () => {
    const b = briefing() as unknown as { checked: unknown }
    b.checked = null
    expect(briefingProblems(b as Briefing).join()).toContain('not checked')
  })

  it('refuses a check that does not add up', () => {
    const b = briefing()
    b.checked.held = 49
    expect(briefingProblems(b)).toContain('check does not add up')
  })

  it('refuses a matter with no primary source', () => {
    const b = briefing()
    b.matters[0]!.sources = [{ label: 'A press report', url: 'https://example.org/report', kind: 'report' }]
    expect(briefingProblems(b).join()).toContain('no primary source')
  })

  it('refuses a digit in what a voice is given', () => {
    const b = briefing()
    b.matters[1]!.lines[0] = { text: 'A count of 1,200.' }
    expect(briefingProblems(b).join()).toContain('a digit in what the voice is given')
  })

  it('refuses a gist that gives away an estimate', () => {
    const b = briefing()
    b.matters[0]!.gist = 'It has reached 7001 people.'
    expect(briefingProblems(b).join()).toContain('gives away 7001')
  })

  it('refuses a title that says how loud the web was', () => {
    const b = briefing()
    b.matters[0]!.title = 'A quiet matter'
    expect(briefingProblems(b).join()).toContain('how loud the web was')
  })

  it('holds the briefing to its size', () => {
    const b = briefing()
    b.matters = b.matters.slice(0, 7)
    expect(briefingProblems(b).join()).toContain('7 matters')
  })
})

describe('the one reading of attention', () => {
  it('is loud once a matter converged, whatever its count', () => {
    expect(attentionWord(0, 1)).toBe('loud')
  })

  it('is quiet from a fixed number of signals, and absent below it', () => {
    expect(attentionWord(QUIET_FROM, 0)).toBe('quiet')
    expect(attentionWord(QUIET_FROM - 1, 0)).toBe('absent')
  })
})

describe('what the site makes of a briefing', () => {
  const url = 'https://github.com/frankbueltge/research-ecology/blob/abc/briefings/after-cycle-012.md'

  it('makes a round of Third Reading that keeps every rule of a round', () => {
    expect(roundProblems(toReadingRound(briefing(), url, readingTemplate))).toEqual([])
  })

  it('keeps the question and the consent of the round before', () => {
    const r = toReadingRound(briefing(), url, readingTemplate)
    expect(r.question).toBe(readingTemplate.question)
    expect(r.consent_version).toBe(readingTemplate.consent_version)
  })

  it('reads attention over the thirty days to the briefing', () => {
    const { from, to } = toReadingRound(briefing(), url, readingTemplate).attention_window
    expect(to).toBe('2026-11-07')
    expect((Date.parse(to) - Date.parse(from)) / 86400000).toBe(ATTENTION_DAYS - 1)
  })

  it('seats every matter on the desk with a voice of its own, primary sources first', () => {
    const r = toDuckingRound(briefing(), url, duckingTemplate)
    expect(r.channels.map((c) => c.id)).toEqual(FIELD_IDS)
    expect(new Set(r.channels.map((c) => c.voice)).size).toBe(FIELD_IDS.length)
    expect(r.channels.at(-1)!.lines).toHaveLength(1) // a field with no matter still reads where it stands
    expect(r.channels[0]!.sources[0]!.label).toBe('The agency')
    expect(r.checked).toBe('2026-11-07')
    expect(r.rest.seed).toBe(12)
  })

  it('reads the map, then the first line of each matter and none of its later ones', () => {
    const b = briefing()
    b.matters[0]!.lines[0] = { text: 'A count of 1,300 by 3 May.', say: 'A count of thirteen hundred by the third of May.' }
    b.matters[1]!.field = b.matters[0]!.field
    b.matters[1]!.lines[0] = { text: 'A first line with no figure.' }
    const [first] = toDuckingRound(b, url, duckingTemplate).channels
    expect(first!.lines.map((l) => l.text)).toEqual(['A figure of 1,200.', 'A count of 1,300 by 3 May.', 'A first line with no figure.'])
    expect(first!.lines[1]!.say).toBe('A count of thirteen hundred by the third of May.')
  })

  it('does not read a matter the map has told already, and names no source for it', () => {
    const b = briefing()
    b.matters[0]!.sources.push({ label: 'The matter alone', url: 'https://example.org/matter', kind: 'primary' })
    const [first] = toDuckingRound(b, url, duckingTemplate).channels // both lead with 1,200
    expect(first!.lines.map((l) => l.text)).toEqual(['A figure of 1,200.'])
    expect(first!.sources.map((s) => s.label)).toEqual(['The agency'])
  })

  it('knows a line by the figure it leads with, and by its date only where it holds no figure', () => {
    expect(leadOf('For 2023, UNCTAD counts 3.7 billion people in 51 developing countries.')).toBe('3.7')
    expect(leadOf('The 2026 humanitarian appeals were 48.5% funded on 24 December.')).toBe('48.5')
    expect(leadOf('WHO estimates 634,000 deaths from malaria in 2025, about 6,000 more than in 2024.')).toBe('634,000')
    expect(leadOf('On 21 December 2026 the IPC projected Famine in three areas before the end of March 2027.')).toBe('21 December 2026')
    expect(leadOf('From 18 to 21 December 2026 the ERA5 series stood 1.64 above it.')).toBe('1.64')
    expect(leadOf('For the 16th year in a row it fell, in 38 countries.')).toBe('38')
    expect(leadOf('It says the actual figures are likely to be higher.')).toBeNull()
  })

  it('gives every field a voice of its own, and the eleven the voices they had', () => {
    expect(Object.keys(DESK_VOICES).sort()).toEqual([...FIELD_IDS].sort())
    expect(new Set(Object.values(DESK_VOICES)).size).toBe(FIELD_IDS.length)
    for (const c of round011.channels) expect(DESK_VOICES[c.id as FieldId], c.id).toBe(c.voice)
  })

  it('adds a new matter to the watchlist and leaves a known one alone', () => {
    const known: WatchEntry = { added: '2026-10-25', aliases: ['terma'], note: '', origin: 'editorial', slug: 'x', term: 'X', wikipedia_article: null }
    const list = withMatters(briefing(), [known])
    expect(list[0]).toBe(known)
    expect(list.map((e) => e.slug)).not.toContain('matter-1')
    expect(list.map((e) => e.slug)).toContain('matter-2')
    expect(list.at(-1)!.origin).toBe('editorial')
  })

  it('does not add the same matter twice', () => {
    const once = withMatters(briefing(), [])
    expect(withMatters(briefing(), once)).toEqual(once)
  })
})
