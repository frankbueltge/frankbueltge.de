import { describe, expect, it } from 'vitest'
import type { TrendingDay } from '@/lib/trending/types'
import { FIELDS } from '@/lib/briefing/map'
import { CLAIM_MS, crowdInk, digitsOf, driftOf, inkOf, INK_FLOOR, intentOf, ladderOf, lanePath, LEADING, litOf, loudest, middleOf, positionAlong, SCALE, sentenceInk, TAPE_MAX, tapeOf, typeSize } from './figure'
import { CAPTION_MAX, captionOf, countLedger, crowdCutoff, dayInWords, daysBetween, fmtCount, fmtShare, focusOf, freshness, GLIDE_SECONDS, PLAY_CAPTION, printOf, releaseNote, runAt, solve, spanOf, standing, toDb, toGain, toPosition, toShare, trailingShares, weekdayOf } from './mix'

const signal = (label: string, links: string[] = []) => ({
  source: 'x',
  label,
  url: null,
  rank: 1,
  magnitude: null,
  magnitude_unit: '',
  geo: null,
  links: links.map((title) => ({ title, url: 'https://example.org', publisher: null })),
  meta: {},
})

const day = (date: string, labels: (string | [string, string[]])[]): TrendingDay =>
  ({
    date,
    signals: { x: labels.map((l) => (typeof l === 'string' ? signal(l) : signal(l[0], l[1]))) },
    topics: [],
  }) as unknown as TrendingDay

const channels = [
  { terms: ['Ebola'] },
  { terms: ['hunger'], exclude: ['Hunger Games'] },
]

describe('the count', () => {
  const ledger = countLedger(channels, [
    day('2026-10-02', ['nothing', ['a match', ['Ebola in Kenya']], 'The Hunger Games', 'hunger and Ebola']),
    day('2026-10-01', ['Ebola', 'nothing', 'nothing', 'hunger']),
  ])

  it('reads the days oldest first', () => {
    expect(ledger.days).toEqual(['2026-10-01', '2026-10-02'])
    expect(ledger.totals).toEqual([4, 4])
  })

  it('counts a label or a link title, by the whole word, and keeps the false friends out', () => {
    expect(ledger.counts[0]).toEqual([1, 1])
    expect(ledger.counts[1]![0]).toBe(1.5)
    expect(countLedger([{ terms: ['Iran'] }], [day('2026-10-01', ['Iranian', 'Iran.', 'Tirana'])]).counts[0]).toEqual([1])
  })

  it('splits a signal that names two matters, so nothing is counted twice', () => {
    expect(ledger.counts[1]).toEqual([1.5, 0.5])
  })
})

describe('the shares', () => {
  const ledger = {
    days: ['a', 'b', 'c'],
    totals: [100, 100, 200],
    counts: [[1, 0], [1, 2], [0, 0]],
  }

  it('reads a trailing span, shorter at the start of the record', () => {
    expect(spanOf(ledger, 2, 2)).toEqual({ counts: [1, 2], total: 300 })
    expect(spanOf(ledger, 0, 7)).toEqual({ counts: [1, 0], total: 100 })
  })

  it('sums to the whole, with everything else last', () => {
    const shares = trailingShares(ledger, 7)
    expect(shares[1]).toEqual([0.01, 0.01, 0.98])
    for (const row of shares) expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
  })

  it('takes a window of one day for a day on its own', () => {
    expect(trailingShares(ledger, 1)).toEqual([
      [0.01, 0, 0.99],
      [0.01, 0.02, 0.97],
      [0, 0, 1],
    ])
  })
})

describe('the fader', () => {
  it('stands at the top for the whole, on the floor for nothing', () => {
    expect(toPosition(1)).toBe(1)
    expect(toPosition(0)).toBe(0)
  })

  it('climbs without a step, and stretches the top, where a channel can be heard', () => {
    const marks = [0.0001, 0.001, 0.01, 0.1, 1].map(toPosition)
    for (let i = 1; i < marks.length; i++) expect(marks[i]!).toBeGreaterThan(marks[i - 1]!)
    expect(marks[4]! - marks[3]!).toBeGreaterThan(marks[3]! - marks[2]!)
    expect(1 - toPosition(0.5)).toBeGreaterThan(0.1)
  })

  it('keeps zero apart from the quietest thing a week can hold', () => {
    expect(toPosition(1 / 6000)).toBeGreaterThan(0.1)
    expect(toPosition(1e-6)).toBe(0)
  })

  it('reads back what it was set to, and only the very floor is zero', () => {
    for (const share of [1, 0.4, 0.05, 0.003, 0.0002, 0.00005]) expect(toShare(toPosition(share))).toBeCloseTo(share, 10)
    expect(toShare(0)).toBe(0)
    expect(toShare(0.01)).toBeGreaterThan(0)
  })

  it('makes the share a share of power: one percent is minus twenty decibels', () => {
    expect(toDb(0.01)).toBeCloseTo(-20, 10)
    expect(toDb(0)).toBe(-Infinity)
    expect(20 * Math.log10(toGain(0.01))).toBeCloseTo(-20, 10)
  })
})

