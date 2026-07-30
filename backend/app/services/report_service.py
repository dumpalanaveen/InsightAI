"""
Report generation service used by the Report Agent. Builds a simple,
clean PDF report (title, summary, key stats, recommendations) using fpdf2.
"""
import os
import uuid
from datetime import datetime

from fpdf import FPDF

from app.core.config import settings

os.makedirs(settings.REPORT_DIR, exist_ok=True)


class _ReportPDF(FPDF):

    def _safe_text(self, text: str):
        return text.encode("latin-1", "replace").decode("latin-1")

    def header(self):
        self.set_font("Helvetica", "B", 16)
        self.cell(
            0,
            10,
            self._safe_text("InsightAI - Data Analysis Report"),
            ln=True,
            align="C"
        )

        self.set_font("Helvetica", "", 10)
        self.set_text_color(120, 120, 120)

        self.cell(
            0,
            6,
            self._safe_text(
                datetime.utcnow().strftime(
                    "Generated on %Y-%m-%d %H:%M UTC"
                )
            ),
            ln=True,
            align="C"
        )

        self.set_text_color(0, 0, 0)
        self.ln(4)


    def section_title(self, text: str):
        self.set_font("Helvetica", "B", 13)
        self.set_fill_color(235, 240, 255)

        self.cell(
            0,
            9,
            self._safe_text(text),
            ln=True,
            fill=True
        )

        self.ln(2)


    def body_text(self, text: str):
        self.set_font("Helvetica", "", 11)

        self.multi_cell(
            0,
            6,
            self._safe_text(text)
        )

        self.ln(2)


def generate_report_pdf(title: str, dataset_summary: str, data_summary: str,
                         recommendations: str, doc_summary: str = "") -> str:
    pdf = _ReportPDF()
    pdf.add_page()

    pdf.section_title(title)
    pdf.body_text(dataset_summary or "No dataset summary provided.")

    pdf.section_title("Key Data Insights")
    pdf.body_text(data_summary or "No analysis available.")

    if doc_summary:
        pdf.section_title("Document Insights (RAG)")
        pdf.body_text(doc_summary)

    pdf.section_title("Recommendations")
    pdf.body_text(recommendations or "No recommendations generated.")

    filename = f"report_{uuid.uuid4().hex[:10]}.pdf"
    filepath = os.path.join(settings.REPORT_DIR, filename)
    pdf.output(filepath)
    return filepath
