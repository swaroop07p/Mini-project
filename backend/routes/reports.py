"""
backend/routes/reports.py - Assessment Export Endpoints (CSV & PDF).
Conforming to prompt.md Section 18 (Reports and Exports).
"""
from fastapi import APIRouter, HTTPException, status, Depends, Response
from typing import Optional, Dict, Any, List
from backend.services.report_service import report_service
from backend.database import db_manager
from backend.security import get_optional_user

router = APIRouter(prefix="/reports", tags=["Reports"])

def _find_report_target(item_id: str, user_id: Optional[str] = None) -> tuple[str, Dict[str, Any]]:
    """
    Finds a batch job or single analysis by ID from memory or MongoDB.
    Returns (item_type, data) where item_type is 'batch' or 'single'.
    """
    # 1. Check batch_jobs in memory
    batch = db_manager.in_memory.batch_jobs.get(item_id)
    if batch:
        return ("batch", batch)

    # 2. Check analyses in memory
    analysis = db_manager.in_memory.find_analysis_by_id(item_id)
    if analysis:
        return ("single", analysis)

    # 3. Check MongoDB if connected
    if db_manager.is_connected and db_manager.db is not None:
        try:
            b_mongo = db_manager.db.batch_jobs.find_one({"job_id": item_id})
            if b_mongo:
                b_mongo.pop("_id", None)
                return ("batch", b_mongo)

            a_mongo = db_manager.db.analyses.find_one({"id": item_id})
            if a_mongo:
                a_mongo.pop("_id", None)
                return ("single", a_mongo)
        except Exception as e:
            print(f"[Reports] MongoDB search warning: {e}")

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Report dataset '{item_id}' not found."
    )


@router.get("/csv/{item_id}")
def export_csv_report(
    item_id: str,
    user: Optional[dict] = Depends(get_optional_user)
):
    """
    Exports assessment questions and cognitive predictions as a structured CSV file.
    Accepts either a batch job ID or a single analysis ID.
    """
    item_type, data = _find_report_target(item_id, user.get("user_id") if user else None)

    if item_type == "batch":
        records = data.get("results", [])
        csv_bytes = report_service.generate_csv_report(records)
        filename = f"assessment_{data.get('filename') or item_id}.csv".replace(" ", "_")
    else:
        records = [{
            "question_text": data.get("question_text", ""),
            "prediction": data,
            "marks": data.get("marks")
        }]
        csv_bytes = report_service.generate_csv_report(records)
        filename = f"analysis_{item_id[:8]}.csv"

    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=\"{filename}\""
        }
    )


@router.get("/pdf/{item_id}")
def export_pdf_report(
    item_id: str,
    user: Optional[dict] = Depends(get_optional_user)
):
    """
    Exports an assessment analytics report as a professional PDF document.
    Accepts either a batch job ID or a single analysis ID.
    """
    item_type, data = _find_report_target(item_id, user.get("user_id") if user else None)

    if item_type == "batch":
        pdf_bytes = report_service.generate_pdf_report(
            summary_data=data,
            title=f"Assessment Report ({data.get('filename') or item_id[:8]})"
        )
        filename = f"assessment_report_{item_id[:8]}.pdf"
    else:
        # Wrap single analysis into summary structure
        b_name = data.get("predicted_bloom_name", "Unknown")
        summary_data = {
            "valid_questions": 1,
            "bloom_distribution": {b_name: 1},
            "results": [{
                "question_text": data.get("question_text", ""),
                "prediction": data
            }]
        }
        pdf_bytes = report_service.generate_pdf_report(
            summary_data=summary_data,
            title="Question Analysis Report"
        )
        filename = f"question_report_{item_id[:8]}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=\"{filename}\""
        }
    )
