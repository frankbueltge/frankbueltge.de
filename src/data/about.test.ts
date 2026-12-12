import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ABOUT_REVISED, aboutContent } from './about'
import { SITE } from '@/lib/site'

// /about in English and /de/ in German (2026-12-12) are one page in two languages, so the halves
// of src/data/about.ts must not drift apart: same sections, same doors, the same name note.
const { de, en } = aboutContent
const text = (a: typeof en) => [a.metaTitle, a.metaDesc, a.lede, a.nameNote, ...a.sections.flatMap((s) => s.paragraphs)].join('\n')

describe('the German /about is the English one, translated', () => {
  it('has the same sections with the same doors, in the same order', () => {
    expect(de.sections).toHaveLength(en.sections.length)
    en.sections.forEach((section, i) => {
      expect(de.sections[i]!.paragraphs, section.heading).toHaveLength(section.paragraphs.length)
      expect((de.sections[i]!.links ?? []).map((l) => l.href), section.heading).toEqual((section.links ?? []).map((l) => l.href))
    })
  })

  it('names the person, the role and the namesake in both', () => {
    for (const a of [de, en]) {
      expect(a.metaTitle).toContain(SITE.name)
      expect(a.metaTitle).toContain(SITE.role.en)
      expect(a.nameNote).toContain('WordPress')
      expect(a.nameNote).toContain('Bueltge')
    }
    expect(de.metaDesc).toContain(SITE.city)
  })

  it('keeps the house rules of the wording canon in both languages', () => {
    expect(text(en)).toContain('Nothing here calls itself art')
    expect(text(de)).toContain('Nichts hier nennt sich Kunst')
    for (const a of [de, en]) {
      expect(text(a)).not.toMatch(/data artist|Datenkünstler|made with AI|mit KI gemacht|KI-generiert/i)
    }
  })
})

// The page and its structured data say when the profile last changed (2026-12-12). A date typed by
// hand goes stale the first time someone edits the texts and forgets it, so the texts carry their
// fingerprint and a change to them fails here until the date moves with it.
describe('the date the page says it was revised', () => {
  it('moves with every change to the texts', () => {
    const fingerprint = createHash('sha256').update(JSON.stringify(aboutContent)).digest('hex').slice(0, 12)
    expect(
      ABOUT_REVISED.fingerprint,
      `src/data/about.ts changed: set ABOUT_REVISED.date to the day of the change and its fingerprint to ${fingerprint}`,
    ).toBe(fingerprint)
  })

  it('is an ISO day, and not one in the future', () => {
    expect(ABOUT_REVISED.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(ABOUT_REVISED.date <= new Date().toISOString().slice(0, 10)).toBe(true)
  })
})

describe('the page follows the front page (2026-12-12)', () => {
  it('opens with the sentence the front page is headed by', async () => {
    const { WALL } = await import('@/config/wall')
    expect(en.lede).toContain(WALL.headline)
  })

  it('leads to every project on the wall, in the wall’s order', async () => {
    const { WALL } = await import('@/config/wall')
    const doors = en.sections[0]!.links!.map((l) => l.href)
    const wall = WALL.channels.map((c) => (c.project ? `/work/${c.project}` : '/research'))
    expect(doors).toEqual(wall)
  })

  it('keeps the question with the research house, not with every project', () => {
    expect(text(en)).not.toMatch(/runs through the current projects|the projects share/i)
    expect(text(de)).not.toMatch(/zieht sich eine Frage|Projekte teilen/i)
  })
})
