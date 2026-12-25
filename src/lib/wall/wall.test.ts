// The wall's derivations (src/lib/wall/wall.ts): what each screen, caption, ticker row and index
// line of the front page says, from the records and nothing else (2026-12-11).
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { EDITION, inWords } from '@/config/edition-wording'
import { NAMING } from '@/config/naming'
import { WALL } from '@/config/wall'
import screensData from '@/data/wall/screens.json'
import { getProject } from '@/data/projects'
import type { FeedEntry } from '@/lib/ops/house-feed'
import {
  MEDIA,
  buildChannels,
  curly,
  dayMonth,
  hostOf,
  houseRows,
  insideEntries,
  insideLive,
  newestEpisode,
  programmeLead,
  projectEntries,
  readScreens,
  seoOf,
  showRows,
  sinceLine,
  sinceYesterday,
  standingRows,
  tickerRows,
  youtube,
  type Episode,
  type Screens,
  type TickerRow,
} from './wall'

const publicFile = (path: string) => fileURLToPath(new URL(`../../../public${path}`, import.meta.url))
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T
const screens = readScreens(screensData)

const row = (p: Partial<FeedEntry> & Pick<FeedEntry, 'date' | 'house' | 'title'>): FeedEntry => ({
  time: null,
  source: 'lab' as FeedEntry['source'],
  houseName: p.house,
  fact: null,
  kind: 'entry',
  href: `/${p.house}`,
  withdrawn: false,
  voice: null,
  ...p,
})

const episode = (n: number, shortDay: string, full: { id: string; date: string } | null = null): Episode => ({
  n,
  title: `Episode title ${n}`,
  short: { id: `short-id-${n}`, date: shortDay },
  full,
})

describe('the snapshot of the projects that live elsewhere', () => {
  it('reads the committed snapshot, with the show’s episodes in their order', () => {
    expect(screens.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    const numbers = screens.mrMore.episodes.map((e) => e.n)
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b))
    expect(new Set(numbers).size).toBe(numbers.length)
  })

  it('stops the build on a snapshot that is missing a field, rather than drawing a screen that claims to be live', () => {
    const noDay = clone(screensData) as Record<string, unknown>
    delete noDay.checked
    expect(() => readScreens(noDay)).toThrow(/checked/)

    const noSnack = clone(screensData) as { dataSnack: { serving: string } }
    noSnack.dataSnack.serving = '  '
    expect(() => readScreens(noSnack)).toThrow(/dataSnack\.serving/)

    const noEpisodes = clone(screensData) as { mrMore: { episodes: unknown[] } }
    noEpisodes.mrMore.episodes = []
    expect(() => readScreens(noEpisodes)).toThrow(/episodes/)

    const badNumber = clone(screensData) as { mrMore: { episodes: { n: unknown }[] } }
    badNumber.mrMore.episodes[0].n = 'one'
    expect(() => readScreens(badNumber)).toThrow(/number/)

    const badClip = clone(screensData) as { mrMore: { episodes: { short: { id: string } }[] } }
    badClip.mrMore.episodes[0].short.id = 'not an id'
    expect(() => readScreens(badClip)).toThrow(/id and a day/)
  })

  it('serves every picture and film a screen shows from this site, and each is there', () => {
    // The CSP admits images and media from this origin only: a screen that pointed anywhere else
    // would stay black.
    const files = [
      MEDIA.painPoint.poster,
      MEDIA.painPoint.webm,
      MEDIA.painPoint.mp4,
      MEDIA.dataSnack.ride,
      MEDIA.dataSnack.poster,
      MEDIA.dataSnack.diner,
      ...(['far', 'near', 'matte'] as const).flatMap((l) => [MEDIA.dataSnack.plaza(l, false), MEDIA.dataSnack.plaza(l, true)]),
      ...MEDIA.dataSnack.shots.map((s) => s.src),
      MEDIA.datavism.ride,
      MEDIA.datavism.poster,
      ...MEDIA.datavism.shots.map((s) => s.src),
      ...screens.mrMore.episodes.map((e) => MEDIA.mrMore(e.short.id)),
    ]
    for (const f of files) {
      expect(f.startsWith('/projects/'), f).toBe(true)
      expect(existsSync(publicFile(f)), f).toBe(true)
    }
  })

  it('offers the H.264 film before the WebM one, so Safari does not pick the VP9 file and stay black', () => {
    for (const page of ['../../components/pages/HomeWall.astro', '../../components/pages/ProjectRoom.astro']) {
      const src = readFileSync(fileURLToPath(new URL(page, import.meta.url)), 'utf8')
      const mp4 = src.indexOf('MEDIA.painPoint.mp4')
      const webm = src.indexOf('MEDIA.painPoint.webm')
      expect(mp4, page).toBeGreaterThan(-1)
      expect(webm === -1 || mp4 < webm, page).toBe(true)
    }
  })
})

