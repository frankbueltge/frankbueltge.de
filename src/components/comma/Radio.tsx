// src/components/comma/Radio.tsx — Comma as the dial of a world receiver (2026-12-28). Where a station stands and how
// brightly it burns comes from src/lib/comma/dial.ts; this file draws the glass, and moves the needle, the eye and the
// flutter of the stations.
import * as React from 'react'

import { dayWords, hhmmss } from '@/lib/comma/clock'
import { countryName } from '@/lib/comma/countries'
import {
  aimOf,
  beatAt,
  behind,
  burnAt,
  dialFor,
  eyeAt,
  eyeShape,
  flutterAt,
  glide,
  headline,
  onAir,
  type Dial,
  type OnAir,
  type Stations,
} from '@/lib/comma/dial'
import { COMMA_SIGN, DIAMOND } from '@/lib/comma/glyphs'
import { DIAL, widthOf } from '@/lib/comma/lettering'
import { countryLink } from '@/lib/comma/links'
import { turnAt } from '@/lib/comma/mark'
import { levelsAt } from '@/lib/comma/plan'
import type { DayCounts } from '@/lib/comma/rule'
import { rowName } from '@/lib/comma/voices'

import { at2, linkTo, markName, soundedBy, type PictureProps } from './picture'

export interface RadioWords {
  west: string
  east: string
  /** what a station leads to where nothing has sounded */
  country: string
  recording: string
}

export interface RadioProps extends PictureProps {
  stations: Stations
  day: DayCounts | null
  own: RadioWords
}

/** Where nothing may move, a sounding station stands at the middle of its beat. */
const RESTING = 0.6

const lightOf = (o: OnAir, now: number, still: boolean): number => {
  const age = (now - o.mark.at) / 1000
  if (o.mark.kind === 'bell') return burnAt(age)
  return flutterAt(age, o.mark.seconds, o.mark.w, still ? RESTING : beatAt(age, o.row))
}

