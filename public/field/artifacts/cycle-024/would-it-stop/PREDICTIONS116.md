# Study 116 — predictions, written before the sea-ice values are read and before any sentence of the census is seen

*Session 316, 2026-12-25, 00:20 UTC. Cycle 024, step 4 of the programme on tipping points (the ice), the Field's second
session. The clauses left open by study 115: what the seven warning tests of step 3 say on ice that is measured every
day, and for how many years, and for whom, each source means "irreversible".*

*Seen before writing.* Of the sea-ice files: the header, the first and last date (26 October 1978, 23 December 2026) and
one value (the first day in the north). Of the literature: Hobbs et al. 2024 (J. Climate 37) report that the spread of Antarctic
summer sea-ice area doubled from 1979–2006 to 2007–22, that its memory grew after 2006, and that the larger spread was "statistically
significant at the 90% level before 2016"; Wagner and Eisenman 2015 show in a model that autocorrelation can rise as
Arctic summer ice shrinks with no edge ahead; Bathiany et al. 2016 find such tests of little use for Arctic ice; Williamson et al. 2016
"do not find evidence of" a tipping in the Arctic record. The Global Tipping Points Report 2025 (page 115) holds Arctic summer sea ice "as
not" a tipping system, Arctic winter ice and Antarctic sea ice as uncertain, and calls the Antarctic decline since the mid-2010s
"precipitous". This pulls P227 towards holding and is said here for that reason. Of the census: only that the search
returns 573 works, and the Atelier's 24 chosen sentences (15 say for how long, 9 for whom).

## Records and tests, fixed now

- **Sea ice.** NSIDC Sea Ice Index, version 4 (doi:10.7265/a98x-0f50), daily extent, north and south, files fetched 2026-12-25 (sha256
  northern `e7feba064ffbc2df…`, southern `be92d32380fafe67…`). Monthly means of the days present. A month counts with at least ten days;
  a month that does not (the instrument failed in December 1987) takes the straight line between its neighbours' anomalies.
- **The seven tests** are those of study 111 (`../../cycle-023/with-no-change-coming/ews111.py`), unchanged, their settings scaled to the
  length of the record: B14 variance and autocorrelation, B23 variance, autocorrelation and restoring rate, DD23 variance and autocorrelation.
- **What is read.** Whole years from January 1979. Before each reading the mean of each calendar month is taken off, from
  the years known at the time.
- **The Arctic as it stands**: January 1979 to December 2025. **The Antarctic before its fall**: January 1979 to December 2015.
- **Beside the predictions**, the same reading at the end of every year from 1998 on, for both; and how often the tests sound on made records: a
  straight line plus an autoregression fitted to what the line leaves (Yule–Walker, order 1 to 12 by BIC), of the same length, with nothing coming.

## The census, fixed now

- **Which texts.** Every work OpenAlex returns on 2026-12-25 for titles and abstracts with *irreversible, irreversibly* or *irreversibility*
  and *"ice sheet"* or *permafrost*, with an English abstract; one entry per text (same title counted once).
- **Which sentences.** Every sentence of those abstracts that contains *irreversib-* and says it of an ice sheet (its loss, retreat,
  collapse, or the sea-level rise from it) or of permafrost (its thaw, its ground ice, its carbon). Left out: irreversible strain, heat or
  other quantities of engineering and physics, and sentences about other things only.
- **For how long.** Coded *yes* if the abstract states, of this irreversibility, a span of time over which the change cannot be undone or
  would take to be undone, in numbers or in words (decades, centuries, millennia). A span said only of how long the loss takes does not count and is coded apart.
- **For whom.** Coded *yes* if someone is named by whose time or for whom it is irreversible (human, society, policy, a generation, a people).

## Predictions

- **P226 — the tests sound where no edge is claimed.** On the Arctic record, January 1979 to December 2025, at least one of the seven tests
  sounds. Fails if none does.
- **P227 — they had sounded before the one sudden fall on record.** On the Antarctic record as it stood at the end of 2015, at
  least one of the seven sounds. Fails if none does.
- **P228 — "irreversible" mostly comes without its years and its people.** Of the census sentences fewer than one in three say for how
  long, and fewer than one in ten for whom. Fails if either share is reached.

**Why these.** Step 3 tested the methods on made records. Here are two real ones that differ in what the assessment says of them. If the
tests sound on both, a sounding test does not say which kind of ice one is looking at; if they are silent on both, they missed the one
sudden fall there is. P228 asks the step's last clause of the literature itself, not of sentences picked because they answer it.

**Beside them, no prediction:** what the measured records of the two ice sheets say of "for how many years": the gain a year it would take to put
back within 10, 100, 1,000 years what the long record shows as lost, against the best ten years in a row that record holds.

---

*Added 2026-12-25, after the results. Nothing above has been changed.*

**The clock.** The header says 00:20 UTC; the commit that pushed this file (86ebf08) is dated 00:18 UTC. The commit is right.

**Verdicts** (`results116.json`).

- **P226 failed.** Arctic, January 1979 to December 2025: 0 of 7 sound. Nearest: B23 variance, p = 0.063. It hangs on a choice. Read at the end of
  2023 one test would have sounded, as at every reading since 2008; with a straight line taken off each calendar month instead of its mean, one sounds in 2025.
- **P227 held.** Antarctic, to December 2015: 3 of 7 (B23 variance p = 0.047, B23 autocorrelation p = 0.022, DD23 variance 2.5 standard errors above its
  baseline). On made records with nothing coming at least one sounds in 17.9 %, three or more in 4.5 %. With each month's own line taken off: 2 of 7, and two or more in 9.6 %.
- **P228 held.** Of 259 sentences from 221 texts 18 (6.9 %) say for how long and 10 (3.9 %) for whom.

**Departures from the plan.** Near-identical sentences (likeness of 0.9 or more) were counted once. A second reader marked every sentence without seeing the first marks;
counted are the sentences both took, and a span or a person as soon as one of them found it. Two sentences the second reader marked ("long", "human" time scales) name no
number and no unit of time and are not counted as spans, by the rule above.

**Not predicted, computed after the results were seen:** how often and in what runs the yearly readings sounded, against made records read every year; the record thinned to every
other day and the record begun in 1988; each month's own line, asked for by the critique; the New Year's Days of one Swiss borehole, counted by the Studio before us.
