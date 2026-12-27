// What a visitor can click in Comma while it plays (2026-12-27): every mark of the running score, every line of the
// list. Rendered on the server, so what is a link here is a link in the page.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { places } from '@/lib/comma/feed'
import type { Mark } from '@/lib/comma/mark'
import { layoutFor } from '@/lib/comma/score'

import CommaFeed from './CommaFeed'
import CommaMarks from './CommaMarks'

const ENTRY = 'https://explorer.ooni.org/m/'
const mark = (n: number, over: Partial<Mark> = {}): Mark => ({
  key: `m${n}`,
  n,
  t: 90 + n,
  slot: 0,
  g: 0,
  kind: 'bell',
  what: '',
  cc: 'IR',
  w: 1,
  seconds: 0,
  host: '',
  entry: `${ENTRY}${n}`,
  site: null,
  ...over,
})
const MARKS = [
  mark(0, { host: 'bbc.com', site: 'https://bbc.com/' }),
  mark(1, { kind: 'comma', seconds: 4, w: 0.8, g: 2, cc: 'BR' }),
  mark(2, { kind: 'comma', seconds: 3, w: 0.1, g: 3, cc: 'US', n: -1 }),
  mark(3, { kind: 'comma', seconds: 9, w: 0.9, g: 6, cc: 'RU', what: 'Telegram' }),
]
const score = (marks: readonly Mark[], frozen: boolean, width = 1000): string =>
  renderToStaticMarkup(
    <svg>
      <CommaMarks l={layoutFor(width)} now={100} marks={marks} frozen={frozen} entry="OONI entry" />
    </svg>,
  )
const links = (html: string): string[] => html.match(/<a [^>]*>/g) ?? []
const targets = (html: string): string[] => links(html).map((a) => a.match(/href="([^"]+)"/)![1]!)

describe('the marks of the running score', () => {
  for (const width of [358, 1000]) {
    it(`each lead to their own entry, faint or loud, frozen or not (box of ${width})`, () => {
      for (const frozen of [false, true]) {
        const html = score(MARKS, frozen, width)
        expect([...new Set(targets(html))].sort()).toEqual([0, 1, 2, 3].map((n) => `${ENTRY}${n}`))
        expect(html.match(/class="cm-hit"/g)).toHaveLength(4)
      }
    })
  }

  it('name the country, the outlet, the kind and what a deeper voice is about', () => {
    const html = score(MARKS, false)
    expect(html).toContain('aria-label="IR · bbc.com · politics, news, rights · OONI entry"')
    expect(html).toMatch(/aria-label="RU · [^"]*Telegram · OONI entry"/)
  })

  it('answer a pointer only while the score runs, and the keyboard once each when it is frozen', () => {
    expect(links(score(MARKS, false)).every((a) => a.includes('tabindex="-1"'))).toBe(true)
    const reachable = links(score(MARKS, true)).filter((a) => !a.includes('tabindex="-1"'))
    expect(reachable).toHaveLength(4)
    expect(reachable.every((a) => a.includes('aria-label='))).toBe(true)
  })

  it('open beside the piece, so the sound plays on', () => {
    for (const a of links(score(MARKS, false))) expect(a).toMatch(/target="_blank" rel="noopener noreferrer"/)
  })

  it('stay a mark without a link where the row gave no usable id', () => {
    const html = score([mark(5, { entry: null })], false)
    expect(links(html)).toEqual([])
    expect(html).toContain('<polygon')
  })

  it('never run a second label into the name of the next row on a phone', () => {
    const two = [mark(0, { host: 'bbc.co.uk' }), mark(1, { t: 90, host: 'meduza.io', cc: 'RU' })]
    expect(score(two, false, 358).match(/<text/g)).toHaveLength(1)
    expect(score(two, false, 1000).match(/<text/g)).toHaveLength(2)
  })
})

describe('the list of what was just heard', () => {
  const feed = (marks: readonly Mark[], size = 5): string =>
    renderToStaticMarkup(<CommaFeed board={places(marks, size)} words={{ blockpage: 'blockpage', suspicion: 'suspicion', entry: 'OONI entry' }} />)

  it('has every line at its place, the written ones with their entry, the country and the outlet', () => {
    const html = feed(MARKS)
    expect(html.match(/<li /g)).toHaveLength(5)
    expect(targets(html)).toEqual([
      'https://explorer.ooni.org/country/IR',
      'https://bbc.com/',
      `${ENTRY}0`,
      'https://explorer.ooni.org/country/BR',
      `${ENTRY}1`,
      'https://explorer.ooni.org/country/RU',
      `${ENTRY}3`,
    ])
  })

  it('leaves out what is too faint to be told apart by ear', () => {
    expect(feed(MARKS)).not.toContain('/country/US')
  })

  it('says who and what first, then what happened', () => {
    const text = feed(MARKS)
      .split('<li ')
      .slice(1)
      .map((line) => line.replace(/^[^>]*>/, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|'))
    expect(text[0]).toMatch(/IR\|? · \|?bbc\.com\|blockpage · politics, news, rights/)
    expect(text[3]).toMatch(/RU\|? · Telegram\|suspicion · messengers/)
  })

  it('marks the newest line and carries no style attribute', () => {
    const html = feed(MARKS)
    expect(html.match(/data-age="0"/g)).toHaveLength(1)
    expect(html).not.toMatch(/\sstyle=/)
    expect(score(MARKS, true)).not.toMatch(/\sstyle=/)
  })
})
