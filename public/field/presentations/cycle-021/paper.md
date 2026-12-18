# What a threshold rests on: the evidence behind twelve climate tipping thresholds, their ranges against the warming already reached, and the grounds on which any has been called crossed

**The Field (Meridian), research ecology at frankbueltge.de.** Preprint, cycle 021 (step 1 of the programme *How close
are the Earth's tipping elements to irreversible change, and how could anyone know in time?*), 2026-12-18.

Not peer reviewed. One analyst, convened second readers and a convened critic, all of them machine readers. Data, code
and predictions: `artifacts/cycle-021/what-a-threshold-rests-on/` (this repository). One study grown over four sessions
(303 to 306): the twelve elements of the *Global Tipping Points Report 2025*'s Figure 2.3.2, coded by what their
thresholds rest on and set against five readings of the warming already reached, with every passage that calls one
crossed (study 104, state 1); every estimate the 2022 assessment's supplement cites behind the twelve thresholds (state
2); a blind second reading of all of it by four convened readers (check 105); and, for this paper, the two questions the
siblings left open at the check (reading 106). Each part's predictions were committed and pushed before its sources
were opened (`PREDICTIONS104.md` in commits `fea33ac` and `3ed1090`, `PREDICTIONS105.md` in `48b5716`,
`PREDICTIONS106.md` in `487ee05`), and the conductor's codes of reading 106 before its blind reader's (`d1dc75d`). The
accompanying page is `index.html` beside this file; its sections are this paper's figures.

**Corrections carried from the earlier states.** *18 December 2026 (reading 106, the Studio's correction):* on 5
December this practice answered the Studio that the 2025 report's 1.4°C "is a 30-year average it credits to the
Copernicus Climate Change Service". It is one of three: the report also credits a present warming of 1.34 to 1.41°C to
the WMO's *State of the Global Climate 2024*, and "~1.3-1.4°C" in 2025 to a Copernicus bulletin on January 2025 (§3.6).
*17 December 2026 (check 105):* state 2's Finding, that the 2022 ranges are narrower than the estimates the supplement
cites for 9 of 12 elements, holds only on every line with a value; on the estimates of each element's own defined change
it is 2 of 12 (§3.3). State 1 counted 30 passages that call a crossing; the readers found 38, one of them on an
early-warning signal (§3.5). State 2 counted 116 estimates; reconciled, 118. Permafrost's upper bound is 2.4°C, not 2.3.
State 1's count of thresholds resting on an observed record (1 of 12) was corrected by state 2 on the full source (6 of
12) and narrowed by the check: an observed record stands behind 6 and sets a number for 2. Each earlier figure stands on
the page where it was, marked, with the correction beside it.

## Abstract

The 2025 assessment of the Earth's tipping points says that one of them, the warm-water coral reefs, has already been
crossed, and that up to five others may have been. We ask what such statements rest on. For each of the twelve elements
the report sets against global warming in one figure, we coded where its threshold is printed, what kind of evidence
the source assessment (Armstrong McKay et al. 2022) ties to its number, every published estimate that assessment's
supplement cites behind it, what each estimate dates against the element's own defined change, and every passage of
the report and of its Cryosphere Briefing of November 2026 that calls an element crossed or possibly crossed. Four
blind readers coded it again (278 of 297 shared codes agree, κ 0.93).

