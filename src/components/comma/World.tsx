// src/components/comma/World.tsx — Comma as a world of blinds (2026-12-28). What a tile does, and when, comes from
// src/lib/comma/tiles.ts; this file draws the blinds, and lets the second set of lines slip while a suspicion sounds.
import * as React from 'react'

import { dayWords, hhmmss } from '@/lib/comma/clock'
import { countryName } from '@/lib/comma/countries'
import { SIGN, widthOf } from '@/lib/comma/lettering'
import { countryLink } from '@/lib/comma/links'
import { turnAt } from '@/lib/comma/mark'
import {
  blind,
  cellsOf,
  codeSizes,
  colourAt,
  cornerOf,
  FLAG,
  flagFor,
  heaviness,
  lately,
  LINGERS,
  OPENS,
  overlay,
  SHUTS,
  shutAt,
  slipAt,
  stirAt,
  worldFor,
  type World as Grid,
} from '@/lib/comma/tiles'

import { hueClass } from './hue'
import { at2, linkTo, markName, type PictureProps } from './picture'

export interface WorldWords {
  /** {n} and {day}: how often a country was tested on the counted day */
  tests: string
  untested: string
  /** what a tile leads to where nothing has sounded */
  country: string
  recording: string
}

export interface WorldProps extends PictureProps {
  /** tests per country on the counted day, and that day in words */
  tests: ReadonlyMap<string, number>
  counted: string
  own: WorldWords
}

