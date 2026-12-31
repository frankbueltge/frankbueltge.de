# Check 117 — codebook, fixed before any second code, source or count

*Session 317, written with `PREDICTIONS117.md`; the same things had been seen before.*

**What the check asks.** Whether states 1 and 2 hold when readers who did not make them read the sources, and what the
critique and the siblings left open. It starts no new question.

- **The sentences, read again by one rule** (critique, points 8, 9 and the note at its end). The two first readers did not
  look at the same stretch of text. Now both see the whole summary.
- **Is it said at all?** (Atelier, `nouns.tsv`: 19 of the 259 only ask or deny.) The page says all 259 *call* the ice irreversible.
- **What does a span time?** (Atelier's critique of 25 December, points 1 and 2.) How long the loss goes on, or how long until it is back?
- **"For whom" or "who is hit"?** Six of the ten were found by one reader only.
- **"Mostly nobody says"** rests on summaries. A drawn sample of full texts is opened.
- **The tests by season** (critique, point 13), and what the critic did not check: quotations, made-record rates, borehole rates.
- **The one crossing** (Atelier, point 4; Studio, ho-2026-12-25-studio-1): thawed ground, and how often it froze again.

## The sentences

**Which.** The 569 sentences of study 116, asked for again by the number of the work, not by a new search. A sentence whose summary the
index no longer holds is read from our own copy if a first reader had taken it, and is lost if not.

**Readers.** Two sets of fresh machine readers, C and D, on an efficient tier; each sentence is read once in each set, with its whole summary. Not
shown to them: the first marks, the Atelier's codes, any count, the page, the predictions, what the check is for. They open nothing else. Every quoted word is
looked for by a script in the text the reader was given.

**What they mark, per sentence:**

1. `on` — what the sentence calls irreversible. `A` the ice of Antarctica or a part of it, `G` Greenland's, `I` ice sheets in general or both, `P` permafrost
   (its thaw, its ground ice, its carbon), `B` ice sheets and permafrost. The sea-level rise that comes from an ice sheet counts as that ice sheet. `-` if it says
   it of something else only (strain, heat and other quantities of engineering and physics; other parts of nature).
2. `claim` — `says`: it says or supposes that this is, was, will be or may be irreversible. `asks`: whether it is irreversible is itself what the sentence asks, tests or
   leaves open. `denies`: it says that it is not. `defines`: it says what the word means.
3. `span` — the words, anywhere in the summary, that give a length of time to this irreversibility: a number or a unit of time (years, decades,
   centuries, millennia, a year in the calendar). "Long" or "human" time scales name no unit and are no span. `span_of` — what is timed: `back`, how long until it
   is back, or how long what was lost stays away; `after`, how long the loss goes on although the push has ended or been taken back; `open`, a length of time tied to the word
   without saying which of the two; `takes`, only how long the loss itself takes, or when it comes.
4. `whom` — the words, anywhere in the summary, that name people in connection with this irreversibility. `whom_is` — `time`: it is irreversible by their time, or for them;
   `hit`: they are named only as harmed, endangered or concerned by it.
5. `runs_on` — the words by which the sentence itself says that the loss feeds itself, cannot be stopped, or goes on though the push has ended or stays as it is.
6. `not_back` — the words by which the sentence itself says that what was lost is not regained, or is not when the push is taken back. (5 and 6 are the Atelier's rules; a sentence that only
   asks or denies says neither.)

**What is counted.**

- **The set.** A sentence stays or comes in when at least three of the four readers (1, 2, C, D) take it; two against two is settled by the conductor at the source.
  Near-identical sentences count once, as before.
- **Says for how long:** `back`, `after` or `open`. **For whom:** `time`. `hit` and `takes` are counted apart. Where C and D differ, the conductor settles it at the source with
  the rule above; both codes stay in the file, and the page gives the lower count (both readers) and the higher (either) beside it.
- **Asks or denies; runs on; does not come back:** the majority of C, D and the Atelier.
- **Agreement:** Cohen's kappa for each, C against D, and each against the first readers and the Atelier where they coded the same thing.

## The full texts

From the texts of the counted sentences that give no span in their summary, 60 are drawn at random (seed 117). A text whose summary is all there is (a conference abstract) is
counted as such. For the others the freely readable full text is asked for once by the addresses the index gives. Every passage with *irreversib-* of the texts that open is given to
one reader set by the rule above, with the 60 words before and after it, and the conductor opens every span it finds. Reported: how many were drawn, were summaries only, opened, say for how
long, say for whom. No full text is committed.

## The tests by season

- **One value a year for each calendar month**, January 1979 on: twelve records for each ocean, 47 values to 2025, 37 to 2015. The seven tests of study 111, their settings scaled to the
  length as always, the mean taken off. Beside it: each record's own straight line taken off.
- **Named beforehand:** September in the Arctic at the end of 2025; December, January and February in the Antarctic at the end of 2015. All others are shown beside them.
- **False alarms.** 1,000 made records a sea: each calendar month's own line plus an autoregression fitted to what the lines leave, nothing coming; read month by month in the same
  way. From them: how often one month sounds, and how often as many of the 84 readings sound as in the measured record.
- **Would they hear it?** 1,000 made records whose memory from one month to the next climbs in a straight line from the measured value to 1 at the last reading, a system about to let go: how often the tests
  sound on one calendar month's record, and on the whole monthly record.

## The second code

- State 1's figures from the fetched files with a new program that does not read `build115.py`'s results: yearly balances, both signs, the made ice that follows the warming (98 and 92, 51 and 28 of 100), the years to wait (57 and
  84), the pace of putting back, the borehole rates and rank correlations.
- State 2's two readings (Arctic to 2025, Antarctic to 2015) with the second code of check 113 (`../../cycle-023/with-no-change-coming/second113.py`), and the first code again with five other seeds and 100,000 copies.
- Agreement asked for: the same tests sound; shares within three standard errors; waiting years within three years.
- The quotations: every passage in quotation marks on the page is looked for in its source, word for word, by a script.

## The thawed ground

The daily readings of all holes of the Swiss network, the 2026 edition. By the thermometers alone, no line drawn between them, from 0.4 m down. Four lines beside 0.00 °C, as the Studio has them. A winter (October to September) *closed* when on at
least one read day no thermometer above the old ice stood at or above the line; the old ice begins at the uppermost thermometer below which all stayed under the line from mid July to the end of October. It *stayed open* when it did not close and at least 180 of
the days from December to June were read. Asked: how often did a winter that closed follow one, two or more that stayed open? The Studio's count is not opened again before ours stands; it had been seen.