describe('holding', () => {
  const base = [0.001, 0.004, 0, 0.995]

  it('changes nothing when no hand is on the desk', () => {
    expect(solve(base, [null, null, null, null])).toEqual(base)
  })

  it('keeps the whole: what one takes, the others give, in their proportions', () => {
    const mix = solve(base, [0.5, null, null, null])
    expect(mix[0]).toBe(0.5)
    expect(mix.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12)
    expect(mix[3]! / mix[1]!).toBeCloseTo(base[3]! / base[1]!, 10)
  })

  it('gives nothing to a channel that measured zero', () => {
    expect(solve(base, [null, null, null, 0.1])[2]).toBe(0)
  })

  it('sends the room to the loud when everything else is pulled down', () => {
    const mix = solve(base, [null, null, null, 0])
    expect(mix[1]).toBeCloseTo(0.8, 10)
    expect(mix[0]).toBeCloseTo(0.2, 10)
  })

  it('lets a hand lift a channel off zero', () => {
    expect(solve(base, [null, null, 0.3, null])[2]).toBe(0.3)
  })

  it('scales hands that ask for more than the whole', () => {
    const mix = solve(base, [1, 1, null, null])
    expect(mix).toEqual([0.5, 0.5, 0, 0])
  })
})

describe('the ear', () => {
  it('leaves the crowd open with no hand, or a hand low on a fader', () => {
    expect(focusOf([])).toBe(0)
    expect(focusOf([0.1])).toBe(0)
    expect(crowdCutoff(0)).toBeGreaterThan(4000)
  })

  it('closes on the crowd as a matter comes up, and follows the highest hand', () => {
    expect(focusOf([0.5])).toBeGreaterThan(focusOf([0.3]))
    expect(focusOf([0.3, 0.9])).toBe(1)
    expect(crowdCutoff(1)).toBeLessThan(crowdCutoff(0.5))
  })
})

describe('the line on the glass', () => {
  const names = FIELDS.map((f) => tapeOf(f.id, f.strip)).sort((a, b) => b.length - a.length)

  it('says what the crowd is, with its share', () => {
    expect(captionOf([], false, 0.9934)).toBe('The crowd is everything else on the web’s charts: 99.3 %')
  })

  it('names the hands, and counts them when there are many', () => {
    const [a, b, c] = ['Hunger', 'War', 'Health'].map((name) => ({ name, share: 0.3 }))
    expect(captionOf([a!], false, 0.4, 0.92)).toBe('Hunger 30.0 % · the crowd gives way to 40.0 %')
    expect(captionOf([a!, b!], false, 0.4, 0.92)).toBe('Hunger and War · the crowd gives way to 40.0 %')
    expect(captionOf([a!, b!, c!], false, 0.1, 0.92)).toBe('3 fields · the crowd gives way to 10.0 %')
  })

  it('says of the crowd what it does: nothing while a fader is only touched, and it grows when one is pulled back', () => {
    expect(captionOf([{ name: 'Hunger', share: 0.0012 }], false, 0.923, 0.923)).toBe('Hunger 0.12 % · the crowd stays at 92.3 %')
    expect(captionOf([{ name: 'War', share: 0 }], false, 0.961, 0.923)).toBe('War 0 · the crowd grows to 96.1 %')
  })

  it('says where the room goes when the crowd itself is held', () => {
    expect(captionOf([], true, 0.03, 0.92)).toBe('The crowd held at 3.00 % · what was loud gets louder')
    expect(captionOf([], true, 0.99, 0.92)).toBe('The crowd held at 99.0 % · the fields give way')
    expect(captionOf([], true, 0.92, 0.92)).toBe('The crowd held at 92.0 %')
  })

  it('says where a fader goes when it is let go', () => {
    expect(releaseNote('Hunger', 0.6, 0.0012)).toBe('Hunger falls back to 0.12 %')
    expect(releaseNote('The crowd', 0.02, 0.923)).toBe('The crowd rises back to 92.3 %')
  })

  it('is one line of a phone, whichever names are on it', () => {
    const longest = names.slice(0, 2).map((name) => ({ name, share: 0.288 }))
    const lines = [
      captionOf([], false, 0.923),
      captionOf([], true, 0.123, 0.923),
      captionOf(longest.slice(0, 1), false, 0.123, 0.923),
      captionOf(longest, false, 0.123, 0.923),
      releaseNote(names[0]!, 0.4, 0.000043),
      ...Object.values(PLAY_CAPTION),
    ]
    for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(CAPTION_MAX)
  })
})

