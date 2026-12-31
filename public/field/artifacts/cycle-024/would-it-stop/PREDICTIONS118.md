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
