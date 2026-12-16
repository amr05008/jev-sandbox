# 08: Jev 1.13 vs Jev 1.14 vs Gemini Decision 2

**Question:** would a newer decision model settle more barcode scans than the
pinned Jev 1.13, without settling a `safe` that Claude Opus disputes?

**Setup:** one model is swapped and everything else is held still. The questions,
gates and rule are the scanner's own production code (`JEV_QUESTIONS`,
`fastPathGate`, `decideFastPath`), loaded from a local checkout at run time.

**Items:** experiment 07's 996 Open Food Facts records in the same seeded order
(1–200 tune, 201–996 grade), plus the scanner's 42 frozen fast-path eval cases.
The reference verdicts are experiment 07's saved Opus 4.8 answers, which are in
its gitignored `raw/`, so run experiment 07 first to reproduce this.

**Results:** [RESULTS.md](RESULTS.md)

## Run

Needs `TYPESAFE_API_KEY` and `GEMINI_API_KEY` in `.env`. `run.ts` calls the
APIs straight away (there is no dry run); everything here cost under $0.30.

```sh
S=/path/to/glutenornot-checkout
E=experiments/08-gemini-decision-2
node --env-file=.env $E/probe.ts $S jev-1.13 jev-1.14 gemini-2             # one call each
node --env-file=.env $E/run.ts --scanner=$S --engine=jev-1.14 --set=cases  # then dev, then test
node $E/tune.ts $S jev-1.13 jev-1.14 gemini-2-r2                           # cutoff sweep, dev only
node $E/compare.ts $S                                                      # the graded tables
```

`gemini-2` is the first Gemini run and `gemini-2-r2` the second, timed side by
side with both Jevs. `pairs.ts` compares the first run with experiment 07's
saved Jev 1.13 scores.

NOT MEDICAL ADVICE.
