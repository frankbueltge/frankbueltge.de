import { describe, expect, it } from 'vitest'

import { GROUPS } from './groups'
import { AHEAD, bandWidth, behind, bellLabelY, dividerY, hitBoxes, labelEnd, layoutFor, NARROW_SECONDS, stagger, TAPE_LABEL_Y, TAPE_LINE_Y, visible, weightTier, WIDE_SECONDS, xOf, yOf, type Target } from './score'

describe('the score on a wide box', () => {
  const l = layoutFor(1000)

  it('keeps the names in a column on the left and shows the last 45 seconds', () => {
    expect(l.namesAbove).toBe(false)
    expect(l.left).toBe(230)
    expect(l.seconds).toBe(WIDE_SECONDS)
  })

  it('puts now on the right edge and a moment as old as the window on the left', () => {
    expect(xOf(l, 100, 100)).toBe(l.right)
    expect(xOf(l, 100, 100 - l.seconds)).toBeCloseTo(l.left)
  })

  it('stacks the six rows inside the box', () => {
    expect(yOf(l, 0)).toBe(l.top)
    expect(yOf(l, GROUPS.length - 1)).toBeLessThan(l.height)
  })
})

describe('the score on a phone', () => {
  const l = layoutFor(358)

  it('puts the names above their rows and shows fewer seconds over the full width', () => {
    expect(l.namesAbove).toBe(true)
    expect(l.left).toBe(10)
    expect(l.right).toBe(348)
    expect(l.seconds).toBe(NARROW_SECONDS)
  })

  it('moves the names above the rows wherever they would not fit beside the score', () => {
    expect(layoutFor(700).namesAbove).toBe(true)
    expect(layoutFor(800).namesAbove).toBe(false)
  })

  it('never narrower than it can draw', () => {
    expect(layoutFor(100).width).toBe(280)
  })
})

describe('the marks', () => {
  const l = layoutFor(1000)

  it('a second of asking is as wide as a second', () => {
    expect(bandWidth(l)).toBeCloseTo((l.right - l.left) / l.seconds - 1)
  })

  it('turns a label left near the right edge', () => {
    expect(labelEnd(l, 500, 6)).toBe(false)
    expect(labelEnd(l, 960, 18)).toBe(true)
  })

  it('shows what has sounded within the window, and a long mark while any of it is', () => {
    expect(visible(l, 100, 101)).toBe(false)
    expect(visible(l, 100, 60)).toBe(true)
    expect(visible(l, 100, 50)).toBe(false)
    expect(visible(l, 100, 53, 3)).toBe(true)
  })

  it('draws a weight in four steps, the lowest for barely audible', () => {
    expect([0.1, 0.3, 0.6, 0.9].map(weightTier)).toEqual([1, 2, 3, 4])
  })
})

describe('labels that would collide', () => {
  it('step down when two marks of one row stand close, and not across rows', () => {
    expect(
      stagger([
        { row: 0, x: 100, chars: 10 },
        { row: 0, x: 110, chars: 10 },
        { row: 1, x: 112, chars: 10 },
        { row: 0, x: 400, chars: 10 },
      ]),
    ).toEqual([0, 1, 0, 0])
  })

  it('keep a long label that turns left clear of the ones it would cover', () => {
    // three blockpages in one row: a long label, a short one beside it, and near the right edge a long one that
    // turns left and would run back over both
    const steps = stagger([
      { row: 0, x: 440, chars: 17 },
      { row: 0, x: 490, chars: 2 },
      { row: 0, x: 710, chars: 30, turn: true },
    ])
    expect(steps[0]).toBe(0)
    expect(steps[1]).toBe(1)
    expect(steps[2]).toBe(2)
    // the same three without the turn: the last one runs to the right and is free on the first step
    expect(stagger([{ row: 0, x: 440, chars: 17 }, { row: 0, x: 490, chars: 2 }, { row: 0, x: 710, chars: 30 }])).toEqual([0, 1, 0])
  })

  it('never fails when all three steps are taken', () => {
    const steps = stagger(Array.from({ length: 5 }, () => ({ row: 0, x: 300, chars: 12 })))
    expect(steps.slice(0, 3)).toEqual([0, 1, 2])
    expect(steps.every((step) => step >= 0 && step <= 2)).toBe(true)
  })

  it('stand above the row on a wide box and below it on a phone', () => {
    expect(bellLabelY(layoutFor(1000), 100, 0)).toBe(91)
    expect(bellLabelY(layoutFor(358), 100, 1)).toBe(136)
  })
})

describe('the rows', () => {
  it('are eight, the two deeper voices set apart below the six kinds of page', () => {
    for (const width of [390, 1000]) {
      const l = layoutFor(width)
      const step = yOf(l, 1) - yOf(l, 0)
      expect(yOf(l, 5) - yOf(l, 4)).toBe(step)
      expect(yOf(l, 6) - yOf(l, 5)).toBe(step + l.deep)
      expect(yOf(l, 7) - yOf(l, 6)).toBe(step)
      expect(l.deep).toBeGreaterThan(10)
      expect(yOf(l, 7) + 24).toBeLessThan(l.height)
      expect(dividerY(l)).toBeGreaterThan(yOf(l, 5))
      expect(dividerY(l)).toBeLessThan(yOf(l, 6))
    }
  })
})

