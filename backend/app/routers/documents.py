import os
import uuid
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session
import traceback
from app.core.deps import get_current_user
from app.core.config import settings
from app.db.database import get_db
from app.db import models
from app.schemas.dataset import DocumentOut
from app.services import rag_service
from app.utils.file_utils import save_upload, file_size_mb

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentOut, status_code=201)
def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, detail="Only PDF files are supported")

    filepath = save_upload(file, subdir="documents")

    if file_size_mb(filepath) > settings.MAX_UPLOAD_MB:
        os.remove(filepath)
        raise HTTPException(
            400,
            detail=f"File exceeds max size of {settings.MAX_UPLOAD_MB}MB"
        )

    document_id = str(uuid.uuid4())

    try:
        num_chunks = rag_service.ingest_pdf(filepath, document_id)

    except Exception as e:
        traceback.print_exc()

        if os.path.exists(filepath):
            os.remove(filepath)

        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    document = models.Document(
        id=document_id,
        owner_id=user.id,
        filename=file.filename,
        filepath=filepath,
        num_chunks=num_chunks,
        collection_name=f"doc_{document_id}".replace("-", ""),
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    # remove temporary uploaded PDF after processing
    if os.path.exists(filepath):
        os.remove(filepath)

    return document


@router.get("", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    return db.query(models.Document).filter(models.Document.owner_id == user.id).order_by(
        models.Document.uploaded_at.desc()
    ).all()



@router.delete("/{document_id}", status_code=204)
def delete_document(document_id: str, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    doc = db.query(models.Document).filter(
        models.Document.id == document_id, models.Document.owner_id == user.id
    ).first()
    if not doc:
        raise HTTPException(404, detail="Document not found")
    if os.path.exists(doc.filepath):
        os.remove(doc.filepath)
    db.delete(doc)
    db.commit()
    return None
