// src/components/comma/Legend.tsx — how to read the picture that is on show (2026-12-28). Each picture has its own signs,
// so each has its own legend; the kinds of page, their colours and the day of the counts are the same for all three. The
// signs are drawn with the functions that draw the picture.
import * as React from 'react'

import { eyeShape } from '@/lib/comma/dial'
import { COMMA_SIGN, DIAMOND, F_CLEF, G_CLEF, HALF_SHARP, ON, SHARP, SPACE, WHOLE_NOTE } from '@/lib/comma/glyphs'
import type { Look } from '@/lib/comma/looks'
import { BASS, BOTTOM, needsLedger, PITCHES, placeOf } from '@/lib/comma/sheet'
import { blind, overlay, worldFor } from '@/lib/comma/tiles'
import { rowName, ROWS } from '@/lib/comma/voices'

import { hueClass } from './hue'

export interface LegendWords {
  heading: string
  /** the signs of each picture, in the order the picture's keys are drawn below */
  score: { blockpage: string; suspicion: string; organ: string; tape: string }
  world: { tile: string; suspicion: string; blockpage: string; unmeasured: string }
  radio: { station: string; blockpage: string; eye: string; band: string; guest: string }
  recording: string
  deep: string
  /** {day} is replaced with the day the counts are from */
  day: string
  pitches: string
  colours: string
  grey: string
}

/** the space between two lines of the small staff, and the scale of the signs on it */
const GAP = 4
const SCALE = GAP / SPACE
const placed = (d: string, on: number, x: number, y: number) => <path d={d} transform={`translate(${x} ${Math.round((y - on * SCALE) * 100) / 100}) scale(${SCALE})`} />