describe('the channels', () => {
  const channels = buildChannels(screens, { experiments: 21, catalogues: 4, arrivals: 14 })

  it('are the five projects, numbered in the wall’s order', () => {
    expect(channels.map((c) => c.id)).toEqual(WALL.channels.map((w) => w.id))
    expect(channels.map((c) => c.n)).toEqual([1, 2, 3, 4, 5])
  })

  it('lead to each project’s own page, and the research house to its front page', () => {
    for (const c of channels) {
      if (c.id === 'research') {
        expect(c.href).toBe('/research')
        expect(c.name).toBe(NAMING.title)
        expect(c.project).toBeNull()
      } else {
        expect(c.project).not.toBeNull()
        expect(c.href).toBe(`/work/${c.project!.slug}`)
        expect(c.line).toBe(c.project!.tagline.en)
      }
    }
  })

  it('name only projects the register holds', () => {
    for (const w of WALL.channels) if (w.id !== 'research') expect(getProject(w.project ?? ''), w.id).toBeTruthy()
  })

  it('show the show’s newest episode, by number, whatever order the snapshot lists them in', () => {
    const shuffled: Screens = { ...screens, mrMore: { ...screens.mrMore, episodes: [episode(2, '2026-11-25'), episode(7, '2026-12-20'), episode(5, '2026-12-10')] } }
    const show = buildChannels(shuffled, { experiments: 1, catalogues: 1, arrivals: 0 }).find((c) => c.id === 'mr-more')!
    expect(show.bug).toBe(WALL.bug.episode(7))
    expect(show.live).toBe(WALL.live.mrMore({ n: 7, title: 'Episode title 7' }))
    expect(newestEpisode(shuffled.mrMore.episodes).n).toBe(7)
  })

  it('count the research house in words up to twelve, as the research front page does', () => {
    const research = channels.find((c) => c.id === 'research')!
    expect(research.line).toContain(`${inWords(21)} experiments`)
    expect(research.line).toContain('four catalogues')
  })

  it('say “since yesterday” in the singular, the plural, and for nothing', () => {
    expect(sinceLine(0)).toBe(WALL.research.sinceNone)
    expect(sinceLine(1)).toMatch(/1 arrival$/)
    expect(sinceLine(14)).toMatch(/14 arrivals$/)
  })
})

describe('since yesterday', () => {
  it('counts the rows dated after the day a day before the edition falls on', () => {
    const editionMs = Date.parse('2026-12-11T22:59:00Z')
    const feed = [
      { date: '2026-12-11' },
      { date: '2026-12-11' },
      { date: '2026-12-11' },
      { date: '2026-12-10' },
      { date: '2026-12-09' },
    ]
    expect(sinceYesterday(feed, editionMs)).toBe(3)
    expect(sinceYesterday([], editionMs)).toBe(0)
  })
})

describe('the menu', () => {
  it('lists the projects in the wall’s order, the research house as one of them', () => {
    const entries = projectEntries()
    expect(entries.map((e) => e.id)).toEqual(WALL.channels.map((w) => w.id))
    expect(entries.find((e) => e.id === 'research')?.href).toBe('/research')
    for (const e of entries) expect(e.line.length).toBeGreaterThan(0)
  })

  it('reads the parts inside the research from their overview cards, and none of them leads to /work', () => {
    const inside = insideEntries()
    expect(inside.map((e) => e.id)).toEqual(NAMING.nav.inside.items.map((i) => i.id))
    for (const e of inside) {
      expect(e.name.length, e.id).toBeGreaterThan(0)
      expect(e.href.startsWith('/'), e.id).toBe(true)
      expect(e.href.startsWith('/work'), e.id).toBe(false)
    }
  })
})

