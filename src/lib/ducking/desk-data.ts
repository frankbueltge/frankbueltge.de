// src/lib/ducking/desk-data.ts — the desk read from the committed files, once per build (2026-11-01).
// Server only: it pulls in the whole ledger, which is why it is not part of mix.ts, which the island imports.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readAttention, type AttentionReading } from '@/lib/reading/attention'
import { getTrendingDays } from '@/lib/trending/data'
import { CURRENT_ROUND, type Round } from './round'
import { countLedger, spanOf, trailingShares, WINDOW_DAYS, type Ledger } from './mix'
import type { NightBook, RunFile, VoiceBook } from './voices'

/** How many counted signals the page shows for a channel. */
const RECEIPTS = 8
/** Enough digits for the quietest step a week can hold. */
const round6 = (n: number): number => Math.round(n * 1e6) / 1e6

/** A run through the days as the desk needs it: which rows of the record it moves its faders through, and how fast. */
export interface DeskRun {
  file: string
  /** the place of its first day in the record */
  from: number
  days: number
  /** seconds a day takes */
  day: number
}

export interface DeskRecord {
  round: Round
  ledger: Ledger
  /** day → share per channel, everything else last, rounded for the page */
  shares: number[][]
  /** day → all signals in the trailing window */
  totals: number[]
  /** the newest day */
  latest: string
  /** how many charts and platforms the ledger read on the newest day */
  sources: number
  week: { counts: number[]; total: number; named: number; share: number; silent: number }
  whole: { counts: number[]; total: number; named: number; share: number; silent: number }
  /** every counted signal, for the receipts */
  attention: AttentionReading
  receiptsShown: number
  /** the recordings of the round, as rendered */
  book: VoiceBook
  /** the crowd and the runs, as the newest recorded night has them */
  night: NightBook
  /** the last week a day at a time, each day at its own share; and every day, each at its trailing week like the desk at rest */
  runs: { week: DeskRun & { shares: number[][]; totals: number[] }; whole: DeskRun }
}

let cached: DeskRecord | null = null

function reading(span: { counts: number[]; total: number }) {
  const named = span.counts.reduce((a, b) => a + b, 0)
  return { ...span, named, share: span.total ? named / span.total : 0, silent: span.counts.filter((n) => n === 0).length }
}

const NIGHTS = join(process.cwd(), 'public/ducking/night')

/** The newest recorded night. It can be a day behind the ledger until the recording lands, and longer if a night failed,
 *  so nothing here or in a test may count on its being the newest day: the page prints the date instead. */
export function readNight(): NightBook {
  const day = readdirSync(NIGHTS).filter((d) => existsSync(join(NIGHTS, d, 'night.json'))).sort().at(-1)
  if (!day) throw new Error('No recorded night in public/ducking/night: run scripts/ducking/night.py')
  return JSON.parse(readFileSync(join(NIGHTS, day, 'night.json'), 'utf8')) as NightBook
}

export function readDesk(): DeskRecord {
  if (cached) return cached
  const round = CURRENT_ROUND
  const days = getTrendingDays()
  const ledger = countLedger(round.channels, days)
  const last = ledger.days.length - 1
  const newest = days[0]!
  const night = readNight()
  const runOf = (run: RunFile): DeskRun => ({ file: run.file, from: ledger.days.indexOf(run.from), days: run.days, day: run.day })
  const week = runOf(night.week)
  cached = {
    round,
    ledger,
    shares: trailingShares(ledger).map((row) => row.map(round6)),
    totals: ledger.days.map((_, d) => spanOf(ledger, d, WINDOW_DAYS).total),
    latest: ledger.days[last]!,
    sources: newest.sources.length,
    week: reading(spanOf(ledger, last, WINDOW_DAYS)),
    whole: reading(spanOf(ledger, last, ledger.days.length)),
    attention: readAttention(
      { matters: round.channels, attention_window: { from: ledger.days[0]!, to: ledger.days[last]! } },
      days,
    ),
    receiptsShown: RECEIPTS,
    book: JSON.parse(readFileSync(join(process.cwd(), 'public/ducking', round.id, 'voices.json'), 'utf8')) as VoiceBook,
    night,
    runs: {
      week: {
        ...week,
        shares: trailingShares(ledger, 1).slice(week.from, week.from + week.days).map((row) => row.map(round6)),
        totals: ledger.totals.slice(week.from, week.from + week.days),
      },
      whole: runOf(night.whole),
    },
  }
  return cached
}
