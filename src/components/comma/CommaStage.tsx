// src/components/comma/CommaStage.tsx — the frame around Comma's three pictures (2026-12-28).
//
// It measures its box, keeps one clock and moves one picture at a time: a redraw a few times a second and at once when a
// mark is due, and in between the picture's own painter, frame by frame (picture.ts). While nothing sounds it shows the
// house's recording running by in silence (src/lib/comma/preview.ts); once the visitor listens, the broadcast. Changing
// the picture touches neither the clock nor the sound.
//
// The server draws the score twice, for a wide box and for a phone, and the stylesheet shows the one that fits, so there
// is a page to read and to follow before a script runs and without one.
import * as React from 'react'

import { BLOCK_MS, dayWords } from '@/lib/comma/clock'
import type { Stations } from '@/lib/comma/dial'
import { AIM_MS } from '@/lib/comma/feed'
import { FREE, holdAfter, holding } from '@/lib/comma/hold'
import { formatFor, type Format, type Look } from '@/lib/comma/looks'
import type { Mark, Turn } from '@/lib/comma/mark'
import { BEGINS_MS, passOf, type Preview } from '@/lib/comma/preview'
import { testsByCountry } from '@/lib/comma/rule'
import { PAPER } from '@/lib/comma/sheet'
import { onMotionChange, reducedMotion } from '@/lib/dataviz/runtime'

import { DAY, type Shown } from './broadcast'
import { soundedBy, type MarkWords, type Painter, type PictureProps } from './picture'
import Radio, { type RadioWords } from './Radio'
import Score, { type ScoreWords } from './Score'
import World, { type WorldWords } from './World'

export interface StageWords {
  /** what each picture is, for whoever cannot see it */
  labels: Readonly<Record<Look, string>>
  marks: MarkWords
  score: ScoreWords
  world: WorldWords
  radio: RadioWords
  /** what stands below the picture while nobody points at a mark */
  hint: string
  /** and what a pointer does there; left out where there is none */
  point: string
  source: string
}

export interface StageProps {
  id: string
  look: Look
  /** the broadcast while it sounds, otherwise null */
  live: { clock: () => number; marks: readonly Mark[]; turns: readonly Turn[] } | null
  preview: Preview | null
  stations: Stations
  frozen: boolean
  shown: React.RefObject<Shown>
  words: StageWords
}

/** ms between two redraws; where nothing may move, the picture is a new still once a second. */
const REDRAW_MS = 200
const STILL_MS = 1000
/** A mark that has just come needs a moment before it can be meant by a click; that many are kept in mind. */
const NEW_MS = 3000
const KEPT = 400

const TESTS: ReadonlyMap<string, number> = testsByCountry(DAY)
const COUNTED = DAY ? dayWords(Date.parse(`${DAY.day}T00:00:00Z`)) : ''

type Common = Omit<PictureProps, 'label' | 'words'>

function Picture({ look, stations, words, ...rest }: Common & { look: Look; stations: Stations; words: StageWords }) {
  const shared = { ...rest, label: words.labels[look], words: words.marks }
  if (look === 'world') return <World {...shared} tests={TESTS} counted={COUNTED} own={words.world} />
  if (look === 'radio') return <Radio {...shared} stations={stations} day={DAY} own={words.radio} />
  return <Score {...shared} day={DAY} own={words.score} />
}

const NOTHING: { marks: Mark[]; turns: Turn[] } = { marks: [], turns: [] }

