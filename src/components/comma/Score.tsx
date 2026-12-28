// src/components/comma/Score.tsx — Comma as a score that writes itself (2026-12-28). Every place on the page comes from
// src/lib/comma/sheet.ts; this file draws it, and moves the pen and the lines of the tones that still sound.
import * as React from 'react'

import { dayWords } from '@/lib/comma/clock'
import { COMMA_SIGN, DIAMOND, F_CLEF, G_CLEF, HALF_SHARP, ON, SHARP, SPACE, WHOLE_NOTE } from '@/lib/comma/glyphs'
import type { DayCounts } from '@/lib/comma/rule'
import { turnAt, type Mark } from '@/lib/comma/mark'
import { levelsAt } from '@/lib/comma/plan'
import { grounds, pointsOf } from '@/lib/comma/reach'
import {
  bars,
  BASS,
  beginOf,
  BOTTOM,
  brace,
  chord,
  drawingOrder,
  fitsBeside,
  isLeaving,
  lyrics,
  needsLedger,
  onPage,
  penAt,
  rowOf,
  sheetFor,
  staffY,
  stamps,
  written,
  type Line,
  type Lyric,
  type Note,
  type Sheet,
} from '@/lib/comma/sheet'

import { hueClass } from './hue'
import { at2, linkTo, markName, soundedBy, type MarkWords, type PictureProps } from './picture'

export interface ScoreWords {
  title: string
  scoring: string
  /** {day} is replaced with the day the tests were run */
  played: string
  recording: string
}

export interface ScoreProps extends PictureProps {
  day: DayCounts | null
  own: ScoreWords
}

/** How far a click may miss a note by, in px; less where another note is nearer. */
const REACH = 15

export default function Score({ format, width, now, marks, turns, frozen, painter, label, words, own, day }: ScoreProps) {
  const root = React.useRef<SVGSVGElement>(null)
  const pen = React.useRef<SVGGElement>(null)
  const s = React.useMemo(() => sheetFor(width, format), [width, format])

  const systems = onPage(s, now)
  const writing = systems.at(-1)!
  const heard = soundedBy(marks, now)
  // what is written changes with a new mark and when the pen goes on to the next system, not with every redraw
  const notes = React.useMemo(
    () => written(s, marks.slice(0, heard), Math.max(now, beginOf(s, writing))),
    // `now` moves on in between without changing what stands here
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s, marks, heard, writing],
  )
  const names = React.useMemo(() => lyrics(s, notes), [s, notes])
  const ground = React.useMemo(() => grounds(notes, REACH), [notes])
  const at = penAt(s, now)

  React.useLayoutEffect(() => {
    // the tones that still sound: their lines grow with the pen
    const growing: { el: Element; line: Line }[] = []
    for (const note of notes) {
      note.lines.forEach((line, i) => {
        if (note.mark.at + note.mark.seconds * 1000 <= now) return
        root.current?.querySelectorAll(`[data-tone="${note.mark.key}-${i}"]`).forEach((el) => growing.push({ el, line }))
      })
    }
    painter.current = (moment) => {
      const p = penAt(s, moment)
      pen.current?.setAttribute('transform', `translate(${at2(p.x)} ${at2(p.y0)})`)
      for (const { el, line } of growing) el.setAttribute('x2', String(at2(line.row === p.row ? Math.max(line.x0, Math.min(line.full, p.x)) : line.full)))
    }
  })

  const known = turns.length > 0
  const times = stamps(s, turns, now, own.recording)
  const played = known ? own.played.replace('{day}', dayWords(now + (turnAt(turns, now)?.shift ?? 0))) : ''
  const short = known ? dayWords(now + (turnAt(turns, now)?.shift ?? 0), true) : ''

  return (
    <svg ref={root} viewBox={`0 0 ${s.width} ${s.height}`} className="cm-picture cm-score" role={frozen ? 'group' : 'img'} aria-label={label}>
      <text x={s.width / 2} y={at2(s.titleY)} textAnchor="middle" fontSize={s.title} className="cm-title">
        {own.title}
      </text>
      <text x={s.left} y={at2(s.sideY)} fontSize={s.side} className="cm-side">
        {own.scoring}
      </text>
      <text x={s.right} y={at2(s.sideY)} textAnchor="end" fontSize={s.side} className="cm-side">
        {fitsBeside(s, own.title, played) ? played : short}
      </text>

      <Staves s={s} />

      {systems.map((system) => (
        <g key={system} className="cm-system" data-leaving={isLeaving(s, system, now) ? '' : undefined}>
          {known && beginOf(s, system) >= turns[0]!.at ? <Chord s={s} row={rowOf(s, system)} day={day} at={beginOf(s, system)} /> : null}
          {times.map((stamp) =>
            stamp.system === system ? (
              <g key={stamp.key} className="cm-stamp">
                <text x={at2(stamp.x)} y={at2(stamp.y)} fontSize={s.stamp}>
                  {stamp.text}
                </text>
                {stamp.taped ? <line x1={at2(stamp.taped.x0)} x2={at2(stamp.taped.x1)} y1={at2(stamp.y - s.stamp * 0.3)} y2={at2(stamp.y - s.stamp * 0.3)} className="cm-taped" /> : null}
              </g>
            ) : null,
          )}
          <Tones s={s} system={system} notes={notes} words={words} />
          <Notes s={s} system={system} notes={notes} ground={ground} frozen={frozen} words={words} />
          <Names s={s} system={system} notes={notes} names={names} words={words} />
        </g>
      ))}

      <g ref={pen} transform={`translate(${at2(at.x)} ${at2(at.y0)})`} className="cm-pen">
        <line x1={0} x2={0} y1={0} y2={at2(at.y1 - at.y0)} />
      </g>
    </svg>
  )
}

