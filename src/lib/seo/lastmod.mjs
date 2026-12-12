// src/lib/seo/lastmod.mjs: the one date a sitemap entry may carry, and only where it is true
// (2026-12-12).
//
// Until 2026-12-12 neither sitemap named a date, so a search engine had no hint which of some 780
// pages had changed overnight, on a site where a good number of them change every night. A wrong
// date is worse than none: an engine that finds dates not matching the pages learns to ignore them
// all. So a page carries one of two dates, or none:
//
//   - the date in its own address, for a dated page (a ledger day, a dated work): the day it was
//     made. Later changes to the frame around it, which engines do not count as changes to the
//     page, do not move it;
//   - the day of the build, for a page that shows data written every night (DAILY_PATHS,
//     DAILY_PREFIXES);
//   - nothing, for every other page.
//
// The deploy's IndexNow step (.github/workflows/deploy-cf.yml) reads the same dates back out of
// the sitemaps and tells Bing and the other IndexNow engines about the pages dated on the day of
// the build or the day before.
//
// Plain JavaScript, because astro.config.mjs imports it.

/** Pages that show data written every night: the front pages and the board with their log of
 *  arrivals, the catalogues the scouts grow nightly, and every experiment with daily data
 *  (werke.ts `live`, not `unarchived`, not retired; lastmod.test.ts holds the list to that). */
export const DAILY_PATHS = [
  '/',
  '/research',
  '/now',
  '/papers',
  '/datasets',
  '/atlas',
  '/ill-tempered-week',
  '/ducking',
  '/globe',
  '/trending',
  '/protocol',
  '/redaction',
  '/policy',
  '/parallax',
  '/lab/ueberflug-studie',
  '/consensus',
  '/invoked-past',
  '/balance',
]

/** Families of pages that all show data written every night: the trending ledger's hub of watched
 *  terms and each term's page, with their daily counts. */
export const DAILY_PREFIXES = ['/trending/topics/']

const DATE = /(?:^|\/)(\d{4}-\d{2}-\d{2})(?=[-/]|$)/

/** The path of an address on the site, without a trailing slash (the root stays `/`). */
function pathOf(url) {
  const path = url.startsWith('/') ? url : new URL(url).pathname
  return path.replace(/\/+$/, '') || '/'
}

/** The day a sitemap entry should carry, as YYYY-MM-DD, or null when no date is known to be true.
 *  `today` is the day of the build, YYYY-MM-DD; no page is ever dated after it. */
export function lastmodFor(url, today) {
  const path = pathOf(url)
  const dated = DATE.exec(path)
  if (dated) return dated[1] < today ? dated[1] : today
  if (DAILY_PATHS.includes(path)) return today
  if (DAILY_PREFIXES.some((prefix) => `${path}/`.startsWith(prefix))) return today
  return null
}

/** The day of the build in UTC, the clock every nightly workflow of this repository runs on. */
export function buildDay(now = new Date()) {
  return now.toISOString().slice(0, 10)
}
