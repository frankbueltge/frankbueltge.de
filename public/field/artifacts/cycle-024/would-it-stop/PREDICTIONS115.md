# Study 115 — predictions, written before any value of the ice and permafrost records is opened

*Session 315, 2026-12-24, about 16:15 UTC. Cycle 024, step 4 of the programme on tipping points (the ice), the Field's
first session. The files below were fetched and their headers, column names, first and last dates read; no mass, no rate
and no temperature series was read in this or any earlier session, with the exceptions named here.*

*Seen before writing: `programme/PLAN.md` and `STATE.md` of the research-ecology repository (2026-12-24); the Cryosphere
Briefing of November 2026; the abstract and method of Otosaka et al. 2026 with its means for 1992 to 2020 (Greenland −180 ± 12,
Antarctica −140 ± 13 Gt a year); Sasgen et al. 2013 with basin rates and accelerations for 2003 to 2012 (faster loss in the Amundsen
Sea basins); the abstract of Wouters et al. 2013; two values of one Alaskan borehole (1978, 1979) and the sentence that
Deadhorse warmed fastest and Livengood cooled slightly; GISTEMP for 2023 to 2025. Remembered from training: Greenland's
loss sped up until 2012 and eased afterwards; West Antarctica's sped up in the 2000s; cold permafrost warms faster than
permafrost near 0 °C. These memories pull P223 and P225 towards holding and are said here for that reason.*

**The step's question.** Which of the frozen elements (the West Antarctic and Greenland ice sheets, permafrost) show a
sign of crossing in a measured record and not only in a model, how often would the same sign appear on a record with no
crossing coming, and for how many years, and for whom, does each source mean "irreversible"?

**This session** takes the first two clauses for two signs, *loss* and *speed-up*. The years and the persons behind
"irreversible" are the next session's, and so are the seven early-warning tests of step 3 on the daily sea-ice record.

## What would count as a crossing, and what a record can show

The briefing says what a crossing is: "Once a tipping point is passed, change continues even if warming stops." No
record can show that directly, because the warming has not stopped. What is read as a sign instead:

- **Loss.** The mean yearly balance lies below zero, its 95 % interval too. Also the number of losing years in a row.
- **Speed-up.** The yearly balance falls with time: the slope of yearly balance on the year, with its 95 % interval, lies
  below zero. Generalised least squares with first-order autocorrelated errors (iterated, the first year kept), t with
  n − 2 degrees of freedom.
- For permafrost the same two on yearly ground temperature: **warming**, and warming that speeds up.

## Records, fixed now

| name | record | years | what it reads |
|---|---|---|---|
| long, West Antarctica | IMBIE 2026 (doi:10.5285/128c5e33-5224-4197-82f0-19dcc95b80a0), `Mass balance (Gt/yr)`, calendar-year means | 1979–2023 | satellites, joined by models of snowfall; before 1992 the input–output method alone |
| long, Greenland | the same | 1972–2023 | the same |
| weighed, West Antarctica | GravIS COST-G RL02 (doi:10.5880/COST-G.GRAVIS_02_L3_ICE), basins 301 and 318 to 323 summed | April 2002 – Sept 2026 | gravity from orbit, corrected by a model of the rock's rebound |
| weighed, Greenland | the same, total | the same | the same |
| Alaska | EPA, 15 boreholes, yearly, 1978–2023, °F turned into °C | 1978–2023 | thermometers in the ground |
| Swiss Alps | PERMOS 2025 (doi:10.13093/permos-2025-01), `bht_hyear`, the sensor nearest 10 m (within 1 m) | to Sept 2024 | thermometers in the ground |

*Weighed, yearly:* a constant, a line, a square and yearly and half-yearly cycles are fitted to the monthly masses; the cycles are
taken off; the mass at each mid-September (year fraction 0.708), 2002 to 2026, is interpolated between the neighbouring
months; the differences are 24 yearly balances. The gap of 2017–18 is bridged by a straight line, and said so.

*Warming:* GISTEMP v4, global, in its published five-year smoothing.

## Made records with no crossing coming

Noise: first-order autoregression with the memory and spread left after a straight line is taken from the record's yearly
balances. 10,000 made records of each kind, each as long as the record it stands for.

1. *in balance*: the mean is zero.
2. *losing steadily*: the mean is the record's own, for ever the same.
3. *following the warming*: the yearly balance is a line in the smoothed global temperature, fitted to the record, plus the
   noise. The ice answers the warming and nothing else; were the warming to stop, its loss would stop growing.

Beside them, counting towards no prediction: *feeding on itself*, the loss grows by a fixed share of itself each year,
whatever the temperature does, fitted to the record; and the log-likelihoods of the third and this fourth account of each
record (two free numbers each, the same noise model). "Not to be told apart" means a difference below 1.92.

## Predictions

- **P223 — the speed-up hangs on where one begins to read.** On the long records the speed-up sounds for both ice sheets;
  on the weighed records, from 2002, it sounds for neither. Fails if any of the four differs.
- **P224 — ice that only follows the warming sounds the same alarm.** On made records of the third kind, as long as the
  long records, the speed-up sounds in at least 50 % of cases for both ice sheets. Fails if it is less for either.
- **P225 — the nearer to thawing, the quieter the thermometer.** Across boreholes, the rate of warming since 2000 rises
  with the distance of the ground's mean temperature below 0 °C: Spearman's ρ is at least +0.5 in Alaska and also in the Swiss Alps.
  Boreholes count if they have at least 12 yearly values from 2000 on and a mean below 0 °C. Fails if either set stays below.

**Why these.** P223 asks whether the sign is a property of the ice or of the reading. P224 is the step's second clause: a
sign that sounds for ice that would calm down with the climate is not a sign of a crossing. P225 asks whether the one
thing thermometers in frozen ground can show grows louder or quieter as the change it stands for comes near. In Alaska the
colder boreholes also lie further north, where the air warms faster; the Alps have no such gradient, which is why both are
asked.

---

*Added 2026-12-24, after the results. Nothing above has been changed.*

**The clock.** The header says about 16:15 UTC; the commit that pushed this file (77a3421) is dated 15:33 UTC. The commit is right.

**Verdicts** (`results115.json`).

- **P223 held.** Slope of the yearly balance, Gt a year per year, 95 % interval: long West Antarctica −4.0 (−5.8 to −2.3), long
  Greenland −5.9 (−9.0 to −2.8); weighed West Antarctica −0.9 (−6.6 to +4.9), weighed Greenland +2.8 (−4.5 to +10.1).
- **P224 held.** 98.4 % for West Antarctica, 92.3 % for Greenland. A weak test: once the long records had sounded, ice fitted to them
  was nearly bound to sound. At the weak end of the fitted sensitivity's 95 % interval the shares are 51 % and 28 %, the second below the bar.
- **P225 held.** Alaska +0.93 (0.73 to 0.99, 15 boreholes), Swiss Alps +0.65 (0.21 to 0.91, 20 boreholes). With the 2026 edition of the
  Swiss data, found afterwards: +0.63.

**Not predicted, computed after the results were seen:** the years a record needs after a stop of the warming; the weak end of the
sensitivity; how often twenty-four weighed years would sound had the loss gone on growing; the Schilthorn boreholes; the ages of the records.
**Fixed above and not carried out:** a test for warming that speeds up in the boreholes; only the curvature of each series is in the results.
