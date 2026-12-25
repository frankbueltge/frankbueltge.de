// src/lib/wall/wall.ts — THE WALL: what the front page's screens show, derived (2026-12-11).
//
// The front page is a wall of screens, one per project (src/config/wall.ts has the words and the
// reason). This module decides what each screen, caption, ticker row and index line says, from
// three records that already exist and nothing else:
//
//   · the project register (src/data/projects.ts): names, taglines, addresses, status words;
//   · the house's stream of live updates (src/lib/ops/live-feed.ts): what the research house
//     landed, by day, with the edition instant src/lib/ops/edition.ts dates the stream by;
//   · the snapshot of what the projects that live elsewhere say about themselves
//     (src/data/wall/screens.json): the show's episodes, the game's status, the magazine's
//     current snack, the lab's state — read from their own pages and feeds, verbatim.
//
// The rules the entrance kept before it (src/components/pages/HomeEdition.astro) hold here too:
// NO NUMBER IS TYPED — every count and date comes from a record; NOTHING IS AUTHORED — titles and
// status words are the records' own, only laid out; A SILENT SOURCE IS A SHORTER WALL — a row
// whose record carries nothing is left out, never filled with a guess. Nothing here reads the
// clock: the same record always yields the same wall.

import { EDITION } from '@/config/edition-wording'
import { NAMING } from '@/config/naming'
import { WALL, type ChannelId, type ChannelWords } from '@/config/wall'
import { getProject, type Project } from '@/data/projects'
import { stepOf } from '@/lib/ecology/programme'
import type { CycleState } from '@/lib/ecology/v3'
import { arrivalsByDay, daysBefore, entryInstant, lineOf, newestOf } from '@/lib/ops/edition'
import type { FeedEntry, HouseId } from '@/lib/ops/house-feed'
import { arrivedAfter, counted, DAY_MS, dayOf } from '@/lib/ops/since'
import { SITE } from '@/lib/site'

// ── the snapshot ─────────────────────────────────────────────────────────────────────────────

export interface Clip {
  id: string
  /** ISO day the clip went up */
  date: string
}

export interface Episode {
  n: number
  title: string
  short: Clip
  /** the full-length cut, where one went up */
  full: Clip | null
}

export interface Screens {
  /** the ISO day the projects' own pages were read */
  checked: string
  painPoint: { source: string; status: string; showing: string }
  mrMore: { source: string; episodes: Episode[] }
  dataSnack: { source: string; serving: string }
  datavism: { source: string; showing: string }
}

const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
const isText = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0

function clip(raw: unknown, where: string): Clip {
  const c = raw as Partial<Clip> | null
  if (!c || !isText(c.id) || !/^[\w-]{6,20}$/.test(c.id) || !isDay(c.date)) throw new Error(`screens.json: ${where} needs an id and a day`)
  return { id: c.id, date: c.date }
}

/**
 * The snapshot, checked. A field missing or malformed stops the build rather than drawing an
 * empty screen that claims to be live: the snapshot is committed by hand or by a refresh, and
 * either can break.
 */
export function readScreens(raw: unknown): Screens {
  const s = raw as Record<string, Record<string, unknown>> | null
  if (!s || !isDay(s.checked)) throw new Error('screens.json: `checked` must be an ISO day')
  const need = (block: string, keys: string[]) => {
    for (const k of keys) if (!isText(s[block]?.[k])) throw new Error(`screens.json: ${block}.${k} is missing`)
  }
  need('painPoint', ['source', 'status', 'showing'])
  need('dataSnack', ['source', 'serving'])
  need('datavism', ['source', 'showing'])
  need('mrMore', ['source'])
  const list = s.mrMore?.episodes
  if (!Array.isArray(list) || list.length === 0) throw new Error('screens.json: mrMore.episodes is empty')
  const episodes = list.map((raw, i): Episode => {
    const e = raw as Record<string, unknown>
    if (typeof e.n !== 'number' || !Number.isInteger(e.n) || e.n < 1 || !isText(e.title)) {
      throw new Error(`screens.json: episode ${i} needs a number and a title`)
    }
    return { n: e.n, title: e.title, short: clip(e.short, `episode ${e.n}.short`), full: e.full ? clip(e.full, `episode ${e.n}.full`) : null }
  })
  return {
    checked: s.checked as unknown as string,
    painPoint: s.painPoint as unknown as Screens['painPoint'],
    mrMore: { source: s.mrMore.source as string, episodes: [...episodes].sort((a, b) => a.n - b.n) },
    dataSnack: s.dataSnack as unknown as Screens['dataSnack'],
    datavism: s.datavism as unknown as Screens['datavism'],
  }
}