describe('a fader in motion', () => {
  const rows = [
    [0.1, 0.9],
    [0.3, 0.7],
    [0.2, 0.8],
  ]

  /** a long day, a short one and the last */
  const at = [0, 8, 13]

  it('glides into a day and then rests on it', () => {
    expect(runAt(rows, 0, at, 20)).toEqual({ d: 0, through: 0, shares: [0.1, 0.9] })
    expect(runAt(rows, 8, at, 20)).toEqual({ d: 1, through: 0, shares: [0.1, 0.9] })
    expect(runAt(rows, 8 + GLIDE_SECONDS / 2, at, 20).shares[0]).toBeCloseTo(0.2, 10)
    for (const t of [8 + GLIDE_SECONDS, 11, 12.999]) {
      expect(runAt(rows, t, at, 20).d).toBe(1)
      expect(runAt(rows, t, at, 20).shares[0]).toBeCloseTo(0.3, 10)
    }
  })

  it('has arrived at the end of a day that is shorter than the glide', () => {
    const day = GLIDE_SECONDS / 2
    const quick = [0, day, 2 * day]
    expect(runAt(rows, day * 1.5, quick, 3 * day).shares[0]).toBeCloseTo(0.2, 10)
    expect(runAt(rows, day * 1.999999, quick, 3 * day).shares[0]).toBeCloseTo(0.3, 5)
  })

  it('says how far through a day it is, and stays on the last one to the end', () => {
    expect(runAt(rows, 10.5, at, 20).through).toBeCloseTo(0.5, 10)
    expect(runAt(rows, 16.5, at, 20)).toMatchObject({ d: 2, through: 0.5 })
    expect(runAt(rows, 99, at, 20)).toMatchObject({ d: 2, through: 1 })
  })

  it('glides nowhere for a reader who asked for less motion, and waits on the last day that stayed', () => {
    expect(runAt(rows, 8 + GLIDE_SECONDS / 2, at, 20, true)).toEqual({ d: 1, through: 0, shares: [...rows[1]!] })
    const passed = [0, 5, 5.1]
    expect(runAt(rows, 5.05, passed, 9, true).d).toBe(0)
    expect(runAt(rows, 5.2, passed, 9, true)).toEqual({ d: 2, through: 0, shares: [...rows[2]!] })
  })

  it('reads where it stands until it has arrived', () => {
    expect(standing(toPosition(0.01), 0.5)).toBeCloseTo(0.01, 10)
    expect(standing(toPosition(0.5) + 0.001, 0.5)).toBe(0.5)
    expect(standing(0, 0)).toBe(0)
  })
})

describe('the print', () => {
  it('does not round a quiet matter away', () => {
    expect(fmtShare(0.9934)).toBe('99.3 %')
    expect(fmtShare(0.0264)).toBe('2.64 %')
    expect(fmtShare(0.00265)).toBe('0.27 %')
    expect(fmtShare(0.00033)).toBe('0.033 %')
    expect(fmtShare(0)).toBe('0')
  })

  it('calls a share nothing on a fader only where no count could stand', () => {
    expect(printOf(0.0264)).toBe('2.64 %')
    // one signal split between two fields, in a week of twenty thousand
    expect(printOf(0.5 / 20_000)).toBe('0.0025 %')
    // what two hands at the top leave of a field
    expect(printOf(2.4e-23)).toBe('0')
    expect(fmtShare(3e-6)).toBe('0.00030 %')
  })

  it('keeps halves and drops nothing else', () => {
    expect(fmtCount(6036)).toBe('6,036')
    expect(fmtCount(35.5)).toBe('35.5')
  })
})

