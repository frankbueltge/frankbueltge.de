import { SITE, type Locale } from '@/lib/site'
import { EXPERIMENT_LINES, WERKE, type Werk } from '@/data/werke'

/** The Werk whose page this path is (an instrument page or its method sheet), or null.
 *  Path is stripped of the /de locale prefix and a trailing slash before matching. */
export function workForPath(pathname: string): Werk | null {
  const p = pathname.replace(/^\/de/, '').replace(/\/+$/, '') || '/'
  for (const w of WERKE) {
    if (p === w.href || p.startsWith(`${w.href}/`)) return w
    if (p === `/werke/${w.id}` || p.startsWith(`/werke/${w.id}/`)) return w
  }
  return null
}

/** Schema.org CreativeWork for an instrument, attributed to Frank (E-E-A-T + AI-citability).
 *  Connects each work to the site-wide Person/WebSite via @id references. */
export function workJsonLd(w: Werk, locale: Locale, canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    '@id': `${canonical}#work`,
    name: workTitle(w, locale),
    description: w.description[locale],
    url: canonical,
    inLanguage: locale === 'de' ? 'de-DE' : 'en',
    isAccessibleForFree: true,
    // The licence belongs to the WORK, not only to the footer: CC BY asks for attribution, and
    // only a reader who can find HOW to attribute will do it. Machines (search engines, answer
    // engines) read it here.
    license: 'https://creativecommons.org/licenses/by/4.0/',
    copyrightHolder: { '@id': `${SITE.url}/#person` },
    creator: { '@id': `${SITE.url}/#person` },
    author: { '@id': `${SITE.url}/#person` },
    publisher: { '@id': `${SITE.url}/#person` },
    isPartOf: { '@id': `${SITE.url}/#website` },
    keywords: workKeywords(w, locale),
  }
}

/** A work's title as text. A few titles differ by language (Bycatch); until 2026-12-12 their
 *  CreativeWork carried the whole {de, en} object as its `name`, which schema.org reads as no name. */
export function workTitle(w: Werk, locale: Locale): string {
  return typeof w.title === 'string' ? w.title : w.title[locale]
}

/** The work's own research line and its title. Until 2026-12-12 every work carried the same four
 *  keywords before its title — the German "Gegenmessung", "Counter-Measurement", "data art",
 *  "open data" — so a ledger or a surveillance work was filed under a line it is not in, and every
 *  work was labelled data art, which nothing on this site claims to be. */
export function workKeywords(w: Werk, locale: Locale): string[] {
  const line = EXPERIMENT_LINES.find((l) => l.id === w.line)
  const title = workTitle(w, locale)
  return line ? [line.label.toLowerCase(), title] : [title]
}
