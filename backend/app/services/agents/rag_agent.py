"""
RAG Agent — retrieves relevant chunks from the user's uploaded PDF
documents via ChromaDB and produces a grounded, context-aware answer
using Gemini. Falls back gracefully if no documents are indexed.
"""
from app.services import rag_service, gemini_service
from app.services.agents.state import AgentState

RAG_PROMPT = """You are the RAG Agent. Answer the user's question using ONLY
the context excerpts below. If the answer isn't in the context, say so
clearly rather than guessing. Cite the source filename when relevant.

Context:
{context}

Question: {question}
"""


def run_rag_agent(state: AgentState) -> AgentState:
    question = state["user_message"]
    document_ids = state.get("document_ids") or []

    if not document_ids:
        state["rag_result"] = {
            "answer": "No documents are indexed yet for this conversation, so I can't ground an answer in your files.",
            "sources": [],
        }
        return state

    chunks = rag_service.retrieve(document_ids, question, k=4)
    if not chunks:
        state["rag_result"] = {
            "answer": "I couldn't find relevant content in your uploaded documents for this question.",
            "sources": [],
        }
        return state

    context = rag_service.build_context_string(chunks)
    answer = gemini_service.generate(
        RAG_PROMPT.format(context=context, question=question),
        system_instruction="You are a careful research assistant that never fabricates facts outside the given context.",
    )

    state["rag_result"] = {
        "answer": answer,
        "sources": [{"source": c["source"], "page": c["page"]} for c in chunks],
    }
    return state
