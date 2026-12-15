# ContinuousLoop

[**Beyond lockstep in RelayLoop**](https://continuous-loop.github.io/) is an interactive research post on two-GPU decoding with a looped target model.

- `index.html` and `assets/` contain the article, diagrams and results. Open the file directly or serve the repository root with `python3 -m http.server 8000`.
- `relayloop/` preserves the original [RelayLoop website](https://github.com/RelayLoop/RelayLoop.github.io/tree/9640368b32e7da7cd993b7ad3ab40f1d6f3bd59b) at commit `9640368`. The new article uses its typography and palette.
- `assets/measurements.csv` contains aggregate measurements. Empty cells indicate runs without a completed result. The chart uses the same set of benchmarks across all concurrency levels. Each table row averages the benchmarks completed by that method at the selected concurrency, matching the experiment report. The table shows coverage per row when it varies.

The diagrams show dependencies in illustrative time. Measured rates are reported separately in the results section. No build step is required.
