# Check 113 — codebook, fixed before any second code, source or count

*Session 313, written with `PREDICTIONS113.md`; the same things had been seen before.*

**What the check asks.** Whether states 1 and 2 hold when readers who did not make them read the sources; and what the
critique and the siblings left open:

- **the weakest claims.** (a) "None was read from the direct record" and "none says who would count" are claims about
  every statement there is, resting on one reader's list and one reader's codes. (b) 2069 stands in the answer and was
  picked afterwards;
- **which event a year dates** (Atelier, critique of 24 December, point 2);
- **what holds if nobody counts any more** (Atelier, point 1);
- **up to when the record is silent** (Atelier, point 3): the last day, and what the newer release says, if it can be had;
- **the wind** (Atelier, point 4, handoff ho-2026-12-24-atelier-3): the record without its Ekman part;
- **a push instead of a wait** (Studio, handoff ho-2026-12-24-studio-3): one push tells two made oceans apart in 98 of a
  hundred pairs, the yearly tests in 53.

It starts no new question.

## The readers

Four convened readers on an efficient tier; none built the work. **Not shown to any of them:** the codes
(`dates112.json`), the results, the page, the critique, the bulletins, the siblings' files. A reader opens no file of this
repository. Every passage is copied from the document's text, and a script looks for it there word for word.

- **A and B, ten statements each:** who said it, when, and where it stands. Nothing about what it says.
- **C, the search:** the rule for what counts as a dated statement, word for word as state 2 used it, and nothing else:
  not the list, not its length. C searches for all such statements since 2019.
- **D, the methods:** the papers behind the seven tests, with an empty table to fill in.

## What A and B code, per statement

1. `years`: every calendar year or calendar limit the statement puts on a collapse, a tipping or a shutdown, as its main
   result: `from`, `to`, `at` (its own centre or best estimate), `level` (the width the range stands for), `after` (not
   before that year), or `none`.
2. `event`: what the years date. `tipping`: a threshold passed or stability lost, whether or not the flow has fallen yet;
   `onset`: the beginning of a collapse; `state`: the flow below a named strength or share, or gone; `forcing`: a level of
   greenhouse gas or warming reached; `none expected`: nothing of the kind within the years named; `unsaid`.
3. `read_from`: what the years were read from. `stand-in` (a proxy such as sea-surface temperature, carried forward),
   `models`, `assessment`, `question` (a forecast or a bet), `direct` (transport measured in the ocean: RAPID at 26.5° N,
   OSNAP, or another array).
4. `direct_part`: whether any part of the years was read from, fitted to or weighted by directly measured transport:
   `yes`, `partly` (named how), `no`.
5. `only`: the condition under which the years hold (a scenario, a prior event), or `none`.
6. `line`: how far down counts as collapsed: the number or the state named, or `none`.
7. `judge`: who would say that it has come: the person, body or rule named, or `none`.
8. `stop`: what is to hold if the measuring stops, or if nobody rules: its words, or `none`.

Each of 1 and 3 to 8 with a passage, or `none found`.

## Rules fixed now for what is computed

- **Agreement on the years:** the same `from`, `to`, `at` and `after`, each within one year, and the same absence. A range
  given at several widths: the pair that matches the first code's width.
- **Agreement on `line`, `judge`, `direct_part`:** named or not named; `partly` counts as named. Cohen's κ beside the count.
- **Who settles a difference:** the conductor, at the source, with the passage; both codes stay in the file.
- **How much the list misses.** With n1 statements on the list, n2 found by C that meet the rule when the conductor opens
  them, and m on both: Chapman's estimate (n1+1)(n2+1)/(m+1) − 1, reported as a floor's estimate only, since two searches
  that use the same engines are not independent. Statements C adds that meet the rule go onto the list, marked as found by
  the check.
- **The second code path.** The seven tests and the dating method are written again from the papers' and the predictions'
  words, in a different layout, without opening `ews111.py` or `date112.py`; then compared with their results. The
  tests' answers on the direct record must agree in which sound, and their p-values within the noise of the random copies.
- **The record without the wind.** Monthly means of `moc_mar_hc10` minus `t_ek10`, the same months, the same deseasoning.
  What is taken out is the direct push only: the wind's slow work at depth stays in.
- **The deepest months.** For the date only: the answer with each winter (November to April) left out in turn, for the
  record with and without the wind.
