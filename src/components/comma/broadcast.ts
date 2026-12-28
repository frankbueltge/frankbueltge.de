// src/components/comma/broadcast.ts — the broadcast of Comma as one listener hears it (2026-11-14; a file of its own
// since 2026-12-28, when the piece got three pictures and kept its one sound).
//
// The site hands over the block that is playing and, in its last minute, the next one (functions/api/comma/); each holds
// the tests that deviated. When the site cannot read a block, the house's own recording of an earlier day plays in its
// place (public/comma/tape/), and the page keeps asking; a block that arrives late takes over where the recording
// stands. This hook sorts a block's web tests into the six kinds of page with Citizen Lab's lists, applies the rules
// (src/lib/comma/plan.ts) with the committed counts of a whole day (src/data/comma/day.json), and puts the next seconds
// on the audio clock, a quarter of a minute ahead, so a hidden tab keeps playing. It draws nothing: what sounds, and
// what has sounded in this block before the listener came, it hands to the pictures as marks on the broadcast's clock.
import * as React from 'react'

import dayJson from '@/data/comma/day.json'
import { decodeTape, deviationsOf, tapeFile, tapeHour, WEB_TEST, type Deviation, type Recording } from '@/lib/comma/block'
import { BLOCK_MS, blockPlaying, playedAt, readableFrom, retrySeconds, steadied, worldAt } from '@/lib/comma/clock'
import { isListed, markOf, remembered, turnsSince, type Mark, type Turn } from '@/lib/comma/mark'
import { isList, testsOf, type Test } from '@/lib/comma/ooni'
import { panOf } from '@/lib/comma/places'
import { levelsAt, nothingHeard, planOf, rulesOf, type Planned } from '@/lib/comma/plan'
import { dayOf, GAP_SECONDS } from '@/lib/comma/rule'
import { listUrl, parseList, type Lists } from '@/lib/comma/testlists'
import { VOICE_GAP_SECONDS } from '@/lib/comma/voices'

import { CommaSound } from './sound'

export type Phase = 'idle' | 'loading' | 'playing' | 'failed'
type Source = 'live' | 'tape'

/** What a slot of the broadcast plays: a block from OONI, or a recorded block standing in for it. */
interface Loaded {
  source: Source
  /** the start of the block the deviations are from: the slot's own for a live block, the recorded one's for a tape */
  from: number
  deviations: Deviation[]
}

interface Plan {
  slot: number
  source: Source
  items: Planned[]
}

/** What the page says about the slot that is playing. */
export interface Info {
  slot: number
  source: Source
  from: number
  rows: number
  countries: number
  blockpages: number
  anomalies: number
}

export interface Broadcast {
  phase: Phase
  /** what sounds, up to a quarter of a minute ahead, and what has sounded lately */
  marks: readonly Mark[]
  turns: readonly Turn[]
  info: Info | null
  /** the moment of the broadcast that sounds right now */
  clock: () => number
  start: () => void
  stop: () => void
}

/** The moments the picture and the list show: the sound's own, unless one of them is held. */
export interface Shown {
  picture: number
  list: number
}

export const DAY = dayOf(dayJson)
const RULES = rulesOf(DAY)

const LIST_COUNTRIES = 25
const LIST_WAIT_MS = 4000
/** How far ahead of the wall clock sounds are put on the audio clock. A browser may wake a hidden tab only once a
 *  second or less; a quarter of a minute covers that, and a late block still takes over within it. */
const LOOKAHEAD_MS = 15_000
const TICK_MS = 500
/** The audio clock runs this far behind the broadcast, so a sound due "now" can still be placed. */
const LEAD_S = 0.4
/** If the audio clock and the wall clock part by more than this (a suspended tab, a slept laptop), the piece
 *  rejoins the broadcast where it is now, like a radio switched back on. */
const DRIFT_MS = 2000
/** How long the first block may take before the recording starts in its place. */
const FIRST_WAIT_MS = 2500
/** A recording is put in place this long before its slot begins, if no block from OONI has come. */
const TAPE_AHEAD_MS = LOOKAHEAD_MS + 10_000

/** The relay's standby names its reason (src/lib/comma/relay.ts). */
const standbyOf = (said: unknown): string => {
  const reason = typeof said === 'object' && said !== null ? (said as { standby?: unknown }).standby : null
  return typeof reason === 'string' ? reason : ''
}

