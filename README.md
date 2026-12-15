# ContinuousLoop

[**Beyond lockstep in RelayLoop**](https://continuous-loop.github.io/) is an interactive research post on two-GPU decoding with a looped target model.

- `index.html` and `assets/` contain the article, diagrams and results. Open the file directly or serve the repository root with `python3 -m http.server 8000`.
- `relayloop/` preserves the original [RelayLoop website](https://github.com/RelayLoop/RelayLoop.github.io/tree/9640368b32e7da7cd993b7ad3ab40f1d6f3bd59b) at commit `9640368`. The new article uses its typography and palette.
- `assets/measurements.csv` contains aggregate measurements. Empty cells indicate runs without a completed result. The chart uses the same set of benchmarks across all concurrency levels. Each table row averages the benchmarks completed by that method at the selected concurrency, matching the experiment report. The table shows coverage per row when it varies.
- The opening chapter uses two interactive timelines. The first illustrates the scheduling dependencies. The second compares single-GPU plain DFlash2 with 2DSD at 1, 2, 4 and 8 concurrent requests. The same instrumented decode runs supply all stage and round measurements. We use 40 fixed prompts each from GSM8K, MATH-500, HumanEval and MT-Bench, 512 tokens per answer and equal weighting across the four workloads. The aggregate data are in `assets/round-timings.js`. These measurements have a different scope from the main results table.

No build step is required.
