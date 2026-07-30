"""
Shared state object passed between nodes in the LangGraph multi-agent
workflow. Each agent reads what it needs and writes its output back into
the state; the graph accumulates results and the final node assembles the
reply returned to the user.
"""
from typing import Any, Dict, List, Optional, TypedDict


class AgentState(TypedDict, total=False):
    # Inputs
    user_message: str
    user_id: str
    dataset_id: Optional[str]
    document_ids: List[str]
    chat_history: str          # short-term memory, formatted
    long_term_context: str     # long-term memory, formatted

    # Routing
    route: List[str]           # which agents the supervisor decided to run
    reasoning: str              # supervisor's reasoning for the route

    # Agent outputs
    data_result: Optional[Dict[str, Any]]
    rag_result: Optional[Dict[str, Any]]
    chart_json: Optional[str]
    recommendations: Optional[str]
    report_path: Optional[str]

    # Final
    final_answer: str
    agents_invoked: List[str]