describe('the index’s live lines', () => {
  const feed = [
    row({ date: '2026-12-11', house: 'nightly-line', title: 'Subject Line' }),
    row({ date: '2026-12-08', house: 'nightly-line', title: 'Older Line' }),
    row({ date: '2026-12-10', house: 'lab', title: 'Common Ground', fact: 'what the web searched', href: '/trending/2026-12-10' }),
    row({ date: '2026-12-11', house: 'lab', title: 'Invoked Past', href: '/invoked-past' }),
  ]

  it('dates each part by its newest row, and leaves a part whose record carries nothing without a line', () => {
    const live = insideLive(feed, { question: 'How close?', attentionNight: null, experiments: 21, lines: 4 })
    expect(live['nightly-line']).toBe('11 Dec · Subject Line')
    expect(live['common-ground']).toBe('10 Dec · what the web searched')
    expect(live.ecology).toBe(WALL.inside.now('How close?'))
    expect(live.attention).toBeNull()
    expect(live['n-1']).toBeNull()
    expect(live.catalogues).toBeNull()
    expect(live.lab).toBe(`21 experiments in four research lines`)
  })

  it('has a line slot for every part the menu lists', () => {
    const live = insideLive([], { question: null, attentionNight: null, experiments: 0, lines: 0 })
    for (const item of NAMING.nav.inside.items) expect(item.id in live, item.id).toBe(true)
  })
})

describe('the research house’s screen', () => {
  const P = EDITION.lead.programme
  const question = 'How close are the tipping elements?'

  it('words the lead the way the research front page does', () => {
    expect(programmeLead({ cycle: 21, programme: { status: 'selecting' } } as never)).toEqual({ kicker: P.selectingKicker, title: P.selectingTitle })
    expect(programmeLead({ cycle: 20, programme: { status: 'chosen', question, chosenOn: '2026-12-03' } } as never)).toEqual({
      kicker: P.chosenKicker({ opens: '2026-12-04' }),
      title: question,
    })
    expect(programmeLead({ cycle: 23, programme: { status: 'running', question, firstCycle: 21 } } as never)).toEqual({
      kicker: P.runningKicker({ step: 3, cycle: 'cycle 023' }),
      title: question,
    })
  })

  it('shows no lead without a programme or without a question', () => {
    expect(programmeLead({ cycle: 21, programme: null } as never)).toBeNull()
    expect(programmeLead({ cycle: 21, programme: { status: 'running', question: null, firstCycle: 21 } } as never)).toBeNull()
  })
})

