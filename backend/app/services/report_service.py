"""Shared executive dashboard and narrative for Reports and chat."""
import os
import re
import uuid
from datetime import datetime, timezone

import numpy as np
from fpdf import FPDF

from app.core.config import settings
from app.services.profile import fields

NAVY = (19, 48, 82)
TEAL = (9, 125, 122)
MUTED = (80, 101, 124)
PAPER = (244, 247, 251)
WHITE = (255, 255, 255)
COLORS = [TEAL, (95, 78, 177), (231, 124, 100), (55, 129, 191), (216, 163, 53)]


def number(n):
    if not np.isfinite(n):
        return "-"
    if abs(n) >= 1e9 or 0 < abs(n) < .01:
        return f"{n:.2e}"
    return f"{n:,.2f}".rstrip("0").rstrip(".")


class Report(FPDF):
    def block(self, x, y, w, h, color):
        self.set_fill_color(*color)
        self.rect(x, y, w, h, "F")

    def label(self, x, y, value, width, size=10, color=NAVY, bold=False, right=False):
        self.set_font("Helvetica", "B" if bold else "", size)
        self.set_text_color(*color)
        text = self.clean(value).replace("\n", " ")[:160]
        if self.get_string_width(text) > width:
            while self.get_string_width(text + "...") > width:
                text = text[:-1]
            text += "..."
        self.text(x + (width - self.get_string_width(text) if right else 0), y, text)

    @staticmethod
    def clean(value):
        return str(value).encode("cp1252", "replace").decode("cp1252")

    def header(self):
        self.block(0, 0, 210, 3, TEAL)
        self.label(15, 14, "InsightAI", 35, 15, NAVY, True)
        self.label(47, 14, "ANALYTICS   /   EXECUTIVE REPORT", 85, 8, TEAL, True)
        self.label(135, 14, self.stamp, 60, 9, MUTED, right=True)
        self.label(15, 29, self.title, 180, 20, NAVY, True)
        self.set_y(37)

    def footer(self):
        self.block(15, 280, 180, .3, (215, 225, 235))
        self.label(15, 287, "InsightAI    /    Data analysis", 125, 9, MUTED)
        self.label(150, 287, f"PAGE   {self.page_no():02}", 45, 9, TEAL, True, True)

    def dashboard(self, df):
        measures, groups = fields(df)
        missing = int(df.isna().sum().sum())
        coverage = f"{1 - missing / df.size:.2%}" if df.size else "-"
        cards = [("RECORDS", f"{len(df):,}", (216, 244, 240)),
                 ("FIELDS", str(len(df.columns)), (233, 228, 251)),
                 ("COMPLETE CELLS", coverage, (255, 232, 226))]
        for i, (name, value, tint) in enumerate(cards):
            x = 15 + 61 * i
            self.block(x, 37, 58, 25, tint)
            self.label(x + 5, 45, name, 48, 8, MUTED, True)
            self.label(x + 5, 56, value, 48, 18, NAVY, True)

        self.label(15, 74, "Executive summary", 180, 14, NAVY, True)
        summary = f"{missing:,} of {df.size:,} cells are blank." if missing else ("All cells contain values." if df.size else "No records available.")
        if measures:
            name = measures[0]
            series = df[name].dropna()
            summary += (f" Across {len(series):,} recorded values, {str(name)[:40]} has a median of "
                        f"{number(series.median())} and a mean of {number(series.mean())}.")
        elif groups:
            counts = df[groups[0]].value_counts()
            summary += f" The most frequent {str(groups[0])[:35]} is {str(counts.index[0])[:40]} ({counts.iloc[0]:,} rows)."
        self.set_y(78)
        self.paragraph(summary)
        if measures:
            bins, edges = np.histogram(series, bins=10)
            self.label(15, 103, f"{name} distribution (rows)", 85, 11, NAVY, True)
            for i, count in enumerate(bins):
                height = 32 * count / bins.max()
                x = 16 + i * 8
                self.block(x, 149 - height, 6, height, TEAL)
                if count:
                    self.label(x, 147 - height, f"{count}", 8, 7, MUTED)
            self.label(15, 155, number(edges[0]), 40, 9, MUTED)
            self.label(55, 155, number(edges[-1]), 40, 9, MUTED, right=True)
        else:
            self.label(15, 103, "Distinct values by field", 85, 11, NAVY, True)
            for i, (field, count) in enumerate(df.nunique().nlargest(5).items()):
                y = 114 + i * 9
                self.label(15, y, field, 33)
                self.block(50, y - 3, 30 * count / max(len(df), 1), 3, TEAL)
                self.label(81, y, f"{count:,}", 16, 9, MUTED, right=True)

        if groups:
            field = groups[0]
            counts = df[field].dropna().astype(str).value_counts()
            parts = list(counts.items())
            if len(parts) > 5:
                parts = parts[:4] + [("Remaining", counts.iloc[4:].sum())]
            caption = f"Share of rows by {field}"
        else:
            parts = [("Present", df.size - missing), ("Missing", missing)]
            caption = "Cell completeness"
        self.label(107, 103, caption, 88, 11, NAVY, True)
        total = sum(v for _, v in parts)
        angle = 0
        for i, (key, value) in enumerate(parts):
            share = value / total if total else 0
            self.set_fill_color(*COLORS[i])
            if share == 1:
                self.ellipse(107, 115, 36, 36, "F")
            elif share:
                self.solid_arc(107, 115, 36, angle, angle + share * 360, style="F")
            angle += share * 360
            y = 118 + i * 8
            self.block(147, y - 3, 3, 3, COLORS[i])
            self.label(152, y, key, 29, 9)
            self.label(181, y, f"{share:.1%}", 14, 9, MUTED, right=True)
        self.set_fill_color(*WHITE)
        self.ellipse(115, 123, 20, 20, "F")

        self.label(15, 170, "Measure summary" if measures else "Field summary", 160, 14, NAVY, True)
        headers = ["Measure", "Count", "Minimum", "Median", "Mean", "Maximum"] if measures else [
            "Field", "Count", "Missing", "Distinct", "Filled", "Type"]
        rows = [headers]
        for c in (measures or list(df.columns))[:6]:
            s = df[c]
            stats = [number(v) for v in (s.min(), s.median(), s.mean(), s.max())] if measures else [
                s.isna().sum(), s.nunique(), f"{s.notna().mean():.1%}" if len(s) else "-", s.dtype]
            rows.append([c, f"{s.count():,}", *stats])
        for i, row in enumerate(rows):
            y = 176 + i * 10
            self.block(15, y, 180, 10, NAVY if not i else PAPER if i % 2 else WHITE)
            for j, cell in enumerate(row):
                self.label(18 if not j else 62 + (j - 1) * 26, y + 6.5, cell,
                           42 if not j else 26, 9, WHITE if not i else NAVY, not i, j > 0)
        self.set_y(186 + 10 * len(rows))
        self.paragraph("Scope and limitations", True)
        self.paragraph("Charts exclude missing observations. The table shows up to six selected fields. "
                       "Check units and unusual values before interpreting differences.")

    def paragraph(self, text, heading=False):
        if heading and self.will_page_break(18):
            self.add_page()
        self.set_font("Helvetica", "B" if heading else "", 12 if heading else 10.5)
        self.set_text_color(*(TEAL if heading else NAVY))
        self.multi_cell(0, 7 if heading else 5.5, self.clean(text), new_x="LMARGIN")
        self.ln(2 if heading else 3)

    def narrative(self, heading, content):
        if self.will_page_break(26):
            self.add_page()
        self.set_font("Helvetica", "B", 15)
        self.set_text_color(*NAVY)
        self.multi_cell(0, 9, heading, new_x="LMARGIN")
        self.ln(3)
        for line in content.splitlines():
            line = line.strip()
            if not line or line in ("---", "***"):
                continue
            subhead = line.startswith("#") or (line.startswith("**") and line.endswith("**"))
            self.paragraph(re.sub(r"^#+\s*", "", line).replace("**", "").replace("`", ""), subhead)


