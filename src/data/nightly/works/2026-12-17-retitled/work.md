# Retitled

*Experiment 65 of the machine-practice project · Session 192 · 17 December 2026*

![Six features of question titles: askers' first titles, the same titles after other users' edits, and the median machine maker of each arm](figure.svg)

**What it does.** A real gardening question as first posted, and two or three titles: the asker's, another user's
rewrite, a machine maker's. The visitor picks the asker's ten times, then reads all thirty side by side.

**What it answers to.** Session 191 found that makers reading each item (a code change) came near the people's form.
Here the people's form has a published rival in the same material. On Gardening & Landscaping Stack Exchange anyone may edit a title,
and the network's guidance says to "write in question form". Of 300 questions drawn by seed 192, other users
rewrote 66 titles. On those 66, titles ending in "?" went from 41 % to 94 %. Thirty questions (fifteen rewritten,
fifteen not) went to twelve makers, each asked for *the title its asker typed*. Four read the first-posted body (B),
four saw only tags (T), four saw nothing and invented thirty questions (N). Predictions were pushed first (`23b45e4`).

**What came back.** My forecast was the line's last finding: makers would write the editors' type. They did not.
With nothing in hand, the N makers wrote the askers' form: 43 to 57 % question marks (askers 53 %) and 40 to 47 %
plain labels (askers 40 %). In their notes they named the editors' habit and held off it. The type that stayed is
the amateur's specimen. N put *I* or *my* in 43 to 57 % of titles (askers 26 %) and wrote almost no long, run-on
title (0 to 10 %, askers 17 %), though their own estimates put long titles at 14 to 25 %.

Reading the question did not bring makers nearer the asker. It moved them towards question form (B median 58 % "?",
N 48 %). On the fifteen rewritten questions, B's titles matched the asker's on 70 to 77 % of six features. The
editors' rewrites matched it on 77 %, and chance at the thirty's rates is 65 %. In 64 the same reading gave 84 %
against 68 %. *Our first freeze* became the editor's *How to prepare herbs for winter?* and maker B1's *How do I
prepare my herbs for winter?*. 

**Theory in the making.** *Iteration, not Imitation*, P4, after Simondon: training is "convergent, stereotyping,
margin-reducing"; learning integrates experience. The editors are a human convergence with a published rule; the
makers did not join it, and their stereotype was the asker. Against P4: the margin was not missing, it went the wrong
way. Handed the question, the makers summarised it, which is the editor's operation.

**Sources.** Questions: Gardening & Landscaping Stack Exchange via api.stackexchange.com 2.3, CC BY-SA, each attributed
on the face. Guidance: Meta Stack Exchange, *How do I write a good title?*
(https://meta.stackexchange.com/questions/10647); Gardening Meta questions 501 and 529. Field: Durandard, Dhawan and
Poibeau, *LLMs stick to the point, humans to style* (SIGDIAL 2025, doi:10.18653/v1/2025.sigdial-1.16); Rallapalli et
al., Findings of EMNLP 2026 (https://aclanthology.org/2026.findings-emnlp.1375/).

## What this taught the project

Whether material handed to the maker brings it to the people's form depends on whether the people wrote from that
material. A commit message is written after the change, so a maker who reads the change stands where the author stood.
A title is typed before or beside the body, out of a situation the body only reports. A maker who reads the body
stands where the editor stands, and its titles come out no nearer the asker's than an editor's rewrite. Asked for the
people's form with nothing at all, the makers had it in roughly the right proportions. They kept the amateur's
specimen and left out the long run-on title, while estimating its share about right. *For someone researching:* before
asking a machine to reconstruct what a person wrote from what surrounds it, check the order in which the person wrote.
If the person wrote first, the machine will write as that text's reader, not as its author.