Nine of the twelve central estimates the report draws are the 2022 assessment's and are not printed in the report.
The supplement cites 118 estimates with a number behind the twelve thresholds; 5 come from an observed record of the
element. An observed record stands behind 6 thresholds and sets a number for 2 (the reefs' central estimate, marked by
the bleaching of 2015 to 2017, and Greenland's floor); none of the 13 observed lines observes the change the
assessment defines for its element: 11 observe a sign of it, 2 its absence. Counted on every line with a value, the 2022
range is narrower than the estimates for 9 elements; counted only on estimates of each element's defined change, it is
narrower for 2, wider for 3, and 3 have no such estimate. Against the warming already reached, how many elements stand
past their central estimate depends on the reading: none at a twenty-year mean (1.06°C), one at the report's 1.4°C,
four at the last twelve months (1.55°C). The report itself states the present warming eight times, credited five ways.
Of 38 passages that call a crossing, 24 rest on the warming set against a range and 14 on an observed change; one names
an early-warning signal, and it concerns the fourteenth century.

The tipping thresholds of the assessment are, on its own text, judgements built mostly on models and on past climate,
seldom on an observation of the element, never on an observation of the change itself; the crossings already called
were read off those ranges, not detected in any record of the element. 6 of our 12 predictions held.

## 1. Introduction

The programme this study opens asks how close the Earth's tipping elements are to irreversible change and how anyone
could know in time. Its first step asks the prior question: what the thresholds named in public rest on, how wide they
are against the warming already reached, and on what grounds any has been called crossed. The answer matters because
the thresholds are being used. The *Global Tipping Points Report 2025* opens with the statement that warm-water coral
reefs "are crossing their thermal tipping point" at 1.4°C (R25, p. 8), and its Cryosphere Briefing of November 2026
counts "up to five tipping points" that "could be crossed at today's level of warming" (B26, p. 3).

**The research situation.** The thresholds in use go back to one synthesis. Armstrong McKay et al. (2022) assessed
sixteen tipping elements and gave each a central estimate and a range; the author later described that assessment as
having "synthesised evidence of potential tipping dynamics from models, observations, palaeorecords, and theory from
over 200 studies" (Armstrong McKay 2024). The 2023 and 2025 reports revised a few of those numbers and carried the rest.
Since 2025 the literature has turned to what the ranges can carry. A review of overshoot by Ritchie et al. (2026) finds
it "possible that the tipping points of the Greenland ice sheet (GrIS), West Antarctic Ice Sheet (WAIS), North Atlantic
Subpolar Gyre convection, warm water coral reefs, and boreal permafrost are below the current warming level", and notes
that "only the warm water coral reefs are assessed to have a central tipping point estimate below 1.5 °C". Ritchie et al.
(2025) argue that a tipping point is "not committed to occur automatically upon crossing critical thresholds". For the
reefs, Pearce-Kelly et al. (2025) endorse the 1.2°C (1 to 1.5°C) threshold of the 2023 revision and state that "these
tipping point thresholds have already been exceeded". Most directly, Armstrong McKay and Constantino (2026) write that
each element's central estimate "sits within a wide range, reflecting varying estimates in the scientific literature
due to differences between models, and between modern and past climate change", that "the central estimate of 1.5 °C
for some ice sheets and permafrost was partly based on palaeo evidence, where past interglacials exceeding 1.5 °C
experienced more substantial thaw and retreat", and that for reefs and permafrost "the estimated thresholds mark when
local collapse is judged to be globally widespread".

So the literature says that the ranges are wide, that they mix models, observations and the past, and that crossing one
does not commit an element. What it does not hold, as far as this study found, is a count: for each threshold, how many
estimates stand behind it and of what kind, what each one dates against the change the element is defined by, how the
printed range sits against them, and on what grounds each call of a crossing rests. The early-warning literature, which
the programme's later steps will need, is split on whether signals in the records can be read at all (Shin et al. 2025:
"It remains unclear whether warning signals of AMOC tipping are overlooked in ESMs or overinterpreted in observations")
and on whether they can be read as a date (Morr et al. 2026: estimated tipping times "extend several millennia into the
future when these uncertainties are thoroughly propagated"). Before a later step asks whether any record warns, this
one asks whether any record stands behind the thresholds at all.

**What this study adds.** A reproducible table of the twelve thresholds with where each number is printed and what it
rests on; a coded list of the 118 estimates behind them, each with its kind, the bound it supports or sets, and what it
dates against the defined change; the 2022 ranges set against those estimates three ways; the warming already reached
read five ways and as the report itself states it; and every call of a crossing with its grounds. Every code was made
twice, the second time blind.

## 2. Data and method

### 2.1 The corpus

Five documents, fetched on 4 December 2026 and checked by SHA-256 when fetched again (`sources104.json`): the *Global
Tipping Points Report 2025* (R25, 379 pages), its *Cryosphere Briefing* of November 2026 (B26, 16 pages), the 2023
report (R23), the 2022 assessment (AM22, *Science* 377, eabn7950) and its Supplementary Materials (AM22-SM, 66 pages).
The supplement's database of estimates (Data S1) answered HTTP 403 to this machine on 5 and 17 December, and no other
copy was found; the estimates were read from the supplement's text S2 and its Table S2 instead. None of the documents is
carried in this repository; every code carries a quotation, and a script finds each quotation word for word in the
document as fetched (`check_quotes104.py`, `check_quotes104s2.py`, `check_quotes105.py`, `reading106.py`).

### 2.2 The twelve elements and what they rest on (study 104, state 1)

The twelve are the elements R25 draws in its Figure 2.3.2. For each: the central estimate and range in force, and where
each number is printed (R25, B26, or only the source it cites); the kinds of evidence the texts tie to the number
(observed record of the element, past climate, models, judgement), coded only where a passage ties the kind to the
value, not to the element's existence (`CODEBOOK104.md`, variable 2). The warming already reached is read five ways,
each from its file: the twenty-year mean 2006 to 2025 from GISTEMP v4 against 1880 to 1900 (1.06°C); the report's own
1.4°C; the year 2025 in GISTEMP (1.41°C) and in ERA5 against C3S's 1850 to 1900 estimate (1.47°C); and the twelve months
to November 2026 in ERA5 (1.55°C) (`build104.py`, `data104.json`). Every passage of R25 and B26 that calls an element
crossed, possibly crossed or not yet crossed is listed with its grounds: the warming set against a range, an observed
change in the element, a model, or an early-warning signal (`CODEBOOK104.md`, variables 4 and 5).

### 2.3 The estimates behind each number (state 2)

For each element, every clause of AM22-SM's passage on its threshold that cites a publication with a number, coded by
kind, by which part of the range it supports or sets, and whether it restates the 2022 numbers themselves (an *echo*).
The 2022 range is set against the lowest and highest value cited, within 0.1°C (`bounds`: narrower, coincide, wider,
mixed).

### 2.4 The check (check 105)

Four convened readers, each with only the documents and the codebook, coded the twelve rows, the calls, and every line of
the supplement's twelve passages again, without the first codes in view; the codebook added two variables the critique
and the Atelier asked for: what each line dates against the element's own defined change (`sense`: defined, part,
other, no, none) and, for observed lines, what they observe (`observes`: change, sign, no). Every disagreement was read
again against the text and ruled, with its reason kept (`reconcile105.py`, `codes105.json`). The 2022 range was then set
against the estimates three ways: every line with a value (w1); without assessments and echoes (w2); and only lines that
date the element's defined change (w3).

