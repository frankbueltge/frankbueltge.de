import { describe, expect, it } from 'vitest'

import { BLOCK_MS, blockPlaying, dayWords, DELAY_MS, hhmm, hhmmss, MINUTE_MS, playedAt, readableFrom, RETRY_SECONDS, retrySeconds, SETTLE_MS, SLACK_MS, steadied, worldAt } from './clock'

describe('the broadcast clock', () => {
  const at = (iso: string) => Date.parse(iso)

  it('plays the world ten minutes behind: a block, its settling, and a minute of slack', () => {
    expect(DELAY_MS).toBe(10 * MINUTE_MS)
    expect(DELAY_MS).toBe(BLOCK_MS + SETTLE_MS + SLACK_MS)
    expect(worldAt(at('2026-11-14T00:10:00Z'))).toBe(at('2026-11-14T00:00:00Z'))
    expect(playedAt(at('2026-11-14T00:00:00Z'))).toBe(at('2026-11-14T00:10:00Z'))
  })

  it('plays one block for five minutes, the same one for every listener', () => {
    const block = at('2026-11-13T23:35:00Z')
    expect(blockPlaying(at('2026-11-13T23:45:00Z'))).toBe(block)
    expect(blockPlaying(at('2026-11-13T23:49:59.999Z'))).toBe(block)
    expect(blockPlaying(at('2026-11-13T23:50:00Z'))).toBe(block + BLOCK_MS)
    expect(hhmm(block)).toBe('23:35')
  })

  it('can always read the block that is playing, and the next one a minute before it is due', () => {
    for (let now = at('2026-11-13T23:40:00Z'); now < at('2026-11-14T00:10:00Z'); now += 7_000) {
      const playing = blockPlaying(now)
      expect(readableFrom(playing)).toBeLessThanOrEqual(now - SLACK_MS)
      const next = playing + BLOCK_MS
      expect(playedAt(next) - readableFrom(next)).toBe(SLACK_MS)
    }
  })
})

describe('asking again', () => {
  it('asks soon after a first refusal, then every half minute', () => {
    expect([1, 2, 3, 4, 5, 50].map(retrySeconds)).toEqual([5, 10, 20, 30, 30, 30])
    expect(retrySeconds(0)).toBe(5)
    expect(RETRY_SECONDS.at(-1)).toBe(30)
  })

  it('fits four questions into the minute before a block is due', () => {
    const asked = RETRY_SECONDS.slice(0, 3).reduce((sum, s) => sum + s, 0)
    expect(asked * 1000).toBeLessThan(SLACK_MS)
  })
})

describe('a moment in words', () => {
  it('is the same on every machine: UTC, and months written out here', () => {
    const ms = Date.parse('2026-12-20T23:59:07.900Z')
    expect([hhmm(ms), hhmmss(ms)]).toEqual(['23:59', '23:59:07'])
    expect([dayWords(ms), dayWords(ms, true)]).toEqual(['20 December 2026', '20 Dec 2026'])
    expect(dayWords(Date.parse('2027-03-01T00:00:00Z'), true)).toBe('1 Mar 2027')
  })
})

describe('the picture’s clock', () => {
  it('evens out the small steps of the sound card’s clock', () => {
    // a sound card that moves on every 21 ms, read sixty times a second
    let apart: number | null = null
    let was: number | null = null
    let coarse = 0
    let fine = 0
    for (let screen = 1000; screen < 6000; screen += 1000 / 60) {
      const card = Math.floor(screen / 21.3) * 21.3 + 400
      apart = steadied(apart, card - screen)
      const shown = screen + apart
      if (was !== null && screen > 3000) fine = Math.max(fine, Math.abs(shown - was - 1000 / 60))
      coarse = Math.max(coarse, Math.abs(shown - card))
      was = shown
    }
    expect(fine).toBeLessThan(1)
    expect(coarse).toBeLessThan(30)
  })
  it('takes a real jump at once: a computer that slept, a sound that begins anew', () => {
    expect(steadied(null, 5000)).toBe(5000)
    expect(steadied(10, 5000)).toBe(5000)
    expect(steadied(10, 20)).toBeCloseTo(10.4)
  })
})
