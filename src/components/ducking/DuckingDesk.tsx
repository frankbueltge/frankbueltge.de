/** Ducking — the desk (2026-11-01; a built console since 2026-12-27; docs/design/2026-11-01-ducking.md).
 *
 *  Every level comes from src/lib/ducking/mix.ts, every coordinate from figure.ts; this file mounts
 *  them, moves them and answers the hand. The server render already stands at the record's newest
 *  day, with the crowd's first words on the glass, so the page says what it says before a script runs.
 *
 *  Nothing is latched. A fader stays up only while something holds it, and that is the work: there
 *  is deliberately no way to leave a field loud and walk off. A keyboard holds for as long as the
 *  key keeps being pressed, and a moment longer.
 *
 *  The faders lie on a phone and stand on a wide screen. The stylesheet decides which (--du-axis) and this
 *  file asks it, so there is one breakpoint and not two. No style attribute anywhere (CSP): what moves is
 *  moved by setVars, and where a cap rests before that is written in digits (digitsOf). */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Play, Square, Volume2, VolumeX } from 'lucide-react'
import { reducedMotion, setVars } from '@/lib/dataviz/runtime'
import { CLAIM_MS, crowdInk, digitsOf, driftOf, INK_FLOOR, intentOf, ladderOf, lanePath, litOf, loudest, middleOf, positionAlong, SCALE, sentenceInk } from '@/lib/ducking/figure'
import { captionOf, crowdCutoff, dayInWords, fmtShare, focusOf, PLAY_CAPTION, printOf, releaseNote, runAt, solve, standing, toGain, toPosition, toShare, weekdayOf, type Fresh, type RunId } from '@/lib/ducking/mix'
import { afterglow, cueAt, cueEnvelope, cueOrNext, lastCue, newestAt, nextCue, type Cue, type NightBook, type RunFile, type VoiceBook } from '@/lib/ducking/voices'
import type { DeskRun } from '@/lib/ducking/desk-data'
import { setType, type Room } from './glass'
import { Desk } from './sound'

export interface DeskChannel {
  id: string
  /** what is written on the tape, and what the channel is called wherever the desk names it */
  name: string
  title: string
}

export interface DuckingDeskProps {
  round: string
  /** the fields of the map, then the crowd */
  channels: DeskChannel[]
  days: string[]
  /** day → share per channel, the crowd last */
  shares: number[][]
  /** day → signals in the trailing window */
  totals: number[]
  windowDays: number
  /** the day the crowd and the two runs were recorded */
  night: string
  /** what each voice of the crowd reads first */
  wall: string[]
  /** the last week a day at a time, with each day's own shares and signals */
  week: DeskRun & { shares: number[][]; totals: number[] }
  /** every day since the first, moving the faders through `shares` */
  whole: DeskRun
  /** how old the faders, the crowd and the voices are */
  fresh: Fresh[]
}

interface Books {
  voices: VoiceBook
  night: NightBook
  /** the crowd's entries, by the voice that reads them */
  crowd: Cue[][]
}

/** A run through the days while it is going. */
interface Running {
  id: RunId
  book: RunFile
  /** the place of its first day in the record, and its rows of shares */
  from: number
  rows: readonly (readonly number[])[]
  /** seconds into it */
  t: number
}

/** A full sweep of the fader, for a released one: slow enough to watch it being taken away. */
const FALL_PER_SECOND = 0.7
const CATCH_PER_SECOND = 7
/** A key press holds for this long, so a keyboard can do what a hand does. */
const KEY_HOLD_MS = 1600
const KEY_STEP = 0.03
/** A voice that is asked for starts this long before its sentence. */
const LEAD = 0.05
/** What the crowd keeps of its level while a run sounds. */
const PLAY_CROWD = 0.14
/** How many readings are fetched at the same time. */
const AT_ONCE = 3
/** How often the desk moves while its page is hidden. A hidden page gets no frames, and its sound goes on. */
const HIDDEN_MS = 250
/** Keys that a page scrolls by: a fader takes them from a keyboard only, not after a mouse or a finger has left it. */
const PAGE_KEYS = new Set(['PageUp', 'PageDown', 'Home', 'End'])
/** How long the glass says where a released fader has gone. */
const NOTE_MS = 4800
/** A grip shorter than this was a touch, not a hold. */
const HOLD_NOTE_MS = 500
const LANE = { width: 1000, height: 40 } as const
/** How close the crowd may stand, 0 to 1. */
const REST_NEAR = 0.2
/** How strongly the crowd's first words stand on the glass before a recording says what is read when. */
const FIRST_WORDS = 0.85

const clock = (ms: number): string => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Where a mark stands before a script runs: three digits, added up by the stylesheet. */
const stand = (position: number) => {
  const [a, b, c] = digitsOf(position)
  return { 'data-a': a || undefined, 'data-b': b || undefined, 'data-c': c || undefined }
}