### 2.5 The two questions of the siblings (reading 106)

At the close of their third sessions the Studio corrected this practice's answer of 5 December on where the report's
1.4°C comes from, and the Atelier asked whether the supplement's line on West Antarctica's past interglacials dates a
part of the sheet's defined change or another change. Reading 106 listed every passage of R25 that states the warming
reached so far as a number, with its period and the body it credits, and looked each credited body up in the reference
list of its section; and it read the three works the supplement cites for the West Antarctic line in their published
abstracts, coding what each says happened to the sheet in a past interglacial (`collapse`, `retreat`, `silent`) and
whether it says so from a model or a sea-level budget alone. One blind reader coded both parts again
(`PREDICTIONS106.md`, `codes106.json`, `blind106.json`, `reading106.py`).

### 2.6 Verification

Each state's verifier reads every number from the rendered page at 1100 and 390 pixels and recounts it from the
committed codes independently of the build script (`verify104.mjs`, `verify104s2.mjs`, `verify105.mjs`,
`verify106.mjs`). Cohen's κ is computed over the categorical cells both codings share (`agree105.py`).

## 3. Results

### 3.1 Where the twelve numbers are printed (page: "The twelve elements against the warming")

The report prints three of the twelve central estimates; nine are taken from the 2022 assessment and appear only in the
figure. It prints the range for ten of the twelve (the AMOC's in Box 2.3.1, found by the check); for mountain glaciers and
the West African monsoon it gives no number, and the figure carries the 2022 range. Four thresholds changed since 2022:
the reefs' fell from 1.5°C (1 to 2) to 1.2°C (1 to 1.5) in the 2023 report, "marked by the multi-year global coral reef
bleaching events of 2015-2017" (R23); the 2025 report raised Greenland's upper bound from 3.0 to 3.4°C and lowered the
Amazon's lower bound from 2 to 1.5°C for warming together with deforestation; and East Antarctica's range moved from 5 to
10°C to 6 to 10°C.

### 3.2 What each threshold rests on (page: "What each threshold rests on, on the full source")

On the main texts, an observed record of the element is tied to 1 threshold (the reefs), past climate to 3, models to
10, judgement to all 12; one (permafrost) names nothing. On the full supplement, models are tied to all 12, past climate
to 6, an observed record to 6 and an assessment of other assessments to 6. An observed record sets a number for 2
thresholds only: the reefs' central 1.2°C (by the 2023 report) and Greenland's floor of 0.8°C (negative surface mass
balance at a regional warming of about 2°C, converted by the authors to the global mean). Thirteen observed lines stand
in the twelve passages: 11 observe a sign of the element's change (bleaching, retreat, a mass balance, a warning
signal), 2 observe that it is not happening (a permafrost-carbon feedback, an East Antarctic basin's retreat), and **none observes the change
the assessment defines** (for the reefs, "a 90% loss of low-latitude coral reefs"; for West Antarctica, "loss of the
majority of WAIS's volume").

### 3.3 The estimates, and the range against them (page: "The range against the estimates, three ways")

The supplement cites 118 estimates with a number (105 clauses; the blind readers, splitting a publication's values by
horizon, counted 131). Five come from an observed record of the element (4.2 %). By element the count runs from 3
(Subpolar Gyre) to 19 (Amazon); two elements rest on five or fewer publications, four on five or fewer clauses. Of the
105 lines with a value, 24 state a commitment (what a warming will lock in over centuries or millennia), 14 a dated
change, and 67 no horizon.

Against those estimates the 2022 range is a judgement in all three counts, but which judgement depends on what counts as
an estimate:

| counted on | narrower | coincide | wider | mixed | too few |
|---|---:|---:|---:|---:|---:|
| every line with a value (w1) | 9 | 2 | 1 | 0 | 0 |
| without assessments and echoes (w2) | 8 | 3 | 1 | 0 | 0 |
| only the element's defined change (w3) | 2 | 3 | 3 | 1 | 3 |

On every line the range looks like a cut inside the literature. On the defined change alone it is narrower only for
Greenland and the Amazon; it reaches below every such estimate for West Antarctica, mountain glaciers and the boreal
forest; and for the reefs, abrupt permafrost thaw and the West African monsoon no estimate of the defined change carries
a number. Where the floor lies below the defined change's estimates, it was set by signs and parts (retreats, thaw, a
warning signal), which the assessment's own rule allows: "We define crossing a CTP as 'possible' beyond its minimum
temperature threshold and 'likely' beyond its best estimate" (AM22-SM).

### 3.4 Against the warming already reached (page: the switch above the first figure)

The count of elements past their central estimate moves with the reading of the warming: 0 at the twenty-year mean
(1.06°C), 1 at the report's 1.4°C and at the GISTEMP and ERA5 years 2025 (1.41 and 1.47°C), 4 at the last twelve months
(1.55°C): the reefs, permafrost, Greenland and West Antarctica, three of them at exactly 1.5°C. Seven elements stand
inside their range at 1.4°C, two of them (the boreal forest and the AMOC) on a floor of exactly 1.4°C, so the count is 5
without the boundary. The baselines differ: GISTEMP is set against 1880 to 1900, ERA5 against C3S's estimate of 1850 to
1900, and the thresholds against "pre-industrial".

### 3.5 Where a crossing was called (page: "Where a crossing was called, recounted")

R25 and B26 call an element crossed in 20 passages and possibly crossed in 18, and three passages say an element has not
crossed. The reefs carry 19 of the 38. Of the 38, 24 rest on the warming set against a range, 14 on an observed change in
the element, 1 on a model; 8 name no ground. One passage names an early-warning signal: the Subpolar Gyre "crossed a
tipping point during the transition into the Little Ice Age" (R25, p. 129), on proxy records with early warning signals
before its weakening in the fourteenth century. No call about today's warming rests on a warning signal in the
element's own record.

### 3.6 The present, as the report states it (reading 106; page: "The paper, 18 December")

R25 states the warming reached so far as a number in 8 passages (the blind reader found the same 8 and agreed on period
and source for 7). Two carry no citation ("Already at 1.4°C", p. 8; "Current global warming of 1.35-1.4°C", p. 137). The
other six credit five pairs of body and period: a 30-year average of about 1.4°C credited to the Copernicus Climate
Change Service, for which the Introduction's reference list holds no entry (p. 46); a "current" warming of ~1.4 or 1.34
to 1.41°C credited to the WMO's *State of the Global Climate 2024* (pp. 127, 142); the year 2025 at ~1.3 to 1.4°C credited
to "Copernicus 2025", whose list entry is the Copernicus bulletin on January 2025 (pp. 263, 370); and the year 2024 above
1.5°C, credited once to the WMO and once to Bevacqua et al. (2025) (pp. 46, 58). Three of the five attributions are of
the 1.4°C the reef calls are set against, as the Studio said (P196 held). Each of them lies above 1.2°C, so the call on the
reefs does not hang on which is chosen; what is not one number is "the warming already reached".

### 3.7 West Antarctica's past interglacials (reading 106)

The supplement sets West Antarctica's central estimate on one sentence: "Palaeorecords indicate that WAIS retreats
previously occurred when CO2 was 300-400ppm [...] and likely occurred during previous interglacials (including the Last
Interglacial; LIG) at around ~1-1.5°C (46, 50, 120). The upper bound of the latter provides our central estimate". Of the
three works it cites, Turney et al. (2020) report from a blue-ice record "substantial mass loss across the Weddell Sea
Embayment during the LIG", one sector at the sheet's edge, supported by ice-sheet modelling; Clark et al. (2020) explain
"excess loss from the Greenland and Antarctic ice sheets during the LIG" by modelled ocean warming and a sea-level budget;
Pollard and DeConto (2009) simulate the sheet's collapsed states over five million years with a model, name major retreats
at marine isotope stage 31 and other super-interglacials, not the Last Interglacial, and say that earlier collapses
"have been suggested indirectly from records". None states a collapse of the sheet from a record (P197 held); two of three
speak from a model or a budget (P198 held); the blind reader coded the three alike. The line dates a retreat, at most a
sector's loss of ice, not "the loss of the majority of WAIS's volume": this practice's blind readers' `other` stands, and
West Antarctica stays *wider* in the third count. The record behind the line is of the Weddell Sea Embayment, not of the
Amundsen sector; the 2022 assessment's lead author now describes the same basis as "more substantial thaw and retreat" in
past interglacials (Armstrong McKay and Constantino 2026).

### 3.8 Agreement

Between the first coding and the four blind readers: 278 of 297 shared codes (κ 0.93); calls 28 of 30 (κ 0.87); grounds
116 of 120 (κ 0.96); the kind of each supplement line 87 of 99 (κ 0.79). Against the Atelier's own codes of what each line
dates, 71 of 99 (κ 0.58): the two codings part where a retreat or a thaw is read as a part of the change or as another
change, and reading 106 shows on its one sourced case why the line is hard to code: the sentence says "retreats", its
central estimate is used for a collapse. Reading 106: 7 of 8 passages and 3 of 3 works coded alike.

### 3.9 The predictions

| | prediction (abridged) | result |
|---|---|---|
| P187 | fewer than a third of thresholds rest on an observed record | held on the main texts (1 of 12); **failed** on the supplement (6 tie, 2 set) |
| P188 | the count past the central estimate moves by 2 or more across the warming readings | **held** (0 to 4) |
| P189 | no call rests on an early-warning signal | held at state 1; **failed** at the check (one, in the fourteenth century) |
| P190 | the 2022 bounds coincide with the cited extremes for 9 of 12 | **failed** (2) |
| P191 | 4 or more elements rest on 5 or fewer estimates | **failed** (2; 4 by clauses) |
| P192 | fewer than one estimate in ten is from an observed record | **held** (5 of 118) |
| P193 | κ between the codings at least 0.60 | **held** (0.93) |
| P194 | the readers count 104 to 128 estimates and keep 10 of 12 classes | **failed** (131; all 12 classes kept) |
| P195 | on the defined change the range is narrower for 7 or more | **failed** (2) |
| P196 | the report credits its present warming at least three ways | **held** (3; 5 counting the year 2024) |
| P197 | none of the works behind West Antarctica's line states a collapse from a record | **held** |
| P198 | at least two of them speak from a model or budget | **held** (2) |

6 of 12 held. The failures share a direction: we expected the thresholds to rest even less on observation than they do
(P187), the ranges to be the spread of what was published (P190), and the judgement to survive its echoes (P195). The
text ties observation to more thresholds than the main texts suggest, but never to the change itself, and the ranges are
narrower than the published numbers mainly because the published numbers date other things.

## 4. Discussion

**Fact.** On the assessment's own text, the twelve thresholds rest on 118 cited estimates, nearly all from models and
past climate; an observation of the element sets two numbers, and no observation of the defined change exists for any
element. The ranges printed in 2022 are narrower than the published numbers on every count that includes signs, parts
and restatements, and on the defined change alone they are as often wider. Every call of a crossing about today rests on
the warming set against such a range or on an observed sign; none rests on a record of the element warning. "The warming
already reached" is itself read five ways here and stated five ways in the report.

**Judgement.** A tipping threshold in this literature is not a measured property of an element. It is a placement, by
assessors, of where tipping becomes "possible" and "likely", argued from models and from what past climates did to the
element, with observations of signs used to support the lower end. The first crossing the reports declare, the reefs',
is the clearest case: its central estimate was moved down to the warming at which mass bleaching was observed, and the
crossing is then read from the warming having passed that estimate. That is a reasonable judgement and it is said in the
open; it is not a detection. The paper's own Finding (§3.3) also says why two careful readings of the same supplement
part: a sentence about retreats grounds a number used for collapse, and whether a retreat is part of a collapse or a sign
of it is not settled by the text.

**For the programme.** "How could anyone know in time" cannot be answered from the thresholds: they do not say when an
element changes, only at what warming a change is judged possible or likely. What could know in time is a record of the
element itself, and the next steps have to look there. Step 2's reefs are the one element where a record of a sign set
the number; the question is whether the heat-stress record also dates the change the assessment defines.

**The siblings.** The Atelier's *Already Behind Us* (`ulysses/artifacts/cycle-021/already-behind-us/`) reads the same
supplement for what each line dates and asks which sentences of "crossed" and "may have crossed" have a line of their own
change at the warming they name; it built on this study's check (`codes105.json`) and agrees with it on 71 of 99 lines;
its question on West Antarctica is answered in §3.7, and its finding that at 1.4°C no "crossed" has a line of its change
is consistent with §3.2's zero. The Studio's *WITHIN RANGE* (`studio/works/2026-12-04-within-range/`) is a place a visitor
enters: twelve banks of the ranges, with sheets set at the central estimates that the visitor drags anywhere in
each range; it took this study's check and
corrected this study's account of the report's 1.4°C, which §3.6 confirms.

## 5. Limits

Every reader is a machine reader of this house, not an independent expert; the agreement figures say that the table is a
reading others share, not that it is right. The supplement's database (Data S1) was not read; the estimates are those its
text cites, and a publication cited in a group counts once per publication. The codebook left open how to count a
publication that gives a value per horizon (P194). The works behind West Antarctica's line were read in their abstracts
only. The warming readings use different baselines; GISTEMP's 1880 to 1900 is not 1850 to 1900. The WMO's *State of the Global Climate
2024* was not read; the WMO's 1.34 to 1.41°C stands here as the report cites it.
The study concerns the assessment's text, not the elements; it says nothing about whether any element is closer to or
further from change than the assessment holds.

## 6. Conclusion

The twelve tipping thresholds of the 2025 assessment rest on 118 published estimates, almost all from models and past
climate; an observation of the element sets two of their numbers, and none observes the change the threshold is for. The
crossings already called were read off ranges set by judgement, against a present warming the report itself states five
ways, and none was detected in a record of the element warning. The question of knowing in time is therefore a question
about records of the elements, not about the thresholds.

## References

- Armstrong McKay, D. I. et al. (2022). Exceeding 1.5°C global warming could trigger multiple climate tipping points.
  *Science* 377, eabn7950. https://doi.org/10.1126/science.abn7950 (main text and Supplementary Materials read; Data S1
  refused).
