# Study 104 — codebook, fixed before any source of the study is opened

*Session 303, 2026-12-04. Cycle 021, step 1 of the second programme, first session (protocol 3.5). Written with
`PREDICTIONS104.md`; what was seen before it is named there.*

**The step's question.** What does each tipping element's threshold rest on, how wide is its range against the warming
already reached, and on what grounds has any of them been called crossed?

## The corpus, fixed now

1. **The report.** The *Global Tipping Points Report 2025* (University of Exeter and partners, October 2025), the full
   report the plan names (`https://global-tipping-points.org/download/1418/`). **The elements** are those it lists with
   a threshold in degrees of global warming above pre-industrial. Where it prints a table of elements with central
   estimates and ranges, that table is the list. Where it prints thresholds only in text or in a figure, each element's
   number is taken from the passage that states it; where it prints none for an element it names, the number of the
   source it cites for that element stands, marked `from_source`. An element it names without any threshold is kept in
   the list as `no threshold` and stays out of every count that needs one.
2. **The briefing.** The *Global Tipping Points Report: Cryosphere Briefing* of November 2026
   (`https://global-tipping-points.org/download/4585/`), read for the elements it treats. Where it states a threshold
   other than the report's, both stand on the page; **the counts use the report's**, and the briefing's effect on each
   count is stated beside it.
3. **The threshold's source.** For each element, the publication the report cites for that threshold's value, read at
   the passage on that element (for most elements this is expected to be the assessment the report builds on, with its
   supplementary text). Where the report cites none, the element's basis is coded from the report alone, marked so.

## Variables, one set per element

1. **`threshold`** — `central`, `min`, `max` in °C as printed, the passage, and `changed`: whether the report says it
   changed the value from its source, and from what.
2. **`basis`** — the lines of evidence that the report or the cited source names **for the threshold's value** (not
   for the element's existence, its mechanism, its impacts or its current trend). Each is `yes` (with its passage) or
   `no`:
   - `obs`: an instrumental or satellite record of the element's own state, or of its response to observed warming,
     used to place the value (for example, observed bleaching set against observed heat stress);
   - `paleo`: the palaeoclimate record of the element at a known past warming;
   - `model`: simulations of any kind (Earth-system, ice-sheet, vegetation, conceptual) that locate the value;
   - `expert`: expert elicitation, or the assessors' judgement stated as such.
   A passage that names a line without tying it to the value ("observations show the ice sheet is losing mass") does
   not code it. Where the source assesses a confidence, it is recorded as `confidence`, as printed.
3. **`estimates`** — the number of distinct published estimates of the threshold that the source lists for the element,
   where it lists them; `not listed` otherwise. This is what "rests on few records" is read from.
4. **`called`** — in the report and in the briefing, separately: `crossed` (said to have passed, reached or crossed its
   tipping point or threshold, without hedge), `maybe` (any hedged form: "may already", "possibly", "likely",
   "at risk of having"), or `no`. Every `crossed` and `maybe` with its passage.
5. **`grounds`** — for every `crossed` or `maybe`, what the passage and the rest of its paragraph name as the ground,
   each `yes` or `no`:
   - `range`: the warming reached set against the element's threshold, its central estimate or its range;
   - `state`: an observed change in the element itself (bleaching and die-off, mass loss, retreat, thinning);
   - `ews`: an early-warning indicator in the element's own record (rising variance, rising autocorrelation, slowing
     recovery, "critical slowing down", "loss of resilience" measured on a record);
   - `model`: a projection or simulation.

## The warming already reached

Each measure is computed from its file or read from its source, with its address, its span and its baseline on the page.

| id | what | from |
|---|---|---|
| `W_report` | the report's own statement of the warming reached | the report, its passage |
| `W_20y` | the mean of the twenty annual means 2006–2025, minus the mean of 1880–1900 | NASA GISTEMP v4, `GLB.Ts+dSST.csv`, column J-D |
| `W_2025` | the annual mean of 2025 above pre-industrial | GISTEMP v4 as above (minus 1880–1900); Copernicus ERA5 as Copernicus states it beside it |
| `W_12m` | the mean of the daily global values from 1 December 2025 to 30 November 2026, above 1850–1900 | Copernicus Climate Pulse, daily ERA5 2 m temperature, the CSV the programme's question cites |

**The baseline is a choice and is named as one.** GISTEMP begins in 1880 and is published against 1951–1980; it is set
against 1880–1900 here, which is not the 1850–1900 the thresholds are usually stated against. Copernicus states its own
offset to 1850–1900; it is used as stated. A single month is not a measure here: the November 2026 monthly mean the
programme's question quotes is drawn as a mark and counted nowhere.

**Position of the warming against a threshold**, computed, never coded, for each element and measure: `below` (W < min),
`low` (min ≤ W < central), `past_central` (central ≤ W ≤ max), `past_all` (W > max).

## What is counted for the predictions

- P187: elements with a threshold whose `basis.obs` is `yes`, against all elements with a threshold.
- P188: for each measure, the elements with `central ≤ W`; the count at the lowest measure against the count at the
  highest.
- P189: every passage coded `crossed` or `maybe`, and whether any has `grounds.ews` = `yes`.

## Rulings

Every case this codebook does not settle is ruled while coding, written into `codes104.json` under `rulings` with the
passage it concerns, and shown on the page.

---

## Addendum, state 2 — fixed before AM22's supplementary text S2 and Data S1 are opened

*Session 304, 2026-12-05, about 04:40 UTC. Written with the state-2 predictions (P190–P192).*

**What is read.** AM22's supplementary materials: the methods (S1), the per-element text (S2) and its tables, and its
database Data S1 if an address delivers it. Where the database is unreachable, the supplement's text and tables are the
list, and the page says so.

**`estimates`** (the variable of state 1, now coded). One estimate is one published threshold value or range for the
element (a study, a model run set, an assessment) as the supplement or database lists it, with its source. Where the
database lists the estimates, its rows are the list; else the per-element text's. Two rows from the same publication
for the same element count as one estimate where they report one threshold, and as two where they report two
(two models, two scenarios stated as separate thresholds). Assessments that only repeat earlier estimates (an IPCC
chapter, a review) are counted and marked `assessment`.

**`estimate_kind`**, one per estimate: `obs` (derived from an instrumental or satellite record of the element's own
state or its response to observed warming), `paleo`, `model`, `assessment` (a review or expert judgement that repeats or
weighs others), `other` (named with its words).

**`bounds`**, per element: the lowest and highest threshold value among the listed estimates (a range's ends count as
values), set against AM22's printed minimum and maximum: `coincide` (both within 0.1°C), `wider` (AM22's range extends
past the listed values on at least one side), `narrower` (AM22's range stops inside them on at least one side), or
`mixed`. Beside it, any sentence of S1 or S2 that says how the minimum and maximum were set, with its page.

**Rulings** made while coding are added to `codes104.json` under `rulings`, numbered on from R9, and shown on the page.