/** The empty paper: staves, bar lines, braces, clefs. */
const Staves = React.memo(function Staves({ s }: { s: Sheet }) {
  const scale = s.gap / SPACE
  const clef = (d: string, on: number, y: number) => <path d={d} transform={`translate(${at2(s.left + s.gap * 0.35)} ${at2(y - on * scale)}) scale(${Math.round(scale * 1e5) / 1e5})`} />
  return (
    <g aria-hidden="true">
      {Array.from({ length: s.systems }, (_, row) => {
        const y = staffY(s, row)
        const lines = [0, 1, 2, 3, 4, BASS, BASS + 1, BASS + 2, BASS + 3, BASS + 4]
        const upright = [s.left, ...bars(s), s.right]
        return (
          <g key={row}>
            <path
              d={lines.map((k) => `M${at2(s.left)},${at2(y + k * s.gap)}H${at2(s.right)}`).join('') + upright.map((x) => `M${at2(x)},${at2(y)}V${at2(y + BOTTOM * s.gap)}`).join('')}
              className="cm-staff"
              strokeWidth={at2(Math.max(0.6, s.gap * 0.09))}
            />
            <path d={brace(s, row)} className="cm-brace" strokeWidth={at2(s.gap * 0.42)} />
            <g className="cm-clef">
              {clef(G_CLEF, ON.gClef, y + 3 * s.gap)}
              {clef(F_CLEF, ON.fClef, y + (BASS + 1) * s.gap)}
            </g>
          </g>
        )
      })}
    </g>
  )
})

/** The organ's eight held tones at the head of a system, the darker the louder. */
const Chord = React.memo(function Chord({ s, row, day, at }: { s: Sheet; row: number; day: DayCounts | null; at: number }) {
  const scale = Math.round((s.gap / SPACE) * 1e5) / 1e5
  const levels = levelsAt(day, at)
  return (
    <g aria-hidden="true">
      {chord(s, row).map((held) => (
        <g key={held.row} className={`cm-held ${hueClass(held.row)}`} data-loud={Math.min(4, Math.floor(levels[held.row]! * 5))}>
          {needsLedger(held.row) ? <line x1={at2(held.x - s.gap * 0.35)} x2={at2(held.x + s.gap * 2.1)} y1={at2(held.y)} y2={at2(held.y)} className="cm-staff" strokeWidth={at2(Math.max(0.6, s.gap * 0.09))} /> : null}
          <path d={WHOLE_NOTE} transform={`translate(${at2(held.x)} ${at2(held.y - ON.wholeNote * scale)}) scale(${scale})`} />
          {held.sign ? <path d={held.sign === 'sharp' ? SHARP : HALF_SHARP} transform={`translate(${at2(held.x - s.gap * 1.25)} ${at2(held.y - ON.sharp * scale)}) scale(${scale})`} /> : null}
        </g>
      ))}
    </g>
  )
})

