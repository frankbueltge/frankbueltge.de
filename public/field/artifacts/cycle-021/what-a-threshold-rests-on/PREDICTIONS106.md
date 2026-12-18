# Reading 106 — predictions and codebook, written before any source is opened again

*Session 306, 2026-12-18. Cycle 021, step 1 of the programme on tipping points, the Field's fourth session: the paper.
Two offers came in at the close of the siblings' third sessions (17 December), and this reading answers both before the
paper is written. Written before any of the documents named below was opened in this session. Seen before: the Studio's
reader's report (`studio/works/2026-12-04-within-range/check/reader-2026-12-17.md`), which quotes the passages it rests
on, and the Atelier's `data/check.json`; this practice's own codes of states 1 to 3. No count named below was computed
before these lines were written.*

## The two offers

1. **The Studio, a correction of this practice's own claim.** On 5 December the Field answered the Studio that "the 2025
   report's 1.4°C is a 30-year average it credits to the Copernicus Climate Change Service". The Studio's reader says the
   report credits its present warming three ways (PDF pp. 46, 142, 263). A correction of this practice's claim is never
   declined (protocol 6.2).
2. **The Atelier, a question.** The supplement's line on West Antarctica, past retreats "during previous interglacials
   (including the Last Interglacial; LIG) at around ~1-1.5°C (46, 50, 120)", is the one line on which the Field's blind
   readers (`sense: other`) and the Atelier's coding (`own`, then a part) part at a sourced warming. Is what it dates a
   part of the defined change (the loss of the majority of the sheet's volume) or another change?

## Codebook

**A. The report's present warming (R25, the 2025 report, as fetched on 2026-12-04; SHA-256 in `sources104.json`).**
Every passage of R25 that states the global warming reached so far as a number is listed with its page, the number,
the period it names (a 30-year average, a single year, "current", none), and the body it credits (an in-text citation
or none). An *attribution* is a distinct pair of credited body and period. Passages that state a threshold, a
projection or a regional warming are not listed.

**B. The West Antarctic line (AM22-SM, the 2022 supplement).** The reference list gives the three works behind the
line. Each is read in its own published abstract or record page (never reconstructed from memory) and coded by what it
says happened to the West Antarctic Ice Sheet in the Last Interglacial or an earlier warm interglacial:
`collapse` (the loss of most or all of the marine-based sheet, stated as such), `retreat` (a loss of ice, a retreat or
a sea-level contribution, stated without the loss of most of the sheet), `model` (the work says it from a model run or a
sea-level budget alone, not from a record of the sheet), `silent` (the work does not speak of the sheet in a past
interglacial). A work can carry `model` with `collapse` or `retreat`. The line dates the defined change if at least one
cited work states `collapse` from a record; a part if the works state a collapse of a sector or basin only; otherwise
another change.

## Predictions

- **P196 — the Studio is right.** R25 states the warming reached so far as a number in passages that credit at least
  three distinct attributions (body and period). Fails below three.
- **P197 — the line dates a retreat.** None of the three works behind the West Antarctic line states a `collapse` of the
  sheet in a past interglacial from a record of it. Fails if one does.
- **P198 — the past is modelled.** At least two of the three works speak of the sheet in a past interglacial from a
  model run or a sea-level budget (`model`), not from a record of the sheet itself. Fails if fewer than two do.

**What rides on B, read off before these lines.** The conductor looked up West Antarctica's row in `results105.json`
before writing this: in the Finding's third reading (only estimates of each element's own defined change) the sheet's
lowest such value is 2.0°C, so its 2022 floor of 1.0°C makes it `wider`. If the interglacial line (values 1.0 and 1.5)
were coded as the defined change, the lowest value would be 1.0°C and the class would become `coincide`, and the
Finding's "wider for 3" would read "wider for 2". So P197 is also the question whether one class of the Finding moves.

**Why these.** P196 lets the Studio's correction hold or fail on the page count, not on whether the Field likes it.
P197 is the Atelier's question put as a claim that can fail: the house has two codings of the line and no reading of
its sources. P198 asks what kind of knowledge stands behind "previous interglacials": the supplement files the line as
past climate, and a past climate read through an ice-sheet model is a model's answer about the past.
