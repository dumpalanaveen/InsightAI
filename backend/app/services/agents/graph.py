"""
LangGraph workflow definition.

Supervisor -> [Data Agent, RAG Agent] (parallel-ish, run sequentially here
for simplicity/determinism) -> Visualization Agent (optional) ->
Recommendation Agent (optional) -> Report Agent (optional) -> Synthesizer

The Supervisor node uses Gemini to classify which agents are relevant to
the user's message (a lightweight router, standard in LangGraph
multi-agent designs), then the graph is executed only through the
selected nodes.
"""
import json
import re
from typing import Optional

from langgraph.graph import StateGraph, END

from app.services import data_service, gemini_service
from app.services.agents.state import AgentState
from app.services.agents.data_agent import run_data_agent
from app.services.agents.rag_agent import run_rag_agent
from app.services.agents.viz_agent import run_viz_agent
from app.services.agents.recommendation_agent import run_recommendation_agent
from app.services.agents.report_agent import run_report_agent

SUPERVISOR_PROMPT = """You are the Supervisor of a multi-agent data-analyst
system. Decide which agents should run for this user message. Available
agents:
- "data": analyze the tabular dataset (stats, filters, aggregations, outliers, correlations)
- "rag": answer using the user's uploaded PDF documents
- "viz": generate a chart/visualization
- "recommendation": produce business recommendations
- "report": generate a downloadable PDF report

Has a dataset been uploaded in this conversation? {has_dataset}
Have documents been uploaded in this conversation? {has_documents}

Respond with strict JSON only:
{{"agents": ["data", "viz", ...], "reasoning": "<one sentence>"}}

User message: {message}
Recent conversation:
{history}
"""

SYNTHESIS_PROMPT = """You are InsightAI, an AI data analyst. Combine the
outputs from your specialist agents below into ONE clear, well-organized
final answer for the user. Use short paragraphs and bullet points where
helpful. Do not mention internal agent names.

User question: {question}

Data Agent output: {data_summary}
RAG Agent output: {rag_answer}
Recommendation Agent output: {recommendations}
Report generated: {report_note}
"""


def supervisor_node(state: AgentState) -> AgentState:
    raw = gemini_service.generate_json(
        SUPERVISOR_PROMPT.format(
            has_dataset=bool(state.get("dataset_id")),
            has_documents=bool(state.get("document_ids")),
            message=state["user_message"],
            history=state.get("chat_history", "None"),
        )
    )
    try:
        parsed = json.loads(raw)
        agents = parsed.get("agents", [])
        reasoning = parsed.get("reasoning", "")
    except Exception:
        agents, reasoning = (["data"] if state.get("dataset_id") else ["rag"]), "Fallback default route."

    if not agents and re.search(
        r"(?i)^(?:please\s+)?(?:generate|create|prepare|export|make)\b.{0,60}\breport\b",
        state["user_message"].strip(),
    ):
        agents = ["report"]
    if "report" in agents and state.get("document_ids") and not state.get("dataset_id"):
        agents = list(dict.fromkeys(agents + ["rag"]))

    # Guard: don't route to agents whose prerequisites aren't met
    if not state.get("dataset_id"):
        agents = [a for a in agents if a not in ("data", "viz")]
    if not state.get("document_ids"):
        agents = [a for a in agents if a != "rag"]
    if not agents:
        agents = ["rag"] if state.get("document_ids") else ["data"] if state.get("dataset_id") else []

    if "report" in agents and state.get("dataset_id"):
        agents = list(dict.fromkeys(agents + ["data", "recommendation"]))
    state["route"] = agents
    state["reasoning"] = reasoning
    state["agents_invoked"] = []
    return state


def make_data_node(get_df):
    def _node(state: AgentState) -> AgentState:
        if "data" not in state.get("route", []):
            return state
        df = get_df(state["dataset_id"])
        state = run_data_agent(state, df)
        state["agents_invoked"].append("data_agent")
        return state
    return _node


def rag_node(state: AgentState) -> AgentState:
    if "rag" not in state.get("route", []):
        return state
    state = run_rag_agent(state)
    state["agents_invoked"].append("rag_agent")
    return state


def make_viz_node(get_df):
    def _node(state: AgentState) -> AgentState:
        if "viz" not in state.get("route", []):
            return state
        df = get_df(state["dataset_id"])
        state = run_viz_agent(state, df)
        state["agents_invoked"].append("visualization_agent")
        return state
    return _node


def recommendation_node(state: AgentState) -> AgentState:
    if "recommendation" not in state.get("route", []):
        return state
    state = run_recommendation_agent(state)
    state["agents_invoked"].append("recommendation_agent")
    return state


def make_report_node(get_dataset_label, get_df):
    def _node(state: AgentState) -> AgentState:
        if "report" not in state.get("route", []):
            return state
        label = get_dataset_label(state.get("dataset_id"))
        df = get_df(state["dataset_id"]) if state.get("dataset_id") else None
        state = run_report_agent(state, label, df)
        state["agents_invoked"].append("report_agent")
        return state
    return _node


def synthesis_node(state: AgentState) -> AgentState:
    data_summary = (state.get("data_result") or {}).get("summary", "N/A")
    rag_answer = (state.get("rag_result") or {}).get("answer", "N/A")
    recommendations = state.get("recommendations") or "N/A"
    report_note = "The PDF is available on the Reports page." if state.get("report_path") else "N/A"

    final = gemini_service.generate(
        SYNTHESIS_PROMPT.format(
            question=state["user_message"],
            data_summary=data_summary,
            rag_answer=rag_answer,
            recommendations=recommendations,
            report_note=report_note,
        ),
        system_instruction="You are a helpful, precise AI data analyst assistant.",
    )
    state["final_answer"] = final
    return state


def build_graph(get_df, get_dataset_label):
    """
    get_df: callable(dataset_id) -> pandas.DataFrame (loads/caches dataset)
    get_dataset_label: callable(dataset_id) -> str (human-readable name for reports)
    """
    graph = StateGraph(AgentState)

    graph.add_node("supervisor", supervisor_node)
    graph.add_node("data_agent", make_data_node(get_df))
    graph.add_node("rag_agent", rag_node)
    graph.add_node("viz_agent", make_viz_node(get_df))
    graph.add_node("recommendation_agent", recommendation_node)
    graph.add_node("report_agent", make_report_node(get_dataset_label, get_df))
    graph.add_node("synthesizer", synthesis_node)

    graph.set_entry_point("supervisor")
    graph.add_edge("supervisor", "data_agent")
    graph.add_edge("data_agent", "rag_agent")
    graph.add_edge("rag_agent", "viz_agent")
    graph.add_edge("viz_agent", "recommendation_agent")
    graph.add_edge("recommendation_agent", "report_agent")
    graph.add_edge("report_agent", "synthesizer")
    graph.add_edge("synthesizer", END)

    return graph.compile()
