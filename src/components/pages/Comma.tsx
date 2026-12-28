// src/components/pages/Comma.tsx — Comma (/comma): the live sound of the world's censorship tests, and three pictures of
// it (2026-11-13; on a broadcast clock since 2026-11-14; three pictures since 2026-12-28).
//
// The piece is a broadcast on the wall clock, ten minutes behind the world. What sounds, when and how loud is decided in
// src/lib/comma/ and played by one engine (src/components/comma/broadcast.ts). The visitor chooses what to see with it: a
// score that writes itself, a world of blinds, or the dial of a receiver (src/components/comma/CommaStage.tsx), and may
// change between them at any time; the sound does not notice. The choice stands in the address, nothing about it is
// stored. In every picture a mark leads to its entry in OONI Explorer while it runs, and the list beside it keeps the
// last events in lines that stay where they are.
//
// The server render is the floor: the first page of the score, drawn from the house's recording, the legend and the
// buttons are real markup before a script runs; nothing sounds, and OONI is asked nothing, until a click asks for it.
import * as React from 'react'

import { DAY, useBroadcast, type Shown } from '@/components/comma/broadcast'
import CommaFeed from '@/components/comma/CommaFeed'
import CommaStage, { type StageWords } from '@/components/comma/CommaStage'
import Legend, { type LegendWords } from '@/components/comma/Legend'
import { BLOCK_MS, dayWords, hhmm } from '@/lib/comma/clock'
import { countryName } from '@/lib/comma/countries'
import type { Stations } from '@/lib/comma/dial'
import { places } from '@/lib/comma/feed'
import { FREE, holdAfter, holding } from '@/lib/comma/hold'
import { countryLink } from '@/lib/comma/links'
import { LOOKS, lookOf, type Look } from '@/lib/comma/looks'
import { turnAt } from '@/lib/comma/mark'
import type { Preview } from '@/lib/comma/preview'

export interface CommaWording {
  listen: string
  stop: string
  freeze: string
  unfreeze: string
  freezeHint: string
  /** said as well while something sounds */
  freezeSound: string
  looks: { heading: string } & Readonly<Record<Look, string>>
  status: {
    /** {day}: the recorded day that is shown in silence */
    idle: string
    /** the same without a recording */
    silent: string
    loading: string
    waiting: string
    /** {from} and {to} are replaced with the block playing, HH:MM UTC */
    live: string
    /** {day}, {from}, {to}: the recorded block that is playing; why it plays is said in the legend */
    tape: string
    failed: string
    noRule: string
  }
  stage: StageWords
  legend: LegendWords
  feedHeading: string
  feedEmpty: string
  feedBlockpage: string
  feedSuspicion: string
  feedEntry: string
  counters: { tests: string; countries: string; blockpages: string; anomalies: string; heard: string }
}

export interface CommaProps {
  wording: CommaWording
  id: string
  /** five minutes of the house's recording, for the time before anyone listens, and the stations of the dial */
  preview: Preview | null
  stations: Stations
}

const FEED = 8
const LIST_MS = 200

