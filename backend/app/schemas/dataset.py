from datetime import datetime
from typing import Optional, Dict, Any
from pydantic import BaseModel


class DatasetOut(BaseModel):
    id: str
    filename: str
    file_type: str
    rows: int
    columns: int
    column_info: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True


class DatasetPreview(BaseModel):
    dataset: DatasetOut
    preview: list
    stats: Dict[str, Any]


class DocumentOut(BaseModel):
    id: str
    filename: str
    num_chunks: int
    uploaded_at: datetime

    class Config:
        from_attributes = True
