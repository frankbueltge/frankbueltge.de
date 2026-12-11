// Which n-1 pages the site publishes beyond its globs, against a small mirror built for the test:
// the works (the shelf's reading and the front page's own list) and, since 2026-12-11, the studies
// the front page links. The share pages, the sitemap and the rating bands read the works alone.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { n1PublishedPages, n1StudyPages, n1WorkPages } from './published'

let root: string
let bare: string

const put = (base: string, path: string, text: string): void => {
  mkdirSync(dirname(join(base, path)), { recursive: true })
  writeFileSync(join(base, path), text)
}
const html = (title: string): string => `<!doctype html><html><head><title>${title}</title></head><body><h1>${title}</h1><p>A page.</p></body></html>`

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'n1-published-'))
  bare = mkdtempSync(join(tmpdir(), 'n1-published-bare-'))
  for (const base of [root, bare]) {
    put(base, 'works/filed/index.html', html('Filed'))
    put(base, 'projects/declared/index.html', html('Declared'))
    put(base, 'projects/declared/WORK.md', '# Declared — declared a modest work (session 3, 2026-10-07)\n')
    put(base, 'projects/listed/index.html', html('Listed'))
    put(base, 'projects/unlisted/index.html', html('Unlisted'))
  }
  put(
    root,
    'surface/margin.json',
    JSON.stringify({
      works: [{ href: 'works/filed/' }],
      projects: [{ pages: [['The study', 'projects/listed/'], ['The work', 'works/filed/']] }, { pages: [['The study', 'projects/declared/']] }],
    }),
  )
})

afterAll(() => {
  rmSync(root, { recursive: true, force: true })
  rmSync(bare, { recursive: true, force: true })
})

describe('the n-1 pages the site publishes', () => {
  it('counts as works only what the practice has declared one', () => {
    expect([...n1WorkPages(root)].sort()).toEqual(['n-1/projects/declared/index.html', 'n-1/works/filed/index.html'])
  })

  it('reads the studies from the front page’s project listing', () => {
    expect([...n1StudyPages(root)].sort()).toEqual(['n-1/projects/declared/index.html', 'n-1/projects/listed/index.html', 'n-1/works/filed/index.html'])
  })

  it('publishes the works and the listed studies — not a study the front page does not link', () => {
    const published = n1PublishedPages(root)
    expect([...published].sort()).toEqual(['n-1/projects/declared/index.html', 'n-1/projects/listed/index.html', 'n-1/works/filed/index.html'])
    expect(published.has('n-1/projects/unlisted/index.html')).toBe(false)
  })

  it('falls back to the works alone where the mirror has no front-page listing', () => {
    expect(n1StudyPages(bare).size).toBe(0)
    expect([...n1PublishedPages(bare)].sort()).toEqual([...n1WorkPages(bare)].sort())
  })
})
