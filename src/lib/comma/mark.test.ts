import { describe, expect, it } from 'vitest'

import { places } from './feed'
import { REMEMBERED_SECONDS, remembered, type Mark } from './mark'
import { layoutFor, visible } from './score'

const mark = (n: number): Mark => ({ key: `m${n}`, n, t: n, slot: 0, g: 0, kind: 'comma', what: '', cc: 'IR', w: 1, seconds: 4, host: '', entry: null, site: null })
/** a sound a second, up to `end` */
const sounded = (end: number): Mark[] => Array.from({ length: end }, (_, n) => mark(n))

describe('what the page remembers', () => {
  it('while it runs: a block and the window of the score, and no more', () => {
    const left = remembered(sounded(2000), { sound: 2000, score: 2000, list: 2000 }, 8)
    expect(left[0]!.t).toBeGreaterThan(2000 - REMEMBERED_SECONDS - 5)
    expect(left).toHaveLength(REMEMBERED_SECONDS + 3)
  })

  it('a frozen score keeps every mark it shows, for as long as it is frozen', () => {
    const l = layoutFor(1000)
    const shown = (marks: Mark[]): string[] => marks.filter((m) => visible(l, 100, m.t, m.seconds)).map((m) => m.key)
    const before = shown(sounded(4000))
    expect(before.length).toBeGreaterThan(40)
    expect(shown(remembered(sounded(4000), { sound: 4000, score: 100, list: 100 }, 8))).toEqual(before)
  })

  it('a held list keeps every line it shows', () => {
    const lines = (marks: Mark[]): (string | undefined)[] => places(marks.filter((m) => m.t <= 300), 8).map((p) => p?.entry.key)
    const before = lines(sounded(4000))
    expect(before.filter(Boolean)).toHaveLength(7)
    expect(lines(remembered(sounded(4000), { sound: 4000, score: 4000, list: 300 }, 8))).toEqual(before)
  })
})
