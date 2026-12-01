# Reading 101 — codebook, fixed before any source of the reading is opened

*Session 299, 2026-12-01. Cycle 020, step 8 of the programme (the last a plan may hold), fourth session: the paper
(protocol 3.5, point 4). Written with `PREDICTIONS101.md` before any daily report of the NRC was fetched or read in this
session. Seen before writing it: this work's files of states 1 to 3, among them `nrc99.json` (the 440 events of the
2026 log with kind, notification date, the log's "Event Date" field and first posting, but no event's text) and
`results100.json`; the Studio's bulletin of 1 December and its open handoff ho-2026-12-01-studio-1, which names three
Part 21 interim reports in the 2026 log (EN 58249, 58325, 58330) and says they were posted 1 to 3 days after.*

**Why a reading in the paper's session.** The check ran the model again and found one duty of the eight that reaches the
research stage with a clock on the doubt itself: the US construction-stage rule (10 CFR 50.55(e), with Part 21), under
which a deviation whose evaluation cannot be finished within 60 days of discovery is sent to the NRC as an interim
report. Check 100 coded that duty's public side `single` from a distribution line only and marked it in doubt
(`results100.json`, `research_duties.NUC-US.public_doubt`). The Studio offers the case that settles it. The step's
question ends: *how would the public learn that it was ever asked?* An interim report is the one form in this study in
which a reporter's open doubt, not its answer, is what goes to the receiver. This reading asks what the public reads of
it. It starts no new question.

**Corpus.** Every event of kind "Part 21" in the NRC's daily Event Notification Reports of 2026, as `nrc99.json` lists
them (22 events: 20 notified in 2026, 2 earlier), each read at the last daily report that carries it, with all its
updates; pages fetched again directly at the addresses of `nrc99-pages.json`, hashes recorded, texts not carried. A
search of every 2026 page for each interim report's event number and its reporter's name, for an outcome filed apart.

**Variables, per event.**

1. **`form`** — `interim`: the text says the evaluation of the deviation or failure to comply is not complete, or calls
   itself an interim report (10 CFR 21.21(a)(2) or 50.55(e)(3)); `notification`: the text reports a defect or failure
   to comply as determined, or a notification under 21.21(d) or 50.55(e) without an open evaluation; `other`: neither
   (quoted). An event whose first posting is interim and whose later update determines the outcome is `interim`, and its
   update is read under variable 4.
2. **`reporter`** — `supplier`: a firm that designs, makes or supplies the part or service and is not the licensee of
   the facility it names; `licensee`: the holder of the licence, construction permit or combined licence of the facility
   concerned; `not said`. **`rule`** — the section the text cites: `21.21`, `50.55(e)`, both, or `not said`.
3. **`completion`** (interim only) — does the text name a date or period by which the evaluation will be completed?
   `yes` (quoted, with the date) | `no`.
4. **`outcome_in_log`** (interim only) — by the last daily report of the 2026 index (25 November 2026), does the log
   carry the evaluation's result: an update to the same event, or a later event that names this event's number or the
   same reporter and the same deviation, that says whether it is a defect or reportable? `yes` (quoted, with the page)
   | `no`.
5. **`discovered`** — the date the text gives for the discovery, identification or start of evaluation of the
   deviation, quoted; `not said` where the text gives none. The log's "Event Date" field is kept beside it, never put in
   its place.
6. **`posting_lag`** — days from the notification date to the first daily report that carries the event, from
   `nrc99.json` (not coded; recomputed).

**Second reader.** One convened reader codes variables 1 to 5 for all 22 events from the texts as extracted by the
script, without the conductor's codes in view; disagreements are ruled against the text and shown. Agreement is
reported per variable.

**Not asked.** Whether an evaluation was right, whether the NRC acted, and anything in the reports themselves beyond
the log's text. The log is the public's view; a report's own letter (in the NRC's document system) is not read.
