import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { formatFor, lookOf, LOOKS, TALL_BELOW } from './looks'

describe('which picture an address asks for', () => {
  it('one of the three, whatever the case, and none for anything else', () => {
    for (const look of LOOKS) expect(lookOf(`#${look}`)).toBe(look)
    expect(lookOf('#Radio')).toBe('radio')
    for (const hash of ['', '#', '#main', '#radio/2', '#__proto__']) expect(lookOf(hash)).toBeNull()
  })
})

describe('which layout a box takes', () => {
  it('the tall one below the limit, the wide one from there on', () => {
    expect(formatFor(TALL_BELOW - 1)).toBe('tall')
    expect(formatFor(TALL_BELOW)).toBe('wide')
  })
  it('and the stylesheet hides the other one at the same width until a script has measured the box', () => {
    const css = readFileSync('src/styles/comma.css', 'utf8')
    expect(css).toContain(`@container (max-width: ${TALL_BELOW - 0.02}px)`)
  })
})