describe('the line that marks a recording', () => {
  it('stands clear of the highest label of the first row, on a wide box and on a phone', () => {
    const wide = layoutFor(1000)
    // three steps of labels above the first row; the top of the highest one's letters
    const highest = bellLabelY(wide, yOf(wide, 0), 2) - 9
    expect(TAPE_LINE_Y).toBeLessThan(highest - 2)
    const phone = layoutFor(390)
    // on a phone the row's name stands above the row; the top of its letters
    expect(TAPE_LINE_Y).toBeLessThan(yOf(phone, 0) - 14 - 11)
    expect(TAPE_LABEL_Y).toBeLessThan(TAPE_LINE_Y)
  })
})

describe('what may be clicked while the score runs', () => {
  const bell = (key: string, row: number, x: number): Target => ({ key, row, kind: 'bell', x0: x, x1: x })
  const bar = (key: string, row: number, x0: number, x1: number): Target => ({ key, row, kind: 'comma', x0, x1 })
  const inside = (box: { x: number; y: number; width: number; height: number }, x: number, y: number): boolean =>
    x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height

  for (const width of [320, 358, 700, 1000, 1240]) {
    const l = layoutFor(width)

    it(`is large enough to hit, however short the mark, and covers it (box of ${width})`, () => {
      const y = yOf(l, 2)
      const boxes = hitBoxes(l, [bell('b', 2, 150), bar('c', 2, 200, 203), bar('long', 3, 60, 160)])
      for (const box of boxes.values()) {
        expect(box.width).toBeGreaterThanOrEqual(AHEAD + behind(l))
        expect(box.height).toBeGreaterThanOrEqual(23)
      }
      for (const dy of [-8, 0, 8]) expect(inside(boxes.get('b')!, 150, y + dy)).toBe(true)
      for (const x of [200, 203]) for (const dy of [9.5, 11, 12.5]) expect(inside(boxes.get('c')!, x, y + dy)).toBe(true)
      for (const x of [55, 60, 160, 165]) expect(inside(boxes.get('long')!, x, yOf(l, 3) + 11)).toBe(true)
    })

    it(`still answers a click on where the mark stood a second ago (box of ${width})`, () => {
      const [then, now] = [xOf(l, 100, 90), xOf(l, 101, 90)]
      expect(then).toBeGreaterThan(now)
      expect(inside(hitBoxes(l, [bell('b', 0, now)]).get('b')!, then, yOf(l, 0))).toBe(true)
    })

    it(`tiles the rows: no box reaches another lane (box of ${width})`, () => {
      const rows = Array.from({ length: 8 }, (_, row) => row)
      const boxes = hitBoxes(l, rows.flatMap((row) => [bell(`b${row}`, row, 100), bar(`c${row}`, row, 90, 120)]))
      const column = rows.flatMap((row) => [boxes.get(`b${row}`)!, boxes.get(`c${row}`)!])
      column.slice(1).forEach((box, i) => expect(box.y).toBeGreaterThanOrEqual(column[i]!.y + column[i]!.height - 1e-9))
      expect(column[0]!.y).toBeGreaterThanOrEqual(0)
    })
  }

  it('two marks closer than a box share the room between them: each is hit where it stands', () => {
    const l = layoutFor(358)
    const y = yOf(l, 0)
    const boxes = hitBoxes(l, [bell('new', 0, 206), bell('old', 0, 200), bell('far', 0, 300)])
    expect(inside(boxes.get('old')!, 200, y)).toBe(true)
    expect(inside(boxes.get('new')!, 206, y)).toBe(true)
    expect(boxes.get('old')!.x + boxes.get('old')!.width).toBe(203)
    expect(boxes.get('new')!.x).toBe(203)
    expect(boxes.get('far')!.width).toBe(AHEAD + behind(l))
  })

  it('a bar that begins while another still sounds takes over at its own start', () => {
    const l = layoutFor(1000)
    const boxes = hitBoxes(l, [bar('first', 1, 100, 160), bar('second', 1, 140, 200)])
    expect(boxes.get('first')!.x + boxes.get('first')!.width).toBe(140)
    expect(boxes.get('second')!.x).toBe(140)
  })

  it('stays inside the figure at both edges', () => {
    const l = layoutFor(358)
    const boxes = hitBoxes(l, [bell('left', 0, l.left), bar('right', 0, l.right - 1, l.right)])
    expect(boxes.get('left')!.x).toBeGreaterThanOrEqual(0)
    expect(boxes.get('right')!.x + boxes.get('right')!.width).toBeLessThanOrEqual(l.width)
  })
})
