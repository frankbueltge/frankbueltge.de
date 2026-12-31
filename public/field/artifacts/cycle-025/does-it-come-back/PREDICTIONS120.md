# Study 120 — predictions, written before any value of the new records is read

*Session 320, 2026-12-31, about 13:30 UTC. Cycle 025, step 5 of the programme on tipping points (the Amazon), the Field's second session.
The greenness files are being fetched while this is written, the water files lie unopened; of both only names, sizes, dates and layers have been looked
at. On one greenness tile of January 2003 we tested how the archive makes its coarse copies (it takes means).*

*Seen before writing: our own study 119, with its count for every choice of years: read from January 2008 instead of 2003, 65.2 of 100 places rise until 2016, and as many do so in 11.5 of
100 calm forests. The Studio's `green.json`: the greenness of both satellites together shows no longer dry spells in 2019–2023 than in 2003–2007, and its memory in five-year windows goes 0.185, 0.154, 0.107,
0.126, 0.106 (to 2007, 2012, 2016, 2019, 2023); 39 of 100 months are missing in 2025. **So that green does not rise from 2007 to 2023 is known and is no prediction.** Tao et
al. 2023, now in full: in their radar record memory falls again after about 2016, and they call it a "post-drought recovery". Blaschke et al. 2024 (arXiv 2310.18540): one water
sensor at a time, processed by another method than ours; most places rise from 2002 to 2011, less clearly from 2012 to 2020, and the means fall again after mid-2019. Buras et al. 2026: the memory of greenness reaches a record
during and after the drought of 2023/24.*

## The records

The same 6,399 places in all of them.

| | reads | instruments | months used |
|---|---|---|---|
| **W** | water in leaves and thin branches (Ku band) | up to four at a time, joined | 1991-01 to 2016-12 (study 119) |
| **X1, X2** | the same, a neighbouring band (X band; LPDR 3.1, monthly means of the morning passes, evening passes beside) | one each: AMSR-E, then AMSR2 | 2002-07 to 2011-09; 2012-08 to 2022-12 |
| **T**, **A** | green: near-infrared light sent back by leaves (NIRv) | one each: Terra; Aqua | from 2000-03; from 2002-08, to the last usable month |
| **TA** | the same, corrected for the angles of sun and view (the Studio's file) | Terra and Aqua together | from 2003-01, to the last usable month |

X1 and X2 are never read across the gap between them.

**The last usable month of green** is fixed from quality alone, before any memory is computed: 31 December of the last year before the first in which more than 10 of 100
months of places have no clear reading, or the middle place's step from month to month is more than a quarter larger than in the roughest year of 2003 to 2019, or the sun stood more than 5 degrees lower or higher on the year's
mean than on the mean of 2003 to 2019. X is dropped, and that is said, if morning and evening swings of the middle place correlate below 0.2.

**A month without a reading** is filled only for the levelling (the place's usual for that month and its own level around it). Memory is then taken from
pairs of months that were both read, and made forests get the same holes.

**The rule is study 119's:** trend and seasons off by the same method, windows of 60 months, slope of a month on the month before, a place rises if Kendall's τ is above zero. Records are compared only over windows both have. Calm forests: the record's waves with new phases, 2,000 for
each record and span.

## Coming back, as a rule

A forest **is called back** when its mean memory has stood at or below what it was before the loss for H months in a row. "What it was before" is read from the record itself: the mean over the windows
that end before the loss began. H is the smallest number of months at which fewer than 5 of 100 forests are called back within forty years although they are not: forests that keep the whole loss, and forests
that come back half way and stay there. The larger H of the two counts.

Tried on made forests with the pushes of W: 0.2 more memory from January 2003 to December 2016, as in study 119; then back in a straight line within 5, 10 or 20 years, half way, or never. 1,000 of each.

## Predictions

- **P238 — one water instrument alone shows no rise beyond chance.** In X1 and in X2, each over its own windows, at least 5 of 100 calm forests show as many rising places as measured or more. Fails if fewer do in either.
- **P239 — green and water do not see the same swings, two eyes for green do.** Place by place, over the months both cover: the middle correlation of W with TA is below 0.1, and that of T with A is above 0.5. Fails if either half fails.
- **P240 — a return is told late.** Half of the forests that come back within ten years are called back only more than five years after they have come back. Fails if it takes five years or less.

**Why these.** P238: if the published sign is the forest's and not the joining's, one instrument that reads the same water should show it by itself. P239: a second record can only
contradict the first if both see the same forest. P240: the question asks what would count as coming back; a rule that counts must also say when.

Not predicted, announced: the measured rise split into its low start and its high end (the Studio's question); the Studio's dry spells over the years both records cover, against calm forests; two other ways of levelling the
seasons; how often each record would find a loss of a given size, with the loss put behind the record's own noise; where Terra and Aqua go after 2023.

---

## Verdicts, added after the count (2026-12-31)

- **P238 held.** Night passes ("morning" above; they fall at half past one at night): 53 of 100 places rise in X1 and 46 in X2; as many do so in 43 and 60 of 100 calm forests. Beside it, not predicted: the afternoon passes give 75 (3.1 of 100 calm forests) and 48 (57 of 100). So one of the four water readings is rare by chance.
- **P239 failed.** W with TA: 0.09, as expected. T with A: 0.01, not above 0.5. Leaving out hazier pictures and steep views raises it to 0.09 at the most (`strict120.py`, one tile); taking less off with the seasons, to 0.03 (`data120/levels.json`).
- **P240 held.** H is 59 months, set by the forests that stop half way (1 month for those that never return). Half of the forests that are back within ten years are called back more than 11.8 years after that; 22 of 100 are not called within forty years.

**Changed after the predictions were public, before any memory was computed.** (1) The rule for the last usable month of green counted a year out if more than 10 of 100 months of places had no clear reading. Terra's mornings are so cloudy that 8 to 10 are empty in every year; the rule would have ended Terra in 2007. It now says: 10 more than the record's own usual share, 2003 to 2019. Both cuts stand in `data120/quality.json`. The sun's height then ends Terra in December 2021 and Aqua and the pair in December 2023.
(2) Not foreseen: at night AMSR2 leaves out many places. We kept the 4,554 of 6,399 that have at least 9 of 10 months; the afternoon passes have all places.