const read = <T,>(url: string): Promise<T> => fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${url}: ${r.status}`))))

export default function DuckingDesk({ round, channels, days, shares, totals, windowDays, night, wall, week, whole, fresh }: DuckingDeskProps) {
  const count = channels.length
  const rest = count - 1
  const last = days.length - 1
  const restingPositions = useMemo(() => shares[last]!.map(toPosition), [shares, last])

  const [sound, setSound] = useState<'off' | 'loading' | 'on' | 'failed'>('off')
  const [playing, setPlaying] = useState<RunId | null>(null)
  /** the run that was asked for and is still being fetched */
  const [asked, setAsked] = useState<RunId | null>(null)
  const [day, setDay] = useState(last)
  const [spent, setSpent] = useState<{ id: string; name: string; time: string }[]>([])

  // All of the moving state lives outside React: it changes every frame.
  const root = useRef<HTMLDivElement>(null)
  const engine = useRef({
    pos: [...restingPositions],
    held: new Array<number | null>(count).fill(null),
    heldMs: new Array<number>(count).fill(0),
    keyTimers: new Array<number>(count).fill(0),
    grips: channels.map(() => new Map<number, number>()),
    phase: channels.map(() => Math.random() * 600),
    /** the sentence each field has on the glass, until it has faded */
    said: new Array<string | null>(count).fill(null),
    /** the day the desk stands on; while it plays, how far through the record the run has come */
    head: last,
    books: null as Promise<Books> | null,
    book: null as Books | null,
    desk: null as Desk | null,
    seated: new Array<boolean>(count).fill(false),
    /** the run a visitor asked for last: a slow download must not start an older one */
    asked: null as RunId | null,
    run: null as Running | null,
    /** when the run's start sounded on the audio clock; null while it plays without sound */
    clock: null as number | null,
    /** what the glass says for a moment after a hand has let go */
    note: null as { text: string; until: number } | null,
  })

  /** What is said and when. A request that failed is asked again by the next press that needs it. */
  const readBooks = useCallback((): Promise<Books> => {
    const e = engine.current
    e.books ??= Promise.all([read<VoiceBook>(`/ducking/${round}/voices.json`), read<NightBook>(`/ducking/night/${night}/night.json`)]).then(
      ([voices, book]) => {
        const crowd: Cue[][] = []
        for (const cue of book.crowd.cues) (crowd[cue.v ?? 0] ??= []).push(cue)
        return (e.book = { voices, night: book, crowd })
      },
      (error: unknown) => {
        e.books = null
        throw error
      },
    )
    return e.books
  }, [night, round])

  /** Every fader is let go: a hand on a desk that nobody sees, or that a run takes over from, holds nothing. */
  const letGo = useCallback(() => {
    const e = engine.current
    e.held.fill(null)
    for (const grips of e.grips) grips.clear()
    for (const timer of e.keyTimers) window.clearTimeout(timer)
  }, [])

  const seat = useCallback(
    (desk: Desk, c: number, buffer: AudioBuffer, period: number, margin = 0) => {
      const e = engine.current
      const end = Math.min(buffer.duration, margin + period)
      // Read now, after the download, or the words on the screen run ahead of the voice.
      const at = (performance.now() / 1000 + e.phase[c]!) % (end - margin)
      desk.seat(c, { buffer, from: margin, to: end, at: margin + at })
      e.seated[c] = true
    },
    [],
  )

  /** Moves a field's voice to the start of a sentence, on the glass and in the ear alike: the next one for a hand that takes the
   *  field, the one it is in for a recording that arrives while the field is already held. */
  const begin = useCallback(
    (c: number, which: (cues: readonly Cue[], t: number) => Cue | null) => {
      const e = engine.current
      const file = e.book?.voices.channels[channels[c]!.id]
      if (!file) return
      const now = performance.now() / 1000
      const cue = which(file.cues, (now + e.phase[c]!) % file.period)
      if (!cue) return
      const at = Math.max(0, cue.t - LEAD)
      e.phase[c] = (((at - now) % file.period) + file.period) % file.period
      if (e.seated[c]) e.desk?.jump(c, at)
    },
    [channels],
  )

  /** Fetches the readings, a few at a time, the one under a hand first. Not while a run plays, which does not need them. */
  const seatReadings = useCallback(
    async (desk: Desk) => {
      const e = engine.current
      const books = await readBooks().catch(() => null)
      if (!books) return
      const { voices } = books
      const left = new Set(channels.keys())
      left.delete(rest)
      for (const c of left) if (e.seated[c]) left.delete(c)
      const next = async (): Promise<void> => {
        const c = e.held.findIndex((h, i) => h !== null && left.has(i))
        const one = c >= 0 ? c : left.values().next().value
        if (one === undefined || e.desk !== desk || e.run || e.asked) return
        left.delete(one)
        const file = voices.channels[channels[one]!.id]
        try {
          if (file) {
            const buffer = await desk.decode(`/ducking/${round}/${file.file}`)
            if (e.desk === desk && !e.seated[one]) {
              if (e.held[one] !== null) begin(one, cueOrNext)
              seat(desk, one, buffer, file.period)
            }
          }
        } catch {
          // This one stays silent; its words still show, and the others are not held up by it.
        }
        return next()
      }
      await Promise.all(Array.from({ length: AT_ONCE }, next))
    },
    [begin, channels, readBooks, rest, round, seat],
  )

  /** However a run ends, the desk is back at the newest week: its readings are of now, not of a day in the past. */
  const stopPlay = useCallback(() => {
    const e = engine.current
    e.asked = null
    setAsked(null)
    if (e.run) {
      e.run = null
      e.head = last
      setPlaying(null)
    }
    e.clock = null
    e.desk?.stopRecord()
    if (e.desk) void seatReadings(e.desk)
  }, [last, seatReadings])

  useEffect(() => {
    const e = engine.current
    const box = root.current!
    const one = <T extends Element = HTMLElement>(what: string): T => box.querySelector<T>(what)!
    const every = (what: string): HTMLElement[] => [...box.querySelectorAll<HTMLElement>(what)]
    const desk = one('.du-desk')
    const strips = every('.du-strip')
    const caps = every('[data-cap]')
    const lights = every('[data-lit]')
    const prints = every('[data-print]')
    const sliders = every('[role="slider"]')
    const view = one('[data-view]')
    const lines = every('[data-line]')
    const words = every('[data-word]')
    const dateEl = one('[data-date]')
    const spanEl = one('[data-span]')
    const captionEl = one('[data-caption]')
    const scrub = one<HTMLInputElement>('[data-scrub]')
    const head = one<SVGLineElement>('[data-head]')
    const still = reducedMotion()

    const shownPos = new Array<number>(count).fill(-1)
    const shownPrint = new Array<string>(count).fill('')
    const shownNow = new Array<number>(count).fill(-1)
    const shownLit = new Array<number>(count).fill(0)
    const ladder = new Array<number>(count).fill(0)
    const shownWho = lines.map(() => '')
    const shownText = lines.map(() => '')
    const shownWord: (Cue | null)[] = words.map(() => null)
    const shownInk = words.map(() => '')
    let rafId = 0
    let timer = 0
    let lastFrame = performance.now()
    let shownDay = last
    let shownRun: RunId | null = null
    let shownSpent = ''
    let shownCaption = ''
    let fitted = ''
    let inView = true

    /** which way the faders run, how long a cap is along them, and the room for a sentence on the glass */
    let axis: 'x' | 'y' = 'x'
    let cap = 0
    let room: Room = { width: 0, height: 0 }
    const measure = () => {
      axis = getComputedStyle(desk).getPropertyValue('--du-axis').trim() === 'y' ? 'y' : 'x'
      const first = one('.du-cap')
      cap = axis === 'x' ? first.offsetWidth : first.offsetHeight
      const inner = getComputedStyle(view)
      room = {
        width: view.clientWidth - parseFloat(inner.paddingLeft) - parseFloat(inner.paddingRight),
        height: view.clientHeight - parseFloat(inner.paddingTop) - parseFloat(inner.paddingBottom),
      }
      fitted = ''
      for (const slider of sliders) slider.setAttribute('aria-orientation', axis === 'x' ? 'horizontal' : 'vertical')
    }
    const sizes = new ResizeObserver(measure)
    sizes.observe(box)
    measure()

    const watcher = new IntersectionObserver(([entry]) => {
      inView = entry?.isIntersecting ?? true
    })
    watcher.observe(box)

    // Without them the crowd's first words stay on the glass, and the next press asks again.
    readBooks().catch(() => undefined)

    /** The crowd's words, each voice on its own row, as strong as the crowd is loud and the ear is on it. For a reader who asked for
     *  less motion the first words stay, and only pale. */
    const paintCrowd = (t: number, focus: number) => {
      const strength = crowdInk(e.pos[rest]!, focus)
      const period = e.book?.night.crowd.period ?? 1
      const at = (t + e.phase[rest]!) % period
      words.forEach((word, v) => {
        const cue = still || !e.book ? null : lastCue(e.book.crowd[v] ?? [], at)
        if (cue && cue !== shownWord[v]) {
          shownWord[v] = cue
          word.textContent = cue.text
          setVars(word, { '--du-x': driftOf(cue.text).toFixed(3) })
        }
        const ink = (strength * (cue ? afterglow(cue, at, period) : FIRST_WORDS)).toFixed(2)
        if (ink !== shownInk[v]) {
          shownInk[v] = ink
          setVars(word, { '--du-ink-a': ink })
        }
      })
    }

    /** What is being said in front of the crowd: the entry a run reads, or the sentence of every field that is up. */
    const paintLines = (t: number, mix: readonly number[]) => {
      if (!e.book) return
      let on: { c: number; who: string; text: string; ink: number }[] = []
      if (e.run) {
        const cue = newestAt(e.run.book.cues, e.run.t)
        const c = cue ? channels.findIndex((channel) => channel.id === cue.c) : -1
        if (cue && c >= 0) on.push({ c, who: `${dayInWords(cue.on)} · ${channels[c]!.name}`, text: cue.text, ink: cueEnvelope(cue, e.run.t) })
        e.said.fill(null)
      } else {
        channels.forEach((channel, c) => {
          const file = e.book!.voices.channels[channel.id]
          if (c === rest || !file) return
          const ink = sentenceInk(e.pos[c]!, toPosition(shares[e.head]![c]!))
          const falling = e.held[c] === null && toPosition(mix[c]!) < e.pos[c]! - 0.002
          if (ink < INK_FLOOR && e.held[c] === null) e.said[c] = null
          else if (!falling || e.said[c] === null) e.said[c] = cueOrNext(file.cues, (t + e.phase[c]!) % file.period)?.text ?? ''
          if (e.said[c] !== null) on.push({ c, who: channel.name, text: e.said[c]!, ink })
        })
        // Under a hand the glass is for what is held; without one, for what is still falling, or for what the crowd left room for.
        const held = on.filter(({ c }) => e.held[c] !== null)
        on = held.length > 0 ? held : loudest(on)
      }
      const key = `${on.map((line) => line.who + line.text).join('|')}${room.width}×${room.height}`
      if (key !== fitted) {
        fitted = key
        lines.forEach((line, c) => {
          const now = on.find((entry) => entry.c === c)
          if ((now?.who ?? '') !== shownWho[c]) line.children[0]!.textContent = shownWho[c] = now?.who ?? ''
          if ((now?.text ?? '') !== shownText[c]) line.children[1]!.textContent = shownText[c] = now?.text ?? ''
          line.hidden = !now
        })
        setType(view, on.map(({ c }) => lines[c]!), on.reduce((sum, { who, text }) => sum + text.length + (on.length > 1 ? who.length + 3 : 0), 0), room)
      }
      for (const line of on) setVars(lines[line.c]!, { '--du-ink-a': line.ink.toFixed(3) })
    }

    /** The amplitude leaving a channel now, for its ladder: measured where there is sound. Where there is none, the level its recording
     *  has throughout, while its voice speaks, times the gain its fader gives it. A run is one recording for all, so there it is the
     *  channel that is reading. */
    const amplitudeOf = (c: number, t: number, gain: number): number => {
      const run = e.run
      if (run && c !== rest) {
        const cue = newestAt(run.book.cues, run.t, 0)
        if (cue?.c !== channels[c]!.id) return 0
        return e.desk && e.clock !== null ? e.desk.recordLevel() : 10 ** (run.book.level / 20)
      }
      if (e.desk) return e.desk.level(c)
      if (!e.book) return 0
      if (c === rest) {
        const { period, level } = e.book.night.crowd
        const at = (t + e.phase[c]!) % period
        const speaking = e.book.crowd.filter((cues) => cueAt(cues, at)).length / Math.max(1, e.book.crowd.length)
        return 10 ** (level / 20) * Math.sqrt(speaking) * gain
      }
      const file = e.book.voices.channels[channels[c]!.id]
      return file && cueAt(file.cues, (t + e.phase[c]!) % file.period) ? 10 ** (file.level / 20) * gain : 0
    }

    const paintDesk = (now: number, dt: number, reached: number | null, gains: readonly number[]) => {
      // The faders glide between days; what is printed is always a real day of the record.
      const run = e.run
      const exact = solve(run && reached !== null ? run.rows[reached]! : shares[e.head]!, e.held)
      const reading = run ? newestAt(run.book.cues, run.t)?.c : undefined
      for (let c = 0; c < count; c++) {
        if (Math.abs(e.pos[c]! - shownPos[c]!) > 0.0004) {
          shownPos[c] = e.pos[c]!
          setVars(caps[c]!, { '--du-p': e.pos[c]!.toFixed(4) })
        }
        strips[c]!.toggleAttribute('data-front', e.held[c] !== null || channels[c]!.id === reading)
        const print = printOf(e.held[c] !== null || run ? exact[c]! : standing(e.pos[c]!, exact[c]!))
        if (print !== shownPrint[c]) {
          shownPrint[c] = print
          prints[c]!.textContent = print
          sliders[c]!.setAttribute('aria-valuetext', `${channels[c]!.name}: ${print}`)
        }
        const place = Math.round(e.pos[c]! * 100)
        if (place !== shownNow[c]) {
          shownNow[c] = place
          sliders[c]!.setAttribute('aria-valuenow', String(place))
        }
        ladder[c] = still ? 0 : ladderOf(amplitudeOf(c, now / 1000, gains[c]!), ladder[c]!, dt)
        const lit = litOf(ladder[c]!)
        if (lit !== shownLit[c]) {
          shownLit[c] = lit
          setVars(lights[c]!, { '--du-lit': lit.toFixed(4) })
        }
      }
      if (e.note && now > e.note.until) e.note = null
      const holding = channels.flatMap(({ name }, c) => (c !== rest && e.held[c] !== null ? [{ name, share: exact[c]! }] : []))
      const crowdHeld = e.held[rest] !== null
      const caption = run ? PLAY_CAPTION[run.id] : e.note && !holding.length && !crowdHeld ? e.note.text : captionOf(holding, crowdHeld, exact[rest]!, shares[e.head]![rest]!)
      if (caption !== shownCaption) {
        shownCaption = caption
        captionEl.textContent = caption
      }
      const at = Math.floor(e.head)
      if (at !== shownDay || (run?.id ?? null) !== shownRun) {
        shownDay = at
        shownRun = run?.id ?? null
        dateEl.textContent = days[at]!
        // The last week plays a day at a time; everything else on this desk is the week up to a day.
        spanEl.textContent = shownRun === 'week' ? weekdayOf(days[at]!).slice(0, 3) : 'week to'
        setDay(at)
      }
      scrub.valueAsNumber = e.head
      const x = (e.head / last) * LANE.width
      head.setAttribute('x1', x.toFixed(1))
      head.setAttribute('x2', x.toFixed(1))
    }

    /** Asks for the next frame: from the screen, or, while the page is hidden and still sounds, from a timer. */
    const next = () => {
      if (!document.hidden) rafId = requestAnimationFrame(frame)
      else if (e.desk) timer = window.setTimeout(() => frame(performance.now()), HIDDEN_MS)
    }
    const turned = () => {
      cancelAnimationFrame(rafId)
      window.clearTimeout(timer)
      if (document.hidden) letGo()
      next()
    }

    const frame = (now: number) => {
      const dt = Math.min(document.hidden ? 5 : 0.05, (now - lastFrame) / 1000)
      lastFrame = now
      // Scrolled away in silence there is nothing to keep moving.
      if (!inView && !e.desk) {
        next()
        return
      }
      if (e.run) {
        const run = e.run
        run.t = e.clock !== null && e.desk ? e.desk.now - e.clock : run.t + dt
        if (run.t >= run.book.seconds) stopPlay()
      }
      const at = e.run ? runAt(e.run.rows, e.run.t, e.run.book.at, e.run.book.seconds, still) : null
      if (e.run && at) e.head = Math.min(last, e.run.from + at.d + at.through * 0.999)
      const mix = solve(at ? at.shares : shares[e.head]!, e.held)
      const near = new Array<number>(count)
      for (let c = 0; c < count; c++) {
        const goal = toPosition(mix[c]!)
        const hand = e.held[c] !== null
        if (hand) e.heldMs[c]! += dt * 1000
        const limit = dt * (hand ? CATCH_PER_SECOND : FALL_PER_SECOND)
        const gap = goal - e.pos[c]!
        e.pos[c]! += still ? gap : Math.max(-limit, Math.min(limit, gap))
        // The crowd stands off in the room, however loud it gets; a voice can come close.
        near[c] = c === rest ? e.pos[c]! * REST_NEAR : e.pos[c]!
      }
      const gains = e.pos.map((p, c) => toGain(standing(p, mix[c]!)) * (e.run && c === rest ? PLAY_CROWD : 1))
      const focus = focusOf(e.pos.filter((_, c) => c !== rest && e.held[c] !== null))
      if (e.desk) {
        const hearing = e.clock !== null
        // While a run is still silent the desk sounds as it stands; once it is heard, only the crowd stays under it.
        e.desk.set(
          e.pos.map((p, c) => (hearing ? (c === rest ? gains[c]! : 0) : toGain(standing(p, mix[c]!)))),
          near,
          crowdCutoff(hearing ? 1 : focus),
        )
      }
      paintDesk(now, dt, at ? at.d : null, gains)
      paintCrowd(now / 1000, e.run ? 1 : focus)
      paintLines(now / 1000, mix)
      const tally = channels.flatMap(({ id, name }, c) => (e.heldMs[c]! >= 1000 ? [{ id, name, time: clock(e.heldMs[c]!) }] : []))
      const key = tally.map((s) => s.id + s.time).join()
      if (key !== shownSpent) {
        shownSpent = key
        setSpent(tally)
      }
      next()
    }

    const offs = sliders.map((slider, c) => {
      const grips = e.grips[c]!
      let since = 0
      /** a finger that came down beside the cap of a lying fader, until it is clear whether it wants the fader or the page */
      let pending: { id: number; x: number; y: number; from: { x: number; y: number }; at: number; timer: number } | null = null

      const along = (x: number, y: number): { at: number; track: number } => {
        const box = slider.getBoundingClientRect()
        return axis === 'x' ? { at: x - box.left, track: box.width } : { at: box.bottom - y, track: box.height }
      }
      const move = (id: number, x: number, y: number) => {
        const { at, track } = along(x, y)
        e.held[c] = toShare(positionAlong(at - (grips.get(id) ?? 0), track, cap))
      }
      const taken = () => {
        // A hand on the desk ends a run: the two would pull one fader two ways.
        if (e.run || e.asked) stopPlay()
        e.note = null
        // A field that is still falling is caught in its sentence; one at rest begins the next.
        if (e.held[c] === null && e.said[c] === null) begin(c, nextCue)
        box.toggleAttribute('data-touched', true)
      }
      const take = (id: number, x: number, y: number) => {
        taken()
        const { at, track } = along(x, y)
        const middle = middleOf(e.pos[c]!, track, cap)
        // On the cap the cap stays under the finger; off it, the cap comes to the finger.
        grips.set(id, Math.abs(at - middle) < cap * 0.75 ? at - middle : 0)
        move(id, x, y)
        since = performance.now()
        // The cap under the hand says which one it is; the ring is for a keyboard.
        slider.toggleAttribute('data-hand', true)
        slider.focus({ preventScroll: true })
      }
      const forget = () => {
        if (pending) window.clearTimeout(pending.timer)
        pending = null
      }
      const claim = () => {
        if (!pending) return
        const { id, x, y } = pending
        forget()
        take(id, x, y)
      }

      const down = (ev: PointerEvent) => {
        // One fader, one finger: a second one would fight the first for the cap.
        if (grips.size > 0 || pending) return
        const onCap = ev.target instanceof Element && ev.target.closest('.du-cap') !== null
        if (ev.pointerType === 'touch' && axis === 'x' && !onCap) {
          pending = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, from: { x: ev.clientX, y: ev.clientY }, at: performance.now(), timer: window.setTimeout(claim, CLAIM_MS) }
          return
        }
        ev.preventDefault()
        slider.setPointerCapture(ev.pointerId)
        take(ev.pointerId, ev.clientX, ev.clientY)
      }
      const moved = (ev: PointerEvent) => {
        if (pending?.id === ev.pointerId) {
          pending.x = ev.clientX
          pending.y = ev.clientY
          const intent = intentOf(ev.clientX - pending.from.x, ev.clientY - pending.from.y, performance.now() - pending.at)
          if (intent === 'take') claim()
          else if (intent === 'scroll') forget()
          return
        }
        if (!grips.has(ev.pointerId)) return
        // A release can get lost to the system. Nothing latches here, so no button means no hold.
        if (ev.buttons === 0) up(ev)
        else move(ev.pointerId, ev.clientX, ev.clientY)
      }
      const up = (ev: PointerEvent) => {
        if (pending?.id === ev.pointerId) forget()
        if (!grips.delete(ev.pointerId) || grips.size > 0) return
        e.held[c] = null
        if (performance.now() - since > HOLD_NOTE_MS) e.note = { text: releaseNote(channels[c]!.name, toShare(e.pos[c]!), shares[Math.floor(e.head)]![c]!), until: performance.now() + NOTE_MS }
      }
      const key = (ev: KeyboardEvent) => {
        const step = { ArrowUp: KEY_STEP, ArrowRight: KEY_STEP, ArrowDown: -KEY_STEP, ArrowLeft: -KEY_STEP, PageUp: KEY_STEP * 5, PageDown: -KEY_STEP * 5, End: 1, Home: -1 }[ev.key]
        // With a modifier the key belongs to the browser: back, the start of a line, another tab.
        if (!step || ev.altKey || ev.ctrlKey || ev.metaKey) return
        if (PAGE_KEYS.has(ev.key) && slider.hasAttribute('data-hand')) return
        ev.preventDefault()
        taken()
        slider.toggleAttribute('data-hand', false)
        e.held[c] = toShare(Math.min(1, Math.max(0, e.pos[c]! + step)))
        window.clearTimeout(e.keyTimers[c])
        e.keyTimers[c] = window.setTimeout(() => {
          if (grips.size === 0) e.held[c] = null
        }, KEY_HOLD_MS)
      }
      // The page may scroll under a finger that only passes over a fader, never under one that holds it.
      const keep = (ev: TouchEvent) => {
        if (grips.size > 0 && ev.cancelable) ev.preventDefault()
      }
      // A long press must stay a press: no menu, on a phone or under a right click.
      const menu = (ev: Event) => ev.preventDefault()
      const listen = new AbortController()
      const { signal } = listen
      slider.addEventListener('pointerdown', down, { signal })
      slider.addEventListener('pointermove', moved, { signal })
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) slider.addEventListener(end, up, { signal })
      slider.addEventListener('touchmove', keep, { signal, passive: false })
      slider.addEventListener('keydown', key, { signal })
      slider.addEventListener('contextmenu', menu, { signal })
      slider.addEventListener('blur', () => slider.toggleAttribute('data-hand', false), { signal })
      return () => {
        forget()
        listen.abort()
      }
    })

    document.addEventListener('visibilitychange', turned)
    next()
    return () => {
      document.removeEventListener('visibilitychange', turned)
      cancelAnimationFrame(rafId)
      window.clearTimeout(timer)
      watcher.disconnect()
      sizes.disconnect()
      for (const off of offs) off()
      e.desk?.close()
      e.desk = null
    }
  }, [begin, channels, count, days, last, letGo, readBooks, rest, shares, stopPlay])

  const closeSound = (state: 'off' | 'failed') => {
    const e = engine.current
    e.desk?.close()
    e.desk = null
    e.clock = null
    e.seated.fill(false)
    setSound(state)
  }

  /** Opens the desk and fetches the crowd, which is what it sounds like at rest; the readings follow. Called inside a
   *  click, or a phone keeps it silent. */
  const openSound = (): Desk => {
    const e = engine.current
    const desk = new Desk(channels.map((_, c) => (c === rest ? { pan: 0, muffled: true } : { pan: -0.62 + (1.24 * c) / Math.max(1, rest - 1) })))
    e.desk = desk
    setSound('loading')
    void (async () => {
      try {
        const { crowd } = (await readBooks()).night
        const buffer = await desk.decode(`/ducking/night/${night}/${crowd.file}`)
        if (e.desk !== desk) return
        seat(desk, rest, buffer, crowd.period, crowd.margin)
        setSound('on')
        void seatReadings(desk)
      } catch {
        if (e.desk === desk) closeSound('failed')
      }
    })()
    return desk
  }

  /** Lays a run's recording under it, from wherever the run has come to. */
  const soundRun = (desk: Desk, run: Running, buffer: AudioBuffer) => {
    const e = engine.current
    if (e.run === run && e.desk === desk) e.clock = desk.playRecord(buffer, run.t)
  }
  const fetchRun = (desk: Desk, run: Running) => desk.decode(`/ducking/night/${night}/${run.book.file}`).then((buffer) => soundRun(desk, run, buffer), () => undefined)

  const toggleSound = () => {
    const e = engine.current
    if (e.desk) {
      closeSound('off')
      return
    }
    const desk = openSound()
    if (e.run) void fetchRun(desk, e.run)
  }

  /** Plays a run from its first day. Pressing play is asking to hear it, so it turns the sound on. */
  const togglePlay = async (id: RunId) => {
    const e = engine.current
    const ending = e.run?.id === id || e.asked === id
    if (e.run || e.asked) stopPlay()
    if (ending) return
    e.asked = id
    setAsked(id)
    const desk = e.desk ?? openSound()
    let books: Books
    let buffer: AudioBuffer | null = null
    try {
      books = await readBooks()
      // Without its recording a run still moves the faders and shows its words.
      buffer = await desk.decode(`/ducking/night/${night}/${books.night[id].file}`).catch(() => null)
    } catch {
      stopPlay()
      return
    }
    if (e.asked !== id) return
    const place = id === 'week' ? week : whole
    const rows = id === 'week' ? week.shares : shares.slice(place.from, place.from + place.days)
    const run: Running = { id, book: books.night[id], from: place.from, rows, t: 0 }
    letGo()
    e.asked = null
    e.run = run
    setAsked(null)
    setPlaying(id)
    // Sound that was switched off and on again while this loaded is another desk, and its recording is still to come.
    if (e.desk !== desk) void (e.desk && fetchRun(e.desk, run))
    else if (buffer) soundRun(desk, run, buffer)
  }

  const onScrub = (value: number) => {
    const e = engine.current
    if (e.run || e.asked) stopPlay()
    e.head = value
  }

  const lane = useMemo(() => lanePath(shares.map((row) => 1 - row[rest]!), LANE.width, LANE.height), [shares, rest])
  const weekX = (week.from / last) * LANE.width
  const signals = playing === 'week' ? week.totals[day - week.from] : totals[day]
  const runs: { id: RunId; label: string; says: string }[] = [
    { id: 'week', label: 'Last week', says: 'Play the last week, day by day' },
    { id: 'whole', label: `All ${whole.days} days`, says: `Play all ${whole.days} days of the record` },
  ]

  return (
    <div ref={root} className="du-room">
      <div className="du-desk" data-sound={sound} data-playing={playing ?? undefined}>
        <div className="du-bar">
          <button type="button" className="du-key" data-first={sound === 'off' || sound === 'failed' ? '' : undefined} data-on={sound === 'on' ? '' : undefined} aria-busy={sound === 'loading'} onClick={toggleSound}>
            {sound === 'on' ? <VolumeX aria-hidden="true" size={16} /> : <Volume2 aria-hidden="true" size={16} />}
            {sound === 'off' ? 'Sound on' : sound === 'loading' ? 'Loading' : sound === 'on' ? 'Sound off' : 'Try again'}
          </button>
          <p className="du-legend">Every fader stands at its share of what the web’s charts held</p>
          <p className="du-date">
            <span data-span>week to</span> <span data-date>{days[last]}</span>
            <span className="du-count"> · {signals?.toLocaleString('en-GB')} signals</span>
          </p>
        </div>

        <div className="du-glass">
          <div className="du-view" data-view aria-hidden="true">
            <div className="du-words">
              {wall.map((words, v) => (
                <span key={v} className="du-word du-at" data-word {...stand(driftOf(words))}>
                  {words}
                </span>
              ))}
            </div>
            <div className="du-lines">
              {channels.slice(0, rest).map((channel) => (
                <p key={channel.id} className="du-line" data-line hidden>
                  <span className="du-who" />
                  <span className="du-said" />
                </p>
              ))}
            </div>
          </div>
          <p className="du-caption" data-caption>
            {captionOf([], false, shares[last]![rest]!)}
          </p>
          <p className="du-hint" aria-hidden="true">
            <span data-lying="">Slide one right and hold it</span>
            <span data-standing="">Push one up and hold it</span>
          </p>
        </div>

        <div className="du-strips" role="group" aria-label="Faders, one per channel">
          <div className="du-marks" aria-hidden="true">
            {SCALE.map((mark) => (
              <b key={mark.label} className="du-at" {...stand(toPosition(mark.share))}>
                {mark.label}
              </b>
            ))}
          </div>
          {channels.map((channel, c) => (
            <div key={channel.id} className="du-strip" data-rest={c === rest ? '' : undefined} title={`${channel.name}: ${fmtShare(shares[last]![c]!)} of the last ${windowDays} days`}>
              <span className="du-name" aria-hidden="true">
                {channel.name}
              </span>
              <div
                className="du-way"
                role="slider"
                tabIndex={0}
                aria-label={channel.title}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(restingPositions[c]! * 100)}
                aria-valuetext={`${channel.name}: ${fmtShare(shares[last]![c]!)}`}
              >
                <i className="du-slot" />
                <i className="du-ladder">
                  <i data-lit />
                </i>
                <span className="du-rail du-at" data-cap {...stand(restingPositions[c]!)}>
                  <b className="du-cap" />
                </span>
              </div>
              <span className="du-print" data-print aria-hidden="true">
                {fmtShare(shares[last]![c]!)}
              </span>
            </div>
          ))}
        </div>

        <div className="du-transport">
          {runs.map(({ id, label, says }) => (
            <button key={id} type="button" className="du-key" data-on={playing === id ? '' : undefined} onClick={() => void togglePlay(id)} aria-label={playing === id ? 'Stop' : says} aria-busy={asked === id}>
              {playing === id ? <Square aria-hidden="true" size={14} /> : <Play aria-hidden="true" size={14} />}
              {asked === id ? 'Loading' : label}
            </button>
          ))}
          <div className="du-record">
            <svg viewBox={`0 0 ${LANE.width} ${LANE.height}`} preserveAspectRatio="none" aria-hidden="true">
              <path className="du-lane" d={lane} />
              <line className="du-lane-week" x1={weekX} x2={LANE.width} y1={LANE.height - 1} y2={LANE.height - 1} vectorEffect="non-scaling-stroke" />
              <line className="du-head" data-head x1={LANE.width} x2={LANE.width} y1={0} y2={LANE.height} vectorEffect="non-scaling-stroke" />
            </svg>
            <input
              className="du-scrub"
              data-scrub
              type="range"
              min={0}
              max={last}
              step={1}
              defaultValue={last}
              aria-label="Day of the record"
              aria-valuetext={days[day]}
              onInput={(ev) => onScrub(ev.currentTarget.valueAsNumber)}
            />
          </div>
        </div>
      </div>

      <div className="du-under">
        <p>
          {fresh.map(({ part, says, late }) => (
            <span key={part} data-late={late ? '' : undefined}>
              {part}: {says}
            </span>
          ))}
        </p>
        <p aria-live="off">{spent.length > 0 ? `You have held: ${spent.map((s) => `${s.name} ${s.time}`).join(' · ')}` : ' '}</p>
      </div>
    </div>
  )
}
