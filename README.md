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

## How the site is organised

The page follows the grading rubric in order:

1. **Data understanding**: the first rows of the file, a data dictionary (type, unit and role of all 12 columns), a column explorer and descriptive statistics.
2. **Research questions**: why we chose this data and the four questions with their hypotheses.
3. **Concepts and approach**: the six stages from raw file to answers, every transformation and the reason for it, and a map from each question to the course concept and method.
4. **Results and visualizations**: for each question, the hypothesis and formula, the annotated Python that computes it, an interactive chart with an explanation of why it looks the way it does, the assumptions checked, and the alternative methods we ran with the reason for our choice.
5. **Interpretation and limitations**: limitations found, suggestions for a follow-up experiment, and the conclusion.

## Presenting from the site

Click **Present** (or press `P`, or add `?present` to the address). The page goes full screen and shows one idea per
screen with the live charts enlarged. `→` / `←` move, the bar at the bottom jumps to any screen, `Esc` exits.
There are 43 screens. Press `S` (or open with `?present=short`) for the 25 core screens, which fit a 9 to 10 minute talk;
the others hold the code and the method comparisons for questions. The clock turns gold at 9:00 and red at 11:00.

## Animations

Each technique has a step-by-step animation that runs in the browser:

- **Randomization**: a coin is flipped for each customer, who is then dropped into one of three boxes; flip all 64,000 and the boxes end up with the same mix of customers.
- **Hypothesis test**: shuffle the group labels to see the gaps luck alone produces, with the real gap far outside them.
- **Central Limit Theorem**: averages of n customers for n = 200 up to 21,306, against the bell curve.
- **Type I error**: 20 questions on a split where nothing happened.
- **Bootstrap**: one resample drawn slowly (which buyers were picked, and how often), then 2,000.
- **Bayesian updating**: the posterior curves sharpening as customers arrive.
- **Newton-Raphson**: the fit climbing to the top of the likelihood, one step at a time.
- **Funnel**: 1,000 customers per arm, who visited and who bought.
- **Revenue as a rectangle**: buyers wide, dollars per buyer tall; send the email and watch which side stretches.
- **p-value**: move the test statistic and watch the tail area.
- **Confidence intervals**: one hundred samples, one hundred intervals, misses in red.
- **Power**: false alarm, missed effect and power as two bell curves that separate as the experiment grows.
- **S-curve**: where the chosen customer sits on the logistic curve under each email.
- **Smaller ones**: wait for the first buyer (Geometric), pick a buyer at random (Bayes' rule), the running average (law of large numbers).

## Reproduce

```bash
pip install -r requirements.txt      # Python 3.11+
python src/data_profile.py           # descriptive statistics of every column
python src/hillstrom_analysis.py     # writes outputs/results and outputs/figures (seed 20261207)
python src/alternatives.py           # the alternative methods compared on the page
pytest                               # unit tests
```

`requirements-lock.txt` pins the exact versions used.

## Layout

| Path | Contents |
|---|---|
| `index.html`, `assets/` | The website. `assets/data/` holds the analysis output the charts are drawn from |
| `src/data_profile.py` | Data dictionary and descriptive statistics |
| `src/hillstrom_analysis.py` | The main analysis |
| `src/alternatives.py` | Other methods for each question (pooled t, permutation, Mann-Whitney, delta method, z and Fisher tests, probit, linear probability model) |
| `src/asda/stats_tools.py` | Statistical routines written from the formulas |
| `tests/` | Unit tests, including checks against SciPy and scikit-learn |
| `notebooks/01_hillstrom_email_experiment.ipynb` | Walk-through notebook |
| `slides/` | Presentation (PowerPoint and PDF) |
| `data/` | `hillstrom.csv` and its source |
