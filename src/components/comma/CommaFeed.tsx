// src/components/comma/CommaFeed.tsx — what was just heard, in lines that stay where they are (2026-12-27).
//
// The newest entry is written into the gap that wanders down the list, line by line, like a departure board
// (src/lib/comma/feed.ts): nothing slides away while someone reaches for it. A line says first who and what, the
// country and the news outlet or the messenger, then what happened. The whole of it leads to its entry in OONI
// Explorer; the country and an outlet's own site are links in it.
import * as React from 'react'

import { countryName } from '@/lib/comma/countries'
import { ageTier, AIM_MS, type Place } from '@/lib/comma/feed'
import { COMMA_SIGN, DIAMOND } from '@/lib/comma/glyphs'
import { countryLink } from '@/lib/comma/links'
import type { Mark } from '@/lib/comma/mark'
import { rowName } from '@/lib/comma/voices'

import { hueClass } from './hue'

export interface CommaFeedProps {
  board: readonly (Place<Mark> | null)[]
  words: { blockpage: string; suspicion: string; entry: string }
}

export default function CommaFeed({ board, words }: CommaFeedProps) {
  return (
    <ul className="cm-feed">
      {board.map((place, i) => (
        <li key={i} className="cm-feed-place">
          {place ? <Entry key={place.entry.key} m={place.entry} age={ageTier(place.age, board.length)} words={words} /> : null}
        </li>
      ))}
    </ul>
  )
}

function Entry({ m, age, words }: { m: Mark; age: number; words: CommaFeedProps['words'] }) {
  const country = countryLink(m.cc)
  const written = React.useRef(0)
  React.useEffect(() => {
    written.current = performance.now()
  }, [])
  const meant = (e: React.MouseEvent): void => {
    if (performance.now() - written.current < AIM_MS) e.preventDefault()
  }
  return (
    <div className="cm-feed-entry" data-age={age} onClickCapture={meant}>
      <svg viewBox="0 0 12 12" className="cm-key-dot" aria-hidden="true">
        <path d={m.kind === 'bell' ? DIAMOND : COMMA_SIGN} transform={m.kind === 'bell' ? 'translate(6 6) scale(5)' : 'translate(6 3.6) scale(2.9)'} className={`cm-dot ${hueClass(m.g)}`} />
      </svg>
      <span className="cm-feed-line">
        {country ? (
          <a href={country} target="_blank" rel="noopener noreferrer" className="cm-feed-cc">
            {countryName(m.cc)}
          </a>
        ) : (
          <span className="cm-feed-cc">{countryName(m.cc)}</span>
        )}
        {m.what ? ` · ${m.what}` : ''}
        {m.site ? (
          <>
            {' · '}
            <a href={m.site} target="_blank" rel="nofollow noopener noreferrer" className="cm-feed-host">
              {m.host}
            </a>
          </>
        ) : null}
      </span>
      <span className="cm-feed-line cm-feed-about">{`${m.kind === 'bell' ? words.blockpage : words.suspicion} · ${rowName(m.g)}`}</span>
      {m.entry ? (
        <a href={m.entry} target="_blank" rel="noopener noreferrer" className="cm-feed-link">
          {words.entry}
        </a>
      ) : null}
    </div>
  )
}