def generate_report_pdf(title, dataset_summary="", data_summary="", recommendations="",
                        doc_summary="", df=None):
    pdf = Report()
    pdf.core_fonts_encoding = "cp1252"
    pdf.set_margins(15, 37, 15)
    pdf.set_auto_page_break(True, 21)
    pdf.stamp = datetime.now(timezone.utc).strftime("%d %b %Y    %H:%M UTC")
    pdf.set_title(title)
    pdf.add_page()
    if df is not None:
        pdf.dashboard(df.replace([np.inf, -np.inf], np.nan))
    sections = [("Analysis brief", dataset_summary), ("Findings", data_summary),
                ("Document insights", doc_summary), ("Analysis and next steps", recommendations)]
    sections = [(h, s) for h, s in sections if s and not s.startswith("[Gemini generation error")]
    if df is not None and not sections:
        pdf.paragraph("Next steps", True)
        pdf.paragraph("Review fields with missing values before comparing groups." if df.isna().any().any()
                      else "Check for duplicate records and confirm the reporting period before comparing results.")
    if df is not None and sections:
        pdf.add_page()
    for heading, content in sections:
        pdf.narrative(heading, content)
    os.makedirs(settings.REPORT_DIR, exist_ok=True)
    path = os.path.join(settings.REPORT_DIR, f"report_{uuid.uuid4().hex[:10]}.pdf")
    pdf.output(path)
    return path