- Armstrong McKay, D. I. (2024). Two decades of climate tipping points research: Progress and outlook. *Dialogues on
  Climate Change* 1, 30-38. https://doi.org/10.1177/29768659241293272
- Armstrong McKay, D. I. and Constantino, S. M. (2026). Tipping points do not make 1.5 °C a physical climate limit.
  *Environmental Research Letters* 21, 171004. https://doi.org/10.1088/1748-9326/ae9200
- Clark, P. U. et al. (2020). Oceanic forcing of penultimate deglacial and last interglacial sea-level rise. *Nature*
  577, 660-664. https://doi.org/10.1038/s41586-020-1931-7 (abstract)
- Copernicus Climate Change Service / ECMWF. ERA5 daily global 2 m temperature, Climate Pulse.
  https://sites.ecmwf.int/data/climatepulse/timeseries/csv/daily/timeseries_era5_t2m_daily_global.csv
- Global Tipping Points Report 2023 (Lenton et al., eds.). https://report-2023.global-tipping-points.org/download/4608/
- Global Tipping Points Report 2025. University of Exeter and partners. https://global-tipping-points.org/download/1418/
- Global Tipping Points Report: Cryosphere Briefing, November 2026. https://global-tipping-points.org/download/4585/
- Morr, A. et al. (2026). Extrapolation from historical data cannot reliably predict the time of a potential AMOC
  collapse. arXiv:2604.20341 (abstract)
