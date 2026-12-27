// src/lib/comma/reach.ts — what a click on the score belongs to (2026-12-28). Pure.
//
// The notes of a score stand close: the tones of two rows lie one line of the staff apart, and a dozen networks answer
// in the same second. A box around each note would cover its neighbours. So every note gets the ground that is nearer to
// it than to any other note, cut off at a comfortable distance: a click always opens the entry of the note it is nearest
// to, and no ground covers another one's note.

export interface Point {
  x: number
  y: number
}

/** The part of a polygon on the side of `mine` of the line halfway between `mine` and `other`. */
function nearer(polygon: readonly Point[], mine: Point, other: Point): Point[] {
  const nx = other.x - mine.x
  const ny = other.y - mine.y
  const middle = (other.x * other.x - mine.x * mine.x + other.y * other.y - mine.y * mine.y) / 2
  const side = (p: Point): number => p.x * nx + p.y * ny - middle
  const out: Point[] = []
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length]!
    const a = side(p)
    const b = side(q)
    if (a <= 0) out.push(p)
    if (a < 0 !== b < 0 && a !== b) {
      const t = a / (a - b)
      if (t > 0 && t < 1) out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t })
    }
  })
  return out
}

/** For each point the ground that is its own: a square `reach` to each side, less what is nearer to another point. Two
 *  points in the same place have the same ground. */
export function grounds(points: readonly Point[], reach: number): Point[][] {
  return points.map((mine, i) => {
    let ground: Point[] = [
      { x: mine.x - reach, y: mine.y - reach },
      { x: mine.x + reach, y: mine.y - reach },
      { x: mine.x + reach, y: mine.y + reach },
      { x: mine.x - reach, y: mine.y + reach },
    ]
    points.forEach((other, j) => {
      if (j === i || Math.abs(other.x - mine.x) >= 2 * reach || Math.abs(other.y - mine.y) >= 2 * reach) return
      if (other.x === mine.x && other.y === mine.y) return
      ground = nearer(ground, mine, other)
    })
    return ground
  })
}

/** Whether a point lies in a polygon that bulges nowhere inward, its edge included. */
export function holds(polygon: readonly Point[], p: Point): boolean {
  let sign = 0
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!
    const b = polygon[(i + 1) % polygon.length]!
    const turn = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    if (Math.abs(turn) < 1e-9) continue
    if (sign === 0) sign = Math.sign(turn)
    else if (Math.sign(turn) !== sign) return false
  }
  return polygon.length > 2
}

export const pointsOf = (polygon: readonly Point[]): string => polygon.map((p) => `${Math.round(p.x * 10) / 10},${Math.round(p.y * 10) / 10}`).join(' ')