export default function CommaStage(props: StageProps) {
  const { id, look, live, preview, stations, frozen, words } = props
  const box = React.useRef<HTMLDivElement>(null)
  const [size, setSize] = React.useState<{ width: number; dots: number } | null>(null)
  const [still, setStill] = React.useState(false)
  const [pointed, setPointed] = React.useState<string | null>(null)
  const seen = React.useRef(true)
  const hold = React.useRef(FREE)
  /** the link under the pointer or the keyboard, and when each new mark was first drawn */
  const target = React.useRef<Element | null>(null)
  const since = React.useRef(new Map<string, number>())

  React.useEffect(() => {
    setStill(reducedMotion())
    return onMotionChange(setStill)
  }, [])

  React.useEffect(() => {
    const el = box.current
    if (!el) return
    const measure = (): void => {
      const width = el.clientWidth
      const dots = Math.min(3, window.devicePixelRatio || 1)
      if (width) setSize((was) => (was && was.width === width && was.dots === dots ? was : { width, dots }))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    const near = new IntersectionObserver(([entry]) => {
      seen.current = entry?.isIntersecting ?? true
    })
    near.observe(el)
    return () => {
      watch.disconnect()
      near.disconnect()
    }
  }, [])

  const say = (): void => setPointed(target.current?.isConnected ? target.current.getAttribute('aria-label') : null)
  const over = (e: React.SyntheticEvent): void => {
    target.current = e.target instanceof Element ? e.target.closest('.cm-link') : null
    say()
  }
  const away = (): void => {
    target.current = null
    say()
  }
  const point = (e: React.PointerEvent): void => {
    const on = e.target instanceof Element && e.target.closest('.cm-link[data-lit]') !== null
    hold.current = holdAfter(hold.current, { type: e.type, x: e.clientX, y: e.clientY, on }, performance.now())
    if (e.type === 'pointerleave') away()
  }
  /** Nobody aims at what was not there yet. */
  const meant = (e: React.MouseEvent): void => {
    const key = e.target instanceof Element ? e.target.closest('.cm-link')?.getAttribute('data-k') : null
    const drawn = key ? since.current.get(key) : undefined
    if (drawn !== undefined && performance.now() - drawn < AIM_MS) e.preventDefault()
  }

  const begins = preview ? preview.from + BEGINS_MS : 0
  const first = preview ? passOf(preview, 0) : NOTHING
  const drawn = (format: Format) => (
    <div className={`cm-for-${format}`}>
      <Picture
        id={`${id}-${format}`}
        look={look}
        format={format}
        width={PAPER[format].width}
        dots={2}
        now={begins}
        marks={first.marks}
        turns={first.turns}
        frozen
        still
        painter={{ current: null }}
        stations={stations}
        words={words}
      />
    </div>
  )

  return (
    <figure className="cm-figure" data-look={look}>
      <div
        className="cm-stage"
        ref={box}
        onPointerMove={point}
        onPointerDown={point}
        onPointerUp={point}
        onPointerCancel={point}
        onPointerLeave={point}
        onPointerOver={over}
        onFocus={over}
        onBlur={away}
        onClickCapture={meant}
      >
        {size ? (
          <Running key={live ? 'live' : 'preview'} {...props} width={size.width} dots={size.dots} still={still} seen={seen} hold={hold} since={since} drawn={say} />
        ) : (
          <>
            {drawn('wide')}
            {drawn('tall')}
          </>
        )}
      </div>
      <figcaption className="cm-caption">
        <span className="cm-pointed" data-on={pointed ? '' : undefined}>
          {pointed ?? (
            <>
              {words.hint} <span className="cm-with-pointer">{words.point}</span>
            </>
          )}
        </span>
        <a href="https://ooni.org/" target="_blank" rel="noopener noreferrer">
          {words.source}
        </a>
      </figcaption>
    </figure>
  )
}

interface RunningProps extends StageProps {
  width: number
  dots: number
  still: boolean
  seen: React.RefObject<boolean>
  hold: React.RefObject<typeof FREE>
  since: React.RefObject<Map<string, number>>
  /** called after every redraw */
  drawn: () => void
}

/** The picture in motion: mounted anew when the broadcast takes over from the recording, and when it ends. */
function Running({ id, look, live, preview, stations, frozen, shown, words, width, dots, still, seen, hold, since, drawn }: RunningProps) {
  const [now, setNow] = React.useState(() => (live ? live.clock() : preview ? preview.from + BEGINS_MS : 0))
  const moment = React.useRef(now)
  const painter = React.useRef<Painter | null>(null)
  const pass = live || !preview ? 0 : Math.max(0, Math.floor((now - preview.from) / BLOCK_MS))
  const passing = React.useMemo(() => (live || !preview ? NOTHING : passOf(preview, pass)), [live === null, preview, pass])
  const marks = live ? live.marks : passing.marks
  const turns = live ? live.turns : passing.turns

  const latest = React.useRef({ marks, live, frozen, still, look })
  React.useLayoutEffect(() => {
    latest.current = { marks, live, frozen, still, look }
    // the list beside the picture redraws more often; where nothing may move, the picture stays at its last redraw
    painter.current?.(still ? now : moment.current)
    for (let i = soundedBy(marks, now) - 1; i >= 0 && marks[i]!.at > now - NEW_MS; i--) {
      if (!since.current.has(marks[i]!.key)) since.current.set(marks[i]!.key, performance.now())
    }
    if (since.current.size > KEPT) for (const key of [...since.current.keys()].slice(0, KEPT / 2)) since.current.delete(key)
    drawn()
  })

  React.useEffect(() => {
    let frame = 0
    let last = performance.now()
    let redrawn = 0
    let to = moment.current
    const run = (screen: number): void => {
      frame = requestAnimationFrame(run)
      const { marks: all, live: sounding, frozen: held, still: quiet, look: seenAs } = latest.current
      const passed = Math.min(100, Math.max(0, screen - last))
      last = screen
      // on the dial a station is lit only while it is heard, so the dial waits for whoever points at one that is
      if (held || !seen.current || (seenAs === 'radio' && holding(hold.current, performance.now()))) return
      if (!sounding && quiet) return
      moment.current = sounding ? sounding.clock() : moment.current + passed
      if (sounding) shown.current.picture = moment.current
      if (screen - redrawn >= (quiet ? STILL_MS : REDRAW_MS) || soundedBy(all, moment.current) !== soundedBy(all, to)) {
        redrawn = screen
        to = moment.current
        setNow(to)
      } else if (!quiet) painter.current?.(moment.current)
    }
    frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <Picture
      id={id}
      look={look}
      format={formatFor(width)}
      width={width}
      dots={dots}
      now={now}
      marks={marks}
      turns={turns}
      frozen={frozen || (still && !live)}
      still={still}
      painter={painter}
      stations={stations}
      words={words}
    />
  )
}
