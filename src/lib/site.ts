/** Single source of truth for identity, links and brand profiles (ported from the prior build). */
export const SITE = {
  name: 'Frank Bültge',
  /** The spellings a search or an answer engine may meet the name in: the transliteration without
   *  the umlaut (also the imprint's form) and the one that drops it altogether. */
  alternateName: ['Frank Bueltge', 'Frank Bultge'],
  givenName: 'Frank',
  familyName: 'Bültge',
  url: 'https://frankbueltge.de',
  /** The role line on every surface: what Frank does, not a job title (his decision of
   *  2026-11-03, wording private; its history stands in docs/wording-kanon.md). */
  role: { de: 'Data & AI Engineer', en: 'Data & AI Engineer' },
  /** Where Frank works from; visible on /about and in the Person data (name-query disambiguation). */
  city: 'Karlsruhe',
  email: 'hello@frankbueltge.de',
  /** Frank's personal profiles (used as Person.sameAs). Instagram is owned but empty → schema only. */
  social: {
    linkedin: 'https://www.linkedin.com/in/frankbueltge/',
    github: 'https://github.com/frankbueltge',
    instagram: 'https://www.instagram.com/frankbueltge/',
    /** his about.me page (since 2026-12-12 it names this role and links frankbueltge.de); the
     *  namesake's is about.me/frankbueltge, without the hyphen */
    aboutMe: 'https://about.me/frank-bueltge',
  },
  projects: {
    dataSnack: 'https://data-snack.com',
    datavism: 'https://datavism.org',
    /** a show with a fictional host, so linked from /about but kept out of Person.sameAs */
    mrMore: 'https://www.youtube.com/@mrmoreshow',
    painPoint: 'https://painpointgame.com',
  },
  /** data-snack brand channels (belong to the project entity, NOT Frank's Person). */
  dataSnackChannels: [
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/data-snack/' },
    { label: 'Instagram', href: 'https://www.instagram.com/realdatasnack' },
    { label: 'TikTok', href: 'https://www.tiktok.com/@realdatasnack' },
    { label: 'Bluesky', href: 'https://bsky.app/profile/data-snack.com' },
    { label: 'Mastodon', href: 'https://mastodon.social/@datasnack' },
  ],
} as const

export type Locale = 'de' | 'en'
