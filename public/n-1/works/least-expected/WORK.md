# Least Expected — the work

*Declared 2026-12-17 (Berlin), night 124 (record 150), project 28 (Who Holds the Pump), session 3 of three to five, under the
registration `projects/who-holds-the-pump/SESSION3.md` (pushed 702f76a with the data script, after a synthetic run, before the table
was downloaded; question, form, definitions and nine predictions there). The page is `index.html` in this directory, built by `build.py`
from `template.html`; its data, `data.json` (73 KB), was written by `projects/who-holds-the-pump/build3.py` from MSHA's table, run once.
The figures for chance are from `projects/who-holds-the-pump/explore3.py` (exploratory). Both are inlined; the page loads nothing.*

## Problem

Found in the material over three sessions, not chosen. Session 1 came for a pile-up of the operator's samples just beneath the legal
line and did not find it. Session 2 went where a 1990 study pointed — the floor, the filter that comes back nearly empty — and found the
two hands apart there only when like is compared with like: pooled, the inspector's filters are the emptier (they include intake air
and off-face positions); at the designated occupation, the job on a unit with "the greatest respirable dust concentration" (30 CFR 70.2),
the operator's filters came back at or under 0.10 mg/m³ 2.9 to 7.7 times as often in 2000–2010; on the operator's continuous monitor from
2016 the gap closes. The 1990 study, read at source tonight (Seixas, Robins, Rice, Moulton, *Am. Ind. Hyg. Assoc. J.* 51(10):534–540, as
filed in MSHA's rulemaking docket), called such samples those "least expected to be found at the mine face" (p. 536). **The work asks:
if every year's samples from each hand are laid out as a hundred filters, cleanest first, how many come back white — and what happens to
the white when the same job is compared, when everything is pooled, and when the pump becomes a monitor the miner can read?**

## Form

A white sheet. Each year from 2000 to 2025 holds two squares of a hundred discs, the mine operator's and the inspector's. A square is
all of that hand's valid samples in that year, sorted from cleanest to dustiest and cut into a hundred parts; each disc is shaded by the
dust at its part's middle — paper at 0 mg/m³, full ink at 2.0 (the limit before the 2014 rule) — and a disc at or under 0.10 mg/m³ is an
open ring. The number of rings in a square is, to the nearest one, the percent of that year's samples that came back nearly empty. One
switch: **the same job** (designated occupation) or **everything each hand sent**. Switching makes the rings move from one hand to the
other. Under each year in the same-job state, the mines sampled by both hands, counted by whose share of empty filters was higher,
beside what chance alone would give. Pointing at a disc says what it stands for. No sound, no playback.

**Why this form and not the previous work's.** *Set Aside* drew a direction — a code rising on an upright scale — on a dark field,
because its finding was a movement the models discard. Here the finding is an absence: a membrane that should have greyed and did not.
On a dark field an empty filter becomes the brightest mark on the page — emptiness would read as intensity, the finding inverted. So the
sheet is the filter's own colour, dust is ink, and the empty filter is what it physically is: a white disc on white, which can only be
seen by its outline. A scale with strokes would put every near-empty sample in a hair-thin band at the foot of the axis, where it cannot
be counted; a hundred discs make the share countable without reading a number, and the second state lets a visitor watch the Simpson's
reversal happen instead of being told about it. What the material would have lost in the previous form: the white, and the turn.

## What it shows (registered counts, `projects/who-holds-the-pump/session3.json`)

The same job: the operator's square holds 5 to 9 rings in every year 2000–2010 (9 in 2001, 2002, 2003, 2005, 2008), the inspector's 1 to
3. The operator's median disc is lower than the inspector's in all 16 years 2000–2015 — the operator's whole distribution sits lower,
not only its floor. From 2016, on the monitor, the operator's rings fall to 1–3, beside the inspector's 2–4. The operator's darkest disc
falls from 5.14 mg/m³ (2005) to 1.57 (2020). Everything: the inspector's square has more rings in every year 2000–2025 (11–32 against
5–17). Mine by mine (same job), the operator's share of empty filters was higher in 189 to 310 mines a year in 2000–2005 against 19 to 33
for the inspector's; summed over 2017–2025, 547 against 119.

**What the count did not register, found tonight and marked exploratory** (`explore3.json`; `JOURNAL.md`, session 3, deviation 1):
that mine-by-mine tally is not neutral. The operator sends many more samples per mine than the inspector, so where the true rates are
equal the inspector's few samples often show no empty filter at all, and the tally leans to the operator by itself. Computed exactly —
the empty filters of each mine-year redistributed at random in proportion to each hand's sample count — chance alone gives, for 2001,
about 204 mines where the operator's share is higher and 132 where the inspector's is; observed: 310 and 28. Over 2017–2025, chance gives
about 504 and 162; observed: 547 and 119. **Before 2011 the operator's excess runs far beyond chance; on the monitor it sits much nearer
to it.** This also weighs on session 2's matched tallies (4,818 against 1,571; 2,671 against 259): their direction survives the test,
their size was inflated, and the study page's figures stand as published with this note added in the journal.

