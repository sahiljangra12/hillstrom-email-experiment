"""The alternative methods agree with the chosen ones where they should."""
import json
import sys
from pathlib import Path

import numpy as np
import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
import alternatives as alt  # noqa: E402
import data_profile as dp  # noqa: E402
import hillstrom_analysis as ha  # noqa: E402
from asda import stats_tools as st  # noqa: E402


@pytest.fixture(scope="module")
def data():
    return ha.load()


def test_permutation_p_matches_welch_p(data):
    """No CLT in the permutation test; if the CLT is fine the two p-values agree."""
    c = data.loc[data.segment == ha.CONTROL, "spend"].to_numpy(float)
    t = data.loc[data.segment == ha.WOMENS, "spend"].to_numpy(float)
    p_perm = alt.permutation_test(t, c, np.random.default_rng(1), B=4000)
    assert abs(p_perm - st.welch_t(t, c)["p"]) < 0.002


def test_delta_method_intervals_close_to_bootstrap(data):
    boot = json.loads((ROOT / "outputs" / "results" / "hillstrom_results.json").read_text())["bootstrap"]
    res = alt.q2_delta(data, boot)
    for arm in ha.EMAILS:
        for key in ("buyer_ratio", "basket_ratio", "revenue_ratio"):
            d, b = res[arm][key]["delta"], res[arm][key]["bootstrap"]
            assert abs(d[0] - b[0]) < 0.05 and abs(d[1] - b[1]) < 0.05


def test_two_proportion_z_agrees_with_fisher(data):
    r = alt.q3_frequentist(data)[f"{ha.MENS} vs {ha.WOMENS}"]
    assert r["p_z"] < 0.001 and r["p_fisher"] < 0.001


def test_linear_probability_model_predicts_negative_probabilities(data):
    r = alt.q4_models(data, np.random.default_rng(2))
    assert r["linear"]["min_fitted"] < 0 < r["linear"]["share_fitted_below_zero"]
    assert abs(r["logistic"]["auc_holdout"] - r["probit"]["auc_holdout"]) < 0.01


def test_profile_matches_known_facts():
    p = dp.main()
    assert p["n_rows"] == 64_000 and p["n_cols"] == 12 and p["missing_cells"] == 0
    spend = [c for c in p["columns"] if c["name"] == "spend"][0]
    assert spend["n_buyers"] == 578 and spend["max"] == 499.0 and all(p["checks"].values())
