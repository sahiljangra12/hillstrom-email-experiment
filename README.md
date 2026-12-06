# Do marketing emails make money?

**Live site: https://sahiljangra12.github.io/hillstrom-email-experiment/**

A randomized email experiment on 64,000 customers (Hillstrom, 2008), analysed for the ASDA final project
(EN.553.413/613 Applied Statistics and Data Science I, Fall 2026, Prof. Suryanarayana Maddu, Johns Hopkins University).

**Group 10:** Sahil, Zimo, Feipeng Liu, Sreekar, Shounak

This repository holds the email analysis on its own. The full project, which also covers the concrete-strength
report, is at https://github.com/sahiljangra12/asda-final-project.

## The four questions

| Question | Method | Answer |
|---|---|---|
| Did the email raise revenue? | Two-sample test with unequal variances | Men's +$0.77 per customer, 95% CI [0.49, 1.05], p = 1.2e-7. Women's +$0.42, CI [0.17, 0.68], p = 0.0011 |
| More buyers, or bigger baskets? | Bootstrap of revenue = buying rate x spend per buyer | Buyers x2.19 [1.78, 2.74]; spend per buyer x1.00 [0.82, 1.21], so it looks similar |
| Which email converts better? | Beta-Binomial posterior | P(men's > women's) = 0.9999, at least 0.9998 under four priors |
| For which customers? | Logistic regression by Newton-Raphson | Men's email roughly doubles the buying rate in every group; the women's email is selective. Interactions are suggestive only (AIC 6454.8 to 6453.2) |

The site also shows the Type I error and multiple-testing demonstration (20 tests on one null split: 47% family-wise
error measured, 64% if the tests were independent), the robustness of the lift to large orders, a held-out check of
the logistic model, and ten further course topics computed on the same data.

## Presenting from the site

Click **Present** (or press `P`, or open the site with `?present` at the end of the address). The page goes full screen and shows
one idea per screen, with the live charts enlarged. `→` / `←` or the buttons move between the 18 screens, the bar at
the bottom jumps to any screen, `Esc` exits. The clock turns gold at 9:00 and red at 11:00.

Things to try live: flip the coins again on the title screen, shrink the sample size and watch significance disappear,
run 100 null splits, change the number of tests and α, re-run the bootstrap, play the posterior forward, switch to the
sceptical prior, and build a customer.

## Reproduce

```bash
pip install -r requirements.txt      # Python 3.11+
python src/hillstrom_analysis.py     # writes outputs/results and outputs/figures (seed 20261207)
pytest                               # unit tests
```

`requirements-lock.txt` pins the exact versions used.

## Layout

| Path | Contents |
|---|---|
| `index.html`, `assets/` | The website. `assets/data/` holds the analysis output the charts are drawn from |
| `src/hillstrom_analysis.py` | The whole analysis |
| `src/asda/stats_tools.py` | Statistical routines written from the formulas |
| `tests/` | Unit tests, including checks against SciPy and scikit-learn |
| `notebooks/01_hillstrom_email_experiment.ipynb` | Walk-through notebook |
| `slides/` | Presentation (PowerPoint and PDF) |
| `data/` | `hillstrom.csv` and its source |
