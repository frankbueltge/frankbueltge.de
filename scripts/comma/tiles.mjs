// scripts/comma/tiles.mjs — the two worlds of tiles Comma is drawn on (2026-12-28).
//
//   node scripts/comma/tiles.mjs            writes src/data/comma/tiles.json and prints both grids
//   node scripts/comma/tiles.mjs --check    compares the committed file with what this script makes
//
// One tile for each of 202 places: the members of the United Nations; Palestine, Taiwan, Kosovo, Hong Kong and
// Greenland; and four more that OONI's volunteers measured on many of the first 43 counted days: Jersey, Macao, New
// Caledonia and Puerto Rico. A tile is a code in OONI's data, not a claim about a border. A code without a tile, which
// happens on a few days, gets a free cell when it is heard (src/lib/comma/tiles.ts). Two grids, one for a wide box
// and one for a phone, so that the world stays recognisable in both.
//
// How a place finds its tile: its centre is put on the grid half by longitude and latitude and half by its rank among
// all of them, so that Europe is not one heap and the Pacific not one gap; then every centre is given a cell of its own
// so that the squares of all distances together are smallest (the assignment problem, solved by shortest paths).
// The centres are those of Google's country table (Dataset Publishing Language, countries.csv; facts, rounded to three
// decimals), except where the middle of a large country is not where people live or where a table entry was missing
// or lay across the date line: SS, RU, US, CA, FJ, KI, WS, TO and XK are set by hand.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const FILE = fileURLToPath(new URL('../../src/data/comma/tiles.json', import.meta.url))

