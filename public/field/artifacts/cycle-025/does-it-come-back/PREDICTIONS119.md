# Study 119 — predictions, written before any value of the forest or rain records is read

*Session 319, 2026-12-31, about 08:30 UTC. Cycle 025, step 5 of the programme on tipping points (the Amazon), the Field's
first session. The files below were fetched and their variable names, shapes and first and last dates read; no value of the
vegetation record, of its indicators, of the radar record or of the rain has been read in this or any earlier session.*

*Seen before writing: `programme/PLAN.md` and `STATE.md` of the research-ecology repository (2026-12-31); the full text of
Boulton, Lenton & Boers 2022 with its printed results (76.2 % of 6,369 cells rise from 2003, 77.8 % over the full record; the
mean curve's Kendall τ 0.913, P < 0.001, from 2003 and 0.589, P = 0.006, in full; peaks near the droughts of 2005 and 2010);
the first paragraph of the critics (Tao et al. 2023) and of the reply; Smith et al. 2023 with its supplement; the sensor
table of Moesinger et al. 2020; the abstract of Blaschke et al. 2024; parts of Grodofzig et al. 2024, who find trends as
large in the control runs of some climate models. Our own cycle 023: a significance test that copies the
indicator's own curve sounded in 28 of 100 records with nothing coming. That number pulls P236 towards holding.*

**The step's question.** In its own record, does the Amazon rainforest recover less well than it used to, would a forest that
only follows the drying look the same, and what would count as its coming back?

**This session** takes the second clause first, on the record in which the published sign was found. A second record, one
that a single instrument measured and that reaches 2026, and other ways of levelling the seasons are the next session's.

## The record, and why this one

Boulton et al. 2022 (doi:10.5281/zenodo.5837469, CC BY 4.0): vegetation optical depth, which reads the water in the plants, monthly,
January 1991 to December 2016, cells of 0.25°. It is taken because the count "more than three-quarters" was made on it. It
**cannot say how the forest recovers today**: it ends in 2016, before the droughts of 2023/24 and 2026. It joins several
instruments. And "recovery" in it is short: by the authors' own figure a push fades in 1.24 months. That is water returning to
leaves and stems, not trees growing back.

Rain: CHIRPS v3, monthly, averaged onto the same cells, from January 1986.

## The sign, as published

Trend and seasons are taken off each cell (the authors' own residual, from the file). In every window of 60 months the
**memory** is the slope of a month on the month before (least squares, with a constant). A cell *rises* if Kendall's τ of its
memory with time is above zero. Two signs:

- **the count:** the share of cells that rise, read from the window that ends in January 2003 to the last;
- **the curve:** the mean memory of all cells, its τ, and the authors' test: how many copies of *the curve itself* with
  shuffled phases have a higher τ (10,000 copies here, 100,000 there).

**Gate, no prediction:** 6,369 cells, 76.2 and 77.8 %, τ 0.913 and 0.589 must come out of the file before any made forest is read.

## Made forests

Each has the same cells and the same 312 months. In all but the last kind every place recovers equally well from
beginning to end.

1. **Nothing coming, made two ways.** *(a)* The record's own waves with new phases, the same new phases in every cell: the memory of
   each place and the way places move together are kept, their order in time is not. *(b)* Each month's pushes, what is left
   of a month once the place's constant memory is taken off, dealt out again in random order, whole maps at a time. 2,000 of each.
2. **Only follows the drying.** The same constant memory, plus the place's own fitted answer to the drying *as it happened*,
   plus the remaining pushes dealt out as in (b). Fitted on the whole record by least squares, never on the indicator. The drying is
   read in two ways, rain against its month's mean and the running water deficit (below 100 mm a month, never above zero), and reaches
   the forest at once or late, faded in over 3, 6, 12 or 24 months: ten accounts. 1,000 of each. How much of the record the
   drying explains is reported with it.
3. **Beside, no prediction:** the same forest under a changing number of satellites (dates of Moesinger et al. 2020; the noise depends on the
   number alone, its size is swept); a forest that follows the drying more and more strongly, up to nothing else; and a forest
   that **really** recovers less and less from 2003 on, so that the false alarms have a rate of hits beside them.

**The first year.** The authors read from 2003. Whether a year was chosen because the curve is low there matters, so
each made forest is read twice: from the window ending January 2003, and from its **own low point**, the lowest value
of its mean curve among the windows that end from January 1997 to December 2006.

## Predictions

- **P235 — the count is beyond chance, unless the first year is picked.** In forests with nothing coming a count of 76.2 % or
  more appears in fewer than 5 of 100 when read from 2003, and in 5 or more of 100 when each is read from its own low point.
  Fails if either half fails in either way of making them.
- **P236 — the curve's own test calls calm forests significant.** Read from 2003, the authors' test gives P < 0.001 in at least 5 of 100
  forests with nothing coming. Fails if it is fewer in either way of making them.
- **P237 — a forest that only follows the drying does not look the same.** In none of the ten accounts do more than 20 of 100 forests
  reach 76.2 % from 2003. Fails if one does.

**Why these.** P235 asks whether three quarters of a forest is many: neighbouring places share their weather, so 6,369 cells are far
fewer than 6,369 witnesses. P236 asks what "P < 0.001" is worth when the copies are made from the curve that is to be judged. P237 is the
step's second clause. We expect the published count to stand and the published certainty not to; either may be wrong.

---

## Verdicts, added 2026-12-31 after the results; nothing above was changed

**The gate.** Counts and curve come out as printed: 76.23 and 77.86 % (printed 76.2 and 77.8), τ 0.911 and 0.587 (0.913 and 0.589). The number of
cells does not: the authors' files and rules give 6,399, the text says 6,369. The critics' file holds 6,399 for the same mask. We went on with 6,399.

- **P235 failed.** First half held: 2.85 and 0.00 of 100 forests with nothing coming reach 76.2 % from 2003. Second half failed: 3.55 and 0.00 when each is
  read from its own low point, where we expected 5 or more. The choice of the first year matters less than we thought.
- **P236 failed, narrowly.** The authors' test gives P < 0.001 in 9.50 of 100 (new phases) and in 4.70 of 100 (pushes dealt out again); 5 were needed in both.
- **P237 held.** In none of the ten accounts does one of 1,000 forests reach 76.2 %. It was a weak test: rain and deficit explain 0.8 to 1.3 % of the record's
  swings, so the forests made to follow them hardly do.

**Thought of after the results, not predicted.** (1) New phases keep the slow swings that run through the whole forest at once, dealing out the pushes loses them; so
the drying was also made with new phases for what it leaves unexplained (`made-waves.json`), and so were the forests that really lose their hold.
The forests that follow the drying more and more strongly, announced above without a prediction, were first made with pushes dealt out (100 per setting) and then,
after we had seen that, again with new phases (200 per setting); only the second set is kept. The middle forest reaches 64.5 of 100 cells at the most in both.
(2) A noise of its own for each satellite, by the reliabilities in table S1 of Smith et al. 2023. (3) The count for every choice of first and last year.
