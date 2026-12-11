// src/lib/n1/published.ts — the n-1 pages this site publishes beyond its globs (2026-10-17).
//
// Since the publication rule of 2026-10-17 (src/lib/engines/publication.mjs) the site serves
// n-1's front page, its record and its works. A page is a work where the house's shelf reading
// says so (src/lib/n1/shelf.ts: filed under works/, a work document beside it, or a night's record
// declaring it one), and also where the practice's own front page lists it among its works
// (surface/margin.json). The second source exists because the practice declares some works in
// words the shelf does not read yet ("closes as a modest work"); a page the practice presents as a
// work on its own front door must not lead from there to a repository listing.
//
// Since 2026-12-11 the site also serves the studies that front page links under its projects
// (n1MarginStudies says why): until then every one of those links met a 404 or a 301. A study is
// published, not promoted: the share pages, the practices' sitemap and the rating bands still read
// n1WorkPages, so a study gets none of them.
//
// Read by the prune integration (on dist/n-1, before it prunes), by the mirror trim and by the
// links that name n-1's newest page (on public/n-1): one derivation, so they can never disagree
// about a page.
//
// The imports carry their extensions: this file is reached from astro.config.mjs, which Node may
// load without a bundler.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { n1MarginStudies, n1MarginWorks } from '../engines/publication.mjs'
import { N1_MIRROR, readN1Shelf } from './shelf.ts'

/** The practice's front-page listing, or null where it is missing or unreadable. */
function readMargin(root: string): unknown {
  try {
    return JSON.parse(readFileSync(join(root, 'surface', 'margin.json'), 'utf8'))
  } catch {
    return null
  }
}

/** Dist-relative paths (`n-1/works/x/index.html`) of every page n-1 has declared a work. */
export function n1WorkPages(root: string = N1_MIRROR): Set<string> {
  const out = new Set<string>()
  for (const page of readN1Shelf(root)) if (page.kind === 'work') out.add(`n-1/${page.path}`)
  // no front-page listing, or an unreadable one: the shelf's reading stands alone
  for (const page of n1MarginWorks(readMargin(root))) out.add(page)
  return out
}

/** Dist-relative paths of every page n-1's front page links under its projects (2026-12-11). */
export function n1StudyPages(root: string = N1_MIRROR): Set<string> {
  return new Set(n1MarginStudies(readMargin(root)))
}

/** Every n-1 page the site publishes beyond its globs: its works and the studies its front page links. */
export function n1PublishedPages(root: string = N1_MIRROR): Set<string> {
  const out = n1WorkPages(root)
  for (const page of n1StudyPages(root)) out.add(page)
  return out
}
