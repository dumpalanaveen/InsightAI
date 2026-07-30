import os
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.config import settings
from app.db.database import get_db
from app.db import models
from app.schemas.dataset import DatasetOut, DatasetPreview
from app.services import data_service
from app.utils.file_utils import save_upload, file_size_mb

router = APIRouter(prefix="/api/datasets", tags=["Datasets"])

ALLOWED_EXT = {".csv", ".xlsx", ".xls"}


@router.post("/upload", response_model=DatasetPreview, status_code=201)
def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, detail="Only .csv, .xlsx, .xls files are supported")

    filepath = save_upload(file, subdir="datasets")

    if file_size_mb(filepath) > settings.MAX_UPLOAD_MB:
        os.remove(filepath)
        raise HTTPException(400, detail=f"File exceeds max size of {settings.MAX_UPLOAD_MB}MB")

    try:
        df = data_service.load_dataframe(filepath)
    except Exception as e:
        os.remove(filepath)
        raise HTTPException(400, detail=f"Could not parse file: {e}")

    profile = data_service.profile_dataframe(df)

    dataset = models.Dataset(
        owner_id=user.id,
        filename=file.filename,
        filepath=filepath,
        file_type=ext.lstrip("."),
        rows=profile["rows"],
        columns=profile["columns"],
        column_info=profile["column_info"],
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)

    return DatasetPreview(
        dataset=DatasetOut.model_validate(dataset),
        preview=data_service.get_preview(df),
        stats=data_service.get_stats(df),
    )


@router.get("", response_model=list[DatasetOut])
def list_datasets(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    return db.query(models.Dataset).filter(models.Dataset.owner_id == user.id).order_by(
        models.Dataset.uploaded_at.desc()
    ).all()


@router.get("/{dataset_id}/preview", response_model=DatasetPreview)
def preview_dataset(dataset_id: str, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    dataset = _get_owned_dataset(db, dataset_id, user.id)
    df = data_service.load_dataframe(dataset.filepath)
    return DatasetPreview(
        dataset=DatasetOut.model_validate(dataset),
        preview=data_service.get_preview(df),
        stats=data_service.get_stats(df),
    )


@router.delete("/{dataset_id}", status_code=204)
def delete_dataset(dataset_id: str, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    dataset = _get_owned_dataset(db, dataset_id, user.id)
    if os.path.exists(dataset.filepath):
        os.remove(dataset.filepath)
    db.delete(dataset)
    db.commit()
    return None


def _get_owned_dataset(db: Session, dataset_id: str, user_id: str) -> models.Dataset:
    dataset = db.query(models.Dataset).filter(
        models.Dataset.id == dataset_id, models.Dataset.owner_id == user_id
    ).first()
    if not dataset:
        raise HTTPException(404, detail="Dataset not found")
    return dataset
