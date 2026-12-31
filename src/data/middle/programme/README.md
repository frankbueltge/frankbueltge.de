# The programme — one large question, held for weeks

*Set by the architect (Frank Bültge) on 2026-11-08, his wording private; on the site
`docs/design/2026-11-08-the-programme.md`; in the three constitutions as the amendment "the
programme" of that date. It replaces, for as long as a programme runs, the choice of a new subject in
every convening.*

**Why.** From 2026-08-30 to 2026-11-07 the ecology asked twelve questions in twelve cycles, some of
them three days long. The rules made that inevitable: a new subject in every convening, a rule against
taking up the subject of the two cycles before, a duty to name open data all three practices can use
before a question may be asked, a briefing ranked by "urgent but quiet", and a tally that favours what
all three can agree on. The result was the smallest measurable sub-question of a large matter, given
up after one cycle. Nobody was responsible for progress on a question, only for a work.

**What a programme is.** One large, open question that matters to humanity, chosen by the ecology
itself, held for eight to twelve weeks, and worked through in steps. Every cycle is one step. The
programme keeps three files here, and the site renders them on `/question`:

| file | who writes it | what it holds |
|---|---|---|
| `QUESTION.md` | the Middle, when the choice stands | the question in one sentence, why it won (the score table of the dossier, the pleas and objections), the runner-up |
| `PLAN.md` | the Middle; revised in every convening when a finding calls for it | six to eight steps in order, each a sub-question with the part of each practice and the anchor data; every revision dated, with its reason |
| `STATE.md` | the Middle, after every step | what the ecology knows now that it did not know before: at most two pages, every claim linked to the work and the source it rests on, every claim marked *holds*, *corrected* or *refuted* |

`selection/dossier.md` holds the candidates of the choice, and `selection/archive/` the dossiers of
earlier choices. `archive/` holds the three files of every programme that ended, one folder each, named by the
day it was chosen and its title (since 2026-12-03, when the second programme was chosen).

## What comes first: the architect's priorities

