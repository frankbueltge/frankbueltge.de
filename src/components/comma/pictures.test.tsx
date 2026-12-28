// The three pictures of Comma as markup, before any script: every place in them is tested with the libraries that
// compute it (src/lib/comma/*.test.ts); here it is what a reader, a keyboard and the site's own rules need of them.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { COMMA } from '@/config/comma-wording'
import { bellAt, markAt, previewFixture, stationsFixture, T0 } from '@/lib/comma/fixture'
import { LOOKS, type Format, type Look } from '@/lib/comma/looks'
import type { Mark, Turn } from '@/lib/comma/mark'
import { OPENS } from '@/lib/comma/tiles'

import CommaStage from './CommaStage'
import Legend from './Legend'
import { markName, soundedBy, type PictureProps } from './picture'
import Radio from './Radio'
import Score from './Score'
import World from './World'

const { stage, legend } = COMMA.island
const TAPE: Turn[] = [{ at: T0, source: 'tape', shift: 0 }]
const TESTS = new Map([['IR', 900], ['RU', 4000], ['US', 60_000], ['DE', 9000]])

const draw = (look: Look, over: Partial<PictureProps> = {}): string => {
  const shared: PictureProps = {
    id: 'x',
    format: 'wide',
    width: 1200,
    dots: 2,
    now: T0 + 215_000,
    marks: previewFixture.marks,
    turns: TAPE,
    frozen: false,
    still: false,
    painter: { current: null },
    label: stage.labels[look],
    words: stage.marks,
    ...over,
  }
  return renderToStaticMarkup(
    look === 'world' ? (
      <World {...shared} tests={TESTS} counted="19 December 2026" own={stage.world} />
    ) : look === 'radio' ? (
      <Radio {...shared} stations={stationsFixture} day={null} own={stage.radio} />
    ) : (
      <Score {...shared} day={null} own={stage.score} />
    ),
  )
}
const FORMATS: [Format, number][] = [['wide', 1200], ['tall', 358]]
const cases = LOOKS.flatMap((look) => FORMATS.map(([format, width]) => [look, format, width] as const))

/** the opening tags of the links a reader or a pointer can meet */
const links = (html: string): string[] => html.match(/<a [^>]*>/g) ?? []
const spoken = (html: string): string[] => links(html).filter((a) => !a.includes('aria-hidden'))

