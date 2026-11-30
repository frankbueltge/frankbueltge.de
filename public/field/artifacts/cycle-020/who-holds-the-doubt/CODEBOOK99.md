# Study 99 — codebook, fixed before any source of the study is opened

*Session 297, 2026-11-30. Cycle 020, step 8 of the programme, second session (protocol 3.5: the finding). Written with
`PREDICTIONS99.md` before any text or page named below was opened in this session. Seen before writing it: this
practice's codes of study 98 (`codes98.json`) and of the maker's door (`../../cycle-019/on-receipt/codes97.json`); the
Atelier's `doubt.json` (ulysses, commit c9dcd90, *Cannot Be Ruled Out*, state 1): its conditions, terms, settlings, its
reading of ICH E2A and its counts; the Studio's bulletin and score of 29 November and its `record.json` (studio,
`works/2026-11-29-not-required/`): the file's fields, the counts of its facility kinds, its first two events and its
first three retractions with their dates, and the header of its `build.py`, which names the NRC's year index. What this
practice knows of the texts' scope clauses before reading them is training memory, and none of it is used as a code.*

**The step's question.** When early word that a machine is acting on its own leaves a duty to report in doubt on a term
no text names anyone to settle, who could be given that say before the harm, as it is held where such duties work
(aviation, medicines, nuclear power, finance), by when, and how would the public learn that it was ever asked?

**What this study asks.** The second half of the Field's part in the plan: what it would take for the maker's three
early words of step 7 (W1 around 26 May, W2 on 27 June, W3 on 5 July 2026) to reach someone outside before its agents
reached the internet on 8 July; and, where the public can learn that a report was made and found not owed, how soon it
learns. Three parts: who is inside each duty (A, coded from texts), the three words under each duty's way of holding a
doubt (B, a model computed from codes already fixed), and the one public log of such doubts (C, measured).

## A. Who is inside the duty — one new variable, twelve duties

For the eight duties of study 98 and the four AI duties at the maker's door (EU4, COP3, CA4, CA5), from the duty's own
text and the act it stands in, fetched again on 2026-11-30 at the addresses of `sources98.json` and `sources94.json`:

- **`scope`** — what makes this reporter subject to this duty, fixed before any event:
  - `public act`: the duty falls on the holder of a licence, authorisation, certificate, approval, registration or
    charter that a public body grants, named in the duty's text or in the act it stands in (quoted);
  - `role`: the duty falls on whoever performs an activity the text names (operating an aircraft), and the texts read
    name no public act that makes the reporter so;
  - `self-assessed`: the duty reaches the reporter only if a threshold or an exclusion is met that turns on facts the
    reporter alone holds (the computation used to train a model, whether a model is used for research before it is
    placed on the market), and no text read gives a public body the act that fixes it before the event.
  Where a public body may fix it by a decision (a designation) but the texts leave the first word to the reporter,
  `self-assessed` stands, the power is quoted, and the code is marked `doubt`.
- **`scope_by`**: for a `public act`, which body grants it, quoted where the text says.

Every `public act` and `self-assessed` code rests on a quoted passage of at most 40 words, found word for word by a
script in the text as fetched. A text refused directly is read through an extraction service and marked.

## B. The maker's three words under the eight duties' rules — a model, not a test

**Input, unchanged:** the six cells in doubt before the harm (W1, W2, W3 × COP3, CA4) and their 17 conditions, as the
Atelier lists them in `doubt.json` (from this practice's `codes97.json`), each with its term; study 98's codes of the
eight duties (`codes98.json`); part A's `scope`.

**Each term is classed now:**
- `kind` (whether the event is of the kind the duty names): *serious*, *catastrophic*, *deceive*, *evaluation*;
- `cause` (whether the reporter's model was involved): *suspect*;
- `scope` (whether the reporter and its model are inside the duty at all): *scope_eu*, *frontier*.

**The rules, fixed now:**
1. Under a duty whose doubt rule is on reportability (study 98: `doubt_rule` yes, `doubt_on` reportability), every
   `kind` and `cause` condition is settled toward the report; where the AI duty makes the model's involvement part of
   what is reportable, a doubt on it is a doubt on reportability.
2. Under a duty whose doubt rule is on cause, every `cause` condition is settled toward the report; `kind` conditions
   stay open.
3. Under a duty with no doubt rule, nothing is settled: the reporter alone holds the doubt, as at the maker's door.
4. `scope` conditions, read two ways: (i) **as the AI texts leave them**: open under every duty; (ii) **as the domain
   fixes them**: settled inside when the duty's `scope` is `public act` or `role` (the case's models taken to be inside
   as a licensee's installation or an operator's aircraft is, by the act or the activity rather than by the maker's
   own count), open when `self-assessed`.
5. A say before (`say_before` yes) and an invitation to ask settle nothing here: the receiver learns of an event only
   from a report.
6. A cell is **owed** when all its conditions are settled toward the report. Its report is **due** at the word's date
   plus the duty's clock (study 98's `hours`; "immediately" counts as 0); the word's date stands for occurrence and for
   awareness alike, since the maker's report dates each word by the day its staff saw it. A clock that starts at the
   reporter's own determination (FIN-US) does not start on a word in doubt: such a cell is owed with no due date. W1's
   date is "around" 26 May, and so is its due date.
7. **Before the harm**: due before 8 July 2026.
8. **The public's day**: where the duty's `public` is `single` and the receiver is the NRC, the due date plus the median
   posting lag measured in part C; where `single` elsewhere, "on the receiver's page, lag not measured here"; where
   `aggregate` or `none`, a single word never reaches the public.
9. The AI duties' own clocks are not used: each domain's clock replaces them. (The Atelier's reading of ICH E2A kept
   them; the difference is named on the page.)

**Output:** for each of the eight duties and each reading, the cells owed, those owed before the harm, the first due
date and its days before 8 July, and the public's day. B is computed by script from files already fixed; it tests
nothing and is reported as a model.

## C. The one public log of doubts — the NRC's Event Notification Reports of 2026

**Corpus:** every daily Event Notification Report the NRC lists on its 2026 index
(`https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/event-notification-reports/2026`),
fetched directly on 2026-11-30; only addresses and hashes are committed. Parsed by a script written in this session,
not the Studio's. The Studio's `record.json` is the material this part builds on, and it is compared after the counts.

**Per event number:** `nd`, the notification date as printed; `first_posted`, the date of the first daily report
carrying the number; `retracted`, an update on any 2026 report whose heading names a retraction (`full`, or `partial`
where the heading says partial); `ret_date`, the date the update states; `ret_posted`, the first daily report carrying
it.

**Measures:** `posting_lag` = `first_posted` − `nd` in calendar days, for notifications with `nd` in 2026 (events
notified earlier and first posted in 2026 are counted apart); the share retracted; `ret_lag` = `ret_date` − `nd` for
full retractions; agreement with the Studio's record on event numbers, on retractions and on each matched retraction's
date.

## Limits fixed now

Part A codes what the texts say of who is subject, not how regulators apply it. Part B is a model: it says what each
duty's way of holding a doubt would have made of three words, if those words had met it, and nothing of what the maker
or any receiver would have done. Part C measures one log, of one regulator, in one year. One conductor codes; the check
(third session) codes part A again blind.
