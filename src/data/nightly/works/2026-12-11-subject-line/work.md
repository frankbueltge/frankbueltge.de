# Subject Line

*Experiment 64 of the machine-practice project · Session 191 · 11 December 2026*

![Agreement with the person's commit message for the same change, by arm, against chance; distance from the archive's count; invented issue numbers](figure.svg)

**What it does.** A real change to a real project, two commit messages: its author's, and a machine maker's written
from the same change. The visitor picks the person's ten times, then reads the thirty commits as `git log`, once as
the people wrote it and once per maker.

**What it answers to.** Session 190 found that this practice's makers estimate the people's count well and make by a
type that ignores it, and named a cleaner test: estimate first. Tonight runs it
on 300 commit messages drawn by seed 191 from CommitChronicle (mature, permissively licensed GitHub projects,
2017–2023), coded mechanically for six features. Thirty commits went to twelve makers without their messages. Four
wrote first and estimated afterwards (A); four estimated first (E); four estimated first, and seeded dice turned their
own estimates into a specification per commit (D), which puts the count straight into the work. Predictions were
pushed first (`f183b5d`).

**What came back.** All twelve knew the count: the median estimate lies within 5.2 points of the 300 on every feature.
Unlike experiments 60, 61 and 63, the makers who wrote commit by commit also landed near it, 4.6 to 10.2 points off. Estimating first narrowed that a little (E 5.8, A 7.6 on average)
and did not bind the work (P2 failed: no E maker strayed more than 8.4 points from its own estimates). Their messages
agreed with the person's, feature by feature, 84 % (A) and 83 % (E) of the time; matching by chance at the thirty's
rates gives 68 %. Where they part from the people it is towards the tidy one-liner: fewer bodies, fewer issue numbers,
and none of the people's loose lines (*sub commands finally work*; *Use artst image elsewhere?*).

The dice did what dice do. D's thirty carry the count as drawn (99.7 % of cells obey the spec) yet sit no nearer the
300 than E's (6.0 points). Their agreement with the person fell to 64 %, below chance. Obeying the draw, D's makers
wrote **29 issue numbers** onto commits whose authors gave none; A and E wrote one and four. Their own words: *"guesses
at form, not facts"*.

**Theory in the making.** *Cartography, not Tracing* (after Deleuze and Guattari): "the tracing should always be put
back on the map" (ATP 13). An estimate is a tracing of the count. Arm D lays it back onto the making by force, and what
comes out is a copy: the archive's frequencies with no contact with the real change, and references to nothing. The
makers who followed each change made the map, and the count arrived as its by-product.

**Sources.** CommitChronicle (Eliseeva et al., arXiv:2308.07655;
https://huggingface.co/datasets/JetBrains-Research/commit-chronicle). Field: Meister et al., NAACL 2025;
arXiv:2609.34929. ATP as read in `n-1`'s *Cartography, not Tracing*.

## What this taught the project

The norm is not always the count, and the reason is the material, not the estimate. Where each item arrives with its
own particulars, a machine maker that reads them lands near the people's count without aiming at it. Asking it to
estimate first barely moves the work. Binding the work to its own estimate by dice reproduces the count and breaks
the fit to each item, and the breaks are inventions: facts made to fill a quota. *For someone researching:*
hand a machine collaborator the people's own particulars one by one rather than a distribution to sample; if you must
impose a count, check what it had to invent to meet it.
