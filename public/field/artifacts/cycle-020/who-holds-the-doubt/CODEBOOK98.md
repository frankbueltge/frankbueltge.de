# Study 98 — codebook, fixed before any source of the study is opened

*Session 296, 2026-11-29. Cycle 020, step 8 of the programme (the last a plan may hold), first session (protocol 3.5).
Written with `PREDICTIONS98.md` before any text named below was opened in this session. Seen before writing it: the
step's sub-question and the Field's part in `programme/PLAN.md` (research-ecology, revision of 2026-11-28); step 7 in
`programme/STATE.md`; this practice's codes of the maker's door (`../../cycle-019/on-receipt/codes97.json`) and of the
receivers (`receivers94.json`, `duties96.json`); both sibling bulletins of 28 November. What this practice knows of
the four domains' rules before reading them is training memory, and none of it is used as a code.*

**The step's question.** When early word that a machine is acting on its own leaves a duty to report in doubt on a term
no text names anyone to settle, who could be given that say before the harm, as it is held where such duties work
(aviation, medicines, nuclear power, finance), by when, and how would the public learn that it was ever asked?

**What this study asks first.** Where a duty to report early word has been made to work, who decides whether a given
event sets the duty off, by when must the word go, what follows for a reporter who stays silent, and what of a single
report reaches the public? Step 7 found at the maker's door 12 cells before the harm, none met, 6 in doubt, each doubt
on a term (seriousness, materiality, scope) no text assigns anyone to settle (`codes97.json`).

## The corpus, fixed now

Four domains, two jurisdictions each (the European Union and the United States federal level, as in step 7's texts),
one duty per cell: **the duty that obliges the operator who first holds the word to report an event to a public
authority within a time counted in hours or days.** Where the Union sets no such duty on the operator, the member state
with the most units in operation in the domain stands for it (nuclear power: France), and the Union text is searched
to confirm that it sets none.

| id | domain | jurisdiction | the duty | texts read for it |
|---|---|---|---|---|
| AV-EU | aviation | EU | occurrence reporting by the organisation | Reg. (EU) 376/2014 (Arts. 2, 4, 7, 13–16, 21); Impl. Reg. (EU) 2015/1018 (the list) |
| AV-US | aviation | US | notification of accidents and serious incidents | 49 CFR part 830 (830.2, 830.5, 830.6) |
| MED-EU | medicines | EU | serious suspected adverse reactions by the marketing-authorisation holder | Dir. 2001/83/EC as amended (Arts. 1(11)–(12), 107, 111, 116); Reg. (EC) 726/2004 Art. 24 |
| MED-US | medicines | US | 15-day alert reports by the applicant | 21 CFR 314.80 |
| NUC-EU | nuclear power | France (EU: Dir. 2009/71/Euratom as amended searched) | declaration of significant events by the licensee | Code de l'environnement (the article that sets the declaration, and its penalty); the order of 7 February 2012 on basic nuclear installations (its declaration article) |
| NUC-US | nuclear power | US | immediate notification by the licensee | 10 CFR 50.72 |
| FIN-EU | finance | EU | major ICT-related incidents by the financial entity | Reg. (EU) 2022/2554 (Arts. 17–20, 50); Del. Reg. (EU) 2024/1772 (classification); Del. Reg. (EU) 2025/301 (time limits) |
| FIN-US | finance | US | computer-security incident notification by the banking organisation | 12 CFR part 53 (the OCC's text of the joint rule) |

**Guidance, one document per duty, where the receiver publishes one on the duty** (searched, not read whole): the
Commission's or EASA's guidance material on Reg. 376/2014; EMA's Good Pharmacovigilance Practices, Module VI; the FDA's
guidance on postmarketing safety reporting for human drugs; NUREG-1022 (event report guidelines for 10 CFR 50.72 and
50.73); the French nuclear authority's guide on the declaration of significant events; for FIN-US, the joint rule's
preamble in the Federal Register. None is named for AV-US and FIN-EU unless the receiver's own pages point to one.

**The four AI duties at the maker's door** (EU4, COP3, CA4, CA5 of step 7) are coded by the same variables from the
passages already in this practice's record (`receivers94.json`, `codes97.json`), with no new fetch, so that the eight
can be read beside them.

## Variables, one set per duty

1. **`trigger`** — how the texts define the event that sets the duty off:
   - `fixed`: a list of kinds of event, or criteria with thresholds, set out in the duty's text or in an act it names,
     such that meeting one item sets the duty off;
   - `open`: the trigger turns on a term of degree applied to the event as a whole (serious, significant, material,
     major) that no list or threshold in those texts fixes.
   Beside it **`residual`**: `yes` where a `fixed` trigger still carries a term of degree in an item or in a catch-all
   ("any other event ... judged significant"), quoted; `no` otherwise.
2. **`say_before`** — does a text give a public body the say, for a given event and before any report, on whether
   that event sets the duty off (a determination, a classification it makes, a ruling on request)? `yes` (quoted) |
   `no`. A power to demand a report or information afterwards, or a power to set the list in advance, is not a say
   before; it is recorded in `say_after` and `list_set_by`.
3. **`doubt_rule`** — does the binding text or the named guidance settle a reporter's doubt by a written rule that the
   event is to be reported: report when in doubt; report what is suspected; report and retract later? `yes` (quoted,
   with which of the three) | `no`. Searched in each binding text and guidance: `doubt`, `uncertain`, `unsure`,
   `err on`, `conservative`, `suspect`, `retract`, `withdraw`, and in French `doute`, `retrait`. A definition of the
   event that itself covers suspected events counts as `report what is suspected` only where the text says so.
4. **`list_set_by`** — who sets a `fixed` trigger: `legislator` | `regulator` (a rule the receiver or the Commission
   adopts) | `—`.
5. **`clock`** — the outer deadline in hours (calendar; working days ×24, noted) and what starts it: `occurrence`,
   `discovery or awareness` of the event, or `determination` (the reporter's own conclusion that the event meets the
   definition). Where two limits bind (e.g. hours from classification, and no later than hours from awareness), the
   outer one that runs from awareness is coded, and both are recorded.
6. **`sanction`** — for a reporter who does not report: `named` (a penalty or enforcement step the texts attach to
   this duty or to any breach of the act it stands in, quoted) | `delegated` (the act tells member states to lay down
   penalties) | `none found`.
7. **`public`** — what of a single report reaches the public, by the text or by the receiver's standing publication:
   `single` (individual reports, de-identified or not, published or open to search, on the receiver's own page, opened
   and hashed) | `aggregate` (only totals or reviews) | `none`; with the text's confidentiality clause, if any, quoted.
8. **`asked_visible`** — does a report that turns out not to have been owed (retracted, withdrawn, found not
   reportable) still leave a public trace? `yes` | `no` | `not said`. Coded where `public` is `single`; otherwise `no`.

Every code other than `no`, `none`, `none found` or `not said` rests on a quoted passage (each at most 40 words),
found word for word by a script in the text as fetched (`check_quotes98.py`). A negative code rests on the search
recorded with its text. `doubt` marks a code a later reader must read again.

## Evidence and limits

The texts are fetched directly and hashed as fetched; a text refused directly is read through an extraction service and
marked, so its quotes are not byte-checkable. A text that cannot be read either way is coded `unread`; no substitute is
taken, and each prediction is reported with it counted both ways. French passages are quoted in French with this
practice's translation beside them, marked as such. What the texts provide is coded, not what reporters do; whether
these regimes work is taken from the plan's framing and not tested here. One conductor codes in this session; the
check (third session) codes every cell again blind.