describe.each(cases)('%s, %s', (look, format, width) => {
  const html = draw(look, { format, width })

  it('is the same every time, has no style attribute and no colour of its own', () => {
    expect(draw(look, { format, width })).toBe(html)
    expect(html).not.toMatch(/\sstyle=/)
    expect(html).not.toMatch(/(?:fill|stroke|stop-color|color)="#/i)
    expect(html).not.toContain('NaN')
    expect(html).not.toContain('undefined')
  })

  it('says what it is to whoever cannot see it, and that it is a recording', () => {
    expect(html).toContain(`aria-label="${stage.labels[look]}"`)
    expect(html).toContain('recording')
    expect(html).toContain('20 Dec')
  })

  it('has a link for every mark in it, with a name, leading out safely and never to anything but OONI', () => {
    const all = links(html)
    expect(all.length).toBeGreaterThan(look === 'radio' ? 1 : 25)
    for (const a of all) {
      expect(a).toMatch(/href="https:\/\/explorer\.ooni\.org\/(m|country)\//)
      expect(a).toContain('rel="noopener noreferrer"')
      expect(a).toContain('target="_blank"')
      expect(a).toMatch(/aria-label="[^"]{6,}"/)
    }
    expect(html.match(/<title>/g)).toHaveLength(spoken(html).length)
  })

  it('is one picture while it runs, and a group of links once it is held', () => {
    expect(html).toContain('role="img"')
    for (const a of links(html)) expect(a).toContain('tabindex="-1"')
    const held = draw(look, { format, width, frozen: true })
    expect(held).toContain('role="group"')
    expect(spoken(held).some((a) => a.includes('tabindex'))).toBe(false)
    // the second ways to the same entry stay out of the keyboard's way
    for (const a of links(held)) if (a.includes('aria-hidden')) expect(a).toContain('tabindex="-1"')
  })

  it('is drawn without a sound, without a source and at the very first moment', () => {
    for (const empty of [draw(look, { format, width, marks: [], turns: [] }), draw(look, { format, width, now: T0, marks: [bellAt(3)] })]) {
      expect(empty).toContain('<svg')
      expect(empty).not.toContain('NaN')
      expect(empty).not.toContain('explorer.ooni.org/m/')
    }
  })
})

describe('what a mark is called', () => {
  const words = stage.marks
  it('who, what, which kind, proof or suspicion, and when it was measured', () => {
    expect(markName(bellAt(7, { cc: 'RU', host: 'dw.com' }), words)).toBe('Russia · dw.com · politics, news, rights · blockpage · 20 December 2026, 12:10:07 UTC')
    expect(markName(markAt(9, { cc: 'IR', g: 6, what: 'Signal' }), words)).toBe('Iran · Signal · messengers · suspicion · 20 December 2026, 12:10:09 UTC')
  })
  it('and how many have sounded by a moment', () => {
    const marks = [1, 2, 2, 5].map((s) => markAt(s))
    expect([0, 1, 2, 4, 5, 9].map((s) => soundedBy(marks, T0 + s * 1000))).toEqual([0, 1, 3, 3, 4, 4])
  })
})

describe('the score', () => {
  it('writes an outlet’s name under a blockpage, and none under a suspicion', () => {
    const html = draw('score', { now: T0 + 30_000, marks: [bellAt(5, { host: 'dw.com' }), markAt(15, { host: 'bbc.com' })] })
    expect(html).toMatch(/<text[^>]*class="cm-lyric">dw\.com<\/text>/)
    expect(html).not.toMatch(/class="cm-lyric">bbc\.com/)
  })
  it('writes no time and no held chord where this listener was not yet there', () => {
    const early = draw('score', { now: T0 + 5000, marks: [], turns: [{ at: T0, source: 'live', shift: 0 }] })
    expect(early.match(/class="cm-stamp"/g)).toHaveLength(1)
    expect(early.match(/cm-held/g)).toHaveLength(8)
  })
})

describe('the world', () => {
  const marks: Mark[] = [bellAt(10, { cc: 'RU', host: 'dw.com' }), markAt(12, { cc: 'QQ' })]
  it('names the outlet beside the blind that shut, and lets it go', () => {
    expect(draw('world', { now: T0 + 12_000, marks })).toContain('dw.com</text>')
    expect(draw('world', { now: T0 + 30_000, marks })).not.toContain('dw.com</text>')
    expect(draw('world', { now: T0 + (11 + OPENS) * 1000, marks })).not.toContain('cm-shut')
  })
  it('shows a country nobody counted that day, and a code no tile was made for', () => {
    const html = draw('world', { now: T0 + 13_000, marks })
    expect(html).toContain('QQ · politics, news, rights · suspicion')
    expect(html).toContain('North Korea · no test counted on 19 December 2026')
    expect(html).toContain('United States · 60,000 tests counted on 19 December 2026')
  })
})

describe('the radio', () => {
  it('tells proof from suspicion by a sign as well as by colour', () => {
    const at = { now: T0 + 6000, turns: TAPE }
    const bell = draw('radio', { ...at, marks: [bellAt(5, { cc: 'RU' })] })
    const comma = draw('radio', { ...at, marks: [markAt(5, { cc: 'RU' })] })
    const sign = (html: string): string => /<g data-live="[^"]*".*?<path d="([^"]+)"/s.exec(html)![1]!
    expect(bell).toContain('cm-lit cm-burning')
    expect(comma).not.toContain('cm-burning')
    expect(sign(bell)).not.toBe(sign(comma))
  })
  it('lets every printed name be followed: to its last entry, or to the country’s page', () => {
    const html = draw('radio', { now: T0 + 60_000, marks: [markAt(5, { cc: 'RU' })] })
    expect(html).toContain('Russia · politics, news, rights · suspicion')
    expect(html).toContain('Iran · politics, news, rights · OONI’s page on the country')
    expect(links(html).filter((a) => a.includes('data-lit'))).toHaveLength(0)
    expect(links(draw('radio', { now: T0 + 6000, marks: [markAt(5, { cc: 'RU' }), markAt(5, { cc: 'NP' })] })).filter((a) => a.includes('data-lit'))).toHaveLength(2)
  })
  it('lights a country that is not printed on the band below the scale', () => {
    const html = draw('radio', { now: T0 + 6000, marks: [markAt(5, { cc: 'NP' })] })
    expect(html).toMatch(/>Nepal<\/text>/)
  })
})

describe('the legend', () => {
  const show = (look: Look): string => renderToStaticMarkup(<Legend look={look} words={legend} day="19 December 2026" id="x" />)
  it.each(LOOKS)('%s: explains every sign of its picture, and only of its own', (look) => {
    const html = show(look)
    for (const text of Object.values(legend[look])) expect(html).toContain(text)
    for (const other of LOOKS) if (other !== look) for (const text of Object.values(legend[other])) expect(html).not.toContain(text)
    expect(html).toContain(legend.recording)
    expect(html).toContain('The counts in use are those of 19 December 2026 (UTC).')
    expect(html).not.toMatch(/\sstyle=/)
  })
  it('names the kinds of page where they wear a colour, and numbers the tones on the staff', () => {
    expect(show('score').match(/cm-pitch-number/g)).toHaveLength(8)
    for (const look of ['score', 'world'] as const) {
      expect(show(look).match(/cm-dot cm-k[012n]/g)).toHaveLength(8)
      expect(show(look)).toContain('ways around a block')
    }
    expect(show('radio')).not.toContain('cm-dot')
  })
})

describe('the stage before a script has measured it', () => {
  const show = (look: Look, preview: typeof previewFixture | null): string =>
    renderToStaticMarkup(<CommaStage id="x" look={look} live={null} preview={preview} stations={stationsFixture} frozen={false} shown={{ current: { picture: 0, list: 0 } }} words={stage} />)
  it('stands there in both layouts, reachable with the keyboard, and one of the two is hidden by the stylesheet', () => {
    const html = show('score', previewFixture)
    expect(html).toContain('cm-for-wide')
    expect(html).toContain('cm-for-tall')
    expect(html.match(/role="group"/g)).toHaveLength(2)
    expect(html).toContain(stage.hint)
    // two pictures on one page: no id may stand there twice
    const ids = [...show('radio', previewFixture).matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBeGreaterThan(4)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('is an empty sheet when the house has no recording', () => {
    for (const look of LOOKS) expect(show(look, null)).not.toContain('NaN')
    expect(show('score', null)).not.toContain('explorer.ooni.org')
  })
})
