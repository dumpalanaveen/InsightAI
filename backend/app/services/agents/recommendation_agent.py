"""
Recommendation Agent — synthesizes outputs from the Data Agent (and RAG
Agent, when relevant) into concrete, prioritized business recommendations.
"""
from app.services import gemini_service
from app.services.agents.state import AgentState

REC_PROMPT = """You are a senior business analyst. Based on the analysis
below, produce 3-5 concise, prioritized, actionable recommendations.
Format as a numbered list. Be specific and reference the numbers found.

User question: {question}

Data analysis summary: {data_summary}

Document context (if any): {rag_summary}

Prior insights about this dataset (long-term memory, if any): {long_term_context}
"""


def run_recommendation_agent(state: AgentState) -> AgentState:
    data_summary = (state.get("data_result") or {}).get("summary", "No data analysis available.")
    rag_summary = (state.get("rag_result") or {}).get("answer", "N/A")

    prompt = REC_PROMPT.format(
        question=state["user_message"],
        data_summary=data_summary,
        rag_summary=rag_summary,
        long_term_context=state.get("long_term_context", "None"),
    )
    recommendations = gemini_service.generate(
        prompt,
        system_instruction="You give grounded, practical business recommendations — no vague platitudes.",
    )
    state["recommendations"] = recommendations
    return state