// ── small pieces of type ────────────────────────────────────────────────────────────────────

/** A record's straight apostrophes, as this site sets them. */
export const curly = (s: string): string => s.replace(/'/g, '’')

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2026-12-04" → "4 Dec" */
export const dayMonth = (isoDay: string): string => `${Number(isoDay.slice(8, 10))} ${MONTHS[Number(isoDay.slice(5, 7)) - 1]}`

/** "https://www.data-snack.com/x" → "data-snack.com"; a YouTube address is named by its platform. */
export function hostOf(url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, '')
  return host === 'youtube.com' ? 'YouTube' : host
}

export const youtube = {
  short: (id: string) => `https://www.youtube.com/shorts/${id}`,
  full: (id: string) => `https://www.youtube.com/watch?v=${id}`,
}

/** The show's newest episode: the highest number. */
export const newestEpisode = (episodes: readonly Episode[]): Episode => episodes.reduce((a, b) => (b.n > a.n ? b : a))

// ── the media on the screens, all served from this site (the CSP allows no other host) ───────

export const MEDIA = {
  painPoint: {
    poster: '/projects/pain-point/poster.webp',
    webm: '/projects/pain-point/loop.webm',
    mp4: '/projects/pain-point/loop.mp4',
    width: 960,
    height: 540,
  },
  /** a Short's own still, 9:16 */
  mrMore: (id: string) => `/projects/mr-more/${id}.webp`,
  mrMoreSize: { width: 404, height: 720 },
  dataSnack: {
    /** the screen's film (2026-12-17): a camera ride across the rainy plaza, up to the diner's door
     *  and through it, rendered from data-snack.com's own plaza (src/lib/wall/plaza.js) and the room
     *  behind the door on its front page; 16:10, 12.6 s, H.264 so Safari plays it */
    ride: '/projects/data-snack/ride.mp4',
    poster: '/projects/data-snack/ride-poster.webp',
    /** the project page's head: the plaza itself, leaning with the pointer, over this still */
    diner: '/projects/data-snack/diner.webp',
    dinerSize: { width: 1600, height: 900 },
    plaza: (layer: 'far' | 'near' | 'matte', small: boolean) => `/projects/data-snack/plaza/plaza-${layer}${small ? '-s' : ''}.webp`,
    /** screenshots for the page's gallery, 16:10, in the order the page shows them */
    shots: [
      { id: 'pain-point', src: '/projects/data-snack/shot-pain-point.webp', width: 1120, height: 700 },
      { id: 'cookie-roulette', src: '/projects/data-snack/shot-cookie-roulette.webp', width: 1120, height: 700 },
      { id: 'door', src: '/projects/data-snack/shot-door.webp', width: 1120, height: 700 },
      { id: 'inside', src: '/projects/data-snack/shot-inside.webp', width: 1120, height: 700 },
      { id: 'counter', src: '/projects/data-snack/front.webp', width: 960, height: 600 },
      { id: 'crew', src: '/projects/data-snack/shot-crew.webp', width: 1120, height: 700 },
      { id: 'menu', src: '/projects/data-snack/shot-menu.webp', width: 1120, height: 700 },
    ],
  },
  datavism: {
    /** the screen's film and the project page's head (2026-12-25): a ride through Underground
     *  Berlin, from the map through an opening eye to three stations and back, photographed frame
     *  by frame from the page itself; 16:10, 16 s, H.264 so Safari plays it */
    ride: '/projects/datavism/ride.mp4',
    /** the film's first frame, the page's map */
    poster: '/projects/datavism/ride-poster.webp',
    width: 1280,
    height: 800,
    /** screenshots for the page's gallery, 16:10, in the order the page shows them */
    shots: [
      { id: 'city', src: '/projects/datavism/shot-city.webp', width: 1600, height: 1000 },
      { id: 'kottbusser-tor', src: '/projects/datavism/shot-kottbusser-tor.webp', width: 1120, height: 700 },
      { id: 'alexanderplatz', src: '/projects/datavism/shot-alexanderplatz.webp', width: 1120, height: 700 },
      { id: 'tauentzienstrasse', src: '/projects/datavism/shot-tauentzienstrasse.webp', width: 1120, height: 700 },
      { id: 'hauptbahnhof', src: '/projects/datavism/shot-hauptbahnhof.webp', width: 1120, height: 700 },
      { id: 'mollstrasse', src: '/projects/datavism/shot-mollstrasse.webp', width: 1120, height: 700 },
      { id: 'yorckstrasse', src: '/projects/datavism/shot-yorckstrasse.webp', width: 1120, height: 700 },
    ],
  },
  /** a website's front page, 16:10 */
  frontSize: { width: 960, height: 600 },
} as const

