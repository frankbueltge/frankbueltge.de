// src/components/comma/CommaMarks.tsx — what has sounded, drawn in the score, each mark a way to its own entry in OONI
// Explorer (2026-12-27; until then only while the score was frozen).
//
// Two layers. Below, a link per mark: an invisible box around the diamond or the bar (src/lib/comma/score.ts,
// hitBoxes: no box covers another mark) and the mark in it. Above, the labels, links to the same entries, so that what
// is read is also what is clicked. While the score runs the links answer a pointer or a finger only: tabbing through
// marks that come and go every second would lead nowhere. Frozen, each mark can be reached with the keyboard as well.
import * as React from 'react'

import type { Mark } from '@/lib/comma/mark'
import { bellLabelY, hitBoxes, labelEnd, stagger, weightTier, xOf, yOf, type Layout } from '@/lib/comma/score'
import { rowName } from '@/lib/comma/voices'

import { hueClass } from './hue'

export interface CommaMarksProps {
  l: Layout
  /** the audio-clock second at the right edge */
  now: number
  /** the marks inside the window, in time order */
  marks: readonly Mark[]
  frozen: boolean
  /** what a mark leads to, in words */
  entry: string
}

interface Drawn {
  m: Mark
  x0: number
  x1: number
  y: number
  label: string
  turn: boolean
  step: number
}

export default function CommaMarks({ l, now, marks, frozen, entry }: CommaMarksProps) {
  const [over, setOver] = React.useState<string | null>(null)

  const place = (m: Mark): Drawn => {
    const x0 = Math.max(l.left, xOf(l, now, m.t))
    const label = m.kind === 'bell' ? (m.host ? `${m.cc} · ${m.host}` : m.cc) : m.w >= 0.5 && !l.namesAbove ? m.cc : ''
    const x1 = m.kind === 'bell' ? x0 : Math.max(x0 + 2, Math.min(l.right, xOf(l, now, m.t + m.seconds)))
    return { m, x0, x1, y: yOf(l, m.g), label, turn: m.kind === 'bell' && labelEnd(l, x0, label.length), step: 0 }
  }
  const drawn = marks.map(place)
  // the labels of each kind step aside among themselves: a blockpage's stands above its row, a suspicion's below
  for (const kind of ['bell', 'comma'] as const) {
    const labelled = drawn.filter((d) => d.m.kind === kind && d.label)
    stagger(labelled.map((d) => ({ row: d.m.g, x: d.x0, chars: d.label.length, turn: d.turn }))).forEach((step, i) => {
      labelled[i]!.step = step
    })
  }
  const boxes = hitBoxes(l, drawn.map((d) => ({ key: d.m.key, row: d.m.g, kind: d.m.kind, x0: d.x0, x1: d.x1 })))

  const enter = (key: string) => () => setOver(key)
  const leave = (key: string) => () => setOver((was) => (was === key ? null : was))

  return (
    <>
      {drawn.map(({ m, x0, x1, y }) => {
        const box = boxes.get(m.key)!
        const shape =
          m.kind === 'comma' ? (
            <line x1={x0} x2={x1} y1={y + 11} y2={y + 11} />
          ) : (
            <polygon points={`${x0},${y - 8} ${x0 + 6},${y} ${x0},${y + 8} ${x0 - 6},${y}`} />
          )
        const name = [m.cc, m.host, rowName(m.g), m.what, entry].filter(Boolean).join(' · ')
        return (
          <g
            key={m.key}
            className={`${m.kind === 'comma' ? `cm-sus cm-w${weightTier(m.w)}` : 'cm-bell'} ${hueClass(m.g)}`}
            data-over={over === m.key ? '' : undefined}
          >
            {m.entry ? (
              <a
                href={m.entry}
                target="_blank"
                rel="noopener noreferrer"
                className="cm-mark-link"
                tabIndex={frozen ? undefined : -1}
                aria-label={name}
                onPointerEnter={enter(m.key)}
                onPointerLeave={leave(m.key)}
              >
                <title>{name}</title>
                <rect x={box.x} y={box.y} width={box.width} height={box.height} className="cm-hit" />
                {frozen ? <rect x={x0 - 9} y={m.kind === 'bell' ? y - 12 : y + 4} width={x1 - x0 + 18} height={m.kind === 'bell' ? 24 : 14} rx={3} className="cm-ring" /> : null}
                {shape}
              </a>
            ) : (
              shape
            )}
          </g>
        )
      })}
      {drawn.map(({ m, x0, y, label, turn, step }) => {
        // on a phone a second label would run into the name of the row below; its mark and the list still say who it is
        if (!label || (l.namesAbove && step > 0)) return null
        const text =
          m.kind === 'bell' ? (
            <text x={turn ? x0 - 8 : x0 + 8} y={bellLabelY(l, y, step)} textAnchor={turn ? 'end' : 'start'} className="cm-cc">
              {label}
            </text>
          ) : (
            <text x={x0} y={y + 23 + step * 11} className="cm-cc">
              {label}
            </text>
          )
        return (
          <g key={m.key} className={m.kind === 'comma' ? `cm-w${weightTier(m.w)}` : undefined} data-over={over === m.key ? '' : undefined}>
            {m.entry ? (
              // the same way as the mark's own link, so it is not announced twice
              <a
                href={m.entry}
                target="_blank"
                rel="noopener noreferrer"
                className="cm-mark-link"
                tabIndex={-1}
                aria-hidden="true"
                onPointerEnter={enter(m.key)}
                onPointerLeave={leave(m.key)}
              >
                {text}
              </a>
            ) : (
              text
            )}
          </g>
        )
      })}
    </>
  )
}
