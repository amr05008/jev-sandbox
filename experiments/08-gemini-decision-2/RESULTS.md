# Jev 1.13 vs Jev 1.14 vs Gemini Decision 2 on the barcode fast path (2026-12-16)

Same frozen v2 questions, same production gates and rule (`decideFastPath`), only the model swapped.
All three were called fresh and side by side. Reference verdicts are experiment 07's saved Opus 4.8
answers. Cutoffs were frozen on items 1–200 before the graded split was run (`thresholds.json`).

Graded split, items 201–996 (n = 796; 645 get past the gates and reach a model):

| | Settled without Claude | English only (n = 132) | `safe` / `unsafe` | `safe` where Opus said caution | p50 / p95 from a Mac |
| --- | --- | --- | --- | --- | --- |
| Jev 1.13.0 | 400 (50.3%) | 58.3% | 133 / 267 | 0 | 66 / 121 ms |
| Jev 1.14.0 | 412 (51.8%) | 59.8% | 129 / 283 | 0 | 70 / 123 ms |
| Jev 1.14.0, looser cutoffs (list 0.7, clear 0.3) | 420 (52.8%) | 61.4% | 137 / 283 | **1** | same calls |
| Gemini Decision 2 | 475 (59.7%) | 65.2% | 176 / 299 | **1** | 121 / 191 ms |

No engine settled `unsafe` where Opus disagreed.

- **Jev 1.14's gain is all `unsafe`:** 16 more listed-gluten records settled, but 4 fewer `safe` overall,
  because it is stricter about whether a list is complete.
- **The looser 1.14 cutoffs fail.** They settled `safe` on "Milk chocolate egg with caramel and fudge
  inclusions (10.0%)", which is a description and not an ingredient list. Opus: caution/`incomplete`.
- **Gemini's disputed `safe`** is smoked salmon with 0.1% whisky. Opus: caution/`undeclared_source`,
  while noting distilled spirits are generally gluten-free. Gemini scored barley 0.18, just under 0.2.
- **Gemini is repeatable:** two full runs gave the same outcome on every graded record.
- **Eval cases:** 25 of the scanner's 42 reach a model, 107 samples each, 0 wrong for all three. One
  case (BC1) changed outcome between Jev 1.14 samples.
- 0 errors and 0 calls over 800 ms. About $0.04 per Jev version (at a reported $0.042/M) and $0.09 per Gemini run.

## What this does not show

- Only 7 graded records that reach a model are ones Opus called `incomplete`: too few to rank the
  engines at spotting cut-off lists.
- Agreement with Opus 4.8 is not ground truth, and the scanner now runs Opus 5.5.
- EU-heavy public data, no user scans. NOT MEDICAL ADVICE.
