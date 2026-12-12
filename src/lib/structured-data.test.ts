// The CreativeWork data on a work page is what search and answer engines read about the work.
// Two faults were live until 2026-12-12: a title that differs by language (Bycatch) went out as a
// {de, en} object instead of a name, and every work carried the same keywords, "data art" and the
// counter-measurement line among them, whatever the work was.
import { describe, expect, it } from 'vitest'
import { EXPERIMENT_LINES, WERKE } from '@/data/werke'
import { workJsonLd, workKeywords } from '@/lib/structured-data'

const canonical = 'https://frankbueltge.de/x/'

describe('the structured data of a work', () => {
  it('names every work with text, never with an object', () => {
    for (const w of WERKE) {
      expect(typeof workJsonLd(w, 'en', canonical).name, w.id).toBe('string')
    }
  })

  it('files a work under its own research line, and a work without one under its title alone', () => {
    for (const w of WERKE) {
      const keywords = workKeywords(w, 'en')
      const line = EXPERIMENT_LINES.find((l) => l.id === w.line)
      expect(keywords, w.id).toHaveLength(line ? 2 : 1)
      if (line) expect(keywords[0], w.id).toBe(line.label.toLowerCase())
      for (const k of keywords) expect(typeof k, w.id).toBe('string')
    }
  })

  it('calls nothing data art', () => {
    for (const w of WERKE) {
      expect(workKeywords(w, 'en').map((k) => k.toLowerCase()), w.id).not.toContain('data art')
    }
  })
})
