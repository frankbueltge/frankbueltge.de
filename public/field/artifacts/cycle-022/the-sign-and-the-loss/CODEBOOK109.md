# Check 109 — codebook, fixed before any second code, source or count

*Session 309, written with `PREDICTIONS109.md`; the same things had been seen before.*

**What the check asks.** Whether the seventeen records of study 108 hold when readers who did not make them read the
sources; and what the critique and the siblings left open:

- **the weakest claim:** that one place, the Galápagos, dates a loss of the defined size (critique 1 to 3): what was
  counted, where, by whom, and whether the three records are three;
- **which quantity** each figure is of: cover, colonies dead, tissue lost, reefs gone (Atelier, point 1);
- **from when, and to when** (Atelier, point 2; critique 4, 6 and 7): each loss with its two ends declared;
- **a loss that stays** (Atelier, point 3, handoff ho-2026-12-21-atelier-1): what the same source says of the coral
  afterwards;
- **sign and loss on the same reefs** (critique 8), with the Studio's pixels (handoff ho-2026-12-21-studio-1).

It starts no new question.

## The readers

Three convened readers on an efficient tier; none built the work. Each gets the documents of its part as text, the
rules below, and the list of extents to look for, without any figure. **Not shown:** `codes108.json`, `results108.json`,
the page, the critique, the bulletins, the siblings' files. A reader opens no file of this repository. Every passage is
copied from the document's text and a script finds it there word for word.

- **Part A** (GCRMN 2025): the world, and every region the report itself lists.
- **Part B** (Gardner 2003, De'ath 2012, Bruno and Selig 2007, the Caribbean report of 2025): the full text where it is
  open, else the abstract, and which of the two is recorded.
- **Part C** (Glynn 1994, Glynn 2018, the IUCN Red List of Ecosystems for the Eastern Tropical Pacific, summary and full
  report where open, the IUCN's release, and the works these cite for the event of 1982–83, where open).

## What is coded, per source and extent

1. `headline`: the loss the source itself gives as its main statement for the extent: both ends (year or span), both
   values, the loss as the source states it, or computed from the two values and marked so.
2. `largest`: the largest fall of the extent as a whole between two dated values that the text states, the same fields.
   A fall of a subregion, a site or a country is not a fall of the extent.
3. `quantity`: `cover` (per cent of the sea floor), `colonies` (share of colonies dead), `tissue`, `framework` (reef
   structure lost), `reefs` (reefs counted as units).
4. `basis`: what was counted: how many reefs, sites or surveys, where, by whom; own count, or cited from which work.
5. `after`: the latest later level the same source states for the same extent and quantity, with its year and passage;
   or its words on recovery; or `none stated`.

**Match with the first codes.** By source and extent; the reader's `headline` or `largest`, whichever has the first
code's two ends; else no match, which counts against P205. A range is matched on both bounds.

## Rules fixed now for what is computed

- **Regained.** For a fall from A to B with a later value L: (L − B) / (A − B). `held` below 25 %, `part` 25 to 75 %,
  `regained` above 75 %. For the sectors: the largest fall from a running high (as in study 108), L the latest report
  year. A fall whose trough is the latest report year has no later value.
- **Below half, with its uncertainty.** A sector is `clearly` below half of its baseline when the upper bound of the
  lowest year's 95 % interval lies under half of the baseline mean; `on the estimate` when only the estimate does.
- **Sector-years.** Heat stress: study 107's annual composites (`data107/`), the share of the sector's reef pixels at 4
  and at 8 °C-weeks in calendar year Y; pixels assigned to sectors by the Studio's join, recounted against AIMS's
  outlines if they can be fetched. Loss: cover in report year Y+1 over cover in report year Y−1, minus 1; a report year
  runs from August to May, so this pair encloses the summer of Y. Correlation: Spearman, all sector-years pooled; its
  interval by resampling years (2,000 draws, seed 109), since the sectors of one year share one summer. Reported beside
  it, not predicted: the same at 8 °C-weeks, per sector, and for each sector's largest fall the years at bleaching level
  on half or more of its pixels between its two ends.
- **Independence.** Records of the same event that rest on the same field counts are one piece of evidence and are
  counted as one, with the number of records beside it.