export default function Comma({ wording, id, preview, stations }: CommaProps) {
  const [look, setLook] = React.useState<Look>('score')
  const [frozen, setFrozen] = React.useState(false)
  /** the list's own clock: it waits for a pointer on the list */
  const [listNow, setListNow] = React.useState(0)
  const shown = React.useRef<Shown>({ picture: 0, list: 0 })
  const listHold = React.useRef(FREE)
  const panels = React.useRef<HTMLDivElement | null>(null)
  const { phase, marks, turns, info, clock, start, stop } = useBroadcast(shown, FEED)
  const playing = phase === 'playing'
  const listening = playing || phase === 'loading'

  React.useEffect(() => {
    const read = (): void => setLook((was) => lookOf(window.location.hash) ?? was)
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const choose = (to: Look): void => {
    setLook(to)
    // The address changes and nothing else: called on the prototype, so the visitor count does not take a change of
    // picture for another page, and with the state the router keeps there.
    const { history, location } = window
    History.prototype.replaceState.call(history, history.state, '', `${location.pathname}${location.search}#${to}`)
  }

  React.useEffect(() => {
    if (!playing || frozen) return
    const read = (): void => {
      // nothing is written over under a pointer on the list, nor under the keyboard
      if (holding(listHold.current, performance.now()) || panels.current?.querySelector(':focus-visible')) return
      shown.current.list = clock()
      setListNow(shown.current.list)
    }
    read()
    const timer = setInterval(read, LIST_MS)
    return () => clearInterval(timer)
  }, [playing, frozen, clock])

  const pointAtList = (e: React.PointerEvent): void => {
    const on = e.target instanceof Element && e.target.closest('.cm-feed, .cm-heard') !== null
    listHold.current = holdAfter(listHold.current, { type: e.type, x: e.clientX, y: e.clientY, on }, performance.now())
  }

  const toggle = (): void => {
    setFrozen(false)
    listHold.current = FREE
    if (listening) stop()
    else start()
  }

  const live = React.useMemo(() => (playing ? { clock, marks, turns } : null), [playing, clock, marks, turns])
  const listed = playing ? marks.filter((m) => m.n >= 0 && m.at <= listNow) : []
  const board = places(listed, FEED)
  /** the countries heard in the block the list has reached */
  const heard = [
    ...listed.filter((m) => m.slot === listed.at(-1)?.slot).reduce((tally, m) => tally.set(m.cc, (tally.get(m.cc) ?? 0) + 1), new Map<string, number>()),
  ]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  const sounding = turnAt(turns, listNow)?.source ?? null
  const span = (text: string, from: number): string =>
    text.replace('{day}', dayWords(from)).replace('{from}', hhmm(from)).replace('{to}', hhmm(from + BLOCK_MS))
  const status =
    phase === 'idle'
      ? preview
        ? span(wording.status.idle, preview.from)
        : wording.status.silent
      : phase !== 'playing'
        ? wording.status[phase]
        : info && sounding === info.source
          ? span(info.source === 'live' ? wording.status.live : wording.status.tape, info.from)
          : wording.status.waiting
  const counted = DAY ? dayWords(Date.parse(`${DAY.day}T00:00:00Z`)) : ''

  return (
    <div className="cm-room" id={id}>
      <div className="cm-controls">
        <button type="button" className="cm-button" aria-pressed={listening} onClick={toggle}>
          {listening ? wording.stop : wording.listen}
        </button>
        <button type="button" className="cm-button cm-button-quiet" aria-pressed={frozen} onClick={() => setFrozen(!frozen)}>
          {frozen ? wording.unfreeze : wording.freeze}
        </button>
        <div className="cm-looks" role="group" aria-label={wording.looks.heading}>
          {LOOKS.map((name) => (
            <button key={name} type="button" className="cm-look" aria-pressed={look === name} onClick={() => choose(name)}>
              {wording.looks[name]}
            </button>
          ))}
        </div>
        <p className="cm-status" role="status" aria-live="polite">
          {status}
          {DAY ? null : <span className="cm-note"> {wording.status.noRule}</span>}
          {frozen ? <span className="cm-note">{` ${wording.freezeHint}${playing ? ` ${wording.freezeSound}` : ''}`}</span> : null}
        </p>
      </div>

      <CommaStage id={`${id}-picture`} look={look} live={live} preview={preview} stations={stations} frozen={frozen} shown={shown} words={wording.stage} />

      <Legend look={look} words={wording.legend} day={counted} id={id} />

      <div
        className="cm-panels"
        ref={panels}
        onPointerMove={pointAtList}
        onPointerDown={pointAtList}
        onPointerUp={pointAtList}
        onPointerCancel={pointAtList}
        onPointerLeave={pointAtList}
      >
        <section className="cm-panel" aria-label={wording.counters.tests}>
          <dl className="cm-counters">
            <div>
              <dt>{wording.counters.tests}</dt>
              <dd>{info ? info.rows : '–'}</dd>
            </div>
            <div>
              <dt>{wording.counters.countries}</dt>
              <dd>{info ? info.countries : '–'}</dd>
            </div>
            <div>
              <dt>{wording.counters.blockpages}</dt>
              <dd>{info ? info.blockpages : '–'}</dd>
            </div>
            <div>
              <dt>{wording.counters.anomalies}</dt>
              <dd>{info ? info.anomalies : '–'}</dd>
            </div>
            <div>
              <dt>{wording.counters.heard}</dt>
              <dd className="cm-heard">
                {heard.length
                  ? heard.map(([cc, n], i) => {
                      const href = countryLink(cc)
                      return (
                        <React.Fragment key={cc}>
                          {i ? ', ' : ''}
                          {href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer">
                              {countryName(cc)}
                            </a>
                          ) : (
                            countryName(cc)
                          )}{' '}
                          {n}
                        </React.Fragment>
                      )
                    })
                  : '–'}
              </dd>
            </div>
          </dl>
        </section>
        <section className="cm-panel" aria-labelledby={`${id}-feed`}>
          <h3 className="cm-panel-title" id={`${id}-feed`}>
            {wording.feedHeading}
          </h3>
          {board.some(Boolean) ? (
            <CommaFeed board={board} words={{ blockpage: wording.feedBlockpage, suspicion: wording.feedSuspicion, entry: wording.feedEntry }} />
          ) : (
            <p className="cm-feed-empty">{wording.feedEmpty}</p>
          )}
        </section>
      </div>
    </div>
  )
}
