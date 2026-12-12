// src/lib/seo/languages.ts: the one page the site keeps in two languages (2026-12-12).
//
// The site is English (since 2026-07-16); the imprint and privacy texts are German only. Since
// 2026-12-12 (Frank's go, wording private) /about has a German twin at /de/, for German readers and
// for the German name query: answer engines cite mostly sources in the language of the question.
// The rest of the site stays English, and no other page is translated.
//
// Each twin names the other, and itself, as an alternate in its <head> (hreflang), so a search
// engine shows the right one and counts both as one page; English is the default for every other
// language.

import { SITE } from '@/lib/site'

/** Pages kept in English and German, by path. */
export const LANGUAGE_TWINS: readonly { en: string; de: string }[] = [{ en: '/about/', de: '/de/' }]

export interface Alternate {
  hreflang: 'en' | 'de' | 'x-default'
  href: string
}

/** The hreflang alternates a page names in its <head>: none, or the full set for both twins. */
export function alternatesFor(pathname: string): Alternate[] {
  const path = pathname.endsWith('/') ? pathname : `${pathname}/`
  const twin = LANGUAGE_TWINS.find((t) => t.en === path || t.de === path)
  if (!twin) return []
  return [
    { hreflang: 'en', href: `${SITE.url}${twin.en}` },
    { hreflang: 'de', href: `${SITE.url}${twin.de}` },
    { hreflang: 'x-default', href: `${SITE.url}${twin.en}` },
  ]
}