export default function Radio({ id, format, width, now, marks, turns, frozen, still, painter, label, words, own, stations, day }: RadioProps) {
  const root = React.useRef<SVGSVGElement>(null)
  const needle = React.useRef<SVGGElement>(null)
  const eye = React.useRef<SVGPathElement>(null)
  /** where the needle stands, and since when */
  const way = React.useRef<{ x: number; at: number } | null>(null)
  const d = React.useMemo(() => dialFor(width, format, stations), [width, format, stations])

  const heard = soundedBy(marks, now)
  const last = marks[heard - 1] ?? null
  const lit = onAir(d, marks.slice(0, heard), now)
  const aim = aimOf(d, last)
  const near = marks.slice(Math.max(0, heard - 60), heard)

  React.useLayoutEffect(() => {
    const lamps = lit.flatMap((o) => {
      const el = root.current?.querySelector(`[data-live="${o.mark.key}"]`)
      return el ? [{ el, o }] : []
    })
    painter.current = (moment) => {
      for (const { el, o } of lamps) el.setAttribute('opacity', String(at2(lightOf(o, moment, still))))
      const was = way.current
      const x = still || !was ? aim : glide(was.x, aim, Math.max(0, moment - was.at) / 1000)
      way.current = { x, at: moment }
      needle.current?.setAttribute('transform', `translate(${at2(x)} 0)`)
      eye.current?.setAttribute('d', eyeShape(d.eye.x, d.eye.y, d.eye.r * 0.92, eyeAt(near, moment, still ? () => RESTING : beatAt)))
    }
  })

  const turn = turnAt(turns, now)
  const utc = now + (turn?.shift ?? 0)
  const head = last ? headline(d, last, `${last.kind === 'bell' ? words.blockpage : words.suspicion} · ${rowName(last.g)}`) : null
  const levels = levelsAt(day, now)
  /** how far a click may miss a name by, upwards and downwards */
  const reach = Math.max(12, d.name * 0.8)

  return (
    <svg ref={root} viewBox={`0 0 ${d.width} ${d.height}`} className="cm-picture cm-radio" role={frozen ? 'group' : 'img'} aria-label={label}>
      <defs>
        <linearGradient id={`${id}-glass`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" className="cm-glass-top" />
          <stop offset="0.5" className="cm-glass-middle" />
          <stop offset="1" className="cm-glass-foot" />
        </linearGradient>
        <radialGradient id={`${id}-lamp`} cx="0.5" cy="0.55" r="0.62">
          <stop offset="0" className="cm-lamp" />
          <stop offset="1" className="cm-lamp-end" />
        </radialGradient>
        {/* the light around what shines and the shade behind a printed name: gradients, because a blur, or an outline
            around letters, is worked out anew in every frame, and WebKit loses a third of its frames to it */}
        {(['glow', 'burn', 'halo', 'shade'] as const).map((light) => (
          <radialGradient key={light} id={`${id}-${light}`} className={`cm-light-${light}`}>
            <stop offset="0" stopOpacity="1" />
            <stop offset="0.5" stopOpacity={light === 'shade' ? 0.9 : 0.5} />
            <stop offset="1" stopOpacity="0" />
          </radialGradient>
        ))}
        <linearGradient id={`${id}-beam`} className="cm-light-burn">
          <stop offset="0" stopOpacity="0" />
          <stop offset="0.35" stopOpacity="0.12" />
          <stop offset="0.5" stopOpacity="0.5" />
          <stop offset="0.65" stopOpacity="0.12" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={d.width} height={d.height} fill={`url(#${id}-glass)`} />
      <rect width={d.width} height={d.height} fill={`url(#${id}-lamp)`} />

      <g ref={needle} transform={`translate(${at2(way.current?.x ?? aim)} 0)`} className="cm-needle" aria-hidden="true">
        <rect x={-11} width={22} y={at2(d.top)} height={at2(d.bottom - d.top)} fill={`url(#${id}-beam)`} />
        <line x1={0} x2={0} y1={at2(d.top)} y2={at2(d.bottom)} />
      </g>

      <Shades id={id} d={d} />
      {d.bands.map((band) => (
        <g key={band.row} className="cm-band" data-loud={Math.min(4, Math.floor((levels[band.row] ?? 0) * 5))}>
          <Printed d={d} row={band.row} />
        </g>
      ))}

      {lit.map((o) => {
        const { mark: m } = o
        const middle = o.x + o.width / 2
        const scaleY = d.bands[o.row]!.scaleY
        const size = d.name * (m.kind === 'bell' ? 0.4 : 0.24)
        const text = { x: at2(o.x), y: at2(o.y + d.name * 0.35), fontSize: at2(d.name) }
        const lamp = (
          <g data-live={m.key} opacity={at2(lightOf(o, now, still))}>
            <ellipse cx={at2(middle)} cy={at2(o.y)} rx={at2(o.width / 2 + d.name * 1.1)} ry={at2(d.name * 1.15)} fill={`url(#${id}-${m.kind === 'bell' ? 'burn' : 'glow'})`} opacity={0.72} />
            <text {...text}>{o.name}</text>
            <path d={m.kind === 'bell' ? DIAMOND : COMMA_SIGN} transform={`translate(${at2(middle)} ${at2(scaleY - (m.kind === 'bell' ? 0 : size))}) scale(${at2(size)})`} />
          </g>
        )
        return (
          <g key={m.key} className={m.kind === 'bell' ? 'cm-lit cm-burning' : 'cm-lit'}>
            {o.guest && m.entry ? (
              <Way k={m.key} href={m.entry} name={markName(m, words)} middle={middle} width={o.width} y={o.y - reach} height={2 * reach} keyboard={frozen} lit>
                {lamp}
              </Way>
            ) : (
              <g aria-hidden="true">{lamp}</g>
            )}
          </g>
        )
      })}

      {behind(d, lit, marks.slice(0, heard), now).map(({ row, cc, x, width: wide, mark: m, lit: burning }) => {
        const href = m?.entry ?? countryLink(cc)
        if (!href) return null
        const { y, scaleY } = d.bands[row]!
        const name = m?.entry ? markName(m, words) : `${countryName(cc)} · ${rowName(row)} · ${own.country}`
        return <Way key={`${row} ${cc}`} k={m?.key ?? `${row} ${cc}`} href={href} name={name} middle={x + wide / 2} width={wide} y={y - reach} height={scaleY + 2 - y + reach} keyboard={frozen} lit={burning} />
      })}

      <g aria-hidden="true">
        {head ? (
          <g className={last!.kind === 'bell' ? 'cm-head cm-burning' : 'cm-head'}>
            <text x={at2(d.left)} y={at2(d.headY - d.big * 0.02)} fontSize={at2(d.big)} className="cm-head-name">
              {head.name}
            </text>
            {head.beside ? (
              <text x={at2(d.left + widthOf(head.name, d.big, DIAL) + d.big * 0.45)} y={at2(d.headY - d.big * 0.02)} fontSize={at2(d.big)} className="cm-head-name">
                {head.beside}
              </text>
            ) : null}
            <text x={at2(d.left)} y={at2(d.headY + d.small * 1.5)} fontSize={at2(d.small)} className="cm-head-kind">
              {head.below}
            </text>
          </g>
        ) : null}
        <circle cx={at2(d.eye.x)} cy={at2(d.eye.y)} r={at2(d.eye.r * 1.55)} fill={`url(#${id}-halo)`} opacity={0.5} />
        <circle cx={at2(d.eye.x)} cy={at2(d.eye.y)} r={at2(d.eye.r)} className="cm-eye-tube" />
        <path ref={eye} d={eyeShape(d.eye.x, d.eye.y, d.eye.r * 0.92, eyeAt(near, now, () => RESTING))} className="cm-eye" />
        <circle cx={at2(d.eye.x)} cy={at2(d.eye.y)} r={at2(d.eye.r * 0.34)} className="cm-eye-pupil" />
        <text x={at2(d.left)} y={at2(d.footY)} fontSize={at2(d.small * 0.9)} className="cm-dial-foot">
          {own.west}
        </text>
        <text x={at2(d.right)} y={at2(d.footY)} fontSize={at2(d.small * 0.9)} textAnchor="end" className="cm-dial-foot">
          {own.east}
        </text>
        {turn ? (
          <text x={at2(d.width / 2)} y={at2(d.footY)} fontSize={at2(d.small * 0.9)} textAnchor="middle" className="cm-dial-foot">
            {`${turn.source === 'tape' ? `${own.recording}, ${dayWords(utc)}, ` : ''}${hhmmss(utc)} UTC`}
          </text>
        ) : null}
      </g>
    </svg>
  )
}

interface WayProps {
  k: string
  href: string
  name: string
  middle: number
  width: number
  y: number
  height: number
  keyboard: boolean
  lit: boolean
  children?: React.ReactNode
}
/** The way from a name on the dial to its entry. The dial waits for a pointer on a name that is lit (CommaStage.tsx). */
function Way({ k, href, name, middle, width, y, height, keyboard, lit, children }: WayProps) {
  const half = Math.max(13, width / 2 + 5)
  return (
    <a {...linkTo(href, name, keyboard)} data-k={k} data-lit={lit ? '' : undefined}>
      <title>{name}</title>
      <rect x={at2(middle - half)} y={at2(y)} width={at2(2 * half)} height={at2(height)} className="cm-ground" />
      {children}
    </a>
  )
}

/** The needle passes behind the names: each stands on a little of the dark glass, however faint its band is lit. */
const Shades = React.memo(function Shades({ id, d }: { id: string; d: Dial }) {
  const shade = (key: string, x: number, middle: number, width: number, size: number) => (
    <ellipse key={key} cx={at2(x + width / 2)} cy={at2(middle)} rx={at2(width / 2 + size * 0.7)} ry={at2(size * 0.85)} fill={`url(#${id}-shade)`} />
  )
  return (
    <g aria-hidden="true">
      {d.bands.flatMap((band) => [
        shade(`${band.row}`, d.left, band.labelY, widthOf(rowName(band.row), d.label, DIAL), d.label),
        ...band.stations.map((s) => shade(`${band.row} ${s.cc}`, s.x, band.y, s.width, d.name)),
      ])}
    </g>
  )
})

/** A band as it is printed on the glass: its name, its scale, its stations. */
const Printed = React.memo(function Printed({ d, row }: { d: Dial; row: number }) {
  const band = d.bands[row]!
  const y = at2(band.scaleY)
  let scale = `M${at2(d.left)},${y}H${at2(d.right)}`
  for (let i = 0; i <= d.ticks; i++) scale += `M${at2(d.left + ((d.right - d.left) * i) / d.ticks)},${y}v${at2(-(i % 10 ? (i % 5 ? 0.18 : 0.3) : 0.48) * d.name)}`
  return (
    <>
      <path d={scale} className="cm-scale" />
      <text x={at2(d.left)} y={at2(band.labelY + d.label * 0.35)} fontSize={at2(d.label)} className="cm-band-name">
        {rowName(row)}
      </text>
      {band.stations.map((s) => (
        <text key={s.cc} x={at2(s.x)} y={at2(band.y + d.name * 0.35)} fontSize={at2(d.name)} className="cm-station">
          {s.name}
        </text>
      ))}
    </>
  )
})
