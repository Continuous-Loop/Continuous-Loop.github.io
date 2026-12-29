# ContinuousLoop

[**Beyond lockstep in RelayLoop**](https://continuous-loop.github.io/) is an interactive research post on two-GPU decoding with a looped target model.

- `index.html` and `assets/` contain the article, diagrams and results. Open the file directly or serve the repository root with `python3 -m http.server 8000`.
- `relayloop/` preserves the original [RelayLoop website](https://github.com/RelayLoop/RelayLoop.github.io/tree/9640368b32e7da7cd993b7ad3ab40f1d6f3bd59b) at commit `9640368`. The new article uses its typography and palette.
- Results cover three- and five-loop VarLoop and two early verification depths for four-loop Dory-1.0-4B. Each table, chart and tooltip uses full-concurrency decode tok/s. The ablation compares the four RelayLoop schedules on five-loop VarLoop with early verification after Loop 2. Choose a benchmark or the six-benchmark average.
- [Measurements](assets/measurements.csv) contains one row per configuration, concurrency, method and benchmark. The page reads the same values from `assets/measurements.js` so it also works offline. Each speedup uses AR at matching concurrency on the same engine. LoopSpec and 2DSD retain their original AR references. The other methods use the vLLM measurements. Speedups and throughput are each averaged equally across the six benchmarks.
- The opening timelines illustrate scheduling dependencies and per-GPU decode performance for three-loop VarLoop. At C requests per GPU the second timeline uses half the measured DP2 decode throughput at 2C and the mean round time. Per-GPU equivalent tokens per round equal that rate times round duration in seconds. The single-GPU profiles in `assets/round-timings.js` determine only relative stage durations and the distribution of tokens across steps.

No build step is required.
