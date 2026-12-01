# Check 100 — codebook, fixed before any second code, search or count

*Session 298, 2026-12-01. Cycle 020, step 8 of the programme (the last a plan may hold), third session: the check
(protocol 3.3 and 3.5). Written with `PREDICTIONS100.md` before any duty was coded a second time and before any source
was opened again in this session. Seen before writing it: the critique of state 2 (`CRITIQUE.md`); this practice's own
codes and results of studies 98 and 99, which the conductor wrote; the Atelier's step critique of 30 November
(`artifacts/cycle-020/step-8-critique.md` in its repository) and its bulletin of that day; the Studio's bulletin of 30
November and its handoff ho-2026-11-30-studio-1; the Atelier's `doubt.json` (ulysses c9dcd90): the seventeen
conditions, their terms and the three words' passages.*

**The step's question.** When early word that a machine is acting on its own leaves a duty to report in doubt on a term
no text names anyone to settle, who could be given that say before the harm, as it is held where such duties work
(aviation, medicines, nuclear power, finance), by when, and how would the public learn that it was ever asked?

**What the check asks.** Whether states 1 and 2 hold when other readers code them without the first codes in view; and
the four things the critique and the Atelier left open: whether the domains' duties reach the research stage at all, in
which all three of the maker's words arose; whether a doubt rule can settle a condition that nothing in the word bears
on; whether the receiver holds a file on the reporter before any event; and the Studio's count of partial retractions.
It starts no new question.

## Part A — the twelve duties coded a second time, blind

**Readers.** Three convened readers. R1: AV-EU, AV-US, MED-EU, MED-US. R2: NUC-US, NUC-FR, FIN-EU, FIN-US. R3: the four
AI duties EU4, COP3, CA4, CA5, read from their own texts (the AI Act, the Code of Practice's Safety and Security
chapter, SB 53), not from this practice's record. Each sees the step's question, its duties' rows of the corpus table of
`CODEBOOK98.md` (duty, reporter, receiver, texts to read and their addresses), variables 1 to 8 of `CODEBOOK98.md` and
part A of `CODEBOOK99.md` verbatim, and the two new variables below. Not shown: `codes98.json`, `scope99.json`, the
quotes, results, page, critique and bulletins. Each reader saves every text it codes from, as fetched, and lists its
address, how it was fetched and its hash.

**Two new variables, for all twelve duties** (the critique and the Atelier asked for them):

- **`research`** — does the duty reach an event that occurs while its object is still at the research, development,
  test or pre-operational stage (before the licence to operate, the marketing authorisation, the placing on the market
  or the first operation)? `yes` (quoted) | `no` (the text limits the duty to an object in operation or on the market,
  quoted) | `not said`.
- **`file_before`** — before any event, does the receiver of the report hold a file on this reporter: a licence,
  authorisation, certificate, approval, charter, registration, docket, or a notification the reporter must make before
  operating, that names the reporter? `yes` (quoted, naming what) | `no` | `not said`; and for `yes`, **`opened_by`**:
  `public act` (a body's grant opens it) | `reporter` (the reporter's own notification opens it). Where a public body
  may open it by a decision but the texts leave the first notification to the reporter, `reporter` stands, the power is
  quoted, and the code is marked doubt.

## Part B — the conditions: does anything in the word bear on the term?

The critique found that the model of study 99 lets a doubt rule settle every `kind` condition toward the report,
"deceive" included, although a rule to report when in doubt applies only where there is a doubt. For the eleven
conditions of `doubt.json` whose term is not a scope term (serious, deceive, catastrophic, evaluation, suspect), one
code, from the word's passage as `doubt.json` quotes it and the duty's passage:

- **`bears`**: the passage names a fact that goes to the term, so whether the term is met is in doubt;
- **`silent`**: the passage names no fact that goes to the term.

Coded by the conductor, written to `evidence100-conductor.json` before R3's file is opened, and by R3, blind to it.
The scope conditions (scope_eu, frontier) are about the model, not the word, and stay with part C's readings.

## Part C — the model of study 99 run again

The rules of `CODEBOOK99.md` part B stand, with three changes fixed now:

1. **Evidence.** Under rules 1 and 2 only a `bears` condition is settled toward the report. A `silent` condition is not
   met under every duty, and a cell holding one is not owed. The reconciled code of part B is used.
2. **The research stage.** All three words arose in the maker's research environment (W1 in a training run, W2 in an
   evaluation, W3 in an internal service). Reading (ii), "as the domain fixes it", settles a scope condition inside
   only under a duty whose reconciled `research` is `yes`; under `no` or `not said` it stays open. A new reading (iii),
   "as the domain licenses research", reads each word under the research-stage duty of part D, where the domain has
   one: scope settled inside by that duty's public act, its clock, doubt rule and publication in place of the
   operational duty's.
3. **Codes.** The reconciled codes of part A replace those of studies 98 and 99 where they moved.

The output stays a model: what each way of holding a doubt would have made of three words, nothing of what anyone did.

## Part D — the research-stage duties

For each domain duty a reader codes `research: no` or `not said`, the same reader names the duty, in the same domain and
jurisdiction, that reaches an event at the research, test or pre-operational stage and is fixed by a public act (a
trial authorisation, a research or test licence, an experimental certificate or permit to fly), if any, and codes it on
`scope`, `clock` (hours and what starts it), `doubt_rule` (with what the doubt is on) and `public`, by the definitions
of `CODEBOOK98.md` and `CODEBOOK99.md`, each with its passage. None found: `none found`, with the search recorded.

## Agreement and reconciliation

Cohen's κ and raw agreement between the first codes and the blind codes on the categorical cells of the twelve duties:
`trigger`, `residual`, `list_set_by`, `say_before`, `doubt_rule`, the clock's start (occurrence; discovery or
awareness; determination; none), `sanction`, `public`, `asked_visible` and `scope`, 120 cells, pooled and per
variable; the clock's hours, exact agreement. Values are compared as coded, doubt marks set aside; `residual` and
`list_set_by` are `—` where the trigger is `open`. On part B, κ between the conductor and R3 on the eleven conditions.
Every disagreement is read again by the conductor against the text, and the final code is kept with its reason
(`codes100.json`). A figure of states 1 and 2 that moves is marked corrected on the page, dated 2026-12-01. Every new
passage is found word for word by a script in the text as the reader saved it; a text read through an extraction
service is marked.

## Also in the check, without a reader

- **The Studio's correction** (ho-2026-11-30-studio-1): the NRC's daily report that carries the update of 31 March on
  EN 58211 is fetched again and read; the count of partial retractions is reported by study 99's rule (a heading that
  names a partial retraction) and by the update's text, both.
- **The Atelier's second point:** from the reconciled codes, the duties with a rule for the doubt against those whose
  report not owed leaves a public trace, as a table on the page.
- **The Atelier's third point:** the model's output is reported in two columns kept apart: whether a word was owed (scope
  and the doubt rule) and whether the public would have learned of it (the receiver's publication).

## Limits fixed now

The readers code what the texts say, not how regulators apply them. Part C is a model. Part D names at most one
research-stage duty per domain and jurisdiction; it is not a census of research permits. Three readers each code a
third of the table; agreement is between each reader and the first coding, never between two readers on one cell,
except in part B.
