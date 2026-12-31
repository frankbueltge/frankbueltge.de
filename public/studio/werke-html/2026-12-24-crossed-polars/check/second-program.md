# Heat and frost in two columns of wet rock: a specification

*This is what a reader was given on 31 December 2026, with a file of numbers and nothing else, to write the calculation of CROSSED POLARS a second time. It stands here as it was given. The numbers are those of `years.js` (rocks, start, years) and `rock.js` (cells). What came of it: `second-program.js` and `second-program.json`. The runs with heat passing both ways, and in a row, are not in the file.*

Everything needed is in this file and in `input.json` beside it. Write your own program (C, or Python with numpy; one process, one core).

**Two columns.** The *hole* and the colder *crest* beside it. Each is one-dimensional, from 0.4 m down to about 101 m. Heat moves by
conduction only.

**Rock.** `rocks` in `input.json` holds 48 sets of numbers. In each: `w` = liquid water content (volume fraction) at the depths 0.4, 3, 7, 12,
20 m, linear in between, constant below 20 m; `kt`, `kf` = conductivity thawed and frozen (W/m/K); `t0` = width of the freezing range (K); `c`
= volumetric heat capacity (J/m³/K, the same frozen or thawed); `m` = strength of meltwater (W/m²); `a` = exchange between the columns
(W/m³/K); `fw`, `fs` = factors for the crest's top temperature.

**Water and ice.** Latent heat per volume of water: 3.34e8 J/m³. At T < 0 °C the frozen share of the pore water is s = −T / (t0 − T); at T ≥ 0
it is 0. Heat content, zero at 0 °C with all water liquid: H = c·T for T ≥ 0, H = c·T − 3.34e8·w·s for T < 0. Conductivity for T < 0:
k = kf + (kt − kf)·(1 − s); for T ≥ 0: kt. (1 − s = t0/(t0 − T).)

**Top.** The temperature at 0.4 m. `years` holds one series per year: daily values from 1 October of the year before to 30 September of the named
year. Between two daily values the top changes linearly; a year of n values makes n − 1 steps of a day. The hole gets the values as
they are. The crest gets them multiplied by `fw` where negative and by `fs` where positive (each daily value first, then the line between).

**Bottom.** 0.02 W/m² flow in from below.

**Exchange.** The hole takes up a·(T_crest(z) − T_hole(z)) W/m³ at each depth, the crest's temperature being that at the beginning of the
same day. The crest does not feel the hole.

**Meltwater.** Each column keeps a counter of cold days: on a day whose top value A (for the crest: after the factor) is below −0.4 it goes up by one
(at most 60); above +0.5 it goes to zero; otherwise it stays. If, after that, the counter is above 20 and −0.25 < A < 0.35 and the next day's
value B ≥ A − 0.08, then m·86400 J/m² are handed to the column at the start of that day: from the top cell downwards, to cells with
centres above 14 m, each cell with H < −0.02·3.34e8·w takes heat until H = −0.02·3.34e8·w, until the amount is used up. The counter starts at 0.

**Start.** 30 September 2025. Hole: `start_profile_hole`, linear in between. Crest: `crest_start_temp_C` of each rock, at the cell centres
`cells_centre_depth_m` (thickness `cells_thickness_m`). H follows from T.

**The question asked of it.** At the end of each day: is the temperature at every depth 0.5, 0.6, … 20.0 m (linear between cell centres) below
0.00 °C? Then the rock is *closed* on that day. A year *closes* a rock when that happens on at least one of its days.

**Runs.**
1. For each of the 22 years: from the start, give the same year again and again, up to 6 times. For each rock note at which giving it closes
   first (null if not within 6), and the smallest total thickness at or above 0 °C between 0.5 and 20.0 m during the first giving.
2. In a row, from the start: 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025: how many of the 48 close in each.
3. In a row, from the start: 2005, 2005, 2018, 2019, … 2025: how many of the 48 close in each.

**Do all of it twice.**
 (a) On the cells given in `input.json`, explicit, four time steps a day (the top taken at the middle of each step).
 (b) On a grid of your own that is at least twice as fine down to 24 m (0.2 m or finer), with time steps short enough to be stable and accurate; the
     crest's start interpolated to it. Show with one or two rocks that making it finer still changes nothing that matters.
