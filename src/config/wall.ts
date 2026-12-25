/**
 * THE WALL — the front page since 2026-12-11 (Frank's decision of that day, wording private).
 *
 * The front page shows every project of the house, each as a screen in its own medium's format:
 * a film in 16:9, a show's Shorts in 9:16, a research house as a page of paper, two websites in
 * 16:10. The screen a reader points at (on a phone: the one in the middle of the display) comes
 * on, the others go quiet, and the room takes its light. A size is a format, never a rank. The
 * research house is one of the projects, and its front page of 2026-10-11 moved whole to
 * /research (src/pages/research/index.astro).
 *
 * This file holds the wall's WORDS and the channels' order. What a screen shows and every
 * number on it is derived (src/lib/wall/wall.ts) from the projects' own records: the project
 * register (src/data/projects.ts), the house's stream of live updates, and the snapshot of what
 * the projects that live elsewhere say about themselves (src/data/wall/screens.json). The
 * colours and formats are the stylesheet's (src/styles/room.css).
 *
 * The wording rule of the day (Frank, wording private): the page never frames the projects as
 * "made with AI". He works with data and AI and uses both to build them; the headline is his own
 * sentence, and nothing is listed after it.
 */
import { inWords } from '@/config/edition-wording'

export type ChannelId = 'pain-point' | 'research' | 'mr-more' | 'data-snack' | 'datavism'

export interface ChannelWords {
  id: ChannelId
  /** the entry in src/data/projects.ts this channel shows; the research house has none */
  project?: string
  /** a few words for the menu, lower case: what the project is */
  short: string
  /** the kind of thing it is, the first word on its own page */
  kind: string
}

