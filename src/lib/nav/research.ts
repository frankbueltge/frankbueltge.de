// src/lib/nav/research.ts — which pages stand inside the research house (2026-12-27).
//
// The front page became the wall of every project on 2026-12-11, and the research house's own front page moved to
// /research. From then on the name in the top bar led out of the house from every page inside it, and nothing a reader
// could see led back to the house's front page: the link was there only in the folded menu. The bar shows it now, on
// the pages this function names (src/components/TopBar.astro).
//
// Named by exception: everything the site serves stands inside the house, except the front page, the pages about the
// person, the cards of the other projects, the legal texts and two tools. So a new experiment or a new room is inside
// from its first day, and nobody has to remember to list it. An address nobody knows counts as inside too: most old
// links into the site lead to research pages, and a lost reader is served by the way back.
//
// No imports: the bar's script asks the same question in the browser after a client-side navigation, because the bar
// itself is carried over from the page before.

const OUTSIDE = [
  '/about',
  '/de',
  '/contact',
  '/work',
  '/impressum',
  '/imprint',
  '/datenschutz',
  '/privacy',
  '/analytics-opt-out',
  '/steuerzentrale',
] as const

export function inResearch(path: string): boolean {
  const here = path.replace(/\/+$/, '') || '/'
  return here !== '/' && !OUTSIDE.some((p) => here === p || here.startsWith(`${p}/`))
}
