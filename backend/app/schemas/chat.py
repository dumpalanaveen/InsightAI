from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    dataset_id: Optional[str] = None
    message: str


class ChatMessageOut(BaseModel):
    id: str
    role: str
    content: str
    agent_used: Optional[str] = None
    chart_json: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ChatResponse(BaseModel):
    conversation_id: str
    reply: ChatMessageOut
    agents_invoked: List[str] = []


class ConversationOut(BaseModel):
    id: str
    title: str
    dataset_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationCreate(BaseModel):
    dataset_id: Optional[str] = None
    title: Optional[str] = None


class ConversationUpdate(BaseModel):
    title: str
