// The wall texts, applied to the built site (2026-10-17): a teaser on record reaches its page with
// the next build, whenever its work's mirror was copied. See ./frame-dist.ts for the deadlock this
// replaces.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { frameDist } from './frame-dist'
import { FRAME_MARKER, frameStandaloneWork } from './work-frame'

const DOC = '<!DOCTYPE html><html lang="en"><head><title>W</title></head><body><h1>work</h1></body></html>'
const wallEl = `class="${FRAME_MARKER}__wall"`
const count = (s: string, needle: string) => s.split(needle).length - 1

let dist: string | null = null
afterEach(() => {
  if (dist) rmSync(dist, { recursive: true, force: true })
  dist = null
})

/** A built site holding Studio work pages framed as their mirrors were, with the given wall texts. */
function builtSite(pages: Record<string, string | undefined>): string {
  dist = mkdtempSync(join(tmpdir(), 'frame-dist-'))
  for (const [slug, wall] of Object.entries(pages)) {
    mkdirSync(join(dist, 'studio', 'werke-html', slug), { recursive: true })
    writeFileSync(join(dist, 'studio', 'werke-html', slug, 'index.html'), frameStandaloneWork(DOC, 'studio', wall))
  }
  return dist
}
const page = (root: string, slug: string) => readFileSync(join(root, 'studio', 'werke-html', slug, 'index.html'), 'utf8')

describe('the built site carries the wall text on record', () => {
  it('frames a page whose mirror predates its teaser, once', () => {
    const root = builtSite({ 'a-new-work': undefined })
    const report = frameDist(root, () => 'Two sentences for a stranger. The second one says what was found.')
    const html = page(root, 'a-new-work')
    expect(html).toContain('Two sentences for a stranger.')
    expect(count(html, wallEl)).toBe(1)
    expect(count(html, `<header class="${FRAME_MARKER}"`)).toBe(1)
    expect(report).toEqual({ pages: 1, reframed: 1, failed: [] })
  })

  it('replaces a wall text the teaser store has since rewritten', () => {
    const root = builtSite({ 'an-edited-work': 'The old words.' })
    frameDist(root, () => 'The new words.')
    const html = page(root, 'an-edited-work')
    expect(html).toContain('The new words.')
    expect(html).not.toContain('The old words.')
  })

  it('leaves a page that already carries its teaser byte for byte', () => {
    const root = builtSite({ 'a-current-work': 'Already on the wall.' })
    const before = page(root, 'a-current-work')
    const report = frameDist(root, () => 'Already on the wall.')
    expect(page(root, 'a-current-work')).toBe(before)
    expect(report.reframed).toBe(0)
  })

  it('invents nothing for a work with no teaser on record', () => {
    const root = builtSite({ 'an-undescribed-work': undefined })
    frameDist(root, () => undefined)
    expect(page(root, 'an-undescribed-work')).not.toContain(wallEl)
  })

  it('reads the teaser store by default, under the same key the integrate uses', () => {
    const root = builtSite({ 'not-a-real-work': undefined })
    expect(frameDist(root).failed).toEqual([])
  })

  it('runs as the second half of every build', () => {
    // The integrate gates, CI and the deploy all build through `npm run build` (the workflows say
    // so in so many words), so the step belongs to that script and to nothing narrower.
    const pkg = JSON.parse(readFileSync(fileURLToPath(new URL('../../../package.json', import.meta.url)), 'utf8'))
    // Since 2026-10-17 the reception's band follows it (src/lib/reception/dist.ts), after the frame.
    expect(pkg.scripts.build).toMatch(/^(NODE_OPTIONS=\S+ )?astro build && tsx scripts\/engines\/frame-dist\.ts( && |$)/)
  })
})

describe('the Field’s and the Atelier’s artifact pages get the way back too (2026-11-08)', () => {
  it('frames artifacts/<slug>/ and artifacts/cycle-NNN/<slug>/, once, and leaves the site’s own pages', () => {
    dist = mkdtempSync(join(tmpdir(), 'frame-dist-'))
    const put = (rel: string, html: string) => {
      mkdirSync(join(dist!, rel), { recursive: true })
      writeFileSync(join(dist!, rel, 'index.html'), html)
    }
    put('field/artifacts/cycle-013/who-holds', DOC)
    put('atelier/artifacts/cycle-013/answerable', DOC)
    put('field/artifacts/2026-10-07-older', DOC)
    put('field/artifacts/house', '<!DOCTYPE html><html data-skin="mono"><body>site page</body></html>')
    frameDist(dist, () => undefined)
    const read = (rel: string) => readFileSync(join(dist!, rel, 'index.html'), 'utf8')
    for (const rel of ['field/artifacts/cycle-013/who-holds', 'atelier/artifacts/cycle-013/answerable', 'field/artifacts/2026-10-07-older'])
      expect(count(read(rel), `<header class="${FRAME_MARKER}"`)).toBe(1)
    expect(read('field/artifacts/house')).not.toContain(FRAME_MARKER)
    const again = read('field/artifacts/cycle-013/who-holds')
    frameDist(dist, () => undefined)
    expect(read('field/artifacts/cycle-013/who-holds')).toBe(again)
  })
})

describe('the strips of the houses mirrored whole are brought up to date (2026-12-27)', () => {
  const put = (path: string, html: string): string => {
    dist ??= mkdtempSync(join(tmpdir(), 'frame-dist-'))
    const file = join(dist, path)
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSync(file, html)
    return file
  }
  const old = (ns: string, opts = {}): string => frameStandaloneWork(DOC, ns, null, opts).replaceAll('<a href="/research">', '<a href="/was">')

  it('gives a page the links of today, and each house’s front door its own', () => {
    const inner = put('attention/instruments/dark-ocean/index.html', old('attention'))
    const door = put('n-1/index.html', old('n-1', { atHouseIndex: true }))
    const report = frameDist(dist!)
    expect(report).toEqual({ pages: 2, reframed: 2, failed: [] })
    expect(readFileSync(inner, 'utf8')).toBe(frameStandaloneWork(DOC, 'attention'))
    expect(readFileSync(door, 'utf8')).toBe(frameStandaloneWork(DOC, 'n-1', null, { atHouseIndex: true }))
    expect(frameDist(dist!).reframed).toBe(0)
  })

  it('never adds a strip: a page left bare stays bare, and the site’s own page keeps its head', () => {
    const bare = put('arch/works/one/index.html', DOC)
    const own = `<!doctype html><html lang="en" data-skin="mono"><body><p class="${FRAME_MARKER}">told about</p></body></html>`
    const rendered = put('error-as-method/index.html', own)
    expect(frameDist(dist!)).toEqual({ pages: 0, reframed: 0, failed: [] })
    expect(readFileSync(bare, 'utf8')).toBe(DOC)
    expect(readFileSync(rendered, 'utf8')).toBe(own)
  })
})
