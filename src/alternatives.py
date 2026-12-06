"""For each of the four questions, run the methods we could have used instead and compare them
with the method we chose. Nothing here changes the headline results; it shows they do not
depend on the choice of method, and where a different method answers a different question.

Run:  python src/alternatives.py   ->  outputs/results/alternatives.json
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy import optimize, stats

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
import hillstrom_analysis as ha  # noqa: E402
from asda import stats_tools as st  # noqa: E402

SEED = ha.SEED + 3 if hasattr(ha, "SEED") else 20261210


def permutation_test(x_t, x_c, rng, B=10_000):
    """Shuffle the arm labels B times; p = share of shuffles with |difference in means| at least as large."""
    pooled = np.concatenate([x_t, x_c])
    n_t, obs = len(x_t), x_t.mean() - x_c.mean()
    total, hits = pooled.sum(), 0
    for _ in range(B):
        s_t = rng.choice(pooled, n_t, replace=False).sum()
        diff = s_t / n_t - (total - s_t) / (len(pooled) - n_t)
        hits += abs(diff) >= abs(obs)
    return (hits + 1) / (B + 1)


def q1_tests(h, rng):
    c = h.loc[h.segment == ha.CONTROL, "spend"].to_numpy(float)
    out = {}
    for arm in ha.EMAILS:
        t = h.loc[h.segment == arm, "spend"].to_numpy(float)
        w = st.welch_t(t, c)
        pooled = stats.ttest_ind(t, c, equal_var=True)
        mw = stats.mannwhitneyu(t, c, alternative="two-sided")
        logt = st.welch_t(np.log1p(t), np.log1p(c))
        out[arm] = {"variance_ratio": float(t.var(ddof=1) / c.var(ddof=1)),
                    "welch": {"stat": float(w["t"]), "p": float(w["p"])},
                    "pooled_t": {"stat": float(pooled.statistic), "p": float(pooled.pvalue)},
                    "permutation": {"p": float(permutation_test(t, c, rng)), "B": 10_000},
                    "mann_whitney": {"stat": float(mw.statistic), "p": float(mw.pvalue),
                                     "prob_superiority": float(mw.statistic / (len(t) * len(c)))},
                    "welch_log1p": {"stat": float(logt["t"]), "p": float(logt["p"])}}
    return out


def q2_delta(h, boot):
    """Delta-method (large-sample) intervals for the three ratios, on the log scale."""
    c = h.loc[h.segment == ha.CONTROL, "spend"].to_numpy(float)
    out = {}
    for arm in ha.EMAILS:
        t = h.loc[h.segment == arm, "spend"].to_numpy(float)
        res = {}
        # buyers: Var(log p_hat) ~ (1 - p) / (n p)
        xt, xc = (t > 0).sum(), (c > 0).sum()
        se_b = np.sqrt((1 - xt / len(t)) / xt + (1 - xc / len(c)) / xc)
        # spend per buyer and revenue per customer: Var(log mean) ~ s^2 / (n mean^2)
        bt, bc = t[t > 0], c[c > 0]
        se_m = np.sqrt(bt.var(ddof=1) / (len(bt) * bt.mean() ** 2) + bc.var(ddof=1) / (len(bc) * bc.mean() ** 2))
        se_r = np.sqrt(t.var(ddof=1) / (len(t) * t.mean() ** 2) + c.var(ddof=1) / (len(c) * c.mean() ** 2))
        for key, est, se in [("buyer_ratio", (xt / len(t)) / (xc / len(c)), se_b),
                             ("basket_ratio", bt.mean() / bc.mean(), se_m),
                             ("revenue_ratio", t.mean() / c.mean(), se_r)]:
            res[key] = {"est": float(est), "delta": [float(est * np.exp(-1.96 * se)), float(est * np.exp(1.96 * se))],
                        "bootstrap": [boot[arm][key]["lo"], boot[arm][key]["hi"]]}
        out[arm] = res
    return out


def q3_frequentist(h):
    n = {a: int((h.segment == a).sum()) for a in [ha.CONTROL, ha.MENS, ha.WOMENS]}
    x = {a: int(h.loc[h.segment == a, "conversion"].sum()) for a in n}
    out = {}
    for a, b in [(ha.MENS, ha.WOMENS), (ha.MENS, ha.CONTROL), (ha.WOMENS, ha.CONTROL)]:
        pa, pb = x[a] / n[a], x[b] / n[b]
        pool = (x[a] + x[b]) / (n[a] + n[b])
        z = (pa - pb) / np.sqrt(pool * (1 - pool) * (1 / n[a] + 1 / n[b]))
        fisher = stats.fisher_exact([[x[a], n[a] - x[a]], [x[b], n[b] - x[b]]])
        out[f"{a} vs {b}"] = {"z": float(z), "p_z": float(2 * stats.norm.sf(abs(z))), "p_fisher": float(fisher.pvalue)}
    chi = stats.chi2_contingency([[x[a], n[a] - x[a]] for a in n])
    out["chi_square_3_arms"] = {"stat": float(chi.statistic), "df": int(chi.dof), "p": float(chi.pvalue)}
    return out


def probit_fit(X, y):
    def nll(b):
        eta = X @ b
        return -(y * stats.norm.logcdf(eta) + (1 - y) * stats.norm.logcdf(-eta)).sum()

    def grad(b):
        eta = X @ b
        lam = y * np.exp(stats.norm.logpdf(eta) - stats.norm.logcdf(eta)) \
            - (1 - y) * np.exp(stats.norm.logpdf(eta) - stats.norm.logcdf(-eta))
        return -(X.T @ lam)

    b0 = np.zeros(X.shape[1])
    b0[0] = stats.norm.ppf(y.mean())
    r = optimize.minimize(nll, b0, jac=grad, method="BFGS", options={"maxiter": 500})
    return r.x, -float(r.fun)


def q4_models(h, rng):
    """Logistic regression against a linear probability model (OLS on the 0/1 outcome) and a probit model:
    same design matrix, same random 70 / 30 split."""
    names, X = ha.logistic_design(h)
    y = h.conversion.to_numpy(float)
    k = X.shape[1]
    idx = rng.permutation(len(y))
    n_te = int(round(0.3 * len(y)))
    te, tr = idx[:n_te], idx[n_te:]
    out = {}
    # full-data fits
    lg = st.logistic_fit(X, y)
    pb, ll_pb = probit_fit(X, y)
    b_lpm = np.linalg.lstsq(X, y, rcond=None)[0]
    fitted_lpm = X @ b_lpm
    out["logistic"] = {"loglik": lg["loglik"], "aic": -2 * lg["loglik"] + 2 * k}
    out["probit"] = {"loglik": ll_pb, "aic": -2 * ll_pb + 2 * k}
    out["linear"] = {"share_fitted_below_zero": float((fitted_lpm < 0).mean()), "min_fitted": float(fitted_lpm.min()),
                     "max_fitted": float(fitted_lpm.max())}
    # held-out comparison
    p_lg = st.logistic_predict(X[te], st.logistic_fit(X[tr], y[tr])["beta"])
    p_pb = stats.norm.cdf(X[te] @ probit_fit(X[tr], y[tr])[0])
    p_lpm = X[te] @ np.linalg.lstsq(X[tr], y[tr], rcond=None)[0]
    for key, p in [("logistic", p_lg), ("probit", p_pb), ("linear", p_lpm)]:
        out[key]["auc_holdout"] = st.auc_score(y[te], p)
        out[key]["logloss_holdout"] = st.log_loss(y[te], np.clip(p, 1e-6, 1 - 1e-6))
    out["linear"]["share_holdout_below_zero"] = float((p_lpm < 0).mean())
    out["max_abs_diff_logit_probit"] = float(np.max(np.abs(p_lg - p_pb)))
    # model-free check: raw buying rates in each past-purchase group x arm
    raw = []
    for g in ha.GROUPS:
        for a in [ha.CONTROL, ha.MENS, ha.WOMENS]:
            d = h[(h.past == g) & (h.segment == a)]
            raw.append({"group": g, "arm": a, "n": int(len(d)), "buyers": int(d.conversion.sum()),
                        "rate": float(d.conversion.mean())})
    out["raw_rates"] = raw
    return out


def main():
    h = ha.load()
    rng = np.random.default_rng(SEED)
    boot = json.loads((ROOT / "outputs" / "results" / "hillstrom_results.json").read_text())["bootstrap"]
    res = {"seed": SEED, "q1": q1_tests(h, rng), "q2": q2_delta(h, boot), "q3": q3_frequentist(h), "q4": q4_models(h, rng)}
    out = ROOT / "outputs" / "results" / "alternatives.json"
    out.write_text(json.dumps(res, indent=1))
    print("wrote", out.relative_to(ROOT))
    for arm in ha.EMAILS:
        q = res["q1"][arm]
        print(f"{arm}: Welch p={q['welch']['p']:.2e}  pooled p={q['pooled_t']['p']:.2e}  permutation p={q['permutation']['p']:.4f}"
              f"  Mann-Whitney p={q['mann_whitney']['p']:.2e}  var ratio={q['variance_ratio']:.2f}")
    return res


if __name__ == "__main__":
    main()
