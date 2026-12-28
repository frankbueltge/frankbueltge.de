import { describe, expect, it } from 'vitest'

import { crowd, dice, T0 } from './fixture'
import { grounds, holds, pointsOf, type Point } from './reach'
import { sheetFor, written } from './sheet'

const roll = dice(7)
const scattered: Point[] = Array.from({ length: 90 }, () => ({ x: Math.round(roll() * 300), y: Math.round(roll() * 40) * 7 }))
const away = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)

describe('what a click belongs to', () => {
  it('a point alone has a square to itself', () => {
    expect(grounds([{ x: 50, y: 50 }], 15)[0]).toEqual([
      { x: 35, y: 35 },
      { x: 65, y: 35 },
      { x: 65, y: 65 },
      { x: 35, y: 65 },
    ])
  })
  it('every point lies in its own ground and in no other', () => {
    const all = grounds(scattered, 15)
    scattered.forEach((p, i) => {
      all.forEach((ground, j) => {
        const same = scattered[j]!.x === p.x && scattered[j]!.y === p.y
        if (i === j || same) expect(holds(ground, p), `${i} in its own`).toBe(true)
        else expect(holds(ground, p), `${i} in ${j}`).toBe(false)
      })
    })
  })
  it('a spot near a few points belongs to the nearest of them', () => {
    const all = grounds(scattered, 15)
    for (let i = 0; i < 400; i++) {
      const spot = { x: roll() * 300, y: roll() * 280 }
      const near = Math.min(...scattered.map((p) => away(p, spot)))
      all.forEach((ground, j) => {
        if (holds(ground, spot)) expect(away(scattered[j]!, spot)).toBeLessThanOrEqual(near + 1e-6)
      })
      if (near < 14.9) expect(all.some((ground) => holds(ground, spot))).toBe(true)
    }
  })
  it('holds for a full page of the score: each note can be hit where it stands', () => {
    for (const s of [sheetFor(1200, 'wide'), sheetFor(358, 'tall')]) {
      const notes = written(s, crowd(260, 5), T0 + 249_000)
      const all = grounds(notes, 15)
      notes.forEach((note, i) => {
        expect(holds(all[i]!, note)).toBe(true)
        notes.forEach((other, j) => {
          if (i !== j && (other.x !== note.x || other.y !== note.y)) expect(holds(all[j]!, note)).toBe(false)
        })
      })
    }
  })
  it('is written as an SVG polygon with one decimal', () => {
    expect(pointsOf([{ x: 1.25, y: 2 }, { x: 3.14159, y: -4 }])).toBe('1.3,2 3.1,-4')
  })
})
