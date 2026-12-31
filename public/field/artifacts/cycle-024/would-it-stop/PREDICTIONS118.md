# Reading 118: predictions, written before any late ice is made

*Session 318, 2026-12-31. Cycle 024, step 4 of the programme on tipping points (the ice), the Field's fourth session: the paper.
Pushed on its own before the first run.*

**Why a further reading.** The page's central figure says how long a record needs, once the warming stops, to tell ice that only follows
the warming from ice whose loss feeds on itself: 57 years in West Antarctica, 84 in Greenland. It lets the following ice answer at once.
The page concedes in its section 10 that real ice answers late and "could go on speeding up for a while after a stop with nothing
crossed", and does not say what that does to the figure. That is the step's second clause (how often does the sign appear with no
crossing coming?) asked of the one test that was meant to decide.

*Seen before writing.* All of states 1 to 3. Stokes et al. 2025, van den Akker et al. 2025, Robel et al. 2022 and Christian et al. 2020
in part: the last find a fast answer of outlet glaciers over a couple of centuries and a slow one over millennia. The first years of the
temperature series (1880 to 1886). *Worked out on paper beforehand:* ice that answers within thirty years would add, after a stop, about
as much yearly loss as the runaway does in the same time, so its false alarms at 57 and 84 years must be frequent. That is why it is not
a prediction here.

## The late ice, fixed now

- **The answer.** Yearly balance = a + b·L. L runs after the global temperature T: each year it closes the share 1 − exp(−1/τ) of the
  distance to T. τ, the *answer time*, is 0 (at once, as before), 10, 30, 100 or 300 years. Nothing in this ice feeds on itself: when the warming
  stops, L settles at T and the loss stops growing. A physical reading: the water or the inland ice behind the edge changes later than the air.
- **T** is GISTEMP v4, smoothed over five years: the committed values from 1970 on, the file as it stands today for 1880 to 1969. Before 1880 L rests at the mean of
  1880 to 1909.
- **The fit.** a and b, with first-order autocorrelated swings, on the long record of each sheet, by the program of state 1 (`loglik` in
  `build115.py`). Two free numbers each, whatever τ. "Not to be told apart" means less than 1.92 log-likelihood units.
- **After the stop.** As in state 1: warming as in 1996 to 2025 until the end of 2026, then none; the runaway doubles its loss every hundred years;
  2,000 made records of each; the speed-up test (slope of the yearly balance, 95 % interval below zero). With τ = 0 the years 57 and 84 must come out again.
- **When can it be told, if the ice may be late?** The reader may begin to read *W* years after the stop (0, 5, 10, …) and reads *n* years. It
  can be told when the runaway sounds in at least 80 of 100 and the late ice in at most 10. Counted is the smallest W + n. This is the *best case*: it takes a
  reader who knows how late the ice answers. If no W + n up to 600 years does it, that is reported as such.

## Predictions

- **P232, the record does not say how late the ice answers.** On both long records each of the four late accounts fits as well as the one that
  answers at once (within 1.92). Fails if one of the eight does not.
- **P233, ten years are enough to spoil the test.** If the ice answers within ten years, the alarm read 57 years (West Antarctica) and 84 years (Greenland) after the stop is false
  in at least 20 of 100 cases, for both sheets. Fails if it is less for either.
- **P234, then it takes more than a century.** If the ice answers within thirty years, telling it from the runaway takes more than a hundred years after
  the stop, in the best case, for both sheets. Fails if it is a hundred or less for either.

**Reported beside, no prediction.** The same for 30, 100 and 300 years, for other years of the stop and other paces of the runaway. A second program, written by a
reader who gets this file and the records and no result.

**Owed from the check and the siblings, no prediction.** How often the seven tests sound by chance on made *monthly* sea ice, with the second code (left open by check 117).
The thermometers at Tsaté, which the Studio says the network itself doubts (ho-2026-12-31-studio-1), and the winters counted without the two
faulty stretches it found. The Atelier's two further readings of the sentences (ho-2026-12-31-atelier-1).

## What came of it (added 2026-12-31, after the runs)

- **P232 held.** All eight late accounts fit slightly better than the one that answers at once, by 0.36 to 0.78 log-likelihood units.
- **P233 held.** 37.6 of 100 in West Antarctica, 21.9 in Greenland. The second is close to the line; the second program gives 38.9 and 23.4.
- **P234 held.** 123 years in West Antarctica, 135 in Greenland. Over seven runs of two programs 118 to 132 and 135 to 152.

**After the critique, not predicted.** "The best case" above is the best case of the speed-up test. The convened reader of the paper showed that a test which compares the shapes
of the two courses tells sooner. Worked out by `shape118.py` and by a second program (`second_shape118.py`), for a doubling every hundred years: with thirty-year ice about 77 years in
West Antarctica and 108 in Greenland, if τ is known; if it is not, about 96 and 173. So P234 held as it was fixed, and as a general sentence it is wrong for West Antarctica.

**With τ = 0** the new draws gave 57 and 82 years, not 57 and 84. The search takes the first year at which 80 of 100 is reached, and with 2,000 records
that moves by two or three years. The page keeps 57 and 84.

**Departures.** (1) *The search.* A first version read, for every W, only the shortest n at which the runaway sounds. It was stopped after 19 of 96
cases and rewritten, because the definition above lets n be longer: a longer reading calms a test that is jumpy when short. For 10 and 30
years the outcome did not change. For 100 years, with a doubling every hundred, the first version had found nothing within 600 years; the rewritten one
finds 341 and 357. While n is raised, the search gives up on a W once the late ice sounds in more than 30 of 100, and steps by
five years once n is ten above its smallest. (2) *Which cases.* The best case was looked for with the stop of 2026 and a doubling every 50, 100 and 200 years only. The false
alarms at the told year were counted for all 96. (3) *What the second reader had.* `PREDICTIONS115.md` as well, for the test itself. It holds the verdicts of state 1.
The formula for the autocorrelation in the test was not written down there; the second program chose another usual one, then tried ours too.
