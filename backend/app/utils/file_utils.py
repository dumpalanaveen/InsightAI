import os
import uuid

from fastapi import UploadFile

from app.core.config import settings


def save_upload(file: UploadFile, subdir: str = "") -> str:
    """Persist an uploaded file to disk under UPLOAD_DIR and return its path."""
    target_dir = os.path.join(settings.UPLOAD_DIR, subdir) if subdir else settings.UPLOAD_DIR
    os.makedirs(target_dir, exist_ok=True)

    ext = os.path.splitext(file.filename)[1]
    unique_name = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(target_dir, unique_name)

    with open(filepath, "wb") as f:
        content = file.file.read()
        f.write(content)

    return filepath


def file_size_mb(filepath: str) -> float:
    return os.path.getsize(filepath) / (1024 * 1024)
