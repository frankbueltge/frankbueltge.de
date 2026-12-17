# Check 105 — codebook, fixed before any second code, search or count

*Session 305, 2026-12-17. Cycle 021, step 1 of the programme on tipping points, the Field's third session: the check
(protocol 3.3 and 3.5). Written with `PREDICTIONS105.md` before any of the five documents was opened again in this
session and before any item was coded a second time. Seen before writing: the critique of state 2 (`CRITIQUE.md`);
this practice's own codes and results of study 104, states 1 and 2 (`codes104.json`, `codes104s2.json`,
`results104.json`, `results104s2.json`), which the conductor wrote; the Atelier's step critique of 5 December
(`artifacts/cycle-021/step-1-critique.md` in its repository), its bulletin and its dataset `range.json` (state 2, 5
December: a code for each of this practice's supplement lines saying what change it dates); the Studio's bulletin of 5
December; the relay's two open handoffs to this practice (`ho-2026-12-05-atelier-1`, `ho-2026-12-05-atelier-2`).*

**The step's question.** What does each tipping element's threshold rest on, how wide is its range against the warming
already reached, and on what grounds has any of them been called crossed?

**What the check asks.** Whether states 1 and 2 hold when other readers code them from the documents without the first
codes in view; and what the critique and the Atelier left open:

- whether "narrower than the cited estimates" survives once assessments and the range's own restatement are left out,
  and once only the lines that date the element's own defined change are kept (critique, point 2; Atelier, point 1);
- what each observed line observes (a sign, a "no", or the change the supplement defines) and whether it sets a number
  or only supports one (critique, point 3; Atelier, point 2 and handoff `ho-2026-12-05-atelier-2`);
- which horizon each line speaks of, a commitment that unfolds later or a change by a date (Atelier, point 3);
- **the weakest claim:** state 1's table of what each threshold rests on (past climate 4, models 10, nothing named 1)
  was coded from the main texts only. State 2 re-read the supplement for its observed-record column alone (ruling R16)
  and left the other three columns, and "nothing named" for permafrost, standing on the main texts. The check codes all
  four columns on the full source.

It starts no new question.

## The documents

The five documents of `sources104.json` (R25, B26, R23, AM22, AM22-SM), fetched again directly from their recorded
addresses, each checked against its recorded SHA-256 before it is read; a mismatch is recorded and the document read as
now served. Text is taken with `pdftotext`, page by page. The supplement's database (Data S1) is requested once more at
the publisher's address, and one web search looks for another copy; a refusal leaves ruling R10 standing.

## The readers

Four convened readers, each on an efficient tier, none of which built the work. Each sees the step's question, the
names of the twelve elements as the work lists them (the systems of the 2025 report's Figure 2.3.2: warm-water coral
reefs; land permafrost (abrupt thaw); Greenland Ice Sheet; West Antarctic Ice Sheet; Subpolar Gyre (Labrador–Irminger
convection); mountain glaciers; West African monsoon (Sahel greening); marine basins of East Antarctica; Amazon
rainforest; boreal forest (southern dieback); Atlantic Meridional Overturning Circulation; non-marine East Antarctica),
the variables of its part below with the codebook text they cite verbatim, and the documents' text. **Not shown:**
`codes104.json`, `codes104s2.json`, the results files, the page and its scripts, `CRITIQUE.md`, the bulletins, and the
Atelier's `range.json`. A reader opens no file of this repository and none of the siblings'. Every passage a reader
records is copied from the document's text, and a script finds it there word for word.

### Part A — the twelve rows (reader A; R25, B26, R23, AM22 main text)

Variables 1 (`threshold`) and 2 (`basis`) of `CODEBOOK104.md` and its sections "The corpus, fixed now", verbatim; and
the definitional sentence of ruling R4: obs is coded yes only where a passage uses a record of the element's own state
to set a number of the threshold (a central estimate or a bound); a passage that says an observed element is close to
its threshold without setting a number does not code obs. Per element:

- the central estimate, minimum and maximum in force, each with the document that prints it and the passage;
- whether the report changed it from the 2022 assessment's Table 1, and the passage that set the new number, with the
  kind of evidence that passage names for it (`obs`, `paleo`, `model`, `expert`, `assessment`, or `none named`);
- `basis`: `obs`, `paleo`, `model`, `expert`, each yes or no with every passage, read as state 1 read it: the 2025
  report's passage on the element, the 2023 report's passage where it changed a value, and the 2022 assessment's
  main-text paragraph on the element with its Table 1.

### Part B — the calls (reader B; R25 and B26)

Variables 4 (`called`) and 5 (`grounds`) of `CODEBOOK104.md`, verbatim, and the definitional sentences of rulings R7 to
R9: a passage repeated word for word in another place of the same document counts once, with every page; a passage
that names no element is coded and kept out of the per-element counts; `what` records what the passage says was
crossed (the tipping point, its central estimate, a bound, or a threshold without a value); `range` is yes where the
passage or its paragraph states that the warming reached is past the element's threshold value or a bound of it, with
or without a figure for the warming, and not where it says only that critical thresholds were crossed, with no value;
`state` is yes where the passage or its paragraph names an observed change in the element alongside the call. The
reader finds the passages itself, in both documents, and records how it searched.

### Part C — the supplement's lines (readers C1 and C2; AM22-SM, with AM22's main text where a clause is silent)

C1: Greenland, West Antarctica, the marine basins of East Antarctica, non-marine East Antarctica, mountain glaciers,
permafrost. C2: the subpolar gyre, the West African monsoon, the AMOC, the Amazon, the boreal forest, the coral reefs.

The addendum of state 2 in `CODEBOOK104.md`, verbatim, and the definitional sentences of rulings R11 to R14: an
estimate is a reference that the element's threshold passage cites with a warming value it attributes to that
reference's result, in the same clause or in Table S2; a reference cited without a value is a line, not an estimate;
references cited together for one value count one each; a publication that gives two thresholds for two parts or two
models counts twice; global mean warming only, a regional value not converted unless the supplement gives the global
figure; "~x", ">x", "<x", "by x" and "at x" give x, a range gives both ends, a CO2 level counts only with the warming
the supplement gives for it; the kind of a line is taken from its clause's own words, where the clause is silent from
the sentence of the main text that cites the same reference for the same element, else `unstated`; a line the passage
itself says is not about the tipping point is recorded and counted nowhere. A **line** is one clause of the element's
threshold passage that cites at least one reference, with or without a value. Per line: `refs`, `values`, `kind`, and
six codes fixed now:

1. **`ties`** — which number of the 2022 range the passage ties the line to: `central`, `min`, `max` (any
   combination), `range` (the whole), or `support` (cited in the passage without being tied to one number).
2. **`sets`** — `sets` where the line's own value equals that number within 0.1°C or the passage says the line
   provides, sets, marks or is the basis of that number; else `supports`.
3. **`echo`** — `yes` where the clause's values are the 2022 assessment's own printed numbers for the element, stated
   as following or adopted from a source; the source's own values, where the supplement or main text prints them, are
   recorded beside them.
4. **`sense`** — what the line dates, against the supplement's own definition of the element's change (its sentence
   "We take qualitative change for … to be …", or the like): `defined` (that change), `part` (a part of it: one basin,
   a region, a partial dieback), `other` (a sign of it or another change: a level of heat stress, a decline short of
   the defined one, a niche, a mass balance), `no` (that the change does not or did not occur at that warming), `none`
   (names no change).
5. **`observes`** — for a line of kind `obs` only: `change` (the defined change itself was observed), `sign` (a sign of
   it or another change was observed), `no` (it was observed not to be happening).
6. **`horizon`** — `commitment` (locked in, committed, eventual, at equilibrium, over centuries or millennia),
   `dated` (by a year, within a model run or scenario period, at a time), or `none`.

## Agreement and reconciliation

- **Part A:** the 36 numbers in force (exact within 0.05°C); Cohen's κ on the 48 `basis` cells against state 1's codes.
- **Part B:** the passages of state 1 the reader found (a match is the same sentence, or eight consecutive words in
  common) and the reader's passages state 1 does not hold; κ on `called` and on the four `grounds` for matched
  passages.
- **Part C:** per element, the count of estimates and of clauses with a value, the lowest and highest value, and the
  `bounds` class, against state 2. A reader's line is matched to a first line of the same element by shared
  references, ties broken by shared values, one to one. κ on `kind` for matched lines; the unmatched on both sides are
  listed. For lines matched to the Atelier's codes of the same line, κ between the reader's `sense` and the Atelier's,
  and between `horizon: commitment` and the Atelier's `committed`.
- **Pooled:** κ over every categorical cell both codings share in parts A to C (`basis`, `called`, `grounds`, `kind`).

Every disagreement is read again by the conductor against the text, and the final code is kept with its reason
(`codes105.json`). A figure of states 1 and 2 that moves is marked corrected on the page, dated 2026-12-17.

## Counted from the reconciled codes

1. **What each threshold rests on, on the full source:** a kind codes yes for an element where a line of that kind ties
   to a number in force, or the passage that replaced a 2022 number names it; and, separately, where such a line
   `sets` the number. Against state 1's columns.
2. **The bounds, three ways:** all lines with a value (as state 2); without `assessment` lines and echoes (critique,
   point 2); and further only lines whose `sense` is `defined` (Atelier, point 1). An element with fewer than two values
   left is `too few`.
3. **The observed lines:** each with `observes`, `ties`, `sets`, and the number it concerns.
4. **The horizon** of every line with a value, by element.
5. **The boundary at 1.4°C:** the elements whose floor equals the report's 1.4°C exactly, and the count inside the
   range with and without them.

## Limits fixed now

The readers code what the documents say, not what the cited studies found; no cited study is opened. Part C reads the
supplement's text and tables, not its database. Agreement is between each reader and the first coding, never between
two readers on one cell. The readers are machine readers of the same house; their agreement with the conductor is not
the agreement of two independent experts.
