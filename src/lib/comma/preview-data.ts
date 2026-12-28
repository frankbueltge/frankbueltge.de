// src/lib/comma/preview-data.ts — the house's recording, read once per build (2026-12-28). Server only.
//
// From the twenty-four recorded blocks come the five minutes the page shows before anyone listens and the stations
// printed on the dial. Both follow from the committed files and the counts of the day, by the rules the piece plays with
// (src/lib/comma/preview.ts); a new recording changes them with the next build.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import dayJson from '@/data/comma/day.json'

import { TAPE_BLOCKS, tapeFile } from './block'
import type { Stations } from './dial'
import { rulesOf } from './plan'
import { previewOf, recordingsOf, stationsOf, type Preview } from './preview'
import { dayOf } from './rule'

export function readPreview(root: string = process.cwd()): { preview: Preview | null; stations: Stations } {
  const files = Array.from({ length: TAPE_BLOCKS }, (_, hour): unknown => {
    try {
      return JSON.parse(readFileSync(join(root, 'public', tapeFile(hour)), 'utf8'))
    } catch {
      return null
    }
  })
  const recordings = recordingsOf(files)
  const rules = rulesOf(dayOf(dayJson))
  return { preview: previewOf(recordings, rules), stations: stationsOf(recordings, rules) }
}
