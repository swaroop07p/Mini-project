"""
backend/routes/feedback.py - Teacher Feedback and Disagreement Intelligence Routes.
Conforming to prompt.md Section 13.6 and 15.5.
"""
from fastapi import APIRouter, HTTPException, status, Depends
from typing import Optional, List
from backend.schemas.feedback import FeedbackSubmitRequest, FeedbackItem, FeedbackReviewRequest
from backend.security import get_current_user, require_role
from backend.database import db_manager
from ml.lexicon import BLOOM_LEVEL_MAP

router = APIRouter(prefix="/feedback", tags=["Feedback & Human Review"])

@router.post("", response_model=FeedbackItem)
def submit_feedback(
    request: FeedbackSubmitRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Submits a teacher correction for a Bloom level prediction.
    Saved as 'pending' unverified review item without auto-retraining.
    """
    orig_name = BLOOM_LEVEL_MAP.get(request.original_bloom_level, "Unknown")
    corr_name = BLOOM_LEVEL_MAP.get(request.corrected_bloom_level, "Unknown")

    doc = {
        "user_id": current_user["user_id"],
        "analysis_id": request.analysis_id,
        "question_text": request.question_text.strip(),
        "original_bloom_level": request.original_bloom_level,
        "original_bloom_name": orig_name,
        "corrected_bloom_level": request.corrected_bloom_level,
        "corrected_bloom_name": corr_name,
        "corrected_branch": request.corrected_branch.strip() if request.corrected_branch else None,
        "corrected_subject": request.corrected_subject.strip() if request.corrected_subject else None,
        "reason": request.reason.strip() if request.reason else None,
        "status": "pending"
    }

    fid = db_manager.in_memory.insert_feedback(doc)
    doc["id"] = fid
    if db_manager.is_connected and db_manager.db is not None:
        try:
            db_manager.db.feedback.insert_one(dict(doc))
        except Exception as e:
            print(f"[DB] MongoDB feedback insert warning: {e}")

    # Also persist correction to Dataset/user_feedback_corrections.csv for future retraining
    try:
        import csv
        import os
        fb_csv = os.path.join("Dataset", "user_feedback_corrections.csv")
        file_exists = os.path.exists(fb_csv)
        with open(fb_csv, "a", newline="", encoding="utf-8") as f:
            writer = csv.writer(f)
            if not file_exists:
                writer.writerow([
                    "question_text",
                    "original_bloom_level",
                    "corrected_bloom_level",
                    "corrected_branch",
                    "corrected_subject",
                    "reason",
                ])
            writer.writerow([
                doc["question_text"],
                doc["original_bloom_level"],
                doc["corrected_bloom_level"],
                doc["corrected_branch"] or "",
                doc["corrected_subject"] or "",
                doc["reason"] or "",
            ])
    except Exception:
        pass

    return FeedbackItem(**doc)

@router.get("", response_model=List[FeedbackItem])
def list_feedback(
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lists feedback records for educator review."""
    if db_manager.is_connected and db_manager.db is not None:
        try:
            query = {"status": status} if status else {}
            cursor = db_manager.db.feedback.find(query).sort("created_at", -1)
            docs = []
            for f in cursor:
                f.pop("_id", None)
                db_manager.in_memory.feedback[f["id"]] = f
                docs.append(f)
            if docs:
                return [FeedbackItem(**i) for i in docs]
        except Exception:
            pass
    items = db_manager.in_memory.list_feedback(status=status)
    return [FeedbackItem(**i) for i in items]

@router.post("/{feedback_id}/review", response_model=FeedbackItem)
def review_feedback(
    feedback_id: str,
    review_req: FeedbackReviewRequest,
    current_user: dict = Depends(require_role(["teacher", "admin"]))
):
    """Approves or rejects a submitted teacher correction."""
    valid_statuses = ["approved", "rejected"]
    if review_req.status not in valid_statuses:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Status must be one of {valid_statuses}."
        )

    updated = db_manager.in_memory.update_feedback_status(
        fid=feedback_id,
        new_status=review_req.status,
        reviewer_id=current_user["user_id"]
    )
    if db_manager.is_connected and db_manager.db is not None:
        try:
            from datetime import datetime, timezone
            db_manager.db.feedback.update_one(
                {"id": feedback_id},
                {"$set": {
                    "status": review_req.status,
                    "reviewer_id": current_user["user_id"],
                    "reviewed_at": datetime.now(timezone.utc).isoformat()
                }}
            )
            found = db_manager.db.feedback.find_one({"id": feedback_id})
            if found:
                found.pop("_id", None)
                db_manager.in_memory.feedback[feedback_id] = found
                updated = found
        except Exception:
            pass
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Feedback record not found."
        )
    return FeedbackItem(**updated)
