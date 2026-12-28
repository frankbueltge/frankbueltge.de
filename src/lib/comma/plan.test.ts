import { describe, expect, it } from 'vitest'

import type { Deviation } from './block'
import { OTHER } from './groups'
import { levelsAt, nothingHeard, planOf, rulesOf, type Rules } from './plan'
import { commaSeconds, GAP_SECONDS } from './rule'
import { ROWS, VOICE_GAP_SECONDS, VOICE_STRETCH } from './voices'

const SLOT = Date.UTC(2026, 11, 20, 12, 10)
const weigh = (entries: [string, number][]): Rules['pages'] => ({ weights: new Map(entries) }) as unknown as Rules['pages']
const rules: Rules = { pages: weigh([['IR', 1], ['RU', 0.5]]), voices: [weigh([['RU', 1]]), weigh([['RU', 1]])] }
const row = (s: number, over: Partial<Deviation> = {}): Deviation => ({ s, cc: 'IR', state: 'anomaly', test: 'web_connectivity', group: 0, uid: '', site: '', ...over })

describe('what a block sounds like', () => {
  it('each sound at its second of the slot, in the row of its kind of page, as long as its weight says', () => {
    expect(planOf([row(7, { group: 3 })], SLOT, SLOT, rules)).toMatchObject([{ at: SLOT + 7000, row: 3, layer: 0, weight: 1, seconds: commaSeconds(1) }])
  })
  it('messengers and ways around in the two lowest rows, in layers of their own, with a longer tone', () => {
    const plan = planOf([row(9, { cc: 'RU', test: 'tor', group: OTHER }), row(4, { cc: 'RU', test: 'signal', group: OTHER })], SLOT, SLOT, rules)
    expect(plan.map((p) => [p.row, p.layer, p.seconds])).toEqual([
      [ROWS - 2, 1, commaSeconds(1) * VOICE_STRETCH],
      [ROWS - 1, 2, commaSeconds(1) * VOICE_STRETCH],
    ])
  })
  it('in the order they come', () => {
    const plan = planOf([row(200), row(10, { cc: 'RU', test: 'signal' }), row(100, { cc: 'RU' })], SLOT, SLOT, rules)
    expect(plan.map((p) => p.at)).toEqual([10, 100, 200].map((s) => SLOT + s * 1000))
  })
  it('nothing before the moment it begins at, and nothing for a country without weight', () => {
    expect(planOf([row(10), row(100), row(120, { cc: 'DE' })], SLOT, SLOT + 50_000, rules).map((p) => p.at)).toEqual([SLOT + 100_000])
  })
  it('keeps each country’s distance to what was heard before the block, layer by layer', () => {
    const heard = nothingHeard()
    heard[0]!.push({ cc: 'IR', at: SLOT - 2000 })
    const soon = planOf([row(GAP_SECONDS - 4), row(GAP_SECONDS + 10)], SLOT, SLOT, rules, heard)
    expect(soon.map((p) => p.at)).toEqual([SLOT + (GAP_SECONDS + 10) * 1000])
    heard[1]!.push({ cc: 'RU', at: SLOT - 2000 })
    const deep = [row(100, { cc: 'RU', test: 'signal' }), row(110, { cc: 'RU', test: 'tor' })]
    expect(planOf(deep, SLOT, SLOT, rules, heard).map((p) => p.row)).toEqual([ROWS - 1])
    expect(VOICE_GAP_SECONDS).toBeGreaterThan(100)
  })
  it('a day that cannot be read leaves only the bells', () => {
    const plan = planOf([row(5), row(20, { state: 'confirmed' })], SLOT, SLOT, rulesOf(null))
    expect(plan.map((p) => p.state)).toEqual(['confirmed'])
  })
})

describe('how loud the organ is', () => {
  it('one level for every row, between silence and full', () => {
    const levels = levelsAt(null, SLOT)
    expect(levels).toHaveLength(ROWS)
    for (const level of levels) expect(level >= 0 && level <= 1).toBe(true)
  })
})
