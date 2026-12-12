// The sixth screen's arithmetic (src/lib/wall/you.ts).
import { describe, expect, it } from 'vitest'
import { clock, shares, total } from './you'

describe('the sixth screen', () => {
  it('shows seconds as a clock', () => {
    expect(clock(0)).toBe('0:00')
    expect(clock(84.5)).toBe('1:24')
    expect(clock(3601)).toBe('60:01')
    expect(clock(-3)).toBe('0:00')
    expect(clock(Number.NaN)).toBe('0:00')
  })

  it('draws every screen’s time as a share of the longest', () => {
    expect(shares({ a: 10, b: 5, c: 0 })).toEqual({ a: 1, b: 0.5, c: 0 })
    expect(shares({ a: 0 })).toEqual({ a: 0 })
    expect(shares({})).toEqual({})
  })

  it('adds up the time counted', () => {
    expect(total({ a: 1.5, b: 2, c: -1 })).toBe(3.5)
    expect(total({})).toBe(0)
  })
})