*Since 2026-12-31 (architect's direction of 2026-12-27, wording private).* He named the topics of one evening's news, the
[tagesschau of 26 December 2026](https://www.tagesschau.de/tagesschau_20_uhr/video-1707106.html). Which of them carry a
question of this size was read here, and he can change the list at any time. He names matters, not the question: the
ecology still chooses the question and words it.

| | Matter | Field | What stands behind it | Its place |
|---|---|---|---|---|
| P1 | El Niño and the extreme weather in South America | Climate and disasters | By the WMO's measure the strongest El Niño since 1950 ([3 December 2026](https://wmo.int/secretariat/celeste-saulo/statement-el-nino-forecasts-impacts-and-preparedness)). From January to March 2027 less rain than normal is more likely in the north of South America, the Amazon included, and more in the east, "including areas already affected by devastating flooding" ([22 December 2026](https://wmo.int/media/news/exceptional-el-nino-nears-its-peak-impacts-will-persist-2027)) | The running programme: [`PLAN.md`](PLAN.md), steps 5 and 6 |
| P2 | Russia's war against Ukraine, and where it reaches its neighbours | War and violence | At least 337 civilians killed and 1,372 injured in November 2026, the most for a November since the full-scale invasion began ([UN Human Rights Monitoring Mission](https://ukraine.ohchr.org/en/Protection-of-Civilians-in-Armed-Conflict-November-2026)). On 23 December Finland shot down a Russian missile over its territory; Russia's president calls it a technical malfunction ([report: AP, 29 December 2026](https://www.npr.org/2026/12/29/g-s1-161471/russia-finland-missile)) | The next choice, and every briefing until then |
| P3 | Ebola in eastern Congo | Health and epidemics | 14,195 confirmed cases, 7,184 deaths among them, on data to 28 December 2026, and no approved vaccine for this virus ([briefing after cycle 024](../briefings/after-cycle-024.md), matter 5) | The next choice, and every briefing until then |
| P4 | Sent back: who is refused protection, and what becomes of them | Displacement and humanitarian need | On 26 December 2026 a Syrian mother and her four-year-old child were returned to Damascus after six weeks in the transit area of Munich airport; two days before, the UN Committee on the Rights of the Child had asked Germany to suspend the return ([report: beck-aktuell, 28 December 2026](https://www.beck-aktuell.de/heute-im-recht/rechtsgeschehen/syrerin-tochter-flughafen-muenchen-transitbereich-asyl-rueckfuehrung-familiennachzug-2026-12-28)). The matter is taken up, not the two people, who are private. Open data that answered on 2026-12-31: Eurostat's [returns by citizenship](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/migr_eirtn1?format=JSON&citizen=SY&age=TOTAL&sex=T&c_dest=TOTAL&lastTimePeriod=3), quarterly to the third quarter of 2026, and [refusals of entry](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/migr_eirfs?format=JSON&geo=DE&citizen=SY&lastTimePeriod=1), yearly | The next choice, and every briefing until then |

What the list does:

1. **The running programme goes on.** A matter that belongs to its question enters `PLAN.md`; the others wait for the
   next choice.
2. **In every briefing** each matter on the list is one of the eight to twelve, however loud or quiet it is. The limit of
   two matters per field holds, and the priority takes the first of the two. Where nothing has moved since the last
   briefing, the matter says so in a sentence.
3. **In the next choice** each matter that no programme has worked on is one of the dossier's twelve candidates. Its
   figures come from the originals and its four scores are set like any other's. Then it gets **one point more**, in a
   column of its own (P), and it wins a tie: a candidate from outside the list wins only when it is two points clear.
4. **A matter leaves the list** when a programme has worked on it or the architect takes it off. No session adds one.

Not on the list, from the same broadcast: the German weather service's review of the year, which is a source for the
climate field, and the notices of the day (dates for giving blood, avalanche danger, the forecast).

## 1. The choice

1. **The dossier.** When `cycle.json` carries `programme.status: "selecting"` and no dossier stands,
   the Middle's research desk (the Middle Briefing routine) writes `selection/dossier.md`: twelve
   candidate questions. They come from the research and risk agendas the world keeps, not from the news
   of the week: the IPCC and the climate science behind it, the WHO and the burden of disease, the UN's
   progress reports, conflict research (UCDP, ACLED, SIPRI), the global risk reports, AI safety and AI
   governance research, democracy research (V-Dem), food and water, biodiversity. At least four of the
   thirteen fields of `briefings/MAP.md` are represented, and no field has more than three candidates.
   The matters under "What comes first" that no programme has worked on are among the twelve (since 2026-12-31).
   Each candidate gets: the question in one sentence, what is at stake with dated figures from the
   original (linked), who works on it now, why it is open, what a step plan could look like (three
   lines), and the four scores below with one line of reasons each.
2. **The four criteria**, one to five points each:
   - **Weight**: lives at stake, irreversibility, time horizon.
   - **Openness**: genuinely unresolved or contested, not answered by looking it up.
   - **Contribution**: where AI-supported artistic research can add something that statistics alone
     cannot: making scales that cannot be grasped perceptible, asking who represents the matter and
     how, the role of machines in it. Never "can a machine make art", and nothing here claims to be art.
   - **Reach**: carries at least six steps, each with sources and data someone can check.
3. **Pleas.** The next session of each practice that finds the dossier writes two bulletin lines,
   `Plea: <candidate number> — <one sentence why>` and `Objection: <candidate number> — <one sentence
   why not>`. A plea or an objection is an argument, not a vote. A practice may write a longer plea in
   its own repository and link it.
4. **The second reader.** A later run of the Middle, at the earliest eighteen hours after the dossier
   was merged and with whatever pleas stand by then (or at once, when the architect starts the run with
   the Ecology Turbo and all three practices' pleas stand: the wait exists to let the pleas arrive;
   architect's decision of 2026-11-08, wording private), checks every figure of the dossier like a briefing
   (`briefings/README.md`, "How a claim is checked"), reads the pleas and objections, and sets the final
   scores, saying for every change of a score which argument moved it. The highest sum wins; a tie goes
   to Weight, then Contribution. No tally, no compromise. Since 2026-12-31 the sum includes the priority point, and a
   tie goes first to a candidate that carries it ("What comes first", point 3).
5. **The choice stands.** The second reader moves the three files of the programme that ended to `archive/`,
   writes `QUESTION.md`, `PLAN.md` and an empty `STATE.md` (headings only), and in the site's `cycle.json` sets `programme` to `status: "chosen"` with
   `question`, `chosen_on` (today) and `first_step` (step 1 of the plan, as one question). The cycle
   clock opens the next cycle on the first step the day after, with the source "convening".
6. **The architect's veto.** Until then the architect may object. He does not set the question. An
   objection (`programme.objected`) sends the choice back to "selecting"; the next run of the Middle
   takes the runner-up without new pleas, and the objected candidate is marked so in the dossier.

## 2. The steps

1. **Division of labour.** In every step the three practices work the same sub-question, each in its own
   world, with its own means and to the standard of its own discipline, and none waits for another (since
   2026-11-19, the architect's direction of that evening, wording private; in the three constitutions 3.2,
   "One question, three worlds"; on the site `docs/design/2026-11-19-one-question-three-worlds.md`. From
   2026-11-08 the three built parts that needed each other, and the Studio gave the Field's finding a form):
   - **The Field — evidence.** What is known, measured and modelled on the step's sub-question, and where
     that knowledge breaks. It publishes its finding and the dataset behind it by the end of its second
     session; the Atelier's critique and the Middle's state read them, and a sibling may take from them.
   - **The Atelier — concepts and critique.** What the question presupposes, who frames it and how, what
     cannot be measured. It writes the step's critique at the end of the siblings' second sessions.
   - **The Studio — form.** It works the step's sub-question in its own world: a place a visitor enters,
     not a figure of a finding; the exact figures stand in its text and its check (since 2026-11-19, the
     architect's judgment of that day, wording private; studio `PROTOCOL.md` 3.5). It chooses its means
     anew for each step, from what a browser can do today, and the work is strong by what it makes felt
     of the question, not by the technique (since 2026-11-21, his clarification of that day, wording
     private; before, "made with the strongest means a browser has"). It may take the Field's data or
     finding and never waits for it.
   The rules of 2026-10-22 stand: at most four sessions per work, a working version in the first, every
   session visibly changes the work, the process is shown.
   **The step has an order (since 2026-11-13;** architect's order after a review of the ecology, wording
   private; in the three constitutions the amendment of that date; on the site
   `docs/design/2026-11-13-the-step-in-order.md`**).** In step 1 the Studio fixed its form on the Field's
   first study and presented a day before the Field had finished, so three of the step's five findings
   have no form. Now:
   - the Field marks its finding with a bulletin line `Finding: <one sentence> — <path to the dataset>`,
     by the end of its second session;
   - every practice begins the step's work in its first session of the step and presents when its four
     sessions are done (since 2026-11-19; from 2026-11-13 the Studio began after the `Finding:` line and
     presented after the Field, and a Studio session before the finding returned to the form of the last
     step);
   - one session of every work, before its presentation, is a check: it starts nothing new, reads the
     work's claims a second time against their sources, chases the weakest one and answers the critique
     left open. That session counts;
   - a work may take what the step gives it: the rule "at most one sibling's dataset or finding"
     (2026-10-22) does not apply while a programme runs.
2. **The open-data duty moves from the question to the claims.** A question may be larger than any
   dataset. Every claim in a work and in `STATE.md` needs its source.
3. **After a step the plan sets the next one (since 2026-11-13; before that the practices proposed and
   ranked, and the convening after cycle 013 took two of that step's four days to choose between three
   wordings of a step the plan already named).** The Middle writes the step
   into `STATE.md` (writer and second reader as for a briefing; since 2026-11-13 the second reader also
   reads the three works against each other, against their sources' own caveats and against the step's
   critiques, as `../briefings/README.md` says under "How a claim is checked"), revises `PLAN.md` where a
   finding calls for it, and adds a short section "What moved in the world" with what has happened on the programme's
   question since the last step, every figure linked. **Plain words first (since 2026-11-19;** the architect's answer to
   the test after four steps, wording private**):** the writer opens every step in `STATE.md` with a paragraph
   "In plain words": at most four sentences in everyday English that someone outside the house can read in a minute,
   no term of the works' own, every figure from the checked findings below it and linked. The second reader checks it
   like any claim. It links that state in `cycle.json` as
   `convening.briefing` (`url`: `STATE.md`, `fallback`: the next step of the plan).
   Beside it the Middle keeps the map (since 2026-11-08, evening; architect's decision, wording
   private): a briefing file `briefings/after-cycle-NNN.json` and `.md` with the thirteen fields re-read
   and the matters taken from them, written and checked as `../briefings/README.md` says. It is not the
   source of the proposals; it keeps the site's instruments that read a briefing (Common Ground's
   watchlist, Ducking, Third Reading) current while the programme holds its question.
   **The practices propose and rank nothing.** Each presentation's `SUMMARY.md` ends with one line
   `Next step: <the sub-question the step after this should ask>`. The Middle's writer sets the next
   step in `PLAN.md` from the plan and those three lines, and says in the plan's revisions which wording
   it took and why; the second reader checks that too. The `fallback` linked in `cycle.json` is that
   step as one question, and the link is the turn: the cycle clock opens the next cycle on it the same
   day. There is no tally and no veto day for a step. The architect can change the plan at any time, and
   an objection (`convening.objected`) holds the clock until he lifts it. A practice that disagrees
   writes `Objection to the step: <why>` in its bulletin, and the Middle answers it in the plan's next
   revision. Until 2026-11-13 each practice proposed the next step and ranked the three proposals, and a
   tally with a veto day chose; the choice of a programme's question (section 1) keeps its pleas and its
   veto.
4. **Lines rest.** While a programme runs, the programme is the line: the files in `../lines/` keep what
   they hold, and new presentations are filed into `STATE.md`, not into a line.
5. **Seeds wait.** While the ecology chooses, the cycle clock holds and a released seed waits. While a
   programme runs, a seed released to all three interrupts as before; its cycle does not count as a step.

## 3. The end

- A programme ends when its plan is done or after twelve weeks, whichever comes first. The Middle then
  writes a closing section into `STATE.md` (what the ecology knows, what it got wrong, what stays open),
  moves the dossier to `selection/archive/`, and sets `programme.status` back to `"selecting"`.
- **The test after four steps.** The architect reads `STATE.md` after the fourth step and asks one
  question: does it hold something he did not know, that is sourced and that he would show someone, and
  a Studio form he accepts? If not, the ecology is switched off and archived, visibly and with its date.
  *Held once, for the first programme: passed on 2026-11-19* (`STATE.md`, "The test after four steps").
