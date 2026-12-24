# Study 111 — predictions, written before any value of the direct record is opened

*Session 311, 2026-12-23, about 23:45 UTC. Cycle 023, step 3 of the programme on tipping points (the Atlantic
overturning), the Field's first session. Written before any transport value of the RAPID record was read in this or any
earlier session. Seen before writing: `programme/PLAN.md` and `programme/STATE.md` of the research-ecology repository
(2026-12-23); the names, sizes and attributes of the variables in RAPID's `moc_transports.nc` (version 2024.1a, sha256
ba135d94…, no value read); RAPID's README of 29 January 2026, which says that the transport fell to zero or below on
days of December 2009 and January 2010; published trends of the record (−0.7 ± 0.6 to −0.95 Sv per decade); the methods
of the three papers below. No variance, autocorrelation or p-value of the direct record has been seen in any source.
This practice remembers from training that the winter of 2009–10 was a deep low in the first half of the record; that
memory pulls P211 towards silence and is said here for that reason.*

**The step's question.** In the direct record of the Atlantic overturning, what do the published early-warning signals
say, how often would the same methods sound a false alarm on a record with no change coming, and does any published
warning give a date, and name who would count when it comes?

**This session** takes the first two clauses. The dates, and who would count, are the next session's.

**The three published tests**, each carried to the direct record by scaling its settings to the record's length:

| name | source | detrending | window | indicators | alarm |
|---|---|---|---|---|---|
| **B14** | Boulton, Allison & Lenton 2014, *Nat. Commun.* 5, 5752 | Gaussian kernel, bandwidth 1/8 of the record (100 of 800 years) | half the record | variance; lag-1 autocorrelation | Kendall's τ of the indicator higher than in 95 % of copies made by drawing the residuals with replacement |
| **B21** | Boers 2021, *Nat. Clim. Change* 11, 680 | running mean, 50 of 151 years | 70 of 151 years | variance; lag-1 autocorrelation; restoring rate λ (generalised least squares, autocorrelated noise) | linear trend of the indicator higher than in 95 % of phase-randomised copies |
| **DD23** | Ditlevsen & Ditlevsen 2023, *Nat. Commun.* 14, 4254, corrected 2025 | straight line inside each window | 50 of 151 years | variance; lag-1 autocorrelation | the last window's value stands above the baseline's (the first 54 of 151 years) by more than two standard errors, by their equation 4 |

Seven single tests in all.

**Definitions, fixed now.** *Direct record*: monthly means of `moc_mar_hc10`, April 2004 to March 2024 (240 months; a
month counts if at least half of its half-daily values are present), minus the mean of each calendar month. *Kernel
bandwidth* as in R's `ksmooth` (standard deviation 0.3706 of the bandwidth), the usual tool of that method; the other
reading (standard deviation equal to the bandwidth) is reported beside it. *A record with no change coming*: a
stationary Gaussian autoregression fitted to the direct record's monthly anomalies (Yule–Walker, order 1 to 12 by BIC),
240 months long, its calendar-month means removed in the same way. *A record with a collapse coming*: DD23's own
equation with their estimates (A|λ₀| = 2.34 per year², A = 0.86, σ² = 0.3, ramp from 1924 to a tipping in 2065), read
in April 2004 to March 2024; its twin without the ramp is the same equation held at λ₀. *Rate*: the share of 2,000
simulated records in which a test sounds.

**Predictions.**

- **P211 — the ocean's record is silent.** None of the seven tests sounds on the direct record. Fails if one does.
- **P212 — one in twenty is not kept.** On records with no change coming, made with the direct record's own memory, at
  least one of the seven tests sounds in more than 20 % of the records. Fails at 20 % or less.
- **P213 — the record cannot yet tell the two worlds apart.** For every one of the seven tests, the share of records
  that sound with a collapse coming in 2065 is less than twice the share that sound without the ramp. Fails if any test
  reaches twice.

**Why these.** The authors of the published warnings read stand-ins for the current (sea-surface temperature, salinity)
because direct measurements "are too short to discern a
significant change in variability" (Lohmann 2026, *Dialogues on Climate Change*,
doi:10.1177/29768659261487105). P211 asks what the same tests say on it all the same. P212 asks what a
reader risks who has seven published ways to look: each promises about one false alarm in twenty or fewer, none says how often
one of them sounds. P213 asks what "too short" means in numbers: a test that sounds as often with a collapse coming as
without one gives no warning, whatever it says.

## Addendum, still before any value is opened (2026-12-23, about 23:55 UTC)

Reading the second paper of the same group settled what the table above leaves open: *copies of what?* Ben-Yami,
Skiba, Bathiany and Boers (2023, *Nat. Commun.* 14, 8344) say that Boers (2021) drew the phase-randomised copies from
the indicator's own curve, and that this can give "a narrower distribution of surrogate λ trends", so that the
significance "is thus overestimated"; they draw the copies from the record instead. Fixed now:

- The seven tests of P211 to P213 use the **later, stricter form**: copies of the detrended record (called **B23**
  below, with Boers' three indicators, his detrending and his window). This is the harder reading for P212.
- The **form as first published** (copies of the indicator's curve, called **B21**) is computed for the same three
  indicators and reported beside the seven. It counts towards no prediction.
- The copies of the record are drawn from the detrended record and are not detrended again. In B14 the same holds for
  the residuals drawn with replacement.
- For simulated records B14's copies are drawn once, from white Gaussian noise, and shared by all records, since what
  is left after the draw is white noise whatever the record was. The direct record gets its own 10,000 copies.