// ── the channels ─────────────────────────────────────────────────────────────────────────────

export interface Channel {
  id: ChannelId
  /** 1-based, in the wall's order */
  n: number
  name: string
  /** where the screen leads: the project's own page on this site */
  href: string
  /** the caption's sentence */
  line: string
  /** the caption's mono line: what the screen is showing now */
  live: string
  /** the small label on the screen */
  bug: string
  words: ChannelWords
  /** the register entry, for the four projects that have one */
  project: Project | null
}

export interface ResearchCounts {
  /** experiments running in the lab, by research line */
  experiments: number
  catalogues: number
  /** arrivals since yesterday, see sinceYesterday */
  arrivals: number
}

/** The research house's own title is the house's standing question, set as its name. */
export const researchName = (): string => NAMING.title

/**
 * Arrivals on the edition's own day — the same count the research front page states as "since
 * yesterday" (src/components/pages/HomeEdition.astro): every day after the day the reference
 * point a day before the edition falls on.
 */
export function sinceYesterday(feed: readonly Pick<FeedEntry, 'date'>[], editionMs: number): number {
  const ref = editionMs - DAY_MS
  const counts = arrivalsByDay(feed, daysBefore(dayOf(editionMs), 2))
  return Object.entries(counts).reduce((sum, [day, n]) => (arrivedAfter(day, ref) ? sum + n : sum), 0)
}

export function sinceLine(arrivals: number): string {
  const R = WALL.research
  return arrivals > 0 ? R.since({ arrivals: counted(arrivals, R.arrival) }) : R.sinceNone
}

/** The five channels, in the wall's order, each with what its screen and caption say. */
export function buildChannels(screens: Screens, research: ResearchCounts): Channel[] {
  return WALL.channels.map((words, i): Channel => {
    const n = i + 1
    if (words.id === 'research') {
      return {
        id: 'research',
        n,
        name: researchName(),
        href: '/research',
        line: WALL.research.line({ experiments: research.experiments, catalogues: research.catalogues }),
        live: sinceLine(research.arrivals),
        bug: WALL.research.bug,
        words,
        project: null,
      }
    }
    const project = getProject(words.project ?? '')
    if (!project) throw new Error(`wall: channel "${words.id}" names no project in src/data/projects.ts`)
    const base = { id: words.id, n, name: project.name, href: `/work/${project.slug}`, line: project.tagline.en, words, project }
    switch (words.id) {
      case 'pain-point':
        return {
          ...base,
          live: WALL.live.painPoint({ showing: screens.painPoint.showing, host: hostOf(screens.painPoint.source) }),
          bug: screens.painPoint.status,
        }
      case 'mr-more': {
        const ep = newestEpisode(screens.mrMore.episodes)
        return { ...base, live: WALL.live.mrMore({ n: ep.n, title: curly(ep.title) }), bug: WALL.bug.episode(ep.n) }
      }
      case 'data-snack':
        return {
          ...base,
          live: WALL.live.dataSnack({ serving: screens.dataSnack.serving }),
          bug: project.badge === 'live' ? WALL.bug.live : project.status.en,
        }
      case 'datavism':
        return {
          ...base,
          live: WALL.live.datavism({ showing: screens.datavism.showing }),
          bug: project.badge === 'live' ? WALL.bug.live : project.status.en,
        }
      default:
        throw new Error(`wall: no screen for channel "${words.id}"`)
    }
  })
}

// ── the menu: the projects and the parts inside the research ─────────────────────────────────

export interface NavEntry {
  id: string
  name: string
  href: string
  line: string
}

