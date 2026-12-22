"""
ORM models.

Memory design:
- ChatMessage      -> short-term memory (per-session conversation turns)
- UserPreference    -> long-term memory (persists across sessions,
                        e.g. preferred chart style, tone, recurring goals)
- InsightSummary    -> long-term memory of generated insights, reused by
                        agents as context in future sessions
"""
import uuid
from datetime import datetime

from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text
)
from sqlalchemy.orm import relationship

from app.db.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_uuid)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    photo = relationship("UserPhoto", uselist=False, cascade="all, delete-orphan")

    @property
    def picture(self):
        return self.photo.url if self.photo else None

    datasets = relationship("Dataset", back_populates="owner", cascade="all, delete")
    documents = relationship("Document", back_populates="owner", cascade="all, delete")
    conversations = relationship("Conversation", back_populates="owner", cascade="all, delete")
    preferences = relationship("UserPreference", back_populates="owner", cascade="all, delete")


class UserPhoto(Base):
    __tablename__ = "user_photos"

    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    url = Column(String, nullable=False)


class GoogleIdentity(Base):
    __tablename__ = "google_identities"

    subject = Column(String, primary_key=True)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(String, primary_key=True, default=gen_uuid)
    owner_id = Column(String, ForeignKey("users.id"))
    filename = Column(String, nullable=False)
    filepath = Column(String, nullable=False)
    file_type = Column(String, nullable=False)  # csv | xlsx
    rows = Column(Integer, default=0)
    columns = Column(Integer, default=0)
    column_info = Column(Text)  # JSON string: {col: dtype}
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="datasets")
    insights = relationship("InsightSummary", back_populates="dataset", cascade="all, delete")


class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=gen_uuid)
    owner_id = Column(String, ForeignKey("users.id"))
    filename = Column(String, nullable=False)
    filepath = Column(String, nullable=False)
    num_chunks = Column(Integer, default=0)
    collection_name = Column(String, nullable=False)  # Chroma collection id
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="documents")


class Conversation(Base):
    __tablename__ = "conversations"

    id = Column(String, primary_key=True, default=gen_uuid)
    owner_id = Column(String, ForeignKey("users.id"))
    title = Column(String, default="New Conversation")
    dataset_id = Column(String, ForeignKey("datasets.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="conversations")
    messages = relationship("ChatMessage", back_populates="conversation", cascade="all, delete")


class ChatMessage(Base):
    """Short-term memory: one row per conversational turn."""
    __tablename__ = "chat_messages"

    id = Column(String, primary_key=True, default=gen_uuid)
    conversation_id = Column(String, ForeignKey("conversations.id"))
    role = Column(String, nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    agent_used = Column(String, nullable=True)  # which agent produced this
    chart_json = Column(Text, nullable=True)  # plotly figure JSON if any
    created_at = Column(DateTime, default=datetime.utcnow)

    conversation = relationship("Conversation", back_populates="messages")


class UserPreference(Base):
    """Long-term memory: durable facts/preferences about the user."""
    __tablename__ = "user_preferences"

    id = Column(String, primary_key=True, default=gen_uuid)
    owner_id = Column(String, ForeignKey("users.id"))
    key = Column(String, nullable=False)     # e.g. "preferred_chart_type"
    value = Column(String, nullable=False)   # e.g. "bar"
    updated_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="preferences")


class InsightSummary(Base):
    """Long-term memory: durable record of insights generated per dataset."""
    __tablename__ = "insight_summaries"

    id = Column(String, primary_key=True, default=gen_uuid)
    dataset_id = Column(String, ForeignKey("datasets.id"))
    summary = Column(Text, nullable=False)
    recommendations = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    dataset = relationship("Dataset", back_populates="insights")


class Report(Base):
    __tablename__ = "reports"

    id = Column(String, primary_key=True, default=gen_uuid)
    owner_id = Column(String, ForeignKey("users.id"))
    dataset_id = Column(String, ForeignKey("datasets.id"), nullable=True)
    title = Column(String, nullable=False)
    filepath = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
