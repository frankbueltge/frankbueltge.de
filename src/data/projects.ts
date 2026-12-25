import type { Locale } from '@/lib/site'

type Bi = Record<Locale, string>
type BiList = Record<Locale, string[]>

export type Project = {
  slug: string
  name: string
  year: string
  /** live external URL, if public */
  url?: string
  /** project-owned brand channels (NOT Frank's personal) */
  channels?: { label: string; href: string }[]
  status: Bi
  role: Bi
  tagline: Bi
  description: Bi
  highlights: BiList
  tech: string[]
  badge: 'live' | 'dev'
  /** featured order on the work index */
  order: number
  /** the schema.org type the card page declares; a SoftwareApplication when unset */
  schema?: 'CreativeWorkSeries' | 'VideoGame'
}

export const projects: Project[] = [
  // The research ecology is deliberately NOT in this register (Frank, 2026-08-09, late):
  // its /work/<slug> card page was an interstitial between the menu and the project's real
  // page — removed with the menu entry, /work/research-ecology 301s to /ecology. The nav's
  // "Research projects" section links front doors (/ecology, /machine-attention, /atlas),
  // never cards. The 2026-07-31 entry lives in git history.
  {
    slug: 'data-snack',
    name: 'data-snack.com',
    year: '2023',
    url: 'https://data-snack.com',
    channels: [
      { label: 'LinkedIn', href: 'https://www.linkedin.com/company/data-snack/' },
      { label: 'Instagram', href: 'https://www.instagram.com/realdatasnack' },
      { label: 'TikTok', href: 'https://www.tiktok.com/@realdatasnack' },
      { label: 'Bluesky', href: 'https://bsky.app/profile/data-snack.com' },
      { label: 'Mastodon', href: 'https://mastodon.social/@datasnack' },
    ],
    status: { de: 'Aktiv', en: 'Active' },
    role: { de: 'Eigenprojekt · Konzept & Entwicklung', en: 'Personal project · concept & build' },
    // Brought up to date 2026-12-12 (Frank's ask, wording private): data-snack.com is now a 3D
    // diner that runs in the browser, and its new front page says what it is in its own words
    // (data-snack.com/counter, the front page to be). Everything below follows that page.
    tagline: {
      de: 'Spiel die Systeme, die mit dir spielen: kurze Spiele in einem 3D-Diner, der im Browser läuft.',
      en: 'Play the systems that play you: short games in a 3D diner that runs in the browser.',
    },
    description: {
      de: 'data-snack.com ist ein Underground-Daten-Diner, gebaut als 3D-Welt, die im Browser läuft. Du trittst ein, und eine Figur aus dem festen Cast führt dich durch ein kurzes Spiel über Cookie-Banner, Feeds, Preise und die Firmen dahinter; am Ende gehst du mit einem Kassenbon. Gerade serviert: PAIN POINT mit Rook, acht Minuten, eine Nachtschicht als jemand anderes, und Cookie Roulette mit Key, vier Minuten über den Knopf, den du immer drückst. Weitere Snacks sind in Arbeit, fortgeführt über eigene Social-Kanäle.',
      en: 'data-snack.com is an underground data diner, built as a 3D world that runs in the browser. You step inside, and a host from its recurring cast talks you through a short game about cookie banners, feeds, prices and the companies behind them; you leave with a receipt. Now serving: PAIN POINT with Rook, eight minutes, one night shift as somebody else, and Cookie Roulette with Key, four minutes about the button you always press. More snacks are cooking, carried on across its own social channels.',
    },
    highlights: {
      de: ['Ein 3D-Diner im Browser, ohne Konto', 'Ein Host aus dem Cast führt durch jedes Spiel', 'Ein paar Minuten über Cookie-Banner, Feeds, Jobs und Preise', 'Am Ende gibt es einen Kassenbon'],
      en: ['A 3D diner in the browser, no account', 'A host from the cast talks you through each game', 'A few minutes on cookie banners, feeds, jobs and prices', 'You leave with a receipt'],
    },
    tech: ['three.js', 'WebGL', 'Astro', 'Svelte', 'MDX', 'Firestore', 'Vercel AI SDK'],
    badge: 'live',
    order: 2,
  },
  {
    slug: 'datavism',
    name: 'datavism.org',
    year: '2026',
    url: 'https://datavism.org',
    status: { de: 'Aktiv', en: 'Active' },
    role: { de: 'Eigenprojekt · Konzept & Entwicklung', en: 'Personal project · concept & build' },
    // Brought up to date 2026-12-25 (Frank's ask, wording private): datavism.org's front page is
    // Underground Berlin since that day, and the waitlist, the lines and GHOST's chat it used to
    // show are gone from it. Everything below follows the page's own words, in both languages.
    tagline: {
      de: 'Untergrund Berlin: ein Netzplan von vierzehn echten Orten, an denen Menschen gezählt, gefilmt, gescannt oder gespeichert werden.',
      en: 'Underground Berlin: a map of fourteen real places where people are counted, filmed, scanned or stored.',
    },
    description: {
      de: 'datavism.org ist ein Data-Activism-Lab und zeigt gerade Untergrund Berlin, den Daten-Untergrund der Stadt, gezeichnet wie ein U-Bahn-Plan. Jede Station ist ein Auge. Es öffnet sich, und du stehst vor einem bewegten Mosaik, einer Zahl mit Quelle und einem Ausgang, etwa einem Musterbrief oder einem Zähler, den du dir für dein eigenes Fenster leihen kannst. Vier Linien heißen nach dem, was genommen wird: Gesicht, Bewegung, Ort und die Akte, die es behält. Die fünfte, die Gegenmessung, zählt zurück. In der Stadtansicht liegen dieselben Linien auf den echten Haltestellen. Berlin ist die erste Stadt; wer die eigene kartieren will, schreibt an ghost@datavism.org.',
      en: 'datavism.org is a data-activism lab, and right now it shows Underground Berlin: the city’s data underground, drawn like a metro map. Every station is an eye. It opens, and you stand in front of a moving mosaic, a number with its source, and an exit, such as a template letter or a counter you can borrow for your own window. Four lines are named for what is taken: your face, your movement, your place, and the file that keeps it. The fifth, Countback, lets you do the counting. In the city view the same lines lie on the real stops. Berlin is the first city; if you want to map yours, write to ghost@datavism.org.',
    },
    highlights: {
      de: ['Vierzehn echte Orte auf einem Plan', 'Jede Zahl hat eine Quelle', 'Jede Station hat einen Ausgang: ein Musterbrief, offene Daten, ein Zähler fürs Fenster', 'Auf Englisch und Deutsch, ohne Konto'],
      en: ['Fourteen real places on one map', 'Every number has a source', 'Every station has an exit: a template letter, open data, a counter for your window', 'In English and German, no account'],
    },
    tech: ['Astro', 'TypeScript', 'Canvas', 'Open data'],
    badge: 'live',
    order: 3,
  },
  {
    slug: 'atlas',
    name: 'Atlas',
    year: '2026',
    url: '/atlas',
    status: { de: 'Aktiv', en: 'Active' },
    role: { de: 'Eigenprojekt · Recherche & Kuratierung', en: 'Personal project · research & curation' },
    tagline: {
      de: 'Eine quellenbelegte Landkarte zeitgenössischer Datenkunst.',
      en: 'A source-cited map of contemporary data art.',
    },
    description: {
      de: 'Ein wachsendes, quellenbelegtes Archiv zeitgenössischer Datenkunst — Werke, die Daten und KI als Material und als Gegenstand nehmen: was sie kosten, was sie verbergen, was sie wahrnehmbar machen, was sie sagen lassen. Global recherchiert, nach thematischen Feldern kartiert und filterbar (Feld, Medium, Standpunkt); jeder Eintrag nennt seine Quelle, unsichere Einordnungen sind markiert. Ein lebendiges Verzeichnis, das zugleich das Kollektiv im Feld und das eigene Atelier speist.',
      en: 'A growing, source-cited archive of contemporary data art — works that take data and AI as material and as subject: what they cost, what they hide, what they let us perceive, what they let us say. Researched globally, mapped across thematic fields and filterable (field, medium, stance); every entry names its source, uncertain classifications are flagged. A living index that also feeds the collective in the Field and the Atelier.',
    },
    highlights: {
      de: ['Über 200 Werke, weltweit recherchiert', 'Nach thematischen Feldern kartiert · filterbar', 'Jeder Eintrag quellenbelegt, Unsicheres markiert', 'Futter fürs Feld und fürs Atelier'],
      en: ['200+ works, researched worldwide', 'Mapped across thematic fields · filterable', 'Every entry source-cited, uncertainty flagged', 'Fuel for the Field and the Atelier'],
    },
    tech: ['Astro', 'TypeScript', 'Multi-Agent Research'],
    badge: 'live',
    order: 4,
  },
  // Added 2026-11-23, the day its first episode went up, on Frank's ask. Everything said here is
  // what the channel and that episode say about themselves. A show, not software: the card page
  // declares a series (`schema`), not an application. TikTok and Instagram joined the same night:
  // the TikTok account is listed because its own bio names this site's imprint, not because the
  // handle matches; the Instagram profile cannot be read without a login, so its address is the
  // one Frank gave.
  {
    slug: 'mr-more',
    name: 'MR. MORE',
    year: '2026',
    url: 'https://www.youtube.com/@mrmoreshow',
    channels: [
      { label: 'TikTok', href: 'https://www.tiktok.com/@mrmoreshow' },
      { label: 'Instagram', href: 'https://www.instagram.com/mrmoreshow' },
    ],
    status: { de: 'Aktiv', en: 'Active' },
    role: { de: 'Eigenprojekt · Konzept & Produktion', en: 'Personal project · concept & production' },
    tagline: {
      de: 'Eine Satire auf die Aufmerksamkeitsökonomie, auf YouTube, TikTok und Instagram.',
      en: 'A satire of the attention economy, on YouTube, TikTok and Instagram.',
    },
    description: {
      de: 'Mr. More baut groß. Dann größer. Jede Folge ist ein absurdes Bauprojekt, mit einem Gastgeber und einem unbezahlten Praktikanten, der immer Kevin heißt, in einer Welt, in der Dinge nur existieren, solange jemand zusieht. In der ersten Folge, „The $400,000,000 Slingshot“, wünscht sich ein einziger Kommentar eine Schleuder: Mr. More baut sie, setzt Praktikant Kevin #23 in die Kapsel und lässt die Likes entscheiden, wie weit sie gespannt wird. KI-generierte Satire: Alle Figuren sind fiktiv, Mr. More nutzt das Abbild seines Urhebers. Für Erwachsene, nicht für Kinder.',
      en: 'Mr. More builds big. Then bigger. Every episode is one absurd build, with one host and one unpaid intern who is always called Kevin, in a world where things only exist while somebody is watching. In the first episode, “The $400,000,000 Slingshot”, one comment asks for a slingshot: Mr. More builds it, puts intern Kevin #23 in the capsule and lets the likes decide how far it pulls back. AI-generated satire: every character is fictional, and Mr. More uses the creator’s own likeness. Made for adults, not for kids.',
    },
    highlights: {
      de: ['Ein Gastgeber, ein absurdes Bauprojekt pro Folge', 'Ein unbezahlter Praktikant, der immer Kevin heißt', 'Dinge existieren nur, solange jemand zusieht', 'KI-generiert, alle Figuren fiktiv, für Erwachsene'],
      en: ['One host, one absurd build per episode', 'An unpaid intern who is always called Kevin', 'Things only exist while somebody is watching', 'AI-generated, every character fictional, made for adults'],
    },
    tech: ['YouTube', 'TikTok', 'Instagram', 'AI-generated video'],
    badge: 'live',
    order: 1,
    schema: 'CreativeWorkSeries',
  },
  // Added 2026-11-29 on Frank's ask, the night its landing page went up. Everything said here is
  // what painpointgame.com says about itself; the game is not out yet, so it stands as in
  // development and the card page declares a video game, not a business application.
  // Brought up to date 2026-12-04: the text follows painpointgame.com as it reads since
  // 2026-11-30 and the trailer it shows. It names no game rule (what a yes pays, what mercy
  // costs): the game's own surfaces carry none while its design is still open (Frank's decision
  // of 2026-11-29, wording private). The game is built in plain JavaScript for the browser; the
  // Svelte and TypeScript build was the September prototype.
  {
    slug: 'pain-point',
    name: 'Pain Point',
    year: '2026',
    url: 'https://painpointgame.com',
    status: { de: 'In Entwicklung', en: 'In development' },
    role: { de: 'Eigenprojekt · Konzept & Entwicklung', en: 'Personal project · concept & build' },
    tagline: {
      de: 'Ein interaktives Drama für den Browser, über Menschen, die prüfen, was eine KI entscheidet.',
      en: 'An interactive drama for the browser, about the people who review what an AI decides.',
    },
    description: {
      de: 'Loop ist die KI, die fast alles betreibt, für die wenigen, denen sie gehört. Sie hat fast alle Arbeit übernommen. Aber sie übersieht noch Dinge, also hält sie Menschen im Loop. Du bist Prüfer 2342, sitzt zu Hause und prüfst, was Loop über andere Menschen entscheidet. Loop prüft auch dich. Um sechs ist die Miete fällig. Season 1 heißt Human Review. Das Spiel ist noch nicht erschienen; auf painpointgame.com laufen der Trailer und eine Erinnerung für den Start. KI-generierte Fiktion: Bilder, Clips und Stimmen sind mit KI-Systemen erzeugt, die Menschen darin sind erfunden.',
      en: 'Loop is the AI that runs almost everything now, for the few who own it. It has taken over almost all the work. But it still misses things, so it keeps humans in the Loop. You are Reviewer 2342, at home, reviewing what Loop decides about other people. Loop reviews you too. Rent is due at six. Season 1 is called Human Review. The game is not out yet; painpointgame.com shows the trailer and takes a reminder for launch. AI-generated fiction: the pictures, clips and voices are made with AI systems, and the people in them are invented.',
    },
    highlights: {
      de: ['Du prüfst, was eine KI über andere Menschen entscheidet', 'Die KI prüft auch dich', 'Spielt im Browser, auf Englisch', 'Trailer online, das Spiel kommt bald'],
      en: ['You review what an AI decides about other people', 'The AI reviews you too', 'Plays in the browser, in English', 'Trailer out, the game is coming soon'],
    },
    tech: ['JavaScript', 'Browser', 'AI-generated video', 'AI-generated voices'],
    badge: 'dev',
    order: 0,
    schema: 'VideoGame',
  },
]

export function getProjects(): Project[] {
  return [...projects].sort((a, b) => a.order - b.order)
}
export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug)
}
