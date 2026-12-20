// src/lib/seo/noindex.mjs: which pages stay out of the search index, read from the one place that
// says so, public/_headers (2026-12-20).
//
// A page that a `_headers` rule serves with `X-Robots-Tag: noindex` is still on the site and still
// linked; it is only kept out of the index. Both sitemaps leave such a page out, because a sitemap
// that submits a noindex page asks for two opposite things: Astro's own (astro.config.mjs) and the
// practices' (src/lib/engines/search-dist.ts). Until 2026-12-20 only the practices' sitemap read
// the rules; Astro's listed its own pages by a hand-kept filter.
//
// Plain JavaScript, because astro.config.mjs imports it.

/** The path patterns a `_headers` file keeps out of the index: every rule whose block sets an
 *  `X-Robots-Tag` with `noindex`. Host rules (`https://…`) govern whole hosts, not pages.
 *  @param {string} headers @returns {string[]} */
export function noindexRules(headers) {
  /** @type {string[]} */
  const out = []
  /** @type {string | null} */
  let pattern = null
  for (const line of headers.split('\n')) {
    if (/^\S/.test(line)) pattern = line.startsWith('/') ? line.trim() : null
    else if (pattern && /^\s+X-Robots-Tag:.*\bnoindex\b/i.test(line) && !out.includes(pattern)) out.push(pattern)
  }
  return out
}

/** Whether a `_headers` pattern matches a path, as Pages reads it: a splat matches any run of
 *  characters, slashes included, and may be empty; a `:placeholder` matches one path segment.
 *  @param {string} pattern @param {string} path @returns {boolean} */
export function matchesRule(pattern, path) {
  const re = pattern
    .split(/(\*|:[A-Za-z]\w*)/)
    .map((part) => (part === '*' ? '.*' : part.startsWith(':') ? '[^/]+' : part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')))
    .join('')
  return new RegExp(`^${re}$`).test(path)
}

/** Whether any of the rules keeps a path out of the index.
 *  @param {readonly string[]} rules @param {string} path @returns {boolean} */
export const isNoindexed = (rules, path) => rules.some((rule) => matchesRule(rule, path))
