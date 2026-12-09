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

## Two pages

**The story** (`index.html`) answers the question in ten short steps. Each step has one plain headline, two lines of
explanation, one picture you can play with, and one "what we found" box. Everything else (formulas, assumption
checks, annotated code, other methods) is folded under "More detail" in the same step.

1. The data 2. What happened 3. The four questions 4. The coin flip 5. Did the email bring in more money?
6. Can we trust the test? 7. How did it bring in more money? 8. Which email is better? 9. Who does it work for?
10. Limits, then the answer.

**The analysis** (`analysis.html`) is the Python itself, as nine notebook-style steps. Each step shows the code that
ran and exactly what it printed, with a line on how to read the output. The outputs are captured by
`python src/make_analysis_page.py`, which calls the same functions with the same seed as the main analysis.

## Light and dark

The site opens dark. The **Light** button in the top bar switches both pages to a light look (and **Dark** switches back). The choice is remembered on that device; adding `?theme=light` to the address does the same. Choose the look before starting Present mode.

## Presenting from the site

Click **Present** (or press `P`, or add `?present` to the address). The page goes full screen and shows one idea per
screen with the live pictures enlarged: **15 screens, sized for a 12 to 15 minute talk**. `→` / `←` move, the bar at the
bottom jumps to any screen, `Esc` exits. Press `S` to add the detail screens (44 in all) if a question needs them.
The clock turns gold at 9:00 and red at 11:00.

## Reproduce

```bash
pip install -r requirements.txt      # Python 3.11+
python src/data_profile.py           # descriptive statistics of every column
python src/hillstrom_analysis.py     # writes outputs/results and outputs/figures (seed 20261207)
python src/alternatives.py           # the alternative methods compared on the page
python src/make_analysis_page.py     # the step-by-step Analysis page
pytest                               # unit tests
```

`requirements-lock.txt` pins the exact versions used.

## Layout

| Path | Contents |
|---|---|
| `index.html`, `analysis.html`, `assets/` | The website (story and analysis). `assets/data/` holds the analysis output the charts are drawn from |
| `src/data_profile.py` | Data dictionary and descriptive statistics |
| `src/hillstrom_analysis.py` | The main analysis |
| `src/make_analysis_page.py` | Runs the analysis step by step and records each step's code and output |
| `src/alternatives.py` | Other methods for each question (pooled t, permutation, Mann-Whitney, delta method, z and Fisher tests, probit, linear probability model) |
| `src/asda/stats_tools.py` | Statistical routines written from the formulas |
| `tests/` | Unit tests, including checks against SciPy and scikit-learn |
| `notebooks/01_hillstrom_email_experiment.ipynb` | Walk-through notebook |
| `slides/` | Presentation (PowerPoint and PDF) |
| `data/` | `hillstrom.csv` and its source |
