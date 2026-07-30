from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.database import get_db
from app.db import models
from app.services import data_service, viz_service, gemini_service, memory_service

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/{dataset_id}/dashboard")
def get_dashboard(dataset_id: str, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    """Auto-generate charts + a headline insight summary for a dataset."""
    dataset = db.query(models.Dataset).filter(
        models.Dataset.id == dataset_id, models.Dataset.owner_id == user.id
    ).first()
    if not dataset:
        raise HTTPException(404, detail="Dataset not found")

    df = data_service.load_dataframe(dataset.filepath)
    charts = viz_service.auto_dashboard(df)
    stats = data_service.get_stats(df)
    correlations = data_service.detect_correlations(df)

    return {
        "dataset_id": dataset_id,
        "filename": dataset.filename,
        "charts": charts,
        "stats": stats,
        "correlations": correlations,
    }


@router.get("/{dataset_id}/insights")
def get_insights(dataset_id: str, db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    """Generate (and cache) an automatic natural-language insight summary + recommendations."""
    dataset = db.query(models.Dataset).filter(
        models.Dataset.id == dataset_id, models.Dataset.owner_id == user.id
    ).first()
    if not dataset:
        raise HTTPException(404, detail="Dataset not found")

    df = data_service.load_dataframe(dataset.filepath)
    stats = data_service.get_stats(df)
    correlations = data_service.detect_correlations(df)

    prompt = (
        f"Dataset '{dataset.filename}' has {df.shape[0]} rows and {df.shape[1]} columns.\n"
        f"Summary stats: {stats}\nTop correlations: {correlations}\n\n"
        "Write: (1) a 3-4 sentence executive summary of what stands out in this data, "
        "then (2) 3 actionable business recommendations as a numbered list."
    )
    text = gemini_service.generate(
        prompt, system_instruction="You are an expert data analyst producing an executive briefing."
    )

    summary, _, recs = text.partition("1.")
    recommendations = ("1." + recs) if recs else ""

    memory_service.save_insight(db, dataset_id, summary=summary.strip(), recommendations=recommendations.strip())

    return {"summary": summary.strip(), "recommendations": recommendations.strip() or text}