/** code, latitude, longitude */
const CENTRES = `
  AF 33.939 67.71 · AL 41.153 20.168 · DZ 28.034 1.66 · AD 42.546 1.602 · AO -11.203 17.874 · AG 17.061 -61.796 · AR -38.416 -63.617 · AM 40.069 45.038
  AU -25.274 133.775 · AT 47.516 14.55 · AZ 40.143 47.577 · BS 25.034 -77.396 · BH 25.93 50.638 · BD 23.685 90.356 · BB 13.194 -59.543 · BY 53.71 27.953
  BE 50.504 4.47 · BZ 17.19 -88.498 · BJ 9.308 2.316 · BT 27.514 90.434 · BO -16.29 -63.589 · BA 43.916 17.679 · BW -22.328 24.685 · BR -14.235 -51.925
  BN 4.535 114.728 · BG 42.734 25.486 · BF 12.238 -1.562 · BI -3.373 29.919 · CV 16.002 -24.013 · KH 12.566 104.991 · CM 7.37 12.355 · CA 58 -104
  CF 6.611 20.939 · TD 15.454 18.732 · CL -35.675 -71.543 · CN 35.862 104.195 · CO 4.571 -74.297 · KM -11.875 43.872 · CG -0.228 15.828 · CD -4.038 21.759
  CR 9.749 -83.753 · CI 7.54 -5.547 · HR 45.1 15.2 · CU 21.522 -77.781 · CY 35.126 33.43 · CZ 49.817 15.473 · DK 56.264 9.502 · DJ 11.825 42.59
  DM 15.415 -61.371 · DO 18.736 -70.163 · EC -1.831 -78.183 · EG 26.821 30.802 · SV 13.794 -88.897 · GQ 1.651 10.268 · ER 15.179 39.782 · EE 58.595 25.014
  SZ -26.523 31.466 · ET 9.145 40.49 · FJ -17 178 · FI 61.924 25.748 · FR 46.228 2.214 · GA -0.804 11.609 · GM 13.443 -15.31 · GE 42.315 43.357
  DE 51.166 10.452 · GH 7.947 -1.023 · GR 39.074 21.824 · GD 12.263 -61.604 · GT 15.783 -90.231 · GN 9.946 -9.697 · GW 11.804 -15.18 · GY 4.86 -58.93
  HT 18.971 -72.285 · HN 15.2 -86.242 · HU 47.162 19.503 · IS 64.963 -19.021 · IN 20.594 78.963 · ID -0.789 113.921 · IR 32.428 53.688 · IQ 33.223 43.679
  IE 53.413 -8.244 · IL 31.046 34.852 · IT 41.872 12.567 · JM 18.11 -77.298 · JP 36.205 138.253 · JO 30.585 36.238 · KZ 48.02 66.924 · KE -0.024 37.906
  KI 1 173 · KP 40.34 127.51 · KR 35.908 127.767 · KW 29.312 47.482 · KG 41.204 74.766 · LA 19.856 102.495 · LV 56.88 24.603 · LB 33.855 35.862
  LS -29.61 28.234 · LR 6.428 -9.429 · LY 26.335 17.228 · LI 47.166 9.555 · LT 55.169 23.881 · LU 49.815 6.13 · MG -18.767 46.869 · MW -13.254 34.302
  MY 4.21 101.976 · MV 3.203 73.221 · ML 17.571 -3.996 · MT 35.937 14.375 · MH 7.131 171.184 · MR 21.008 -10.941 · MU -20.348 57.552 · MX 23.635 -102.553
  FM 7.426 150.551 · MD 47.412 28.37 · MC 43.75 7.413 · MN 46.862 103.847 · ME 42.709 19.374 · MA 31.792 -7.093 · MZ -18.666 35.53 · MM 21.914 95.956
  NA -22.958 18.49 · NR -0.523 166.932 · NP 28.395 84.124 · NL 52.133 5.291 · NZ -40.901 174.886 · NI 12.865 -85.207 · NE 17.608 8.082 · NG 9.082 8.675
  MK 41.609 21.745 · NO 60.472 8.469 · OM 21.513 55.923 · PK 30.375 69.345 · PW 7.515 134.583 · PA 8.538 -80.782 · PG -6.315 143.956 · PY -23.443 -58.444
  PE -9.19 -75.015 · PH 12.88 121.774 · PL 51.919 19.145 · PT 39.4 -8.224 · QA 25.355 51.184 · RO 45.943 24.967 · RU 61 78 · RW -1.94 29.874
  KN 17.358 -62.783 · LC 13.909 -60.979 · VC 12.984 -61.287 · WS -14 188 · SM 43.942 12.458 · ST 0.186 6.613 · SA 23.886 45.079 · SN 14.497 -14.452
  RS 44.017 21.006 · SC -4.68 55.492 · SL 8.461 -11.78 · SG 1.352 103.82 · SK 48.669 19.699 · SI 46.151 14.995 · SB -9.646 160.156 · SO 5.152 46.2
  ZA -30.559 22.938 · SS 7.3 30.3 · ES 40.464 -3.749 · LK 7.873 80.772 · SD 12.863 30.218 · SR 3.919 -56.028 · SE 60.128 18.644 · CH 46.818 8.228
  SY 34.802 38.997 · TJ 38.861 71.276 · TZ -6.369 34.889 · TH 15.87 100.993 · TL -8.874 125.728 · TG 8.62 0.825 · TO -21 185 · TT 10.692 -61.223
  TN 33.887 9.537 · TR 38.964 35.243 · TM 38.97 59.556 · TV -7.11 177.649 · UG 1.373 32.29 · UA 48.379 31.166 · AE 23.424 53.848 · GB 55.378 -3.436
  US 40 -98 · UY -32.523 -55.766 · UZ 41.377 64.585 · VU -15.377 166.959 · VE 6.424 -66.59 · VN 14.058 108.277 · YE 15.553 48.516 · ZM -13.134 27.849
  ZW -19.015 29.155 · PS 31.952 35.233 · TW 23.698 120.961 · XK 42.6 21 · HK 22.396 114.109 · GL 71.707 -42.604 · JE 49.214 -2.131 · MO 22.199 113.544
  NC -20.904 165.618 · PR 18.221 -66.59
`

const places = CENTRES.trim()
  .split(/\s*·\s*|\n\s*/)
  .map((entry) => entry.trim().split(' '))
  .map(([code, lat, lon]) => ({ code, lat: Number(lat), lon: Number(lon) }))

