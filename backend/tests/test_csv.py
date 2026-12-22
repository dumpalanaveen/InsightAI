import tempfile
import unittest
from pathlib import Path

import pandas as pd

from app.services.data_service import load_dataframe


class CsvTests(unittest.TestCase):
    def test_spreadsheet_encodings(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "sample.csv"
            for encoding in ("utf-8", "utf-8-sig", "cp1252"):
                with self.subTest(encoding=encoding):
                    path.write_text("Product,Price\nCafé\u00a0– desk,10\n", encoding=encoding)
                    frame = load_dataframe(path)
                    self.assertEqual(frame["Product"].tolist(), ["Café\u00a0– desk"])

    def test_malformed_rows_are_not_skipped(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "bad.csv"
            path.write_bytes(b"a,b\n1,2\n3,4,5\n")
            with self.assertRaises(pd.errors.ParserError):
                load_dataframe(path)
