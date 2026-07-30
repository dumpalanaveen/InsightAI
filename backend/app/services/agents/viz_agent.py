"""
Visualization Agent — asks Gemini to pick an appropriate chart type and
column mapping for the user's question, then calls the Plotly tool
(viz_service.auto_chart) to render it as figure JSON for the frontend.
"""
import json
from app.services import viz_service, gemini_service
from app.services.agents.state import AgentState

CHART_ROUTING_PROMPT = """You design charts. Given the user's question and the
dataset's columns/types, choose the best chart. Respond with strict JSON:

{{
  "chart_type": "bar" | "line" | "scatter" | "histogram" | "pie" | "box" | "heatmap",
  "x": "<column name or null>",
  "y": "<column name or null>",
  "color": "<column name or null>",
  "title": "<short descriptive title>"
}}

Columns and types: {columns}
User question: {question}
"""


def run_viz_agent(state: AgentState, df) -> AgentState:
    question = state["user_message"]
    column_info = df.dtypes.astype(str).to_dict()

    raw = gemini_service.generate_json(
        CHART_ROUTING_PROMPT.format(columns=json.dumps(column_info), question=question)
    )
    try:
        spec = json.loads(raw)
    except Exception:
        spec = {"chart_type": "histogram", "x": df.columns[0], "y": None, "color": None, "title": "Overview"}

    chart_json = viz_service.auto_chart(
        df,
        chart_type=spec.get("chart_type", "bar"),
        x=spec.get("x"),
        y=spec.get("y"),
        color=spec.get("color"),
        title=spec.get("title"),
    )

    state["chart_json"] = chart_json
    return state
