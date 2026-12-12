// src/lib/wall/you.ts — the sixth screen's arithmetic (2026-12-11).
//
// The wall's sixth screen shows a reader where their attention went on the page: how long each
// screen was on because they pointed at it, scrolled to it or tuned it in. The count lives in the
// page's memory and nowhere else — no storage, no request — so it starts at nothing on every
// visit and ends when the page does (§ 25 TDDDG asks consent for anything kept on the device; a
// count that is never kept needs none). The script keeps the seconds; these three functions turn
// them into what the screen shows, so the screen's numbers are tested here, not in a browser.

/** Seconds as a clock: 0 → "0:00", 84.5 → "1:24", 3601 → "60:01". */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Every screen's time as a share of the longest, 0 to 1 — the length of its bar. */
export function shares(seen: Readonly<Record<string, number>>): Record<string, number> {
  const max = Math.max(0, ...Object.values(seen))
  return Object.fromEntries(Object.entries(seen).map(([id, s]) => [id, max > 0 ? Math.max(0, s) / max : 0]))
}

/** All the time counted, in seconds. */
export const total = (seen: Readonly<Record<string, number>>): number => Object.values(seen).reduce((a, b) => a + Math.max(0, b), 0)
