import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import pandas as pd

from app.services import report_service, viz_service


class DashboardTests(unittest.TestCase):
    def test_chart_choices(self):
        df = pd.DataFrame({
            "Row ID": [1, 2, 3], "Sales": [10, 15, 12], "Cost": [7, 9, 6],
            "Source": ["A", "A", "B"], "Target": ["C", "C", "D"],
            "Order Date": ["2024-01-01", "2024-01-02", "2024-01-03"],
        })
        charts = viz_service.auto_dashboard(df)
        traces = [json.loads(c["chart_json"])["data"][0] for c in charts]
        by_type = {t["type"]: t for t in traces}
        self.assertEqual(by_type["histogram"]["x"], [10, 15, 12])
        self.assertEqual(set(by_type), {"box", "histogram", "treemap", "pie",
                                       "heatmap", "sankey", "scatter", "bar"})
        self.assertEqual(sum(by_type["sankey"]["link"]["value"]), 3)
        self.assertEqual(len(viz_service.auto_dashboard(df[["Sales"]])), 2)

    def test_report_layouts(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(
            report_service.settings, "REPORT_DIR", folder
        ):
            for df in [None, pd.DataFrame(), pd.DataFrame({"Team": ["A", "B"]}),
                       pd.DataFrame({"Sales": [1, 2, None], "Region": ["E", "W", "E"]})]:
                path = report_service.generate_report_pdf(
                    title="Example", df=df, recommendations="## Findings\nReview totals.\n" * 40)
                self.assertTrue(Path(path).read_bytes().startswith(b"%PDF"))
