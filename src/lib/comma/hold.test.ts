import { describe, expect, it } from 'vitest'

import { FREE, HOLD_MS, holdAfter, holding, LET_GO_MS, type Pointed } from './hold'

const at = (type: string, x: number, on: boolean): Pointed => ({ type, x, y: 10, on })

describe('what changes waits for whoever points at something in it', () => {
  it('from the moment the pointer is on it', () => {
    expect(holding(FREE, 1000)).toBe(false)
    const on = holdAfter(FREE, at('pointermove', 50, true), 1000)
    expect(holding(on, 1000)).toBe(true)
    expect(holding(on, 1000 + HOLD_MS - 1)).toBe(true)
  })

  it('not for something that lights up beneath a pointer that lies still', () => {
    const lying = holdAfter(FREE, at('pointermove', 50, false), 1000)
    const passed = holdAfter(lying, at('pointermove', 50, true), 2000)
    expect(holding(passed, 2000)).toBe(false)
  })

  it('not forever for a pointer that was left behind', () => {
    const on = holdAfter(FREE, at('pointermove', 50, true), 1000)
    const still = holdAfter(on, at('pointermove', 50, true), 4000)
    expect(holding(still, 1000 + HOLD_MS)).toBe(false)
  })

  it('a moment longer than the pointer is there, so the click still finds what was aimed at', () => {
    const finger = holdAfter(FREE, at('pointerdown', 50, true), 1000)
    const lifted = holdAfter(finger, at('pointerup', 50, true), 1090)
    expect(holding(lifted, 1090 + LET_GO_MS - 1)).toBe(true)
    expect(holding(lifted, 1090 + LET_GO_MS)).toBe(false)
  })

  it('and moving on across an empty stretch does not keep it waiting', () => {
    let hold = holdAfter(FREE, at('pointermove', 50, true), 1000)
    for (let t = 1100; t < 2000; t += 100) hold = holdAfter(hold, at('pointermove', t, false), t)
    expect(holding(hold, 1100 + LET_GO_MS)).toBe(false)
  })
})
