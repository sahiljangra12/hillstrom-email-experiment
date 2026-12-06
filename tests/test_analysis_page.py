"""The step-by-step Analysis page shows the same numbers as the main results."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_analysis_cells_carry_headline_numbers():
    cells = {c["id"]: c for c in json.loads((ROOT / "assets" / "data" / "analysis_cells.json").read_text())}
    assert len(cells) == 9 and all(c["code"] and c["output"] for c in cells.values())
    assert "T = 5.30" in cells["q1"]["output"] and "T = 3.26" in cells["q1"]["output"]
    assert "x2.19" in cells["q2"]["output"] and "0.82 to 1.21" in cells["q2"]["output"]
    assert "P(Mens E-Mail > Womens E-Mail) = 0.9999" in cells["q3"]["output"]
    assert "Newton-Raphson steps: 10" in cells["q4"]["output"]
    assert "largest |T| = 0.892" in cells["balance"]["output"]
