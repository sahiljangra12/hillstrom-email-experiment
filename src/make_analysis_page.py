"""Run the analysis one step at a time and record, for each step, the code that ran and
exactly what it printed. The website's Analysis page shows these steps as a notebook.

Run:  python src/make_analysis_page.py   ->  assets/data/analysis_cells.json
The steps use the same functions, in the same order and with the same seed, as
hillstrom_analysis.py, so every number matches the main results.
"""
import contextlib
import io
import json
import sys
import textwrap
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

CELLS = [
 dict(id="load", story="data", title="Load the data and check it",
      plain="Read the file. Stop if anything is not as expected. Then look at the first rows.",
      reading="64,000 rows and 13 columns: the 12 in the file plus one we add (past). Most rows end in 0, 0, 0.0: no visit, no purchase, no spend.",
      figs=[], code='''
import numpy as np
import pandas as pd
import hillstrom_analysis as ha
from asda import stats_tools as st

h = ha.load()          # reads data/hillstrom.csv and runs the checks
print("rows, columns:", h.shape)
print("missing cells:", int(h.isna().sum().sum()))
print()
print(h.head(5).to_string())
'''),
 dict(id="describe", story="data", title="Describe the data",
      plain="Summary numbers for the main columns, then the three groups side by side.",
      reading="Buying is rare (mean of conversion is 0.01). Spend is $0 for most people (median 0). With an email, more people visit and more people buy, but buyers spend about the same.",
      figs=["H1_funnel.png", "H2_spend_distribution.png"], code='''
cols = ["recency", "history", "visit", "conversion", "spend"]
print(h[cols].describe().round(2).to_string())
print()
by_arm = h.groupby("segment").agg(
    customers=("spend", "size"),
    visited=("visit", "mean"),
    bought=("conversion", "mean"),
    revenue_per_customer=("spend", "mean"))
print(by_arm.round(4).to_string())
print()
buyers = h[h.spend > 0].groupby("segment").spend.agg(["count", "mean", "median"])
print("Buyers only (dollars):")
print(buyers.round(2).to_string())
'''),
 dict(id="balance", story="approach", title="Did the coin flip give equal groups?",
      plain="Compare each email group with the no-email group on things known before the email. If the groups are equal, every T is small.",
      reading="All ten T values are between -1 and 1. Anything inside -1.96 to 1.96 is normal luck. The groups started equal.",
      figs=[], code='''
balance = ha.randomization_check(h)
for name, t in balance.items():
    print(f"{name:28s} T = {t:6.2f}")
print()
print("largest |T| =", max(abs(t) for t in balance.values()))
'''),
 dict(id="q1", story="q1", title="Question 1: did the email raise revenue?",
      plain="Compare average spend with an email against average spend with no email. T is the gap divided by its standard error.",
      reading="Men's email: $0.77 more per customer, T = 5.30. Women's email: $0.42 more, T = 3.26. Both p-values are far below 0.05 and neither interval contains 0. Both emails raised revenue.",
      figs=[], code='''
control = h.loc[h.segment == "No E-Mail", "spend"].to_numpy(float)
for arm in ["Mens E-Mail", "Womens E-Mail"]:
    email = h.loc[h.segment == arm, "spend"].to_numpy(float)
    r = st.welch_t(email, control)
    print(arm)
    print(f"  average with email ${email.mean():.2f}, without ${control.mean():.2f}")
    print(f"  gap ${r['diff']:.2f}   standard error {r['se']:.3f}   T = {r['t']:.2f}   p = {r['p']:.2g}")
    print(f"  95% interval: ${r['ci95'][0]:.2f} to ${r['ci95'][1]:.2f}")
'''),
 dict(id="alarms", story="alarms", title="How often does the test raise a false alarm?",
      plain="Take only the no-email customers, split them in two at random, and test. Nothing was done to them, so every 'significant' result is a false alarm.",
      reading="One test: a false alarm about 5% of the time, as designed. Twenty tests on the same split: at least one false alarm 47% of the time. With the Bonferroni rule: 3%. This is why we fixed two questions in advance.",
      figs=[], code='''
rng = np.random.default_rng(ha.SEED)
one_test = ha.type1_demo(h, rng)
print("one test, 2,000 random splits")
print("  false alarm rate:", one_test["rejection_rate"])
print()
many = ha.many_hypotheses(h, np.random.default_rng(ha.SEED + 1))
print("20 tests on each of 1,000 random splits")
print(f"  false alarm rate per test:       {many['per_test_rate']:.3f}")
print(f"  at least one false alarm:        {many['fwer']:.3f}")
print(f"  formula if tests were independent: {many['fwer_independent']:.3f}")
print(f"  at least one, with Bonferroni:   {many['bonferroni_fwer']:.3f}")
'''),
 dict(id="q2", story="q2", title="Question 2: more buyers, or more spend per buyer?",
      plain="Redraw each group from itself 10,000 times (the bootstrap). Each time, compute three ratios against no email. The middle 95% of the answers is the interval.",
      reading="Men's email: buyers x2.19, and the interval stays above 1. Spend per buyer x1.00, and the interval contains 1. The gain comes from more buyers. Removing the biggest orders does not change this.",
      figs=["H4_decomposition.png", "H8_spend_robustness.png"], code='''
boot = ha.bootstrap_decomposition(h, rng)      # 10,000 resamples
names = {"revenue_ratio": "revenue per customer", "buyer_ratio": "buyers", "basket_ratio": "spend per buyer"}
for arm in ["Mens E-Mail", "Womens E-Mail"]:
    print(arm, "compared with no email")
    for key, label in names.items():
        r = boot[arm][key]
        print(f"  {label:22s} x{r['obs']:.2f}   95% interval {r['lo']:.2f} to {r['hi']:.2f}")
print()
robust = ha.spend_robustness(h)
print("Lift per customer if we remove or cap large orders")
for key in ["all data", "drop top 10 each", "drop top 25 each", "cap at $200", "cap at $100"]:
    print(f"  {key:18s} men's ${robust['Mens E-Mail'][key]:.2f}   women's ${robust['Womens E-Mail'][key]:.2f}")
'''),
 dict(id="q3", story="q3", title="Question 3: which email gets more buyers?",
      plain="Start with no opinion about the buying rate. Update it with the data: add buyers to the first number of the Beta, non-buyers to the second. Then draw from the two results and count how often men's is higher.",
      reading="The chance that the men's email has the higher buying rate is 0.9999. Four different starting beliefs give 0.9998 to 0.9999.",
      figs=["H3_posteriors.png"], code='''
post, compare = ha.bayes_arms(h, rng)
for arm, p in post.items():
    print(f"{arm:14s} Beta({p['a']:.0f}, {p['b']:.0f})   buying rate {100*p['mean']:.2f}%   95% interval {100*p['lo']:.2f}% to {100*p['hi']:.2f}%")
print()
for name, c in compare.items():
    print(f"P({name}) = {c['prob']:.4f}")
print()
priors = ha.bayes_prior_sensitivity(h, rng)
print("Same question with four different starting beliefs")
for prior, res in priors.items():
    print(f"  {prior:26s} P(men's > women's) = {res['Mens E-Mail > Womens E-Mail']:.4f}")
'''),
 dict(id="q4", story="q4", title="Question 4: for which customers?",
      plain="Fit a logistic regression: the chance of buying, explained by the email and by what we know about the customer. Then test it on customers it has not seen.",
      reading="The fit took 10 steps. An odds ratio above 1 raises the chance of buying; below 1 lowers it. Adding the email-by-group terms barely improves AIC, so group differences are only suggestive. On unseen customers the model is right 99% of the time, but so is 'nobody buys': it explains, it does not predict individuals.",
      figs=["H5_heterogeneity.png"], code='''
fit = ha.logistic_analysis(h, rng)
print("Newton-Raphson steps:", fit["iterations"])
print(f"AIC without email-by-group terms: {fit['aic']['no interactions']:.1f}")
print(f"AIC with email-by-group terms:    {fit['aic']['with interactions']:.1f}")
print()
print(f"{'input':32s} odds ratio   95% interval")
for c in fit["coef"][1:]:
    print(f"{c['term']:32s} {c['odds_ratio']:8.2f}     {c['or_lo']:.2f} to {c['or_hi']:.2f}")
print()
test = ha.logistic_holdout(h, np.random.default_rng(ha.SEED + 2))
print("Checked on the 30% of customers left out of the fit")
print(f"  accuracy: model {test['accuracy_model']:.4f}, 'nobody buys' {test['accuracy_baseline']:.4f}")
print(f"  log-loss: model {test['logloss_model']:.4f}, 'nobody buys' {test['logloss_baseline']:.4f}")
print(f"  AUC {test['auc_model']:.2f}   top 10% of customers hold {100*test['top10_recall']:.0f}% of buyers")
'''),
 dict(id="other", story="q1", title="Would another method give a different answer?",
      plain="Answer each question again with a different method and compare.",
      reading="No. Every method reaches the same conclusion. The straight-line model shows why we used logistic regression: it gives some customers a negative chance of buying.",
      figs=[], code='''
import alternatives as alt
arng = np.random.default_rng(alt.SEED)
q1 = alt.q1_tests(h, arng)
for arm, r in q1.items():
    print(arm)
    print(f"  our test p = {r['welch']['p']:.2g} | pooled t p = {r['pooled_t']['p']:.2g} | permutation p = {r['permutation']['p']:.4f} | Mann-Whitney p = {r['mann_whitney']['p']:.2g}")
print()
q3 = alt.q3_frequentist(h)
z = q3["Mens E-Mail vs Womens E-Mail"]
print(f"Men's vs women's buying rate: z = {z['z']:.2f}, p = {z['p_z']:.4f} (Fisher exact p = {z['p_fisher']:.4f})")
print()
q4 = alt.q4_models(h, arng)
print(f"AIC: logistic {q4['logistic']['aic']:.1f}, probit {q4['probit']['aic']:.1f}")
print(f"Straight-line model: {100*q4['linear']['share_fitted_below_zero']:.1f}% of customers get a negative chance of buying")
'''),
]


def main():
    ns, out = {}, []
    for cell in CELLS:
        code = textwrap.dedent(cell["code"]).strip()
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            exec(code, ns)
        out.append({k: cell[k] for k in ("id", "story", "title", "plain", "reading", "figs")} | {"code": code, "output": buf.getvalue().rstrip()})
        print(f"[{cell['id']}] ok, {len(buf.getvalue().splitlines())} lines of output")
    dest = ROOT / "assets" / "data" / "analysis_cells.json"
    dest.write_text(json.dumps(out, indent=1))
    print("wrote", dest.relative_to(ROOT))


if __name__ == "__main__":
    main()