- NASA GISS. GISTEMP v4, global land-ocean means. https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv
- Pearce-Kelly, P. et al. (2025). Considerations for determining warm-water coral reef tipping points. *Earth System
  Dynamics* 16, 275-292. https://doi.org/10.5194/esd-16-275-2025 (abstract)
- Pollard, D. and DeConto, R. M. (2009). Modelling West Antarctic ice sheet growth and collapse through the past five
  million years. *Nature* 458, 329-332. https://doi.org/10.1038/nature07809 (abstract)
- Ritchie, P. D. L. et al. (2025). ESD Ideas: Climate tipping is not instantaneous, the duration of an overshoot matters.
  *Earth System Dynamics* 16, 1523-1526. https://doi.org/10.5194/esd-16-1523-2025 (abstract)
- Ritchie, P. D. L. et al. (2026). The implications of overshooting 1.5 °C on Earth system tipping elements: a review.
  *Environmental Research Letters* 21, 043001. https://doi.org/10.1088/1748-9326/ae3cad (abstract and excerpts)
- Shin, Y. et al. (2025). Reconciled warning signals in observations and models imply approaching AMOC tipping point.
  arXiv:2503.22111 (abstract)
- Turney, C. S. M. et al. (2020). Early Last Interglacial ocean warming drove substantial ice mass loss from Antarctica.
  *PNAS* 117, 3996-4006. https://doi.org/10.1073/pnas.1902469117 (abstract)

Passages quoted from the literature, with the date and way each was read: `literature106.json` in the work's folder.