interface Written {
  s: Sheet
  system: number
  notes: readonly Note[]
  words: MarkWords
}
const inSystem = (notes: readonly Note[], system: number): Note[] => notes.filter((n) => n.system === system)
/** How dark a suspicion stands there: the heavier its country weighs. The size of the comma says the same. */
const weightOf = (m: Mark): number => (m.w >= 0.75 ? 4 : m.w >= 0.5 ? 3 : m.w >= 0.25 ? 2 : 1)

/** The lines of the suspicions: thin, and with a wider unseen one that takes a click. They lie below all notes. */
const Tones = React.memo(function Tones({ s, system, notes, words }: Written) {
  return inSystem(notes, system).map((note) =>
    note.lines.map((line, i) => {
      const key = `${note.mark.key}-${i}`
      const ends = { x1: at2(line.x0), x2: at2(line.x1), y1: at2(line.y), y2: at2(line.y), 'data-tone': key }
      return (
        <g key={key} className={`cm-tone cm-w${weightOf(note.mark)} ${hueClass(note.mark.g)}`}>
          <line {...ends} strokeWidth={at2(Math.max(0.9, s.gap * 0.15))} />
          {note.mark.entry ? (
            <a {...linkTo(note.mark.entry, markName(note.mark, words), false)} aria-hidden="true" data-k={note.mark.key}>
              <line {...ends} strokeWidth={9} className="cm-wide" />
            </a>
          ) : null}
        </g>
      )
    }),
  )
})

const Notes = React.memo(function Notes({ s, system, notes, ground, frozen, words }: Written & { ground: ReturnType<typeof grounds>; frozen: boolean }) {
  const thin = Math.max(0.6, s.gap * 0.09)
  return drawingOrder(s, notes).map((i) => {
    const note = notes[i]!
    if (note.system !== system) return null
    const { mark: m, x, y, r, up } = note
    const name = markName(m, words)
    const side = (up ? 1 : -1) * r * 1.05
    const drawn = (
      <>
        {needsLedger(m.g) ? <line x1={at2(x - s.gap * 1.35)} x2={at2(x + s.gap * 1.35)} y1={at2(y)} y2={at2(y)} className="cm-staff" strokeWidth={thin} /> : null}
        {m.kind === 'bell' ? (
          <g className="cm-sign">
            <path d={DIAMOND} transform={`translate(${at2(x)} ${at2(y)}) scale(${at2(r)})`} />
            <line x1={at2(x + side)} x2={at2(x + side)} y1={at2(y)} y2={at2(y + (up ? -3.4 : 3.4) * s.gap)} strokeWidth={at2(Math.max(1, s.gap * 0.16))} />
          </g>
        ) : (
          <g className={`cm-sign cm-w${weightOf(m)}`}>
            <path d={COMMA_SIGN} transform={`translate(${at2(x)} ${at2(y - r * 0.5)}) scale(${at2(r)})`} />
          </g>
        )}
      </>
    )
    return (
      <g key={m.key} className={`cm-note ${hueClass(m.g)}`}>
        {m.entry ? (
          <a {...linkTo(m.entry, name, frozen)} data-k={m.key}>
            <title>{name}</title>
            <polygon points={pointsOf(ground[i]!)} className="cm-ground" />
            {drawn}
          </a>
        ) : (
          drawn
        )}
      </g>
    )
  })
})

/** The outlets under the staff, each a second way to its note's entry. */
const Names = React.memo(function Names({ s, notes, names, words, system }: Written & { names: readonly Lyric[] }) {
  return inSystem(notes, system).map((note) => {
    const name = names.find((n) => n.key === note.mark.key)
    if (!name) return null
    const text = (
      <text x={at2(name.x)} y={at2(name.y)} fontSize={s.lyric} className="cm-lyric">
        {name.text}
      </text>
    )
    return note.mark.entry ? (
      <a key={name.key} {...linkTo(note.mark.entry, markName(note.mark, words), false)} aria-hidden="true" data-k={name.key}>
        {text}
      </a>
    ) : (
      <g key={name.key}>{text}</g>
    )
  })
})
