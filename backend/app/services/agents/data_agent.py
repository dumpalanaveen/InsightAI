"""
Data Agent — reasons about the user's question, decides which pandas
"tool" to call (stats / query / correlation / outliers), executes it
against the active dataset, and asks Gemini to summarize the result in
plain language.
"""
import json
from app.services import data_service, gemini_service
from app.services.agents.state import AgentState

TOOL_ROUTING_PROMPT = """You are the Data Agent's tool router. Given a user
question and the dataset's column names/types, choose ONE tool and its
arguments. Respond with strict JSON only, matching this schema:

{{
  "tool": "stats" | "query" | "correlation" | "outliers",
  "args": {{
     // for "query": "pandas_query" (optional str), "groupby" (optional str),
     //              "agg_col" (optional str), "agg_func" (optional str, default "mean")
     // for "outliers": "col" (str)
     // "stats" and "correlation" take no args
  }}
}}

Columns and types: {columns}
User question: {question}
"""


def run_data_agent(state: AgentState, df) -> AgentState:
    question = state["user_message"]
    column_info = df.dtypes.astype(str).to_dict()

    routing_raw = gemini_service.generate_json(
        TOOL_ROUTING_PROMPT.format(columns=json.dumps(column_info), question=question)
    )
    try:
        routing = json.loads(routing_raw)
        tool = routing.get("tool", "stats")
        args = routing.get("args", {}) or {}
    except Exception:
        tool, args = "stats", {}

    if tool == "stats":
        result = data_service.get_stats(df)
    elif tool == "correlation":
        result = {"correlations": data_service.detect_correlations(df)}
    elif tool == "outliers":
        result = data_service.detect_outliers(df, args.get("col", df.columns[0]))
    else:  # query
        result = data_service.query_dataframe(
            df,
            pandas_query=args.get("pandas_query"),
            groupby=args.get("groupby"),
            agg_col=args.get("agg_col"),
            agg_func=args.get("agg_func", "mean"),
        )

    summary_prompt = (
        f"User question: {question}\n\n"
        f"Tool used: {tool}\nRaw result (JSON): {json.dumps(result)[:4000]}\n\n"
        "Write a concise, business-friendly answer (max 5 sentences) based only "
        "on this data. Include concrete numbers where relevant."
    )
    summary = gemini_service.generate(
        summary_prompt,
        system_instruction="You are a precise data analyst. Never invent numbers not present in the result.",
    )

    state["data_result"] = {"tool": tool, "args": args, "raw": result, "summary": summary}
    return state
