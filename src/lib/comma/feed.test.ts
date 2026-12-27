import { describe, expect, it } from 'vitest'

import { ageTier, places } from './feed'

const heard = (count: number, from = 0): { n: number }[] => Array.from({ length: count }, (_, i) => ({ n: from + i }))
const numbers = (count: number, size = 8): (number | null)[] => places(heard(count), size).map((p) => p?.entry.n ?? null)

describe('the places of the list', () => {
  it('fills from the top and leaves the rest empty', () => {
    expect(numbers(0)).toEqual([null, null, null, null, null, null, null, null])
    expect(numbers(3)).toEqual([0, 1, 2, null, null, null, null, null])
    expect(numbers(7)).toEqual([0, 1, 2, 3, 4, 5, 6, null])
  })

  it('a new entry is written into the gap, the oldest is cleared, and none of the others moves', () => {
    for (let count = 7; count < 60; count++) {
      const before = numbers(count)
      const after = numbers(count + 1)
      expect(before[after.indexOf(count)]).toBeNull()
      expect(after[before.indexOf(count - 7)]).toBeNull()
      expect(after.filter((n, i) => n !== before[i])).toHaveLength(2)
    }
  })

  it('so a place never goes from one entry straight to another', () => {
    for (let place = 0; place < 8; place++) {
      for (let count = 0; count < 60; count++) {
        const [was, is] = [numbers(count)[place], numbers(count + 1)[place]]
        if (was !== null && is !== null) expect(is).toBe(was)
      }
    }
  })

  it('says how old each entry is, the newest first', () => {
    const board = places(heard(13), 8).filter((p) => p !== null)
    expect(board.map((p) => p.age).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(board.every((p) => p.entry.n === 12 - p.age)).toBe(true)
  })

  it('leaves out what the list does not show, without a gap in the count', () => {
    const board = places([{ n: 0 }, { n: -1 }, { n: 1 }, { n: -1 }], 4)
    expect(board.map((p) => p?.entry.n ?? null)).toEqual([0, 1, null, null])
  })

  it('where numbers are missing, the newer of two entries has the place', () => {
    const board = places([{ n: 2 }, { n: 3 }, { n: 10 }, { n: 11 }], 8)
    expect(board[2]!.entry.n).toBe(10)
    expect(board[3]!.entry.n).toBe(11)
  })

  it('has three steps of ink', () => {
    expect([0, 1, 4, 5, 6].map((age) => ageTier(age, 8))).toEqual([0, 1, 1, 2, 2])
  })
})
