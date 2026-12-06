"""Describe the Hillstrom data before any modelling: one row per column (type, unit, role,
summary statistics), the first rows of the file, and the distribution of every column by arm.

Run:  python src/data_profile.py   ->  outputs/results/data_profile.json
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
import hillstrom_analysis as ha  # noqa: E402

ARMS = [ha.CONTROL, ha.MENS, ha.WOMENS]

# name -> (kind, unit, role, plain-language description)
COLUMNS = {
    "recency": ("integer", "months, 1 to 12", "before the email", "Months since the customer's last purchase"),
    "history_segment": ("category, 7 levels", "dollar band", "before the email", "Band of the customer's spend in the past year"),
    "history": ("number", "US dollars", "before the email", "Dollars the customer spent in the past year"),
    "mens": ("yes / no", "1 = yes", "before the email", "Bought men's merchandise in the past year"),
    "womens": ("yes / no", "1 = yes", "before the email", "Bought women's merchandise in the past year"),
    "zip_code": ("category, 3 levels", "area type", "before the email", "Urban, suburban or rural postcode"),
    "newbie": ("yes / no", "1 = yes", "before the email", "Became a customer in the past twelve months"),
    "channel": ("category, 3 levels", "sales channel", "before the email", "Bought by phone, on the web, or both in the past year"),
    "segment": ("category, 3 levels", "treatment arm", "treatment", "Which email the customer was randomly sent"),
    "visit": ("yes / no", "1 = yes", "outcome", "Visited the website in the two weeks after the send"),
    "conversion": ("yes / no", "1 = yes", "outcome", "Bought something in those two weeks"),
    "spend": ("number", "US dollars", "outcome", "Dollars spent in those two weeks (0 if nothing bought)"),
}


def numeric_summary(x):
    q = np.quantile(x, [0.25, 0.5, 0.75])
    return {"mean": float(x.mean()), "sd": float(x.std(ddof=1)), "min": float(x.min()), "q25": float(q[0]),
            "median": float(q[1]), "q75": float(q[2]), "max": float(x.max())}


def by_arm_shares(h, col, levels):
    """Share of each level within each arm (columns of a contingency table, normalised by arm)."""
    return {a: [float((h.loc[h.segment == a, col] == lv).mean()) for lv in levels] for a in ARMS}


def by_arm_hist(h, col, edges, mask=None):
    out = {}
    for a in ARMS:
        d = h[h.segment == a] if mask is None else h[(h.segment == a) & mask]
        counts, _ = np.histogram(d[col], bins=edges)
        out[a] = (counts / max(1, len(d))).tolist()
    return out


def main():
    h = pd.read_csv(ROOT / "data" / "hillstrom.csv")
    prof = {"n_rows": int(len(h)), "n_cols": int(h.shape[1]), "missing_cells": int(h.isna().sum().sum()),
            "duplicate_rows": int(h.duplicated().sum()),
            "head": json.loads(h.head(8).to_json(orient="records")), "columns": []}
    for name, (kind, unit, role, desc) in COLUMNS.items():
        s = h[name]
        col = {"name": name, "kind": kind, "unit": unit, "role": role, "desc": desc,
               "missing": int(s.isna().sum()), "unique": int(s.nunique())}
        if not pd.api.types.is_numeric_dtype(s):
            levels = sorted(s.unique())
            col["levels"] = levels
            col["counts"] = [int((s == lv).sum()) for lv in levels]
            col["by_arm"] = by_arm_shares(h, name, levels)
            col["chart"] = "bars"
        elif s.nunique() <= 12:                       # 0/1 flags and recency
            levels = sorted(int(v) for v in s.unique())
            col.update(numeric_summary(s.to_numpy(float)))
            col["levels"] = levels
            col["counts"] = [int((s == lv).sum()) for lv in levels]
            col["by_arm"] = by_arm_shares(h, name, levels)
            col["chart"] = "bars"
        else:                                          # history and spend
            col.update(numeric_summary(s.to_numpy(float)))
            if name == "spend":
                buyers = s > 0
                edges = np.arange(0, 525, 25.0)
                col["by_arm"] = by_arm_hist(h, name, edges, mask=buyers)   # shape among buyers only
                col["share_zero"] = float((~buyers).mean())
                col["buyers"] = numeric_summary(s[buyers].to_numpy(float))
                col["n_buyers"] = int(buyers.sum())
                col["n_at_cap"] = int((s == s.max()).sum())
                col["min_positive"] = float(s[buyers].min())
                col["note"] = "Histogram of buyers only. Non-buyers ($0) are %.1f%% of customers." % (100 * (~buyers).mean())
            else:
                edges = np.array([0, 50, 100, 150, 200, 250, 300, 350, 400, 500, 600, 800, 1000, 1500, 3500.0])
                col["by_arm"] = by_arm_hist(h, name, edges)
            col["edges"] = edges.tolist()
            col["chart"] = "hist"
        prof["columns"].append(col)
    # arm-level table used on the page
    prof["arms"] = {a: {"n": int((h.segment == a).sum()), "visit": float(h.loc[h.segment == a, "visit"].mean()),
                        "conversion": float(h.loc[h.segment == a, "conversion"].mean()),
                        "spend_mean": float(h.loc[h.segment == a, "spend"].mean()),
                        "spend_sd": float(h.loc[h.segment == a, "spend"].std(ddof=1))} for a in ARMS}
    # data checks that load() asserts
    prof["checks"] = {"conversion_equals_spend_positive": bool(((h.conversion == 1) == (h.spend > 0)).all()),
                      "buyers_always_visited": bool((h.loc[h.conversion == 1, "visit"] == 1).all()),
                      "everyone_bought_mens_or_womens": bool(((h.mens == 1) | (h.womens == 1)).all()),
                      "history_segment_matches_history": bool(
                          (h.groupby("history_segment").history.max().sort_values().diff().dropna() > 0).all())}
    out = ROOT / "outputs" / "results" / "data_profile.json"
    out.write_text(json.dumps(prof, indent=1))
    print("wrote", out.relative_to(ROOT), "|", prof["n_rows"], "rows,", prof["n_cols"], "columns,",
          prof["missing_cells"], "missing,", prof["duplicate_rows"], "duplicate rows")
    return prof


if __name__ == "__main__":
    main()
