# ContinuousLoop

[**Beyond lockstep in RelayLoop**](https://continuous-loop.github.io/) is an interactive research post on two-GPU decoding with a looped target model.

- `index.html` and `assets/` contain the article, diagrams and results. Open the file directly or serve the repository root with `python3 -m http.server 8000`.
- `relayloop/` preserves the original [RelayLoop website](https://github.com/RelayLoop/RelayLoop.github.io/tree/9640368b32e7da7cd993b7ad3ab40f1d6f3bd59b) at commit `9640368`. The new article uses its typography and palette.
- `assets/measurements.csv` contains aggregate measurements. Empty cells indicate runs without a completed result. The chart uses the same set of benchmarks across all concurrency levels. Each table row averages the benchmarks completed by that method at the selected concurrency, matching the experiment report. The table shows coverage per row when it varies.
- The opening chapter uses two interactive timelines. The first illustrates the scheduling dependencies. The second shows per-GPU estimates for DFlash2 and 2DSD at 1, 2, 4 and 8 concurrent requests per GPU. It uses the two-replica results in `assets/measurements.js` at 2, 4, 8 and 16 total requests. GSM8K, MATH-500, AIME25, HumanEval, MBPP and MT-Bench receive equal weight. Total throughput is divided by two. Mean round time stays unchanged. Equivalent tokens per round are the product of per-GPU total throughput and mean round time in seconds. The results table reports actual decode tokens per round separately. The single-GPU profiles in `assets/round-timings.js` determine only the relative stage durations and the distribution of equivalent tokens across steps.

No build step is required.
