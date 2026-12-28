import { describe, expect, it } from 'vitest'

import { COUNTRY, countryName, dialName } from './countries'
import { DIAL, fitTo, LYRIC, SIGN, TITLE, widthOf } from './lettering'

const faces = { LYRIC, TITLE, DIAL, SIGN }

describe('how wide a word is', () => {
  it.each(Object.entries(faces))('%s: every letter of the table has a width a letter can have', (_, face) => {
    const lengths = new Set(Object.values(faces).map((f) => f.length))
    expect(lengths.size).toBe(1)
    for (const w of face) {
      expect(w).toBeGreaterThan(100)
      expect(w).toBeLessThan(1100)
    }
  })
  it('grows with the word and with the size', () => {
    expect(widthOf('', 10, DIAL)).toBe(0)
    expect(widthOf('Iran', 20, DIAL)).toBeCloseTo(2 * widthOf('Iran', 10, DIAL))
    expect(widthOf('Iran, Iraq', 10, DIAL)).toBeGreaterThan(widthOf('Iran', 10, DIAL))
    // read from the font once more by hand: D, i, a and l of Barlow Condensed 600
    expect(widthOf('Dial', 1000, DIAL)).toBe(472 + 215 + 434 + 199)
  })
  it('counts a letter with an accent like the letter, and one it does not know as a wide one', () => {
    expect(widthOf('Türkiye', 10, DIAL)).toBe(widthOf('Turkiye', 10, DIAL))
    expect(widthOf('São Tomé', 10, SIGN)).toBe(widthOf('Sao Tome', 10, SIGN))
    expect(widthOf('中', 10, DIAL)).toBe(6)
  })
  it('cuts a word that is too long, and leaves one that fits alone', () => {
    const host = 'a-rather-long-name-of-an-outlet.example.org'
    const cut = fitTo(host, 12, 100, LYRIC)
    expect(cut.endsWith('…')).toBe(true)
    expect(widthOf(cut, 12, LYRIC)).toBeLessThanOrEqual(100)
    expect(fitTo('dw.com', 12, 100, LYRIC)).toBe('dw.com')
    expect(fitTo('dw.com', 12, 3, LYRIC)).toBe('')
  })
})

describe('the names of places', () => {
  it('are names, one for each code, and never empty', () => {
    const names = Object.values(COUNTRY)
    expect(new Set(names).size).toBe(names.length)
    for (const [cc, name] of Object.entries(COUNTRY)) {
      expect(cc).toMatch(/^[A-Z]{2}$/)
      expect(name.trim()).toBe(name)
      expect(name.length).toBeGreaterThan(2)
    }
  })
  it('are no longer on the dial than in full, and a code nobody knows stays a code', () => {
    for (const cc of Object.keys(COUNTRY)) expect(dialName(cc).length).toBeLessThanOrEqual(countryName(cc).length)
    expect(countryName('QQ')).toBe('QQ')
    expect(countryName('ZZ')).toBe('place unknown')
  })
})
