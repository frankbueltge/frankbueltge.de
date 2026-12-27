import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { NAMING } from '@/config/naming'
import { insideEntries, projectEntries } from '@/lib/wall/wall'
import { inResearch } from './research'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const topBar = readFileSync(`${root}src/components/TopBar.astro`, 'utf8')

describe('which pages stand inside the research house', () => {
  it('counts its front page and everything the menu lists inside it', () => {
    expect(inResearch('/research')).toBe(true)
    for (const entry of insideEntries()) expect(inResearch(entry.href), entry.href).toBe(true)
  })

  it('leaves out the front page, the person and every other project', () => {
    for (const path of ['/', '/about', '/about/', '/de/', '/contact', '/impressum', '/datenschutz', '/analytics-opt-out']) {
      expect(inResearch(path), path).toBe(false)
    }
    for (const project of projectEntries()) expect(inResearch(project.href), project.href).toBe(project.href === '/research')
  })

  it('reads whole names, not beginnings: /works is not /work, /decision is not /de', () => {
    for (const path of ['/works', '/workshop', '/decision', '/abouts', '/contacts/x']) expect(inResearch(path), path).toBe(true)
  })

  it('does not care about a trailing slash or the depth of a page', () => {
    for (const path of ['/comma', '/comma/', '/werke/ducking/', '/studio/works/', '/field/papers/cycle-008/']) {
      expect(inResearch(path), path).toBe(true)
    }
  })

  it('names only pages that exist: a page that moved would silently change sides', () => {
    const outside = [...readFileSync(`${root}src/lib/nav/research.ts`, 'utf8').matchAll(/^ {2}'(\/[^']+)',$/gm)].map((m) => m[1]!)
    expect(outside.length).toBeGreaterThan(5)
    const pages = new Set(readdirSync(`${root}src/pages`).map((f) => `/${f.replace(/\.astro$/, '')}`))
    for (const path of outside) expect(pages.has(path), `${path} is named in research.ts and is no page of the site`).toBe(true)
  })
})

describe('the top bar shows the way back to the research house', () => {
  it('leads to a page that exists, under the name the configuration gives it', () => {
    expect(NAMING.nav.research.href).toBe('/research')
    expect(existsSync(`${root}src/pages/research/index.astro`)).toBe(true)
    expect(topBar).toContain('NAV.research')
  })

  it('decides by the page, on the server and again after a client-side navigation', () => {
    expect(topBar.match(/inResearch\(/g)?.length).toBeGreaterThanOrEqual(2)
    expect(topBar).toMatch(/toggleAttribute\('data-research', inResearch\(/)
  })
})
