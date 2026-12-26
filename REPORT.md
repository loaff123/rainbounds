# What can a multi-day rain gauge reading establish?

A missed reading can leave the next observer with several days of water in the gauge. The [Australian Bureau of Meteorology](https://www.bom.gov.au/climate/dwo/IDCJDW0000.shtml) documents the ambiguity. Its [rainfall definitions](https://www.bom.gov.au/climate/cdo/about/definitionsrain.shtml) distinguish accumulations from daily maxima. NOAA supplies explicit durations and totals for some records. Without a reliable duration, Rainbounds requires the analyst to mark a gap or determine the span independently.

The [xclim CDD indicator](https://xclim.readthedocs.io/en/stable/user_api/indicator_list.html) computes a longest run from daily amounts with configurable missing-value checks. Here the input may instead constrain a sum over several days. We want the strongest endpoint statements following from those sums alone. This within-window statistic uses the same strict comparison at the dry threshold. It has no annual carry convention. There was no head-to-head performance study against xclim.

## Model

Let a block have n days, recorded total S, wet threshold t > 0 and optional daily upper bound C. Amounts are nonnegative. Blocks partition the window. A dry day has amount strictly below t. We optimise the longest run across the entire requested window, including block boundaries.

The discrete implementation uses integer units. Let D = min(C, t − 1) be the greatest dry amount. With no user cap, taking C = max(t, S) loses no pattern. For an unknown sum, C = t suffices if no cap is given.

If S exceeds nC, reject. For exactly w wet days, feasibility requires

    w t ≤ S ≤ w C + (n − w) D

and C ≥ t whenever w > 0. These inequalities suffice. Install t on each wet day and fill the residual up to each day's capacity. Any permutation of the labels works. When C ≥ t the fewest wet days are max(0, ceil((S − nD)/(C − D))) and the most are min(n, floor(S/t)). A missing total permits 0 through n. If C < t every day must be dry.

### Continuous amounts

All reported amounts, caps and thresholds are entered in tenths of a millimetre. In continuous mode take q to be the smallest power of ten at least as large as the longest block. Work in units of 0.1/q mm. This preserves every feasible dry/wet pattern even with an open threshold.

To see why, measure initially in tenths. If C ≥ t and a block contains d > 0 dry days, feasibility implies S < wC + dt. The right side and S are integers. There is at least one whole unit of slack. Replacing each open dry bound by t − 1/q loses at most d/q ≤ 1 unit. The lower bound is unchanged. All other bounds are closed and survive scaling. Conversely every grid witness is a valid continuous assignment. The tool keeps products below 2^53, even for 36,525 days and q = 100,000. Export uses up to six decimal places. Extra digits are construction choices, not measurement precision.

### Lower endpoint

Adding feasible wet labels can only shorten dry runs. Use each block's maximum w. Test a candidate maximum length k while carrying the shortest reachable trailing run s. The block has w + 1 dry gaps. The first has room for k − s and the others have room for k each. With d dry days the test is d + s ≤ (w + 1)k. Fill earlier gaps first, leaving max(0, d + s − wk) at the end. A longer suffix never helps the next block. Induction gives a necessary and sufficient test, including the case w = 0. Binary search for the least feasible k, then replay the construction.

### Upper endpoint and individual dates

A candidate dry interval is feasible exactly when its intersection with every block uses at most n minus the minimum wet count. Wet labels can always be placed elsewhere in that block. For each right endpoint r, keep the earliest legal left endpoint L(r). Within a block, once the prefix exceeds its dry allowance a, the new earliest start is r + 1 − a. Otherwise the previous start still works. These starts never decrease.

Every feasible interval ending at r lies in [L(r), r]. For each date, take the longest such interval that contains it. A decreasing queue of lengths admits intervals as their left edges arrive and discards expired right edges. A later interval of greater length dominates an earlier one while both are active. A date with no such interval is necessarily wet. Reserve a winning interval, place the minimum wet count outside it, and pour the residual into the assigned capacities. The largest date-specific length gives the global upper endpoint.

For N days and B blocks the solver takes O(N + B log(N+1)) time and O(N) memory. A fresh date-specific witness takes O(N). The chart renders a moving window on long records. The exported file retains every date.

## Verification

- oracle.mjs enumerated 777,257 daily assignments in 12 fixtures and 2,048 random cases, seed 271828183. Bounds, 8,229 day queries, saved allocations and the corresponding spans agreed. Four deliberately corrupted examples were rejected. For unknown uncapped blocks one representative wet amount suffices.
- tests/continuous.mjs tested 571,894 binary patterns in 1,500 cases, seed 903701. An independent interval-sum test kept track of open endpoints. Both extrema and 8,996 date checks passed. Continuous allocation increased the upper bound in 82 cases.
- A three-day 2.8 mm accumulation in the Hollister window ending 2023-02-13 is a precision counterexample. At 1 mm, daily tenths force one wet day. Continuous amounts allow three dry days. In the full window the answers are 8–10 and 8–13. In the second station window both endpoints are seven. Two zero days, one unknown, then two zero days admit only lengths 2 and 5. Never interpret the display as a list of all possible durations.
- audit.mjs checks daily files against source data using independent millionth-mm sums and string-based run counting. It uses the production solver for optimality and possible spans. A changed date, changed amount and sum-preserving false maximum were each rejected. The settings in the report are taken as input. Verify them against the analysis you intended.
- tests/browser.cjs exercises local uploads, actual downloads, recalculation, held-out reveal, input error recovery, keyboard and max-size navigation in Chromium at 1280 and 390 CSS pixels. It checks requests, console, horizontal overflow and axe rules tagged wcag2a, wcag2aa or wcag21aa. It does not establish full accessibility or physical-device support.

## Masked daily observations

All 120 complete months at Central Park in 2015–2024 were grouped from the first reporting day into consecutive blocks of 3 or 7, keeping a shorter final block. Every method saw identical totals once on one CPU thread, at t = 1 mm without a cap. The actual daily values were used to evaluate the answers. This is retrospective masking, not a prospective blind trial. The same months appear under both groupings.

| Days per block | Mean width, tenths | Mean width, discard multi-day totals | Equal split exact / MAE | Last day exact / MAE | Larger upper bound, continuous |
|---|---:|---:|---:|---:|---:|
| 3 | 4.975 | 29.800 | 27 / 1.63 | 38 / 1.00 | 10 |
| 7 | 12.925 | 30.417 | 19 / 3.27 | 22 / 2.00 | 2 |

Width is upper minus lower in days. MAE is mean absolute error in days. Equal splits distribute residual tenths to earlier days. Last-day allocation concentrates the entire amount on the reporting day. Treating each multi-day total as unknown is an ablation. All 240 measured durations fell inside the model bounds, and retaining the sums narrowed every interval. Only one month per grouping had a unique answer. In June 2016 three-day grouping gave 6–10 days, the two guesses gave 6 and 8, and the observation was 10.

Containment follows mathematically for any correct input generated from the model. It checks implementation and preprocessing. It is not evidence of predictive skill. The last-day guess had lower mean error here. There is no guarantee that an endpoint is a good point estimate. Actual missing readings may not be randomly distributed. One US station does not establish typical performance elsewhere.

## Resource measurements and structure

Linux, Node 24.22.3, AMD EPYC 9V74. Six warm-ups then 30 calls per method. The 33-day example took 0.070 ms median and 1.55 ms p95. Equal and last-day guess p95 times were 0.46 and 0.12 ms. They do less work. A synthetic 36,525-day series with one block per day took 36.7 ms median and 222.3 ms p95. Timings exclude file parsing and rendering. See [all measurements and individual cases](results.json). Rerun with node tests/bench.mjs. The script compares all non-timing outcomes.

engine.mjs implements the search and reconstruction. io.mjs handles calendar validation, units and exports. The browser and CLI share that implementation. The interface computes both models so a precision-sensitive result can be flagged. Scripts use no production dependencies. Playwright (Apache-2.0) and axe-core (MPL-2.0) are test-only dependencies in package-lock.json. No third-party JS is served. See [station sources](DATA.md).
