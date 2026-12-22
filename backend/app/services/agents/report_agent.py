"""
Report Agent — assembles outputs from the other agents (data summary,
RAG findings, recommendations) into a downloadable PDF report.
Only runs when the user's intent includes generating/exporting a report.
"""
from app.services import report_service
from app.services.agents.state import AgentState


def run_report_agent(state: AgentState, dataset_label: str, df=None) -> AgentState:
    data_summary = (state.get("data_result") or {}).get("summary", "")
    doc_summary = (state.get("rag_result") or {}).get("answer", "")
    recommendations = state.get("recommendations", "")

    filepath = report_service.generate_report_pdf(
        title=f"Analysis Report — {dataset_label}",
        dataset_summary=f"Automated report generated from user query: '{state['user_message']}'",
        df=df,
        data_summary=data_summary,
        recommendations=recommendations,
        doc_summary=doc_summary,
    )
    state["report_path"] = filepath
    return state
