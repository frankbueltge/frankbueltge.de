// The signal log against the real record — not only the fixtures. What the entrance shows on any
// given night depends on what the pipelines committed, so these tests assert what must hold on
// every night: every source speaks, the top twenty are the newest twenty and span the house, a
// reading in the log says what the experiment's own card says, and nothing depends on the clock.
import consensusLatest from '@/data/consensus/latest.json'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NAMING } from '@/config/naming'
import { WERKE } from '@/data/werke'
import { loadRelayExtras } from '@/lib/ecology/convening'
import { READOUTS, type ReadoutId } from '@/lib/experiments/readouts'
import { FEED_DEPTH, FEED_TOP, SOURCE_ORDER, streamOf, topOf, type SourceId } from './house-feed'
import { buildFeed, buildHouseFeed, datedOpenCycleWorks, loadFeedInput, readArchive } from './live-feed'

const real = buildHouseFeed()

describe('the stream reads the whole house', () => {
  it('hears from every source it reads', () => {
    const sources = new Set(real.map((e) => e.source))
    // The dataset register speaks from the first night its builder dates anything (the stamps of
    // 2026-10-05). A register written before that has no day to file a row under, and is silent
    // rather than dated by the build — so it is held to speaking only once it carries a date.
    const datasetsDated = loadFeedInput().datasets.some((d) => d.probed_on || d.first_seen_on || d.reachability_changed_on)
    for (const s of SOURCE_ORDER) {
      if (s === 'datasets' && !datasetsDated) continue
      expect(sources.has(s), `${s} contributes nothing to the signal log`).toBe(true)
    }
  })

  it('carries the ecology, the lab, Machine Attention, the catalogues, the Middle and the houses beside them', () => {
    const houses = new Set(real.map((e) => e.house))
    for (const h of ['atelier', 'field', 'studio', 'nightly-line', 'arch', 'n-1', 'lab', 'attention', 'ecology', 'catalogues', 'middle'] as const) {
      expect(houses.has(h), `${h} contributes nothing`).toBe(true)
    }
  })

  it('carries the relay as its counted relations only — no row per handoff', () => {
    // the handoffs are drawn on /encounters, where the relay is (Frank, 2026-10-05, wording private)
    const middle = real.filter((e) => e.house === 'middle')
    expect(middle.map((e) => e.source)).toEqual(middle.map(() => 'relay'))
    expect(middle.map((e) => e.href)).toEqual(middle.map(() => '/encounters#relay'))
    expect(real.some((e) => e.href.includes('#handoff-'))).toBe(false)
  })

  it('completes every row from its record', () => {
    for (const e of real) {
      expect(e.date, e.title).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      if (e.time) expect(e.time.slice(0, 10), e.title).toBe(e.date)
      expect(e.title.length, e.href).toBeGreaterThan(0)
      expect(e.href, e.title).toMatch(/^(\/|https?:)/)
      expect(e.kind.length, e.title).toBeGreaterThan(0)
      expect(e.houseName.length, e.title).toBeGreaterThan(0)
      if (e.fact !== null) expect(e.fact.length, e.title).toBeGreaterThan(0)
    }
  })

  it('carries one row per thing per day', () => {
    const keys = real.map((e) => `${e.source}|${e.house}|${e.href}|${e.title}|${e.date}`)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('lists every lab experiment and instrument /experiments renders, on its shelf day', () => {
    // one row on the day each work opened, and since 2026-10-17 a second on the day a retired one
    // was stopped
    const shelf = real.filter((e) => e.source === 'shelf')
    expect(shelf).toHaveLength(WERKE.filter((w) => w.line).length + WERKE.filter((w) => w.line && w.retired).length)
  })

  it('dates each retirement on the day the register says it was stopped', () => {
    for (const w of WERKE.filter((x) => x.line && x.retired)) {
      const row = real.find((e) => e.source === 'shelf' && e.href === w.href && e.date === w.retired!.on)
      expect(row, `${w.id} has no retirement row on ${w.retired!.on}`).toBeDefined()
    }
  })

  it('carries the practices’ cycle artifacts, so the Atelier’s newest row is not a work of July', () => {
    for (const practice of ['atelier', 'field'] as const) {
      const shipped = loadFeedInput().artifacts.filter((a) => a.practice === practice && !a.fromWorksRegister && a.date)
      expect(shipped.length, `${practice} has committed no dated cycle artifact`).toBeGreaterThan(0)
      const rows = real.filter((e) => e.house === practice && e.source === 'artifact')
      expect(rows).toHaveLength(shipped.length)
      const newest = shipped.map((a) => a.date!).sort().at(-1)!
      expect(real.find((e) => e.house === practice)!.date >= newest).toBe(true)
    }
  })
})

describe('the entrance’s twenty', () => {
  const top = topOf(real, FEED_TOP)

  it('are the twenty newest, in the stream’s own order', () => {
    expect(top).toHaveLength(FEED_TOP)
    expect(top).toEqual(real.slice(0, FEED_TOP))
    const dates = top.map((e) => e.date)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('show the breadth of the house, not one source’s flood', () => {
    const sources = new Set(top.map((e) => e.source))
    const houses = new Set(top.map((e) => e.house))
    // Breadth is held against what the record says spoke lately, not against a fixed four: when the
    // practices fall silent for days the lab's nightly readings are the only newest rows, and the
    // entrance must say so rather than turn CI (and every deploy) red. The silence itself is the
    // sentinel's to report. The window is three days from the newest row; dates are plain strings,
    // so nothing here reads the clock.
    const newest = Date.parse(`${top[0]!.date}T00:00:00Z`)
    const lately = real.filter((e) => newest - Date.parse(`${e.date}T00:00:00Z`) <= 2 * 86_400_000)
    const spokeSources = new Set(lately.map((e) => e.source)).size
    const spokeHouses = new Set(lately.map((e) => e.house)).size
    expect(sources.size, [...sources].join(', ')).toBeGreaterThanOrEqual(Math.min(4, spokeSources))
    expect(houses.size, [...houses].join(', ')).toBeGreaterThanOrEqual(Math.min(4, spokeHouses))
    // a counted source is one row a day: no catalogue or stage fills the entrance on its own
    for (const counted of ['papers', 'atlas', 'datasets', 'relay'] as SourceId[]) {
      const days = real.filter((e) => e.source === counted).map((e) => e.date)
      expect(new Set(days).size, counted).toBe(days.length)
    }
  })

  it('give every source of a day its turn before any source takes a second', () => {
    // over the whole stream, not only the entrance: on every day, the first rows are one per
    // source, as many as that day has sources — the round-robin of sortFeed, held on the record
    const days = new Map<string, typeof real>()
    for (const e of real) days.set(e.date, [...(days.get(e.date) ?? []), e])
    for (const [date, rows] of days) {
      const sources = new Set(rows.map(streamOf))
      expect(new Set(rows.slice(0, sources.size).map(streamOf)).size, date).toBe(sources.size)
    }
  })

  it('show every source that spoke on the entrance’s newest day', () => {
    const newest = top[0]!.date
    const spoke = new Set(real.filter((e) => e.date === newest).map(streamOf))
    // there are fewer sources than rows on the entrance, so every one of them gets its turn there
    expect(spoke.size).toBeLessThanOrEqual(FEED_TOP)
    expect(new Set(top.filter((e) => e.date === newest).map(streamOf))).toEqual(spoke)
  })

  it('leave the longer log to /now, which reaches further back', () => {
    expect(real.length).toBeGreaterThan(FEED_DEPTH)
    expect(topOf(real, FEED_DEPTH)).toHaveLength(FEED_DEPTH)
  })
})

describe('a reading says what the experiment’s own card says', () => {
  // The card on /experiments reads each experiment's newest file through READOUTS
  // (thumbnails.test.ts holds that half); the log reads every file of the same archive with the
  // same composer. So the log's newest reading of an instrument must state exactly the readout of
  // that instrument's newest committed record — and the card and the log are one sentence.
  const SAME_RECORD: ReadoutId[] = [
    'protokoll',
    'beifang',
    'trending',
    'round-number',
    'tell',
    'redaction',
    'pattern',
    'praemie',
    'parallaxe',
    'consensus',
    'invoked-past',
    'balance',
    'correction',
    'ghost-fleet',
  ]

  it.each(SAME_RECORD)('%s', (id) => {
    const werk = WERKE.find((w) => w.id === id)!
    const title = typeof werk.title === 'string' ? werk.title : werk.title.en
    const newest = real.find((e) => e.source === 'reading' && e.title === title)
    expect(newest, `${id} has no reading in the log`).toBeDefined()
    const records = loadFeedInput().instruments[id] ?? []
    const record = [...records].sort((a, b) => (a.fileDate ?? '').localeCompare(b.fileDate ?? '')).at(-1)!.record
    expect(newest!.fact).toBe(READOUTS[id](record))
    expect(newest!.fact, `${id}: the newest record states no reading`).not.toBeNull()
  })

  it('files the newest reading under the day its latest record names', () => {
    const newest = real.find((e) => e.source === 'reading' && e.title === 'Consensus')!
    expect(newest.date).toBe(consensusLatest.date)
    expect(newest.time).toBe(new Date(consensusLatest.generated_at).toISOString())
  })
})

describe('nothing depends on the clock', () => {
  afterEach(() => vi.useRealTimers())

  it('builds the same stream in 2020 and in 2030 from the same record', () => {
    const input = loadFeedInput()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2020-01-01T00:00:00Z'))
    const then = buildFeed(input)
    vi.setSystemTime(new Date('2030-12-31T23:59:59Z'))
    const later = buildFeed(input)
    expect(later).toEqual(then)
    expect(then).toEqual(real)
  })

  it('reads an archive’s days and nothing else — not its latest copy, not its other records', () => {
    const days = readArchive('src/data/redaction')
    expect(days.length).toBeGreaterThan(0)
    for (const d of days) expect(d.fileDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    // redaction keeps a second record under world/ — another instrument's file, not a day of this one
    expect(days.every((d) => (d.record as { date?: string }).date === d.fileDate)).toBe(true)
    expect(readArchive('src/data/does-not-exist')).toEqual([])
  })
})

describe('the wording on the pages', () => {
  it('heads the log with the kicker the room has always had', () => {
    expect(NAMING.opsRoom.signal.kicker).toBe('SIGNAL LOG')
  })
})

describe('the convening joins the ecology’s turns (2026-10-08)', () => {
  it('reaches the stream from cycle.json and the relay, under the ecology’s own name', () => {
    const rows = buildFeed({
      cycle: {
        cycle: 6,
        phase: 'convening',
        question: 'Missing Data Art, read through human extinction by AI',
        source: 'continuing',
        opened: '2026-10-07',
        sessionsPerPractice: '3-5',
        defaults: { atelier: 'a', field: 'f', studio: 's' },
        continuing: { question: 'Missing Data Art', since: '2026-10-03' },
        convening: { afterCycle: 6, opened: '2026-10-10', objected: null },
      },
      relayConvening: {
        afterCycle: 6,
        opened: '2026-10-10',
        proposals: [],
        rankings: [],
        result: { question: 'What the archive refuses to count', proposedBy: 'studio', scores: {}, talliedOn: '2026-10-12', rule: 'borda' },
        skipped: 0,
      },
    })
    expect(rows.map((r) => [r.date, r.title])).toEqual([
      ['2026-10-12', 'convening after cycle 006 tallied'],
      ['2026-10-10', 'convening after cycle 006 opened'],
      ['2026-10-07', 'cycle 006 opened'],
    ])
    expect(new Set(rows.map((r) => `${r.house}|${r.source}`))).toEqual(new Set(['ecology|cycle']))
  })

  it('reads the relay’s convening from the committed mirror, as /ecology does', () => {
    expect(loadFeedInput().relayConvening).toEqual(loadRelayExtras().convening)
  })
})

describe('the open cycle long works in the feed (2026-11-04)', () => {
  const work = { practice: 'field' as const, slug: 'the-quiet-curve', date: null, href: '/field/artifacts/cycle-012/the-quiet-curve/', cycle: 12, fromWorksRegister: false }
  const newest = (href: string) => (href === work.href ? '2026-11-04' : null)

  it('dates an undated work of the open cycle by its newest process state', () => {
    expect(datedOpenCycleWorks([work], 12, newest)[0]!.date).toBe('2026-11-04')
  })
  it('leaves a work of another cycle, a closed cycle, or one without a process undated', () => {
    expect(datedOpenCycleWorks([work], 11, newest)[0]!.date).toBeNull()
    expect(datedOpenCycleWorks([work], null, newest)[0]!.date).toBeNull()
    expect(datedOpenCycleWorks([work], 12, () => null)[0]!.date).toBeNull()
  })
  it('lists the running cycle long works of the committed mirror in the feed', () => {
    const input = loadFeedInput()
    const open = input.cycle?.phase === 'working' ? input.cycle.cycle : null
    const longWorks = input.artifacts.filter((a) => open !== null && a.cycle === open && !/^\d{4}-/.test(a.href.split('/').at(-2) ?? ''))
    const feed = buildHouseFeed()
    for (const a of longWorks.filter((x) => x.date !== null)) expect(feed.some((e) => e.href === a.href)).toBe(true)
  })
})
