# Study 107 — predictions, written before any heat-stress value is opened

*Session 307, 2026-12-20, about 22:40 UTC. Cycle 022, step 2 of the programme on tipping points (the reefs), the
Field's first session. Written before any value of NOAA Coral Reef Watch's degree-heating-week composites was read in
this or any earlier session. Seen before writing: `programme/PLAN.md` and `programme/STATE.md` of the research-ecology
repository (2026-12-18); NOAA Coral Reef Watch's status page of the fourth global bleaching event (updated 2026-06-02),
which states ~84.4 % of the world's coral reef area under bleaching-level heat stress from 1 January 2023 to
30 September 2025 and 68.2 % in the third event, "2014-2017", whose animation it dates June 2014 to May 2017; the
directory listings of CRW's annual and monthly 5 km composites (names and sizes only); the variable names and
attributes of CRW's Thermal History v3.7 stress-frequency file, which carries a `reef_mask` (no value read). Step 1's
work (`../../cycle-021/what-a-threshold-rests-on/`) holds the GISTEMP and ERA5 annual means; this session has not
reopened them. What this practice remembers of past bleaching events from training is not used as a code.*

**The step's question.** In the satellite heat-stress record of the world's reefs, when did the bleaching-level stress
that set the 1.2°C threshold first show, against which reading of the warming, does any record of the reefs date the
change the threshold is defined by (the loss of 90 % of low-latitude reefs) rather than its sign, and on which day, by
whose account, were the reefs first said to have tipped?

**Definitions, fixed now.** *Reef pixel*: a 0.05° cell with `reef_mask = 1` in CRW Thermal History v3.7. *Bleaching-level
heat stress*: a degree heating week value of at least 4 °C-weeks (CRW's Alert Level 1 floor) at any day of the window,
read from CRW's v3.1 maximum composites (annual, or monthly where a window ends inside a year). *Share*: reef pixels
meeting it over all reef pixels with a value, counted, not weighted by area (the area-weighted share is reported beside
it as a limit). *Warming of a year*: the annual mean of GISTEMP v4 against 1880–1900 and of ERA5 against 1850–1900, as
step 1 computed them.

**Predictions.**

- **P199 — the number stands above the warming that set it.** In each of 2015, 2016 and 2017, the years whose bleaching
  the 2023 report says marks the 1.2°C, the year's warming on both readings (GISTEMP, ERA5) is below 1.2°C. Fails if
  any of the six values is 1.2°C or more.
- **P200 — NOAA's two shares rebuild from the composites.** On the reef pixels, the share at bleaching-level stress
  lies within 2 percentage points of NOAA's figure for both events: 68.2 % for June 2014 to May 2017, and 84.4 % for
  1 January 2023 to 30 September 2025. Fails if either differs by more than 2 points.
- **P201 — the sign showed before the events that set the number.** At least one calendar year before 2014 has
  bleaching-level stress on at least a fifth (20 %) of the reef pixels. Fails if no year from 1986 to 2013 does.

**Why these.** The step asks when the sign that set the threshold first showed and against which warming. P201 tests
whether the stress the 2023 report reads as the threshold's mark was its first appearance on a large share of the
reefs, or whether the same sign stood earlier at a lower warming. P199 tests the plain arithmetic of the placement:
whether 1.2°C is the warming at which the marking events happened or a number set above it. P200 tests whether the
figure the plan names as anchor (84.4 %) can be rebuilt by an outsider from the data the agency publishes; if it
cannot, the page draws the series and says by how much it parts.
