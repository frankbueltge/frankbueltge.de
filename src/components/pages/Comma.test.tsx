// Comma's server render is the floor of a live work with no archive: before a click, a page of the score, the buttons, the
// choice of pictures and the legend are real markup, never a style attribute (the CSP would drop it), never a hex.
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { COMMA } from '@/config/comma-wording'
import { previewFixture, stationsFixture } from '@/lib/comma/fixture'
import { GROUPS } from '@/lib/comma/groups'
import { LOOKS } from '@/lib/comma/looks'
import { VOICES } from '@/lib/comma/voices'

import Comma, { type CommaWording } from './Comma'

const wording: CommaWording = COMMA.island
const render = (preview: typeof previewFixture | null = previewFixture) =>
  renderToStaticMarkup(<Comma wording={wording} id="comma-room" preview={preview} stations={stationsFixture} />)

describe('Comma, rendered on the server (nothing has sounded yet)', () => {
  it('is deterministic', () => {
    expect(render()).toBe(render())
  })

  it('has the button, says that it is silent and what the picture is', () => {
    const html = render()
    expect(html).toContain('>Listen<')
    expect(html).toContain('Silent until you press listen. What you see is a recording of 20 December 2026.')
    expect(html).toContain(COMMA.island.feedEmpty)
  })

  it('opens with the score and offers the two others', () => {
    const html = render()
    const choice = LOOKS.map((look) => new RegExp(`<button type="button" class="cm-look" aria-pressed="(true|false)">${COMMA.island.looks[look]}</button>`).exec(html)?.[1])
    expect(choice).toEqual(['true', 'false', 'false'])
    expect(html).toContain('cm-picture cm-score')
    expect(html).toContain(COMMA.island.stage.labels.score)
  })

  it('carries its legend before anything sounds, with a colour key for every kind of page', () => {
    const html = render()
    for (const g of GROUPS) expect(html).toContain(g.name)
    for (const v of VOICES) expect(html).toContain(v.name)
    expect(html).toContain(COMMA.island.legend.heading)
    expect(html).toContain(COMMA.island.legend.score.blockpage)
    expect(html).toContain(COMMA.island.legend.recording)
    expect(html).toContain(COMMA.island.legend.deep)
    // the day the counts are from is data: the island reads it from the committed file
    expect(html).toMatch(/The counts in use are those of \d{1,2} [A-Z][a-z]+ \d{4} \(UTC\)\./)
  })

  it('has marks to follow before a script runs, and the picture can be held from the start', () => {
    const html = render()
    expect(html).toContain('https://explorer.ooni.org/m/')
    expect(html).toMatch(/<button type="button" class="cm-button cm-button-quiet" aria-pressed="false">Hold the picture<\/button>/)
  })

  it('carries no style attribute and no colour of its own', () => {
    for (const html of [render(), render(null)]) {
      expect(html).not.toMatch(/\sstyle=/)
      expect(html).not.toMatch(/="#[0-9a-f]{3,8}"/i)
    }
  })

  it('stands without a recording too: an empty sheet and the button', () => {
    const html = render(null)
    expect(html).toContain('Silent until you press listen.')
    expect(html).not.toContain('What you see is')
    expect(html).not.toContain('explorer.ooni.org')
    expect(html).toContain('cm-picture cm-score')
  })
})

describe('the page around it', () => {
  const page = readFileSync('src/components/pages/CommaPage.astro', 'utf8')
  const css = readFileSync('src/styles/comma.css', 'utf8')
  it('loads every face its pictures are set in from this site', () => {
    expect(css).toContain("'Literata Variable'")
    expect(css).toContain("'Barlow Condensed'")
    expect(page).toContain('@fontsource-variable/literata/')
    for (const weight of [500, 600]) expect(page).toContain(`@fontsource/barlow-condensed/latin-${weight}.css`)
  })
})

describe('the wording', () => {
  it('says the constants it names in words built from them, not typed digits', () => {
    expect(COMMA.honesty.rule).toContain('eight times the median')
    expect(COMMA.honesty.rule).toContain('every eight seconds')
    expect(COMMA.honesty.reading).toContain('ten minutes behind the world')
    expect(COMMA.honesty.reading).toContain('blocks of five minutes')
    expect(COMMA.honesty.reading).toContain('for half an hour')
    expect(COMMA.honesty.deep).toContain('at most once in five minutes')
    expect(COMMA.honesty.deep).toContain('three times as long')
    expect(`${COMMA.honesty.method} ${COMMA.honesty.proof} ${COMMA.honesty.deep} ${COMMA.honesty.rule}`).not.toMatch(/\d/)
  })

  it('credits OONI, Citizen Lab, the sound library and the signs with their licences', () => {
    expect(COMMA.credits).toContain('OONI')
    expect(COMMA.credits).toContain('Citizen Lab')
    expect(COMMA.credits.match(/CC BY-NC-SA 4\.0/g)).toHaveLength(2)
    expect(COMMA.credits).toContain('CC0')
    expect(COMMA.credits).toContain('Noto Music (SIL Open Font License 1.1)')
  })

  it('makes no claim about a border: a tile stands for a code in the data', () => {
    expect(COMMA.credits).toContain('no claim about a border')
  })
})