/** The eight tones on the staff, each with the kind of page it stands for: read off here, it can be found in the score. */
function Pitches() {
  const top = 14
  const first = 46
  const step = 26
  const width = first + step * ROWS + 6
  const lines = [0, 1, 2, 3, 4, BASS, BASS + 1, BASS + 2, BASS + 3, BASS + 4]
  return (
    <svg viewBox={`0 0 ${width} ${top + BOTTOM * GAP + 22}`} className="cm-pitches" aria-hidden="true">
      <path d={lines.map((k) => `M4,${top + k * GAP}H${width - 2}`).join('') + `M4,${top}V${top + BOTTOM * GAP}`} className="cm-staff" strokeWidth={0.6} />
      <g className="cm-clef">
        {placed(G_CLEF, ON.gClef, 7, top + 3 * GAP)}
        {placed(F_CLEF, ON.fClef, 7, top + (BASS + 1) * GAP)}
      </g>
      {PITCHES.map(({ sign }, row) => {
        const x = first + row * step
        const y = top + placeOf(row) * GAP
        return (
          <g key={row} className={`cm-held ${hueClass(row)}`} data-loud="4">
            {needsLedger(row) ? <line x1={x - 2} x2={x + 10} y1={y} y2={y} className="cm-staff" strokeWidth={0.6} /> : null}
            {placed(WHOLE_NOTE, ON.wholeNote, x, y)}
            {sign ? placed(sign === 'sharp' ? SHARP : HALF_SHARP, ON.sharp, x - 6, y) : null}
            <text x={x + 4} y={top + BOTTOM * GAP + 17} textAnchor="middle" className="cm-pitch-number">
              {row + 1}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

const TILE = { ...worldFor(1200, 'wide'), inner: 22, pitch: 22 / 9, lines: 9 }
const CORNER = { x: 1, y: 1 }

/** `lit`: a sign of the dial, on a piece of its glass. */
function Key({ children, wide = false, lit = false }: { children?: React.ReactNode; wide?: boolean; lit?: boolean }) {
  return (
    <svg viewBox={wide ? '0 0 44 24' : '0 0 24 24'} className={`cm-key${wide ? ' cm-key-wide' : ''}${lit ? ' cm-key-lit' : ''}`} aria-hidden="true">
      {lit ? <rect width={wide ? 44 : 24} height="24" rx="3" className="cm-key-glass" /> : null}
      {children}
    </svg>
  )
}

export default function Legend({ look, words, day, id }: { look: Look; words: LegendWords; day: string; id: string }) {
  const slip = overlay(TILE, TILE.pitch * 0.28)
  const items: { key: React.ReactNode; text: string }[] =
    look === 'score'
      ? [
          {
            key: (
              <Key>
                <path d={DIAMOND} transform="translate(10 16) scale(5.4)" />
                <line x1="15.6" x2="15.6" y1="16" y2="2" className="cm-key-line" />
              </Key>
            ),
            text: words.score.blockpage,
          },
          {
            key: (
              <Key wide>
                <path d={COMMA_SIGN} transform="translate(7 9) scale(4)" />
                <line x1="15" x2="42" y1="11" y2="11" className="cm-key-line" />
              </Key>
            ),
            text: words.score.suspicion,
          },
          {
            key: (
              <Key>
                <path d={WHOLE_NOTE} transform={`translate(3 ${12 - ON.wholeNote * 0.042}) scale(0.042)`} />
              </Key>
            ),
            text: words.score.organ,
          },
          {
            key: (
              <Key wide>
                <line x1="2" x2="42" y1="12" y2="12" className="cm-key-line cm-taped" />
              </Key>
            ),
            text: words.score.tape,
          },
        ]
      : look === 'world'
        ? [
            { key: <Key><path d={blind(TILE, CORNER, TILE.pitch * 0.4)} /></Key>, text: words.world.tile },
            {
              key: (
                <Key>
                  <path d={blind(TILE, CORNER, TILE.pitch * 0.28)} />
                  <svg x={1} y={1} width={22} height={22}>
                    <path d={slip.d} transform={`translate(${slip.step / 2} 0)`} className="cm-k0 cm-stir" />
                  </svg>
                </Key>
              ),
              text: words.world.suspicion,
            },
            { key: <Key><rect x="1" y="1" width="22" height="22" className="cm-k0 cm-key-shut" /></Key>, text: words.world.blockpage },
            { key: <Key><circle cx="12" cy="12" r="1.6" className="cm-unmeasured" /></Key>, text: words.world.unmeasured },
          ]
        : [
            {
              key: (
                <Key lit>
                  <path d={COMMA_SIGN} transform="translate(12.4 9.4) scale(4.4)" />
                </Key>
              ),
              text: words.radio.station,
            },
            {
              key: (
                <Key lit>
                  <path d={DIAMOND} transform="translate(12 12) scale(7)" className="cm-key-red" />
                </Key>
              ),
              text: words.radio.blockpage,
            },
            {
              key: (
                <Key>
                  <circle cx="12" cy="12" r="11" className="cm-eye-tube" />
                  <path d={eyeShape(12, 12, 10, 0.6)} className="cm-eye" />
                  <circle cx="12" cy="12" r="3.6" className="cm-eye-pupil" />
                </Key>
              ),
              text: words.radio.eye,
            },
            {
              key: (
                <Key wide lit>
                  <path d="M4,17H40M4,17v-9M13,17v-5M22,17v-9M31,17v-5M40,17v-9" className="cm-key-line" />
                </Key>
              ),
              text: words.radio.band,
            },
            { key: null, text: words.radio.guest },
          ]
  return (
    <section className="cm-legend" data-look={look} aria-labelledby={`${id}-legend`}>
      <h3 className="cm-panel-title" id={`${id}-legend`}>
        {words.heading}
      </h3>
      <ul className="cm-legend-list">
        {items.map(({ key, text }) => (
          <li key={text}>
            {key ?? <Key />}
            <span>{text}</span>
          </li>
        ))}
      </ul>
      {look === 'radio' ? null : (
        <div className="cm-legend-kinds">
          {look === 'score' ? <Pitches /> : null}
          <div>
            <p className="cm-legend-note">{look === 'score' ? words.pitches : words.colours}</p>
            <ol className="cm-kinds">
              {Array.from({ length: ROWS }, (_, row) => (
                <li key={row}>
                  <svg viewBox="0 0 12 12" className="cm-key-dot" aria-hidden="true">
                    <circle cx="6" cy="6" r="5" className={`cm-dot ${hueClass(row)}`} />
                  </svg>
                  {rowName(row)}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
      <div className="cm-legend-notes">
        <p className="cm-legend-note">{words.deep}</p>
        <p className="cm-legend-note">
          {look === 'radio' ? '' : `${words.grey} `}
          {words.recording}
          {day ? ` ${words.day.replace('{day}', day)}` : ''}
        </p>
      </div>
    </section>
  )
}
