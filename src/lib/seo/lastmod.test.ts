// The sitemap dates (2026-12-12): a page carries the date in its own address, the day of the build
// when it shows data written every night, and otherwise none. A wrong date costs more than a
// missing one, so the list of nightly pages is held to the works' own record of which of them
// read daily data.
import { describe, expect, it } from 'vitest'
import { WERKE } from '@/data/werke'
import { DAILY_PATHS, buildDay, lastmodFor } from './lastmod.mjs'

const today = '2026-12-12'

describe('the nightly pages', () => {
  it('include every experiment that reads daily data into the archive', () => {
    for (const w of WERKE) {
      if (w.live && !w.unarchived && w.status === 'live' && w.line) {
        expect(DAILY_PATHS, `${w.id} reads daily data but is not dated`).toContain(w.href)
      }
    }
  })

  it('include no work that does not: a retired one, an unarchived one, one without daily data', () => {
    for (const w of WERKE) {
      if (!DAILY_PATHS.includes(w.href)) continue
      expect(w.live && !w.unarchived && w.status === 'live', `${w.id} is dated every day without new data`).toBe(true)
    }
  })
})

describe('the date a page carries', () => {
  it('is the date in its address for a dated page, wherever it stands', () => {
    expect(lastmodFor('https://frankbueltge.de/trending/2026-09-02/', today)).toBe('2026-09-02')
    expect(lastmodFor('/error-as-method/works-html/2026-09-03-the-other-listing/', today)).toBe('2026-09-03')
    expect(lastmodFor('/field/artifacts/2026-10-15-the-end-written-in-advance/', today)).toBe('2026-10-15')
  })

  it('is never later than the day of the build', () => {
    expect(lastmodFor('/trending/2026-12-13/', today)).toBe(today)
  })

  it('is the day of the build for a page that shows nightly data', () => {
    for (const url of ['https://frankbueltge.de/', '/papers/', '/trending', '/trending/topics/', '/trending/topics/ai-slop/']) {
      expect(lastmodFor(url, today), url).toBe(today)
    }
  })

  it('does not mistake a slug that starts with a year for a date', () => {
    expect(lastmodFor('/trending/topics/2026-world/', today)).toBe(today)
    expect(lastmodFor('/field/papers/cycle-006/', today)).toBeNull()
  })

  it('is absent for every other page', () => {
    for (const url of ['/about/', '/impressum/', '/experiments/', '/studio/works/', '/n-1/works/which-you/']) {
      expect(lastmodFor(url, today), url).toBeNull()
    }
  })

  it('is counted on the UTC clock', () => {
    expect(buildDay(new Date('2026-12-12T23:30:00Z'))).toBe('2026-12-12')
    expect(buildDay(new Date('2026-12-12T23:30:00-02:00'))).toBe('2026-12-13')
  })
})