describe('the geometry', () => {
  it('reads a cap back from its own middle, on a short track and a long one', () => {
    for (const track of [180, 330]) for (const p of [0, 0.25, 0.8, 1]) expect(positionAlong(middleOf(p, track, 46), track, 46)).toBeCloseTo(p, 10)
  })

  it('clamps a pointer outside the track, and stands still on one that has no room', () => {
    expect(positionAlong(-50, 200, 30)).toBe(0)
    expect(positionAlong(250, 200, 30)).toBe(1)
    expect(positionAlong(10, 0, 30)).toBe(0)
  })

  it('says a position in three digits, and the top in ten tenths', () => {
    expect(digitsOf(0)).toEqual([0, 0, 0])
    expect(digitsOf(0.347)).toEqual([3, 4, 7])
    expect(digitsOf(0.9996)).toEqual([10, 0, 0])
    expect(digitsOf(1.2)).toEqual([10, 0, 0])
    for (let p = 0; p <= 1; p += 0.0137) {
      const [a, b, c] = digitsOf(p)
      expect(Math.abs(a / 10 + b / 100 + c / 1000 - p)).toBeLessThanOrEqual(0.0005 + 1e-9)
    }
  })

  it('gives the loud end of the scale the most room, and keeps zero apart', () => {
    const at = SCALE.map((s) => toPosition(s.share))
    const steps = at.slice(1).map((p, i) => at[i]! - p)
    expect(at[0]).toBe(1)
    expect(at.at(-1)).toBe(0)
    for (let i = 1; i < steps.length - 1; i++) expect(steps[i]!).toBeLessThan(steps[i - 1]!)
    expect(steps.at(-1)!).toBeGreaterThan(0)
  })

  it('keeps words off the floor and at full strength at the top', () => {
    expect(inkOf(1)).toBe(1)
    expect(inkOf(toPosition(0.0003))).toBeLessThan(INK_FLOOR)
    expect(inkOf(toPosition(0.5))).toBeGreaterThan(0.7)
  })

  it('writes out what a hand has raised, and all of it from two thirds of the mix', () => {
    const resting = toPosition(0.0012)
    expect(sentenceInk(resting, resting)).toBe(0)
    expect(sentenceInk(toPosition(0.01), resting)).toBeGreaterThan(INK_FLOOR)
    expect(sentenceInk(toPosition(0.66), resting)).toBe(1)
    expect(sentenceInk(toPosition(0.1), resting)).toBeLessThan(0.5)
  })

  it('shows the loudest sentences where there are too many, in the order of the desk', () => {
    const said = [0.7, 0.1, 0.05, 0.3, 0.2, 0.25].map((ink, c) => ({ c, ink }))
    expect(loudest(said).map((one) => one.c)).toEqual([0, 3, 4, 5])
    expect(loudest(said.slice(0, 2)).map((one) => one.c)).toEqual([0, 1])
    expect(loudest([1, 1, 1, 1, 1].map((ink, c) => ({ c, ink }))).map((one) => one.c)).toEqual([0, 1, 2, 3])
  })

  it('pales the crowd by how loud it is and by how far the ear is drawn from it, and clears the glass once it is pulled back', () => {
    expect(crowdInk(1, 0)).toBe(1)
    expect(crowdInk(1, 1)).toBeCloseTo(0.12, 10)
    expect(crowdInk(toPosition(0.4), 1)).toBeLessThan(0.08)
    expect(crowdInk(toPosition(0.4), 1)).toBeGreaterThan(0)
    expect(crowdInk(toPosition(0.1), 0)).toBeGreaterThan(0)
    expect(crowdInk(toPosition(0.01), 0)).toBe(0)
  })

  it('draws the lane to its own peak, and nothing from one day', () => {
    expect(lanePath([0], 100, 10)).toBe('')
    expect(lanePath([0, 1], 100, 10)).toBe('M0 10 L0.0 10.0 L100.0 2.0 L100 10Z')
  })
})

describe('the tape', () => {
  it('has room for every name, and no two are the same', () => {
    const names = [...FIELDS.map((f) => tapeOf(f.id, f.strip)), tapeOf('rest', 'THE CROWD')]
    expect(new Set(names).size).toBe(names.length)
    for (const name of names) expect(name.length, name).toBeLessThanOrEqual(TAPE_MAX)
    expect(names).toContain('Debt & work')
    expect(names).toContain('The crowd')
  })

  it('does not call everything said about journalists manipulation', () => {
    expect(tapeOf('information', 'MANIPULATION')).toBe('Information')
  })
})