describe('the ticker', () => {
  it('gives every Short its own row, and full cuts that went up together one row', () => {
    const together = [1, 2, 3].map((n) => episode(n, `2026-11-2${n}`, { id: `full-id-${n}`, date: '2026-12-11' }))
    const rows = showRows(together, 'MR. MORE', '/work/mr-more')
    expect(rows).toHaveLength(4)
    expect(rows.slice(0, 3).map((r) => r.href)).toEqual(together.map((e) => youtube.short(e.short.id)))
    expect(rows[3]).toEqual({ date: '2026-12-11', name: 'MR. MORE', text: WALL.ticker.fullEpisodes({ from: 1, to: 3 }), href: '/work/mr-more' })

    const alone = showRows([episode(4, '2026-12-04', { id: 'full-id-4', date: '2026-12-12' })], 'MR. MORE', '/work/mr-more')
    expect(alone[1]).toEqual({ date: '2026-12-12', name: 'MR. MORE', text: WALL.ticker.fullEpisode({ n: 4, title: 'Episode title 4' }), href: youtube.full('full-id-4') })
  })

  it('takes the newest row of each house in the window, and up to two different experiments of the lab', () => {
    const feed = [
      row({ date: '2026-12-11', house: 'lab', title: 'Comma', time: '2026-12-11T05:00:00Z' }),
      row({ date: '2026-12-11', house: 'lab', title: 'Comma', time: '2026-12-11T06:00:00Z' }),
      row({ date: '2026-12-11', house: 'lab', title: 'Ducking', time: '2026-12-11T04:00:00Z' }),
      row({ date: '2026-12-10', house: 'lab', title: 'Balance' }),
      row({ date: '2026-12-11', house: 'n-1', title: 'Record 12' }),
      row({ date: '2026-12-10', house: 'n-1', title: 'Record 11' }),
      row({ date: '2026-12-11', house: 'catalogues', title: 'Withdrawn', withdrawn: true }),
      row({ date: '2026-12-01', house: 'nightly-line', title: 'Too old' }),
    ]
    const rows = houseRows(feed, '2026-12-11', 3)
    expect(rows.map((r) => r.text)).toEqual(['Comma', 'Ducking', 'Record 12'])
  })

  it('orders the dated rows newest day first, keeps a day’s order, cuts them, then adds the standing rows', () => {
    const r = (date: string, text: string): TickerRow => ({ date, name: 'x', text, href: '/' })
    const standing = standingRows(screens, { 'pain-point': 'Pain Point', 'data-snack': 'data-snack.com', datavism: 'datavism.org' })
    const rows = tickerRows([r('2026-12-09', 'a'), r('2026-12-11', 'b'), r('2026-12-11', 'c'), r('2026-12-10', 'd')], standing, 3)
    expect(rows.map((x) => x.text).slice(0, 3)).toEqual(['b', 'c', 'd'])
    expect(rows.slice(3)).toEqual(standing)
    for (const s of standing) {
      expect(s.date).toBeNull()
      expect(s.href.startsWith('/work/')).toBe(true)
    }
  })
})

describe('the tab and the search snippet', () => {
  it('fit a search result’s windows, on the front page and on the research front page', () => {
    for (const page of ['front', 'research'] as const) {
      const { title, description } = seoOf(page)
      expect(title.length, title).toBeLessThanOrEqual(60)
      expect(description.length, description).toBeLessThanOrEqual(160)
      expect(description.length, description).toBeGreaterThan(70)
    }
  })

  it('name every project in the front page’s description, in the wall’s order', () => {
    const { description } = seoOf('front')
    let at = -1
    for (const e of projectEntries()) {
      const i = description.indexOf(e.name)
      expect(i, e.name).toBeGreaterThan(at)
      at = i
    }
  })
})

describe('small pieces of type', () => {
  it('sets dates, hosts and apostrophes the way the site does', () => {
    expect(dayMonth('2026-12-04')).toBe('4 Dec')
    expect(dayMonth('2026-01-31')).toBe('31 Jan')
    expect(hostOf('https://www.data-snack.com/x')).toBe('data-snack.com')
    expect(hostOf('https://www.youtube.com/@mrmoreshow')).toBe('YouTube')
    expect(curly("Can't")).toBe('Can’t')
  })
})

describe('the wall’s words', () => {
  // Every string the wall's words make, its functions called with sample values.
  const strings: string[] = []
  const walk = (v: unknown): void => {
    if (typeof v === 'string') strings.push(v)
    else if (typeof v === 'function') strings.push(String(v({ n: 2, title: 't', showing: 's', host: 'h', serving: 's', status: 's', experiments: 2, catalogues: 2, lines: 2, from: 1, to: 2, arrivals: '2', name: 'n', role: 'r', city: 'c', of: 5 })))
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  walk(WALL)

  it('never frame the projects as made with AI (Frank, 2026-12-11, wording private)', () => {
    for (const s of strings) expect(s, s).not.toMatch(/made with AI|with AI:|AI-made|AI-generated projects/i)
  })

  it('call nothing art', () => {
    for (const s of strings) expect(s, s).not.toMatch(/\bart\b|\bartwork|\bartist\b/i)
  })

  it('keep the headline the wall’s only heading line, with no name above it', () => {
    const wall = readFileSync(fileURLToPath(new URL('../../components/pages/HomeWall.astro', import.meta.url)), 'utf8')
    expect(wall.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(wall).toMatch(/<h1 class="wall-h1">\{WALL\.headline\}<\/h1>/)
    expect(WALL.headline).not.toMatch(/Bültge|Bueltge/)
  })
})
