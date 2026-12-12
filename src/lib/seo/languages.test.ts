import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LANGUAGE_TWINS, alternatesFor } from './languages'

describe('the pages kept in two languages', () => {
  it('names both twins and the English default on each of them, with or without the slash', () => {
    for (const path of ['/about/', '/about', '/de/', '/de']) {
      expect(alternatesFor(path)).toEqual([
        { hreflang: 'en', href: 'https://frankbueltge.de/about/' },
        { hreflang: 'de', href: 'https://frankbueltge.de/de/' },
        { hreflang: 'x-default', href: 'https://frankbueltge.de/about/' },
      ])
    }
  })

  it('names nothing on any other page', () => {
    for (const path of ['/', '/research/', '/contact/', '/de/about/', '/impressum/']) expect(alternatesFor(path)).toEqual([])
  })

  it('points only at pages the site builds', () => {
    const route = (path: string) => `src/pages${path}index.astro`
    for (const twin of LANGUAGE_TWINS) {
      expect(existsSync(route(twin.en)), twin.en).toBe(true)
      expect(existsSync(route(twin.de)), twin.de).toBe(true)
    }
  })
})