describe('the glass', () => {
  it('stands the same words in the same place, all along the row', () => {
    const places = ['Dune — Frank Herbert', 'Elsa Marcel', 'a', 'Nasdaq-100', 'Charité', 'chess', '🎄', 'x y'].map(driftOf)
    for (const p of places) expect(p >= 0 && p <= 1).toBe(true)
    expect(new Set(places).size).toBe(places.length)
    expect(driftOf('Elsa Marcel')).toBe(driftOf('Elsa Marcel'))
  })

  it('sets a sentence as large as its box allows, between two bounds', () => {
    expect(typeSize(40, 330, 100, 13, 24)).toBe(24)
    expect(typeSize(200, 330, 100, 13, 24)).toBeLessThan(typeSize(120, 330, 100, 13, 24))
    expect(typeSize(400, 200, 40)).toBe(13)
    expect(typeSize(10, 0, 0)).toBe(13)
  })

  it('leaves a long sentence inside its box, by its own reckoning', () => {
    for (const [w, h] of [[250, 92], [330, 100], [900, 150]] as const) {
      const size = typeSize(200, w, h, 1)
      const lines = Math.ceil((200 * 0.56 * size) / (w * 0.9))
      expect(lines * size * LEADING, `${w} × ${h}`).toBeLessThanOrEqual(h)
    }
  })
})

describe('the lights', () => {
  it('rise at once, fall slowly, and light whole segments', () => {
    expect(ladderOf(0, 0, 0.016)).toBe(0)
    expect(ladderOf(1, 0, 0.016)).toBe(1)
    const up = ladderOf(0.08, 0, 0.016)
    expect(up).toBeCloseTo(0.6, 2)
    expect(ladderOf(0, up, 0.1)).toBeCloseTo(up - 0.16, 5)
    expect(ladderOf(0, 0.01, 1)).toBe(0)
    expect(litOf(up) * 24).toBeCloseTo(Math.round(litOf(up) * 24), 10)
  })
})

describe('a finger beside a cap', () => {
  it('takes the fader when it moves along it, or rests', () => {
    expect(intentOf(9, 3, 20)).toBe('take')
    expect(intentOf(-9, 3, 20)).toBe('take')
    expect(intentOf(1, 2, CLAIM_MS)).toBe('take')
  })

  it('leaves the page to scroll when it moves across, however long it has been down', () => {
    expect(intentOf(3, -9, 20)).toBe('scroll')
    expect(intentOf(2, 14, CLAIM_MS * 3)).toBe('scroll')
  })

  it('waits until it can tell', () => {
    expect(intentOf(2, 3, 20)).toBe('wait')
  })
})

describe('the calendar', () => {
  it('names the weekday of a UTC day', () => {
    expect(weekdayOf('2026-12-27')).toBe('Sunday')
    expect(weekdayOf('2026-12-21')).toBe('Monday')
  })

  it('says a day in words, as a run shows it', () => {
    expect(dayInWords('2026-12-22')).toBe('Tuesday 22 December')
    expect(dayInWords('2026-09-03')).toBe('Thursday 3 September')
  })

  it('counts whole days, over a month and a year', () => {
    expect(daysBetween('2026-12-24', '2026-12-27')).toBe(3)
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
    expect(daysBetween('2026-12-27', '2026-12-27')).toBe(0)
  })
})

describe('how old each part is', () => {
  it('dates the faders, the crowd and the voices one by one', () => {
    const parts = freshness('2026-12-27', '2026-12-27', '2026-12-24', false)
    expect(parts.map((p) => p.says)).toEqual(['the week to 2026-12-27', 'recorded 2026-12-27', 'the briefing of 2026-12-24'])
    expect(parts.some((p) => p.late)).toBe(false)
  })

  it('allows the crowd the hours between the ledger and its recording, and no more', () => {
    expect(freshness('2026-12-27', '2026-12-26', '2026-12-24', false)[1]!.late).toBe(false)
    expect(freshness('2026-12-27', '2026-11-16', '2026-11-16', true).slice(1)).toEqual([
      { part: 'Crowd and playback', says: 'recorded 2026-11-16, 41 days behind the faders', late: true },
      { part: 'Voices', says: 'the briefing of 2026-11-16, and a newer one is out', late: true },
    ])
  })
})