export const WALL = {
  /** The page's headline, in Frank's own direction and chosen by him (2026-12-12, wording private;
   *  the first, of 2026-12-11, was "I work with data and AI and use both to build my projects in
   *  creative, forward-thinking ways."; the second, of the same day, said "and" twice in a row:
   *  "I love working with data and AI and turning both into innovative, forward-looking
   *  projects."). It is the page's only heading line: no name above it and
   *  no list after it. The name stays where the name query reads it: the page title, the top bar,
   *  the Person data. */
  headline: 'I love turning data and AI into innovative, forward-looking projects.',

  aria: { wall: 'Projects', ticker: 'Latest from the projects' },

  /** the channels, in the wall's order: channel 1 is the first screen */
  channels: [
    { id: 'pain-point', project: 'pain-point', short: 'an interactive drama for the browser', kind: 'Interactive drama' },
    { id: 'research', short: 'machine-run research: practices, a machine, a lab', kind: 'Research house' },
    { id: 'mr-more', project: 'mr-more', short: 'a satire of the attention economy', kind: 'Satire show' },
    { id: 'data-snack', project: 'data-snack', short: 'short games in a 3D diner', kind: 'Browser games' },
    { id: 'datavism', project: 'datavism', short: 'a data-activism lab', kind: 'Data-activism lab' },
  ] as ChannelWords[],

  /** the research house on its screen: its caption line takes the counts it names */
  research: {
    line: (p: { experiments: number; catalogues: number }) =>
      `Machine-run research: three practices, one machine, ${inWords(p.experiments)} experiments, ${inWords(p.catalogues)} catalogues.`,
    bug: 'Running',
    /** its name in the sixth screen's short list, where the house's whole title has no room */
    you: 'The research',
    since: (p: { arrivals: string }) => `Since yesterday: ${p.arrivals}`,
    sinceNone: 'Since yesterday: nothing new yet',
    arrival: ['arrival', 'arrivals'] as const,
    /** the small paper on the screen */
    paper: { kicker: 'Front page', newest: 'Newest' },
  },

  /** the screens' small labels, where a project's own status word does not say it */
  bug: {
    live: 'Live',
    episode: (n: number) => `Ep. ${n}`,
  },

  /** what a screen's caption says it is showing */
  live: {
    painPoint: (p: { showing: string; host: string }) => `${p.showing} · ${p.host}`,
    mrMore: (p: { n: number; title: string }) => `New: Ep. ${p.n}, ${p.title}`,
    dataSnack: (p: { serving: string }) => `Now serving ${p.serving}`,
    datavism: (p: { showing: string }) => `Now showing ${p.showing}`,
  },

  /** the sixth screen: where the reader's attention went on this page */
  you: {
    title: 'You',
    heading: 'Where your attention went',
    lead: 'The sixth screen shows what you looked at here, and for how long.',
    none: 'Nothing yet.',
    /** filled by the script: "1:24 in total." */
    total: '{time} in total.',
    fine: 'Counted on this page while you look. Nothing is stored or sent.',
  },

  ticker: {
    label: 'Latest',
    pause: 'Pause',
    play: 'Play',
    episode: (p: { n: number; title: string }) => `Episode ${p.n}: ${p.title}`,
    fullEpisode: (p: { n: number; title: string }) => `Episode ${p.n} in full: ${p.title}`,
    fullEpisodes: (p: { from: number; to: number }) => `Full episodes ${p.from}–${p.to} on YouTube`,
    painPoint: (p: { showing: string; status: string }) => `${p.showing.toLowerCase()} out · ${p.status.toLowerCase()}`,
    dataSnack: (p: { serving: string }) => `now serving ${p.serving}`,
    datavism: (p: { showing: string }) => `now showing ${p.showing}`,
  },

  inside: {
    /** "Inside" + the house's title, set in italics */
    before: 'Inside',
    lead: 'One of these projects is a house of its own: practices run by machines, a machine with its own investigations, a lab, catalogues. Its front page, with the pulse, the experiments and the newest works, is at',
    enter: 'Enter the research →',
    lab: (p: { experiments: number; lines: number }) => `${inWords(p.experiments)} experiments in ${inWords(p.lines)} research lines`,
    now: (question: string) => `Now: ${question}`,
  },

  about: {
    /** the one line about the person at the foot of the wall; name, role and city are SITE's */
    line: (p: { name: string; role: string; city: string }) =>
      `I am ${p.name}, a ${p.role} in ${p.city}. By day I build a data platform on Google Cloud; these are my own projects.`,
    links: [
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ],
  },

  /** a project's own page (src/components/pages/ProjectRoom.astro) */
  page: {
    back: '← All projects',
    channel: (p: { n: number; of: number }) => `Channel ${p.n} of ${p.of}`,
    next: 'Next channel',
    previous: 'Previous',
    facts: { status: 'Status', since: 'Since', role: 'Role', made: 'Made with', channels: 'Channels' },
    episodes: 'Episodes',
    short: 'Short',
    full: 'Full episode',
    /** data-snack.com's page (2026-12-17): the diner in its own rain, then a walk through it in
     *  screenshots; the captions keep to the diner's own words */
    dataSnack: {
      hero: 'The data-snack diner at night, in the rain; it leans as your pointer moves',
      gallery: 'Inside the diner',
      shots: {
        'pain-point': 'PAIN POINT: one night shift as somebody else. Eight minutes, with Rook.',
        'cookie-roulette': 'Cookie Roulette: ring the bell, take the call, feed the machine, read your bill. Four minutes, with Key.',
        door: 'The way in, drawn live in the browser: the door under the OPEN sign.',
        inside: 'Behind the door: the booths, the counter, the check-in.',
        counter: 'At the counter, in the middle of a game.',
        crew: 'The crew: Rook, Key, Bite and Vesper host the games.',
        menu: 'Tonight’s menu: two snacks serving, two still cooking, and the price is what it takes of you.',
      } as Record<string, string>,
    },
    /** datavism.org's page (2026-12-25): a ride through Underground Berlin, then some of its
     *  stations; numbers and claims are the stations' own words, checked there against sources */
    datavism: {
      hero: 'A ride through Underground Berlin: the map, then the mosaics at Kottbusser Tor, Alexanderplatz and Yorckstraße',
      gallery: 'The map and some of its stations',
      shots: {
        city: 'The city view: the same lines over the real stops, out to the airport, 19 km from Alexanderplatz.',
        'kottbusser-tor': 'Kottbusser Tor: 30 cameras film the square. Software decides when an officer looks.',
        alexanderplatz: 'Alexanderplatz: in late 2023 a scanner in a store here turned irises into codes. This iris is made of tiles, and it follows you.',
        tauentzienstrasse: 'Tauentzienstraße: 17.3 million people walked through a curtain of laser light in 2025. The dog does not count.',
        hauptbahnhof: 'Hauptbahnhof: €9.61 buys a thousand contacts on the advertising screens in Berlin’s stations.',
        mollstrasse: 'Mollstraße: 3.6 billion phone locations from Germany were handed out as a free sample. The trace is invented.',
        yorckstrasse: 'Yorckstraße: about 200 windows count back, with traffic counters that a cycling club lends out for free.',
      } as Record<string, string>,
    },
  },
}