export default function World({ format, width, dots, now, marks, turns, frozen, still, painter, label, words, own, tests, counted }: WorldProps) {
  const root = React.useRef<SVGSVGElement>(null)
  const w = React.useMemo(() => worldFor(width, format), [width, format])
  const recent = lately(marks, now)
  const strangers = [...recent.keys()].sort().join(' ')
  const cells = React.useMemo(() => cellsOf(format, [...tests.keys(), ...strangers.split(' ').filter(Boolean)]), [format, tests, strangers])
  const most = React.useMemo(() => Math.max(...tests.values(), 1), [tests])
  const base = (cc: string): number => w.pitch * heaviness(tests.get(cc) ?? 0, most)
  /** what a tile says where nothing has sounded lately */
  const quiet = React.useMemo(() => {
    const say = (cc: string): string => {
      const count = tests.get(cc) ?? 0
      return `${countryName(cc)} · ${(count ? own.tests.replace('{n}', count.toLocaleString('en-US')) : own.untested).replace('{day}', counted)} · ${own.country}`
    }
    return new Map([...cells.keys()].map((cc) => [cc, say(cc)]))
  }, [cells, tests, counted, own])

  const active = [...recent.entries()].flatMap(([cc, { bell, comma, last }]) => {
    const cell = cells.get(cc)
    if (!cell) return []
    const corner = cornerOf(w, cell)
    const rang = bell ? (now - bell.at) / 1000 : Infinity
    const shut = bell ? shutAt(rang) : 0
    const heard = comma ? (now - comma.at) / 1000 : Infinity
    const stirs = comma && shut < 0.6 && heard < comma.seconds + LINGERS
    return [{ cc, corner, bell: rang < OPENS ? bell : null, rang, shut, comma: stirs ? comma : null, heard, last }]
  })
  const second = (cc: string): { d: string; step: number } => overlay(w, base(cc))

  React.useLayoutEffect(() => {
    const find = (key: string): Element | null => root.current?.querySelector(`[data-live="${key}"]`) ?? null
    const slipping = active.flatMap(({ cc, comma }) => {
      const el = comma ? find(comma.key) : null
      return comma && el ? [{ el, comma, step: second(cc).step }] : []
    })
    const shutting = active.flatMap(({ cc, corner, bell, rang }) => {
      const el = bell && rang < SHUTS + 0.2 ? find(bell.key) : null
      return bell && el ? [{ el, bell, corner, wide: base(cc) }] : []
    })
    painter.current = (moment) => {
      for (const { el, comma, step } of slipping) {
        const age = (moment - comma.at) / 1000
        const slip = still ? 0.5 : slipAt(age, comma.seconds, comma.g)
        el.setAttribute('transform', `translate(${at2(slip * step)} 0)`)
        el.setAttribute('opacity', String(at2(stirAt(age, comma.seconds, comma.w))))
      }
      for (const { el, bell, corner, wide } of shutting) {
        el.setAttribute('d', blind(w, corner, wide + (w.pitch - wide) * shutAt((moment - bell.at) / 1000), dots))
      }
    }
  })

  const turn = turnAt(turns, now)
  const utc = now + (turn?.shift ?? 0)
  const { shut: code, corner: small } = codeSizes(w)
  const plate = (cc: string): number => Math.min(w.inner, widthOf(cc, code, SIGN) + code * 0.4)
  const loud = active.filter((a) => a.bell && a.shut > 0)

  return (
    <svg ref={root} viewBox={`0 0 ${w.width} ${w.height}`} className="cm-picture cm-world" role={frozen ? 'group' : 'img'} aria-label={label}>
      <Blinds w={w} cells={cells} tests={tests} most={most} dots={dots} />

      <g aria-hidden="true">
        {loud.map(({ cc, corner, bell, rang, shut }) => (
          <g key={bell!.key} className={`cm-shut ${hueClass(bell!.g)}`} opacity={at2(colourAt(rang))}>
            <path data-live={bell!.key} d={blind(w, corner, base(cc) + (w.pitch - base(cc)) * shut, dots)} />
            {shut > 0.75 && w.size > 18 ? (
              <>
                {/* a plate in the blind's own colour: when it opens again, no gap runs through the letters */}
                <rect x={at2(corner.x + (w.inner - plate(cc)) / 2)} y={at2(corner.y + w.inner / 2 - code * 0.6)} width={at2(plate(cc))} height={at2(code * 1.2)} />
                <text x={at2(corner.x + w.inner / 2)} y={at2(corner.y + w.inner / 2 + code * 0.35)} fontSize={at2(code)} textAnchor="middle" className="cm-code-on">
                  {cc}
                </text>
              </>
            ) : null}
          </g>
        ))}
        {active.map(({ cc, corner, comma, heard }) => {
          if (!comma) return null
          const sounds = heard < comma.seconds
          const { d, step } = second(cc)
          const tag = widthOf(cc, small, SIGN) + small * 0.5
          return (
            <g key={comma.key} className={hueClass(comma.g)}>
              {/* a picture in the picture cuts off what slips over its edge */}
              <svg x={at2(corner.x)} y={at2(corner.y)} width={at2(w.inner)} height={at2(w.inner)}>
                <path
                  data-live={comma.key}
                  d={d}
                  className="cm-stir"
                  transform={`translate(${at2((still ? 0.5 : slipAt(heard, comma.seconds, comma.g)) * step)} 0)`}
                  opacity={at2(stirAt(heard, comma.seconds, comma.w))}
                />
              </svg>
              {sounds && w.size > 18 ? (
                <>
                  <rect x={at2(corner.x + w.inner - tag)} y={at2(corner.y + w.inner - small * 1.25)} width={at2(tag)} height={at2(small * 1.25)} className="cm-tag" />
                  <text x={at2(corner.x + w.inner - tag / 2)} y={at2(corner.y + w.inner - small * 0.28)} fontSize={at2(small)} textAnchor="middle" className="cm-code">
                    {cc}
                  </text>
                </>
              ) : null}
            </g>
          )
        })}
      </g>

      {[...cells.entries()].map(([cc, cell]) => {
        const last = recent.get(cc)?.last
        const href = last?.entry ?? countryLink(cc)
        if (!href) return null
        const { x, y } = cornerOf(w, cell)
        const name = last?.entry ? markName(last, words) : (quiet.get(cc) ?? cc)
        return <Tile key={cc} k={last?.key ?? cc} href={href} name={name} x={x} y={y} size={w.inner} keyboard={frozen} />
      })}

      {loud.map(({ corner, bell, rang }) => {
        if (!bell!.host || rang >= FLAG || !bell!.entry) return null
        const flag = flagFor(w, corner, bell!.key, bell!.host)
        return (
          <a key={flag.key} {...linkTo(bell!.entry, markName(bell!, words), false)} aria-hidden="true" data-k={flag.key} className={`cm-link cm-flag ${hueClass(bell!.g)}`}>
            <g opacity={at2(Math.min(1, FLAG - rang))}>
              <rect x={at2(flag.x)} y={at2(flag.y)} width={at2(flag.width)} height={at2(flag.height)} />
              <text x={at2(flag.x + flag.px * 0.5)} y={at2(flag.y + flag.height / 2 + flag.px * 0.35)} fontSize={at2(flag.px)}>
                {flag.text}
              </text>
            </g>
          </a>
        )
      })}

      {turn ? (
        <text x={at2(w.width - w.x0)} y={at2(w.footY)} textAnchor="end" className="cm-foot">
          {`${turn.source === 'tape' ? `${own.recording}, ${dayWords(utc)}, ` : ''}${hhmmss(utc)} UTC`}
        </text>
      ) : null}
    </svg>
  )
}

/** The world at rest: a blind for every country that was tested, a dot for every other. */
const Blinds = React.memo(function Blinds({ w, cells, tests, most, dots }: { w: Grid; cells: ReadonlyMap<string, readonly [number, number]>; tests: ReadonlyMap<string, number>; most: number; dots: number }) {
  return (
    <g className="cm-blinds" aria-hidden="true">
      {[...cells.entries()].map(([cc, cell]) => {
        const corner = cornerOf(w, cell)
        const count = tests.get(cc) ?? 0
        return count ? (
          <path key={cc} d={blind(w, corner, w.pitch * heaviness(count, most), dots)} />
        ) : (
          <circle key={cc} cx={at2(corner.x + w.inner / 2)} cy={at2(corner.y + w.inner / 2)} r={at2(Math.max(0.9, w.size * 0.03))} className="cm-unmeasured" />
        )
      })}
    </g>
  )
})

const Tile = React.memo(function Tile({ k, href, name, x, y, size, keyboard }: { k: string; href: string; name: string; x: number; y: number; size: number; keyboard: boolean }) {
  return (
    <a {...linkTo(href, name, keyboard)} data-k={k}>
      <title>{name}</title>
      <rect x={at2(x - 1)} y={at2(y - 1)} width={at2(size + 2)} height={at2(size + 2)} className="cm-ground" />
    </a>
  )
})