/** Where a value stands among all of them, 0 to 1; equal values share the middle of their places. */
const ranked = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return (v) => (sorted.findIndex((x) => x >= v) + sorted.findLastIndex((x) => x <= v)) / 2 / (sorted.length - 1)
}

/** `byRankX` and `byRankY` say how much of a place's position is its rank and how much its degree. */
function layout(cols, rows, byRankX, byRankY) {
  const rankX = ranked(places.map((p) => p.lon))
  const rankY = ranked(places.map((p) => p.lat))
  const wanted = places.map((p) => ({
    x: (byRankX * rankX(p.lon) + (1 - byRankX) * ((p.lon + 125) / 315)) * (cols - 1),
    y: (byRankY * (1 - rankY(p.lat)) + (1 - byRankY) * ((70 - p.lat) / 115)) * (rows - 1),
  }))
  const cells = cols * rows
  const cost = (i, j) => {
    const dx = wanted[i].x - (j % cols)
    const dy = wanted[i].y - Math.floor(j / cols)
    return dx * dx + dy * dy * 1.15
  }

  // the Hungarian method with potentials; index 0 stands for "nobody yet"
  const u = new Float64Array(places.length + 1)
  const v = new Float64Array(cells + 1)
  const holder = new Int32Array(cells + 1)
  const way = new Int32Array(cells + 1)
  for (let i = 1; i <= places.length; i++) {
    holder[0] = i
    let at = 0
    const least = new Float64Array(cells + 1).fill(Infinity)
    const seen = new Uint8Array(cells + 1)
    do {
      seen[at] = 1
      let delta = Infinity
      let next = 0
      for (let j = 1; j <= cells; j++) {
        if (seen[j]) continue
        const reduced = cost(holder[at] - 1, j - 1) - u[holder[at]] - v[j]
        if (reduced < least[j]) {
          least[j] = reduced
          way[j] = at
        }
        if (least[j] < delta) {
          delta = least[j]
          next = j
        }
      }
      for (let j = 0; j <= cells; j++) {
        if (seen[j]) {
          u[holder[j]] += delta
          v[j] -= delta
        } else least[j] -= delta
      }
      at = next
    } while (holder[at] !== 0)
    do {
      const before = way[at]
      holder[at] = holder[before]
      at = before
    } while (at)
  }

  const taken = []
  for (let j = 1; j <= cells; j++) if (holder[j]) taken.push({ code: places[holder[j] - 1].code, c: (j - 1) % cols, r: Math.floor((j - 1) / cols) })
  const c0 = Math.min(...taken.map((t) => t.c))
  const r0 = Math.min(...taken.map((t) => t.r))
  return {
    cols: Math.max(...taken.map((t) => t.c)) - c0 + 1,
    rows: Math.max(...taken.map((t) => t.r)) - r0 + 1,
    cells: Object.fromEntries(taken.sort((a, b) => a.code.localeCompare(b.code)).map((t) => [t.code, [t.c - c0, t.r - r0]])),
  }
}

const drawn = ({ cols, rows, cells }) => {
  const grid = Array.from({ length: rows }, () => Array(cols).fill('· '))
  for (const [code, [c, r]] of Object.entries(cells)) grid[r][c] = code
  return grid.map((row) => row.join(' ')).join('\n')
}

const tiles = { wide: layout(28, 13, 0.45, 0.45), tall: layout(13, 22, 0.62, 0.35) }
const text = `${JSON.stringify(tiles)}\n`
if (process.argv.includes('--check')) {
  if (readFileSync(FILE, 'utf8') !== text) throw new Error('src/data/comma/tiles.json is not what scripts/comma/tiles.mjs makes')
  console.log('the committed tiles are the ones this script makes')
} else {
  writeFileSync(FILE, text)
  console.log(`${places.length} places\n\n${drawn(tiles.wide)}\n\n${drawn(tiles.tall)}`)
}