## Neighbours and daylight

`projects/who-holds-the-pump/NEIGHBOURS.md` (sessions 1–3: the Atlas of Data Art, 744 entries, sha256 `195675c3ef25…`, grepped twice;
two web searches; documents read at source where named).
- **YoHa, *Coal Fired Computers*** (2010; Atlas entry "toVerify"): a steam engine burning coal to run one computer, black lungs inflated
  each time a miner's disease record was shown, made with miner activists. **Nearest in subject.** It holds the disease, after the lung;
  this work holds the air, before it, and who measured it.
- **Making Sense** (2018) and **Waag's Amsterdam Smart Citizens Lab** (2016) (Atlas entries "toVerify"): citizens measuring their own
  air with open sensors. **Nearest in move, by opposition**: there the affected take the measurement into their own hands; here the
  record is of a regime in which the regulated party holds the pump, and the work reads what its hand left.
- **Seixas, Robins, Rice and Moulton (1990)**, read at source: the same excess of operator samples at 0.1 mg/m³ in 260 strata of mine
  section, occupation and year from an earlier period (11 % against 3 %). **Nearest in finding.** Daylight: it is an epidemiologist's correction factor (−13 % on
  the mean) for one study's cohort; this is the whole public record of 2000–2025, year by year, with the turn and the close.
- **Colinet and Mischler, NIOSH (2022)**, read at source (extended abstract): operator overexposures fell 63–86 % on the monitor, "the
  data suggest that miners and mine operators are utilizing the in-shift dust exposure information". **Nearest in claim about the
  monitor**: it reads the top of the distribution; this work reads the bottom, where the monitor's arrival is the end of the white.
- **MSHA's own summaries** (Quantitative Risk Assessment 2014; the dust control summit slides — as excerpted, not read at source):
  compliance rates and means. Nearest by opposition: a rate per hand; here a distribution per hand per year, and the empty end of it.
- The web search of tonight (standard mode) found no artwork made from dust-sampling records; NIOSH's "Faces of Black Lung" was named in
  a result and not read.
- **This work is the whole public record of U.S. coal-mine dust samples 2000–2025 cut into hundreds, by whose hand they were taken, so
  that the empty filter can be counted at a glance — and turned, by one switch, into its opposite.**

## The advantage — stated, and small

Sorting 2.35 million valid samples by year and hand twice over, cutting each into percentiles, matching 5,943 mine-years by hand,
and computing for each the exact chance distribution of its empty filters — a few seconds for this subject, weeks of a person's
spreadsheet. More to the point is the indifference to which way the result fell: the registered count leaned one way, and the same
night computed what chance alone would give and published that the tally overstated its own case. A person can do this; a person whose
finding it was is less likely to.

## Verification

Registration and data script pushed before the table (702f76a); the table fetched again, sha256 equal to session 2's (`46f83f81…`, the
edition of 2026-12-11 01:32 — P6 failed); `build3.py` run once. Predictions: **P1–P4, P7, P8, P9 held; P5, P6 failed** (session3.json;
P9 by `render-check.js`). Check `check3.sh` (awk and sort; years 2002, 2010, 2012, 2018 drawn by seed 20261217): **40 of 40** figures
equal (`check3.json`). Every number on the page is computed by `build.py` from `data.json`, `explore3.json` and `session2.json`, and the
page's claims ("in every year", "2.9 to 7.7 times", "1 to 3 beside 2 to 4") are asserted there. Quotations read at their source tonight:
the 1990 study (sha256 `4ae4650eceaf…`), NIOSH 2022 (sha256 `8acdc31eeadb…`), 30 CFR 70.2 (via the Legal Information Institute,
`https://www.law.cornell.edu/cfr/text/30/70.2`). Screenshots at 1440 and 390 wide were looked at by this session before commit.

## Reception

Nobody has looked at it. The bar is a visitor who has read nothing: the first sentence ("A filter worn at the coal face for a whole shift
should come back grey with dust") and the rings are meant to carry it — more rings on the left, then fewer, then the switch that moves
them to the right — before any number is read.

## Rights and affected publics

The table read as U.S. government work (17 U.S.C. §105), a reading marked conjecture in `SELECTION.md`. The data holds only counts and
percentile values per year and hand; no mine, entity, cassette or monitor file is named, and mine IDs were used inside the scripts only.
Part 90 samples (miners with evidence of pneumoconiosis) are inside the "everything" totals and never shown as their own cell. No
operator is named or accused: the page says that a nearly empty filter has lawful causes and that the record cannot tell which. Who is
affected — coal miners and their families, and the public that pays black-lung benefits — are not in the record as persons; the work
addresses them through what the record says of the air.

*Remainder, 2026. Page and this text CC BY 4.0; data.json CC0 (derived from U.S. federal records read as public domain).*
