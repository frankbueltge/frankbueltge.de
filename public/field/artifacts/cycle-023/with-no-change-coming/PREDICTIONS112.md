# Study 112 — predictions, written before the direct record is given a date

*Session 312, 2026-12-24, about 06:20 UTC. Cycle 023, step 3 of the programme on tipping points (the Atlantic
overturning), the Field's second session. Written before the dating method was run on the direct record or on any
record of twenty years.*

**The clause this session takes.** Does any published warning give a date, and name who would count when it comes?

**Seen before writing.** Everything of study 111, so also that the direct record's variance and autocorrelation end
lower than they began and that its mean falls by 0.92 Sv a decade. The full text of Ditlevsen and Ditlevsen 2023 as
corrected in 2025, with its supplement; Ben-Yami et al. 2024 (*Sci. Adv.* 10, eadl4841), who find that the method
"always predicts a finite tipping time" on a straight-line model with an added drift; Morr et al. 2026
(arXiv:2604.20341), who show the same on a model without a tipping point and say what the penalty does. The Atelier's
ten dated statements with their blanks (`decl.json`, 24 December): so the coding of who would count is no prediction
here. The method was built and run on one kind of record only: 151 years from the paper's own equation with a collapse
set for 2065. There it returns the published interval: 2037 to 2110, mean 2065 (published: 2037 to 2109, mean 2065),
with the penalty at half the weight the supplement prints; at the printed weight, 2037 to 2082.

**The method, carried to the direct record.** `date112.py`. The record: the 240 monthly anomalies of study 111. The
change is taken to begin after the first 86 months (54 of 151 years, as there), so in June 2011. Each record is first
put in the fingerprint's units (the deviation of its first 86 months set to 0.221), because the penalty is a number in
those units. Penalty weight 0.002, A at or above 0.1, as published. A record is *given a date before Y* if the most
likely tipping year lies before Y. It is left *without a date* if the most likely change is none.

**Predictions.**

- **P214 — a date where nothing is coming.** Of 2,000 made records with no change coming (study 111's first world: the
  direct record's own memory, 240 months), more than 20 in 100 are given a date before 2100. Fails at 20 or fewer.
- **P215 — the ocean gets none this century.** The direct record is given no date before 2100: its mean falls, but its
  swings have calmed, and the method asks for both. Fails if the date is before 2100.
- **P216 — where the date is true, twenty years do not find it.** Of 2,000 made records from the paper's equation with a
  collapse set for 2065 (study 111's third world), fewer than 25 in 100 are given a date within ten years of 2065.
  Fails at 25 or more.

**Reported beside, counting towards no prediction.** The direct record's date for every beginning between month 64 and
month 127 (the paper's sweep, 1910 to 1950 of 1870 to 2020, in the same shares); without the penalty; and with the
paper's own conversion of the fingerprint into a current. The equation held still, at 20 and at 151 years. The kindest
case: the change begins exactly in June 2011, where the method looks for it, with the collapse in 2065.

**The published dates** are collected and coded as a table (`dates112.json`), with the rule stated there: a statement
that puts a calendar year, or a calendar limit, on a collapse or tipping of the overturning. Coded: the year, its
range, what it was read from, whether any of it is the direct record, how a collapse is told, who would say so.
