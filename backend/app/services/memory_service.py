"""
Memory management built on SQLite (via SQLAlchemy models):

- Short-term memory: recent turns in the current Conversation, used to give
  the agents dialogue context (who asked what, what was already answered).
- Long-term memory: UserPreference key/value pairs and InsightSummary rows
  that persist across sessions and are re-injected into agent prompts so
  the assistant "remembers" a user's recurring interests and prior findings.
"""
from typing import List, Optional

from sqlalchemy.orm import Session

from app.db import models


def get_or_create_conversation(
    db: Session,
    user_id: str,
    conversation_id: Optional[str],
    dataset_id: Optional[str] = None,
) -> models.Conversation:

    # 1. If conversation ID is provided, return it
    if conversation_id:
        convo = (
            db.query(models.Conversation)
            .filter(
                models.Conversation.id == conversation_id,
                models.Conversation.owner_id == user_id,
            )
            .first()
        )

        if convo:
            return convo

    # 2. If dataset is provided, reuse existing conversation
    if dataset_id:
        convo = (
            db.query(models.Conversation)
            .filter(
                models.Conversation.owner_id == user_id,
                models.Conversation.dataset_id == dataset_id,
            )
            .order_by(models.Conversation.created_at.desc())
            .first()
        )

        if convo:
            return convo

    # 3. Otherwise create a new conversation
    convo = models.Conversation(
        owner_id=user_id,
        dataset_id=dataset_id,
        title="New Conversation",
    )

    db.add(convo)
    db.commit()
    db.refresh(convo)

    return convo


def get_short_term_history(db: Session, conversation_id: str, limit: int = 10) -> List[models.ChatMessage]:
    msgs = (
        db.query(models.ChatMessage)
        .filter(models.ChatMessage.conversation_id == conversation_id)
        .order_by(models.ChatMessage.created_at.desc())
        .limit(limit)
        .all()
    )
    return list(reversed(msgs))


def add_message(db: Session, conversation_id: str, role: str, content: str,
                 agent_used: Optional[str] = None, chart_json: Optional[str] = None) -> models.ChatMessage:
    msg = models.ChatMessage(
        conversation_id=conversation_id,
        role=role,
        content=content,
        agent_used=agent_used,
        chart_json=chart_json,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def format_history_for_prompt(messages: List[models.ChatMessage]) -> str:
    lines = []
    for m in messages:
        speaker = "User" if m.role == "user" else "Assistant"
        lines.append(f"{speaker}: {m.content}")
    return "\n".join(lines)


# ---- Long-term memory ----

def set_preference(db: Session, user_id: str, key: str, value: str) -> models.UserPreference:
    pref = db.query(models.UserPreference).filter(
        models.UserPreference.owner_id == user_id,
        models.UserPreference.key == key,
    ).first()
    if pref:
        pref.value = value
    else:
        pref = models.UserPreference(owner_id=user_id, key=key, value=value)
        db.add(pref)
    db.commit()
    return pref


def get_preferences(db: Session, user_id: str) -> dict:
    prefs = db.query(models.UserPreference).filter(models.UserPreference.owner_id == user_id).all()
    return {p.key: p.value for p in prefs}


def save_insight(db: Session, dataset_id: str, summary: str, recommendations: str = "") -> models.InsightSummary:
    insight = models.InsightSummary(dataset_id=dataset_id, summary=summary, recommendations=recommendations)
    db.add(insight)
    db.commit()
    db.refresh(insight)
    return insight


def get_recent_insights(db: Session, dataset_id: str, limit: int = 3) -> List[models.InsightSummary]:
    return (
        db.query(models.InsightSummary)
        .filter(models.InsightSummary.dataset_id == dataset_id)
        .order_by(models.InsightSummary.created_at.desc())
        .limit(limit)
        .all()
    )