/** The projects as the menu lists them: the wall's channels, in the wall's order. */
export function projectEntries(): NavEntry[] {
  return WALL.channels.map((words) => {
    if (words.id === 'research') return { id: words.id, name: researchName(), href: '/research', line: words.short }
    const project = getProject(words.project ?? '')
    if (!project) throw new Error(`wall: channel "${words.id}" names no project in src/data/projects.ts`)
    return { id: words.id, name: project.name, href: `/work/${project.slug}`, line: words.short }
  })
}

/** The parts inside the research house, each read from its overview card where it has one. */
export function insideEntries(): NavEntry[] {
  const cards = new Map(NAMING.overview.items.map((c) => [c.id, c]))
  return NAMING.nav.inside.items.map((item) => {
    if ('card' in item) {
      const card = cards.get(item.card)
      if (!card?.title || !card.href) throw new Error(`wall: NAMING.overview.items has no "${item.card}" card to read`)
      return { id: item.id, name: card.title, href: card.href, line: item.line }
    }
    return { id: item.id, name: item.name, href: item.href, line: item.line }
  })
}

// ── the tab and the search snippet ──────────────────────────────────────────────────────────

/**
 * The titles and descriptions of the front page and the research front page. The front page is
 * the authority page for the name query, so its title and description open with the name and the
 * role (src/pages/index.astro tells why); its heading is Frank's sentence instead. Both fit the
 * windows a search result shows: a title of at most sixty characters, a description of at most
 * a hundred and sixty (wall.test.ts holds both).
 */
export function seoOf(page: 'front' | 'research'): { title: string; description: string } {
  if (page === 'research') {
    return {
      title: `${NAMING.title} | ${SITE.name}`,
      description: `How AI can support artistic research: a federated research ecology, Machine Attention, a lab of experiments and its catalogues. Git is the archive.`,
    }
  }
  const names = projectEntries().map((e) => e.name)
  return {
    title: `${SITE.name} — ${SITE.role.en} · Projects`,
    description: `${SITE.name}, ${SITE.role.en}: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}.`,
  }
}

// ── the index's live lines ───────────────────────────────────────────────────────────────────

/** "11 Dec · Subject Line": a row of the stream as one dated line. */
export const datedLine = (e: Pick<FeedEntry, 'date' | 'title' | 'fact'>): string => `${dayMonth(e.date)} · ${lineOf(e)}`

export interface InsideFacts {
  /** the ecology's large question, while it holds one */
  question: string | null
  /** Machine Attention's newest instrument night, already worded */
  attentionNight: string | null
  experiments: number
  lines: number
}

/** The newest row of a house whose address begins with `prefix`. */
function newestAt(feed: readonly FeedEntry[], house: HouseId, prefix: string): FeedEntry | null {
  return newestOf(
    feed.filter((e) => e.href.startsWith(prefix)),
    [house],
  )
}

/** One live line per part inside the research, keyed by the part's id; a part whose record
 *  carries nothing gets none. */
export function insideLive(feed: readonly FeedEntry[], facts: InsideFacts): Record<string, string | null> {
  const dated = (e: FeedEntry | null) => (e ? datedLine(e) : null)
  return {
    ecology: facts.question ? WALL.inside.now(facts.question) : null,
    attention: facts.attentionNight,
    'nightly-line': dated(newestOf(feed, ['nightly-line'])),
    'n-1': dated(newestOf(feed, ['n-1'])),
    lab: WALL.inside.lab({ experiments: facts.experiments, lines: facts.lines }),
    'common-ground': (() => {
      const e = newestAt(feed, 'lab', '/trending')
      return e?.fact ? `${dayMonth(e.date)} · ${e.fact}` : dated(e)
    })(),
    catalogues: dated(newestOf(feed, ['catalogues'])),
    post: null,
  }
}

// ── the research house's own small front page, on its screen ─────────────────────────────────

/**
 * The lead of the research front page, in the words that page uses (EDITION.lead.programme):
 * while the ecology holds one large question, its kicker and the question; while it chooses, the
 * choosing; without a programme, nothing. Read the way HomeEdition.astro reads it, so the screen
 * and the page it opens never disagree.
 */