/** `places` is how many entries the list has room for: they are remembered for as long as it shows them. */
export function useBroadcast(shown: React.RefObject<Shown>, places: number): Broadcast {
  const [phase, setPhase] = React.useState<Phase>('idle')
  const [marks, setMarks] = React.useState<Mark[]>([])
  const [turns, setTurns] = React.useState<Turn[]>([])
  const [info, setInfo] = React.useState<Info | null>(null)

  const sound = React.useRef<CommaSound | null>(null)
  const alive = React.useRef(false)
  const lists = React.useRef<Lists>({ global: null, byCountry: new Map() })
  const listsAsked = React.useRef(new Set<string>())
  /** the site's clock minus this device's, in milliseconds; the site's clock decides what plays when */
  const offset = React.useRef(0)
  /** what each slot plays, by the slot's start */
  const loaded = React.useRef(new Map<number, Loaded>())
  const tapes = React.useRef(new Map<number, Promise<Recording | null>>())
  const plan = React.useRef<Plan | null>(null)
  /** every moment of the world before this has been put on the audio clock, or was over when its block came */
  const until = React.useRef(0)
  /** which moment of the world stands at which second of the audio clock */
  const anchor = React.useRef({ audio: 0, world: 0 })
  /** the distance between the sound card's clock and the screen's, evened out for the pictures */
  const apart = React.useRef<number | null>(null)
  /** what has sounded lately in each layer, for the limit per country: the pages first, then each deeper voice */
  const logs = React.useRef(nothingHeard())
  const lastTurn = React.useRef<Turn | null>(null)
  const lastLevels = React.useRef<number[]>([])
  /** per endpoint: a request in flight, when to ask next (this device's clock), refusals in a row */
  const asking = React.useRef({
    now: { busy: false, at: 0, inARow: 0 },
    next: { busy: false, at: 0, inARow: 0, jitter: 0 },
  })
  const ticker = React.useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const serial = React.useRef(0)
  /** how many sounds the list has shown so far */
  const listed = React.useRef(0)

  const siteNow = (): number => Date.now() + offset.current
  const audioAt = (world: number): number => anchor.current.audio + (world - anchor.current.world) / 1000

  const clock = React.useCallback((): number => {
    const ctx = sound.current?.ctx
    if (!ctx) return 0
    const screen = performance.now()
    const is = ctx.currentTime * 1000 - screen
    apart.current = ctx.state === 'running' ? steadied(apart.current, is) : is
    return anchor.current.world + screen + apart.current - anchor.current.audio * 1000
  }, [])

  /** The country lists a block needs, the most tested countries first; a slow list is waited for only so long. */
  const loadLists = async (tests: readonly Test[]): Promise<void> => {
    const counts = new Map<string, number>()
    for (const t of tests) counts.set(t.cc, (counts.get(t.cc) ?? 0) + 1)
    const wanted = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, LIST_COUNTRIES).map(([cc]) => cc)
    const fresh = wanted.filter((cc) => !listsAsked.current.has(cc))
    fresh.forEach((cc) => listsAsked.current.add(cc))
    const loads = fresh.map(async (cc) => {
      try {
        const r = await fetch(listUrl(cc))
        if (r.ok) lists.current.byCountry.set(cc, parseList(await r.text()))
      } catch {
        // a country without its own list is read from the global one
      }
    })
    await Promise.race([Promise.all(loads), new Promise((done) => setTimeout(done, LIST_WAIT_MS))])
  }

  const loadGlobalList = async (): Promise<void> => {
    try {
      const r = await fetch(listUrl('global'))
      if (r.ok) lists.current.global = parseList(await r.text())
    } catch {
      // without the global list every page sounds in the last row until a country's own list arrives
    }
  }

  /** The recorded block that stands in for a slot: the recorded hours in turn, each read once. */
  const tapeOf = (slot: number): Promise<Recording | null> => {
    const hour = tapeHour(slot)
    let reading = tapes.current.get(hour)
    if (!reading) {
      reading = fetch(tapeFile(hour))
        .then((r) => (r.ok ? r.json() : null))
        .then((json: unknown) => decodeTape(json))
        .catch(() => null)
      tapes.current.set(hour, reading)
    }
    return reading
  }

  /** Put the recording in a slot's place, unless a block from OONI is already there. */
  const standIn = async (slot: number): Promise<void> => {
    const tape = await tapeOf(slot)
    if (!alive.current || !tape || loaded.current.has(slot)) return
    loaded.current.set(slot, { source: 'tape', from: tape.from, deviations: tape.deviations })
  }

  /** Ask the site for the block that is playing ('now') or the one after it ('next'). An answer goes into its slot;
   *  a standby sets when to ask again. */
  const ask = async (which: 'now' | 'next'): Promise<void> => {
    const state = asking.current[which]
    if (state.busy || !alive.current) return
    state.busy = true
    const again = (seconds: number): void => {
      state.at = Date.now() + seconds * 1000
    }
    try {
      const response = await fetch(`/api/comma/${which}`, { cache: 'no-store' })
      const at = Number(response.headers.get('x-comma-now'))
      if (Number.isFinite(at) && at > 0) offset.current = at - Date.now()
      const block = Date.parse(response.headers.get('x-comma-block') ?? '')
      if (response.ok && Number.isFinite(block)) {
        // half an answer is a refusal: the recording plays on, and the page asks again
        const json: unknown = await response.json()
        if (!isList(json)) throw new Error('not a list of measurements')
        const tests = testsOf(json, block, block + BLOCK_MS)
        await loadLists(tests)
        if (!alive.current) return
        loaded.current.set(block, { source: 'live', from: block, deviations: deviationsOf(tests, block, lists.current) })
        state.inARow = 0
        again(which === 'now' ? 20 : 5)
        return
      }
      const reason = standbyOf(await response.json().catch(() => null))
      if (reason === 'early') {
        again(Math.min(60, Math.max(1, Number(response.headers.get('retry-after')) || 5)))
        return
      }
      state.inARow += 1
      again(retrySeconds(state.inARow))
    } catch {
      state.inARow += 1
      again(retrySeconds(state.inARow))
    } finally {
      state.busy = false
    }
  }

  const tick = (): void => {
    const s = sound.current
    if (!s || !alive.current) return
    const ctx = s.ctx
    if (ctx.state === 'suspended') void ctx.resume()
    const site = siteNow()
    const world = worldAt(site)

    // the audio clock follows the broadcast; after a pause it rejoins it where it is now
    const playing = anchor.current.world + (ctx.currentTime - anchor.current.audio) * 1000
    if (Math.abs(world - LEAD_S * 1000 - playing) > DRIFT_MS) {
      anchor.current = { audio: ctx.currentTime + LEAD_S, world }
      apart.current = null
    }

    // what is needed: the block that plays, and in its last minute the next one
    const slot = blockPlaying(site)
    const next = slot + BLOCK_MS
    const have = loaded.current.get(slot)
    if ((!have || have.source === 'tape') && Date.now() >= asking.current.now.at) void ask('now')
    if (!have) void standIn(slot)
    const coming = loaded.current.get(next)
    if (coming?.source !== 'live' && site >= readableFrom(next) + asking.current.next.jitter && Date.now() >= asking.current.next.at) void ask('next')
    if (!coming && site >= playedAt(next) - TAPE_AHEAD_MS) void standIn(next)
    for (const old of loaded.current.keys()) if (old < slot - BLOCK_MS) loaded.current.delete(old)

    // the tones: as loud as the world asked in this hour of the counted day
    const tide = levelsAt(DAY, world)
    if (tide.some((level, g) => level !== lastLevels.current[g])) {
      tide.forEach((level, g) => s.asking(g, level, ctx.currentTime))
      lastLevels.current = tide
    }

    // the next seconds onto the audio clock
    const horizon = world + LOOKAHEAD_MS
    const placed: Mark[] = []
    const changes: Turn[] = []
    const turn = (to: Turn): void => {
      const was = lastTurn.current
      if (was && was.source === to.source && was.shift === to.shift) return
      lastTurn.current = to
      changes.push(to)
    }
    if (until.current < slot) {
      // a pause, or a block that never came: what was missed is left behind
      turn({ at: until.current, source: 'none', shift: 0 })
      until.current = slot
    }
    for (let guard = 0; until.current < horizon && guard < 4; guard++) {
      const at = Math.floor(until.current / BLOCK_MS) * BLOCK_MS
      const holds = loaded.current.get(at)
      // nothing for this slot yet: once its block comes, what is over by then is drawn and not played
      if (!holds) break
      if (!plan.current || plan.current.slot !== at || plan.current.source !== holds.source) {
        plan.current = { slot: at, source: holds.source, items: planOf(holds.deviations, at, until.current, RULES, logs.current) }
      }
      const end = Math.min(horizon, at + BLOCK_MS)
      const shift = holds.from - at
      turn({ at: until.current, source: holds.source, shift })
      for (const item of plan.current.items) {
        if (item.at < until.current || item.at >= end) continue
        const t = audioAt(item.at)
        const over = t < ctx.currentTime + 0.02
        if (!over && item.state === 'confirmed') s.blockpage(item.row, t, panOf(item.cc))
        else if (!over) s.suspicion(item.row, t, item.weight, item.seconds, panOf(item.cc))
        logs.current[item.layer]?.push({ cc: item.cc, at: item.at })
        serial.current += 1
        placed.push(markOf(item, { key: `m${serial.current}`, n: !over && isListed(item) ? listed.current++ : -1, slot: at, shift }))
      }
      until.current = end
    }
    logs.current = logs.current.map((log, layer) => log.filter((heard) => heard.at > world - (layer === 0 ? GAP_SECONDS : VOICE_GAP_SECONDS) * 2000))
    if (placed.length) setMarks((m) => [...remembered(m, { sound: playing, ...shown.current }, places), ...placed])
    if (changes.length) setTurns((t) => turnsSince([...t, ...changes], Math.min(playing, shown.current.picture)))

    // what the page says about the slot that is playing
    const heard = loaded.current.get(slot)
    setInfo((was) => {
      if (!heard || (was && was.slot === slot && was.source === heard.source)) return was
      const web = heard.deviations.filter((d) => d.test === WEB_TEST)
      return {
        slot,
        source: heard.source,
        from: heard.from,
        rows: web.length,
        countries: new Set(web.map((d) => d.cc)).size,
        blockpages: web.filter((d) => d.state === 'confirmed').length,
        anomalies: web.filter((d) => d.state === 'anomaly').length,
      }
    })
  }

  const stop = (): void => {
    alive.current = false
    clearInterval(ticker.current)
    sound.current?.close()
    sound.current = null
    loaded.current = new Map()
    plan.current = null
    logs.current = nothingHeard()
    lastTurn.current = null
    lastLevels.current = []
    asking.current = { now: { busy: false, at: 0, inARow: 0 }, next: { busy: false, at: 0, inARow: 0, jitter: 0 } }
    listed.current = 0
    setMarks([])
    setTurns([])
    setInfo(null)
    setPhase('idle')
  }

  const start = async (): Promise<void> => {
    if (alive.current) return
    alive.current = true
    setPhase('loading')
    // built inside the click, or a phone keeps the sound muted
    const s = new CommaSound()
    sound.current = s
    // listeners at one location do not all ask in the same second
    asking.current.next.jitter = Math.floor(Math.random() * 8000)
    // the block and the lists load while the sounds decode, not after them
    const first = ask('now')
    void loadGlobalList()
    void standIn(blockPlaying(siteNow()))
    try {
      await s.load()
    } catch {
      if (sound.current !== s) return
      alive.current = false
      s.close()
      sound.current = null
      setPhase('failed')
      return
    }
    await Promise.race([first, new Promise((done) => setTimeout(done, FIRST_WAIT_MS))])
    if (sound.current !== s) return
    s.startTones()
    const world = worldAt(siteNow())
    anchor.current = { audio: s.ctx.currentTime + LEAD_S, world }
    apart.current = null
    until.current = blockPlaying(siteNow())
    shown.current = { picture: world, list: world }
    setPhase('playing')
    clearInterval(ticker.current)
    ticker.current = setInterval(tick, TICK_MS)
    tick()
  }

  React.useEffect(
    () => () => {
      alive.current = false
      clearInterval(ticker.current)
      sound.current?.close()
      sound.current = null
    },
    [],
  )

  return { phase, marks, turns, info, clock, start: () => void start(), stop }
}
