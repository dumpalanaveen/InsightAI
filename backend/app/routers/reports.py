import os

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.database import get_db
from app.db import models
from app.services import data_service, gemini_service, report_service


router = APIRouter(prefix="/api/reports", tags=["Reports"])


@router.get("")
def list_reports(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    reports = db.query(models.Report).filter(
        models.Report.owner_id == user.id
    ).order_by(
        models.Report.created_at.desc()
    ).all()

    return [
        {
            "id": r.id,
            "title": r.title,
            "created_at": r.created_at,
            "download_url": f"/api/reports/{r.id}/download"
        }
        for r in reports
    ]
@router.get("/{report_id}/download")
def download_report(
    report_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):

    report = db.query(models.Report).filter(
        models.Report.id == report_id,
        models.Report.owner_id == user.id
    ).first()

    if not report:
        raise HTTPException(404, detail="Report not found")

    return FileResponse(
        report.filepath,
        filename=f"{report.title}.pdf",
        media_type="application/pdf"
    )


@router.delete("/{report_id}", status_code=204)
def delete_report(
    report_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):

    report = db.query(models.Report).filter(
        models.Report.id == report_id,
        models.Report.owner_id == user.id
    ).first()

    if not report:
        raise HTTPException(404, detail="Report not found")


    # Delete PDF file
    if report.filepath and os.path.exists(report.filepath):
        os.remove(report.filepath)


    # Delete database entry
    db.delete(report)
    db.commit()

    return None

@router.post("/generate/{dataset_id}")
def generate_report(
    dataset_id: str,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    dataset = db.query(models.Dataset).filter(
        models.Dataset.id == dataset_id,
        models.Dataset.owner_id == user.id
    ).first()

    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    data_summary = data_service.get_dataset_summary(dataset)

    recommendations = gemini_service.generate_recommendations(data_summary)

    filepath = report_service.generate_report_pdf(
    title=f"Report for {dataset.filename}",
    dataset_summary=f"Dataset: {dataset.filename}",
    data_summary=data_summary,
    recommendations=recommendations,
)

    report = models.Report(
    title=f"{dataset.filename} Report",
    filepath=filepath,
    owner_id=user.id,
    dataset_id=dataset.id,
)

    db.add(report)
    db.commit()
    db.refresh(report)

    return {
        "id": report.id,
        "title": report.title,
        "download_url": f"/api/reports/{report.id}/download",
    }