export function programmeLead(cycle: Pick<CycleState, 'cycle' | 'programme'>): { kicker: string; title: string } | null {
  const programme = cycle.programme ?? null
  if (!programme) return null
  const P = EDITION.lead.programme
  if (programme.status === 'selecting') return { kicker: P.selectingKicker, title: P.selectingTitle }
  if (!programme.question) return null
  if (programme.status === 'chosen') {
    return programme.chosenOn ? { kicker: P.chosenKicker({ opens: daysBefore(programme.chosenOn, -1) }), title: programme.question } : null
  }
  const step = stepOf(cycle.cycle, programme.firstCycle) ?? 1
  return { kicker: P.runningKicker({ step, cycle: `cycle ${String(cycle.cycle).padStart(3, '0')}` }), title: programme.question }
}

// ── the ticker ───────────────────────────────────────────────────────────────────────────────

export interface TickerRow {
  /** ISO day, or null for a project's standing state */
  date: string | null
  name: string
  text: string
  href: string
}

/**
 * The show's rows: every Short on the day it went up; full-length cuts that went up together on
 * one day as one row.
 */
export function showRows(episodes: readonly Episode[], name: string, channelHref: string): TickerRow[] {
  const T = WALL.ticker
  const rows: TickerRow[] = episodes.map((e) => ({
    date: e.short.date,
    name,
    text: T.episode({ n: e.n, title: curly(e.title) }),
    href: youtube.short(e.short.id),
  }))
  const fullByDay = new Map<string, Episode[]>()
  for (const e of episodes) {
    if (!e.full) continue
    const list = fullByDay.get(e.full.date)
    if (list) list.push(e)
    else fullByDay.set(e.full.date, [e])
  }
  for (const [date, list] of fullByDay) {
    const sorted = [...list].sort((a, b) => a.n - b.n)
    const only = sorted.length === 1 ? sorted[0] : null
    rows.push({
      date,
      name,
      text: only ? T.fullEpisode({ n: only.n, title: curly(only.title) }) : T.fullEpisodes({ from: sorted[0].n, to: sorted.at(-1)!.n }),
      href: only?.full ? youtube.full(only.full.id) : channelHref,
    })
  }
  return rows
}

/**
 * The house's rows: the newest of each house within `days` days of the edition, so a night of
 * a dozen readings is one row and not the whole ticker. The lab, whose instruments are separate
 * experiments, gives up to `labRows` rows of different experiments.
 */
export function houseRows(feed: readonly FeedEntry[], editionDay: string, days: number, labRows = 2): TickerRow[] {
  const from = daysBefore(editionDay, days - 1)
  const recent = feed.filter((e) => e.date >= from && !e.withdrawn)
  const newestFirst = [...recent].sort((a, b) => (a.date === b.date ? entryInstant(b) - entryInstant(a) : a.date < b.date ? 1 : -1))
  const taken = new Map<HouseId, Set<string>>()
  const rows: TickerRow[] = []
  for (const e of newestFirst) {
    const seen = taken.get(e.house) ?? new Set<string>()
    const limit = e.house === 'lab' ? labRows : 1
    if (seen.size >= limit || seen.has(e.title)) continue
    seen.add(e.title)
    taken.set(e.house, seen)
    rows.push({ date: e.date, name: e.houseName, text: lineOf(e), href: e.href })
  }
  return rows
}

/**
 * The ticker: the dated rows, newest day first (rows of one day keep the order they are given
 * in), cut to `max`; then the projects' standing rows, which carry no day.
 */
export function tickerRows(dated: readonly TickerRow[], standing: readonly TickerRow[], max = 12): TickerRow[] {
  const order = dated.map((row, i) => ({ row, i }))
  order.sort((a, b) => (a.row.date === b.row.date ? a.i - b.i : (a.row.date ?? '') < (b.row.date ?? '') ? 1 : -1))
  return [...order.slice(0, max).map((o) => o.row), ...standing]
}

/** The standing rows of the projects that live elsewhere: what each says about itself today. */
export function standingRows(screens: Screens, names: Record<'pain-point' | 'data-snack' | 'datavism', string>): TickerRow[] {
  const T = WALL.ticker
  return [
    { date: null, name: names['pain-point'], text: T.painPoint(screens.painPoint), href: '/work/pain-point' },
    { date: null, name: names['data-snack'], text: T.dataSnack(screens.dataSnack), href: '/work/data-snack' },
    { date: null, name: names.datavism, text: T.datavism(screens.datavism), href: '/work/datavism' },
  ]
}
