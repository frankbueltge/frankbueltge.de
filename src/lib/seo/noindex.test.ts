// The search index holds the owner's name and his projects (2026-12-20): whatever public/_headers
// keeps out, the pages that carry the name query and the projects' doors must never be among it,
// and Astro's sitemap reads the same rules (astro.config.mjs).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { isNoindexed, noindexRules } from './noindex.mjs'

const rules = noindexRules(readFileSync('public/_headers', 'utf8'))

describe('the pages the name query needs', () => {
  it('are never kept out of the index', () => {
    for (const path of [
      '/',
      '/about/',
      '/de/',
      '/contact/',
      '/dossier/',
      '/research/',
      '/work/pain-point/',
      '/work/mr-more/',
      '/work/data-snack/',
      '/work/datavism/',
      '/experiments/',
      '/atlas/',
      '/papers/',
      '/datasets/',
      '/question/',
      '/ecology/',
      '/machine-attention/',
    ]) expect(isNoindexed(rules, path), path).toBe(false)
  })
})

describe('Astro’s sitemap', () => {
  it('leaves out what the headers keep out of the index', () => {
    const config = readFileSync('astro.config.mjs', 'utf8')
    expect(config).toMatch(/noindexRules\(readFileSync\(new URL\('\.\/public\/_headers'/)
    expect(config).toMatch(/!isNoindexed\(NOINDEX, new URL\(page\)\.pathname\)/)
  })
})
