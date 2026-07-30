import json
from functools import lru_cache

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.database import get_db
from app.db import models
from app.schemas.chat import ChatRequest, ChatResponse, ChatMessageOut, ConversationOut
from app.services import data_service, memory_service
from app.services.agents.graph import build_graph

router = APIRouter(prefix="/api/chat", tags=["Chat"])


@router.post("", response_model=ChatResponse)
def chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    conversation = memory_service.get_or_create_conversation(
        db, user.id, payload.conversation_id, payload.dataset_id
    )

    # Save the user's message (short-term memory)
    memory_service.add_message(db, conversation.id, "user", payload.message)

    # Gather memory context
    history = memory_service.get_short_term_history(db, conversation.id, limit=8)
    history_str = memory_service.format_history_for_prompt(history)
    prefs = memory_service.get_preferences(db, user.id)
    long_term_context = ", ".join(f"{k}={v}" for k, v in prefs.items()) or "None"

    if payload.dataset_id:
        insights = memory_service.get_recent_insights(db, payload.dataset_id, limit=2)
        if insights:
            long_term_context += "\nPrior insights: " + "; ".join(i.summary[:200] for i in insights)

    # Document scope: all of the user's uploaded documents for this MVP
    document_ids = [d.id for d in db.query(models.Document).filter(models.Document.owner_id == user.id).all()]

    def get_df(dataset_id: str):
        dataset = db.query(models.Dataset).filter(
            models.Dataset.id == dataset_id, models.Dataset.owner_id == user.id
        ).first()
        if not dataset:
            raise HTTPException(404, detail="Dataset not found for this conversation")
        return data_service.load_dataframe(dataset.filepath)

    def get_dataset_label(dataset_id):
        if not dataset_id:
            return "General Analysis"
        dataset = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
        return dataset.filename if dataset else "Dataset"

    graph = build_graph(get_df, get_dataset_label)

    initial_state = {
        "user_message": payload.message,
        "user_id": user.id,
        "dataset_id": payload.dataset_id,
        "document_ids": document_ids,
        "chat_history": history_str,
        "long_term_context": long_term_context,
    }

    result = graph.invoke(initial_state)

    # Persist any new insight to long-term memory
    if payload.dataset_id and result.get("data_result"):
        memory_service.save_insight(
            db, payload.dataset_id,
            summary=result["data_result"].get("summary", ""),
            recommendations=result.get("recommendations", ""),
        )

    reply = memory_service.add_message(
        db, conversation.id, "assistant",
        result.get("final_answer", "I couldn't generate a response."),
        agent_used=",".join(result.get("agents_invoked", [])),
        chart_json=result.get("chart_json"),
    )

    return ChatResponse(
        conversation_id=conversation.id,
        reply=ChatMessageOut.model_validate(reply),
        agents_invoked=result.get("agents_invoked", []),
    )


@router.get("/conversations", response_model=list[ConversationOut])
def list_conversations(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    return db.query(models.Conversation).filter(models.Conversation.owner_id == user.id).order_by(
        models.Conversation.created_at.desc()
    ).all()


@router.get("/conversations/{conversation_id}/messages", response_model=list[ChatMessageOut])
def get_messages(conversation_id: str, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    convo = db.query(models.Conversation).filter(
        models.Conversation.id == conversation_id, models.Conversation.owner_id == user.id
    ).first()
    if not convo:
        raise HTTPException(404, detail="Conversation not found")
    return db.query(models.ChatMessage).filter(models.ChatMessage.conversation_id == conversation_id).order_by(
        models.ChatMessage.created_at.asc()
    ).all()
