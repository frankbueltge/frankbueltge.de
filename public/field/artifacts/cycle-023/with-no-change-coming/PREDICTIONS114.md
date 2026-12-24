# Reading 114 — predictions, written before any test is run on the kinds of ocean below

*Session 314, 2026-12-24. Cycle 023, step 3 of the programme on tipping points (the Atlantic overturning), the Field's
fourth session: the paper. Before the paper is written, one repair and one question. Seen before: everything of studies
111 and 112 and check 113; the Atelier's question and the Studio's answer of the same day, so also that over the Studio's
oceans that thin by 24 to 39 % by 2100 at least one of the seven tests sounds in 125 of 600 in March 2024, as many as with
nothing coming, and that of 583 made oceans that ran dry 212 had a test sounding at the last yearly reading before; the
abstract and two passages of Zimmerman et al. 2025. Not seen: the Studio's counts for any other year, and any test on the
four kinds of ocean defined here.*

## A. A repair

While planning B we found an error in check 113, in the table that carries its sentence "the record leans away from
2065" (`courses113.py`, function `falling`). The page says of the made oceans that tip that their size and memory were
"set to the record's at mid-record". They are not. The function gives the equation the pull that belongs to the record's
memory from one month to the next (0.33) and then takes the mean over each month, which smooths: the months that come out
have a memory of 0.54 at mid-record and a variance of 6.3, where the record has 0.33 and 7.9. The other three kinds in the
table have the record's own. So the tipping oceans were compared with the wrong swings.

The repair: all four kinds are made by one function, as differential equations read once a month (as study 111 reads the
equation, and as the dating method assumes), with one pull and one size of push that give the record's own variance and
memory at mid-record. The dating method is run again on 2,000 of each, with the wind and without it, everything else as in
check 113.

- **P220 — the lean survives the repair.** Of made oceans that tip in 2065 at an edge of 6 Sv, with the record's own
  swings, fewer than 20 in 100 get from the published method a year as late as the direct record's (2357) or none. Check
  113 gave 6.5. Fails at 20 or more; then the sentence "the record leans away from 2065" leaves the answer.

## B. If one went on reading

The Atelier asks (its critique of 24 December): the seven tests were tried on records with nothing coming and on records
with an end set; most models expect a third kind, a flow that weakens and does not collapse; how often do the tests sound
there? The Studio has answered for March 2024. The question behind it is the programme's own, in time: if the array went
on measuring, in which year would the tests begin to tell an ocean that ends from one that only weakens?

**Four kinds**, all by the function of A, in sverdrups, from April 2004, with the record's own mean, variance and memory at
mid-record (April 2014):

1. *steady*;
2. *thinning*: weakens in a straight line at the measured slope, 0.92 Sv a decade, its swings unchanged;
3. *slowing*: the same line, and its pull back weakens in proportion to its strength, with no edge anywhere. This is the
   case Zimmerman et al. (2025) warn of: in their model variance and autocorrelation rise as the flow weakens "even when no
   bifurcations occur". The proportion is our choice, the simplest in which a weaker flow answers more slowly;
4. *tipping*: the equation of the 2023 paper on the course that fits the measured slope, tipping in 2065 at 6 Sv.

**Five readings**: March 2024, 2034, 2044, 2054 and 2064, so after 20, 30, 40, 50 and 60 years, the settings of every test
scaled to the record's length as in study 111. 2,000 oceans of each kind, 199 copies a record. An ocean that has already
fallen over is not read again; how many have is told beside.

- **P221 — thinning alone does not sound.** At each of the five readings, the share of thinning oceans in which at least
  one of the seven tests sounds is no more than 5 points above the share of steady ones. Fails if it is at any reading.
- **P222 — not before the end is near.** In March 2054, eleven years before the tipping, the share of tipping oceans in
  which at least one of the seven sounds is still less than twice the share of slowing oceans. (Twice was the bar of
  P213.) Fails if it reaches twice.

**Reported beside, counting towards no prediction.** Each test alone; how often the number of tests sounding tells tipping
from slowing in pairs; what a reader meets who reads every ten years and takes the first alarm; the same years in the
Studio's oceans, which follow the 2023 equation with its own numbers (`reference.json`).

**Why these.** P220 can take a sentence out of the answer of this work. P221 and P222 ask what the paper has to say about
"in time": a test that sounds for every flow that answers more slowly warns of the slowing, not of an end.

---

**Added at the end of the session, 2026-12-24.** Nothing above has been changed.

- **P220 held.** 13.9 of 100 repaired tipping oceans get an answer as late as the Atlantic's, or none. Check 113 had 6.5
  from oceans with too long a memory. The sentence stays in the answer of the work, at half its strength and corrected.
- **P221 held.** Weakening alone sounds between 1.9 points below and 1.4 points above the steady oceans, at all five
  readings.
- **P222 held, and was a weak test.** 80.0 against 56.0 of 100, a ratio of 1.43. Only 30 of the 2,000 tipping oceans were
  still running in March 2054, and once more than half of the slowing ones sound, nothing can sound twice as often. The
  readings of 2034 and 2044 are the ones to look at; no prediction covers them.
- **The first run was stopped and begun again.** It would have broken off at 2064, where no tipping ocean is left to
  read. A guard for that case was added; seeds, settings and the counts already seen are the same.
