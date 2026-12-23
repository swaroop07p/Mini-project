"""
backend/routes/question_bank.py - Question Bank Management Routes.
Conforming to prompt.md Section 12.12 and 15.5, synced with MongoDB Atlas.
"""
from fastapi import APIRouter, HTTPException, status, Depends
from typing import Optional, List
from backend.schemas.question_bank import QuestionBankCreate, QuestionBankItem
from backend.security import get_current_user
from backend.database import db_manager
from backend.services.analysis_service import get_engine
from ml.lexicon import BLOOM_LEVEL_MAP

router = APIRouter(prefix="/question-bank", tags=["Question Bank"])


@router.get("", response_model=List[QuestionBankItem])
def list_questions(
    branch: Optional[str] = None,
    subject: Optional[str] = None,
    bloom_level: Optional[int] = None,
    current_user: dict = Depends(get_current_user)
):
    """Lists saved questions in user's question bank with optional filtering."""
    uid = current_user["user_id"]
    if db_manager.is_connected and db_manager.db is not None:
        try:
            query: dict = {"user_id": uid}
            if bloom_level is not None:
                query["bloom_level"] = int(bloom_level)
            cursor = db_manager.db.question_banks.find(query).sort("created_at", -1)
            for doc in cursor:
                doc.pop("_id", None)
                if doc.get("id"):
                    db_manager.in_memory.question_banks[doc["id"]] = doc
        except Exception as e:
            print(f"[DB] MongoDB question_banks query warning: {e}")

    items = db_manager.in_memory.list_question_bank(
        user_id=uid,
        branch=branch,
        subject=subject,
        bloom_level=bloom_level
    )
    return [QuestionBankItem(**i) for i in items]


@router.post("", response_model=QuestionBankItem)
def create_question(
    data: QuestionBankCreate,
    current_user: dict = Depends(get_current_user)
):
    """
    Saves a new question to the user's question bank.
    Automatically classifies Bloom level and engineering subject/topic if not provided.
    """
    engine = get_engine()
    bloom_lvl = data.bloom_level
    b_name = BLOOM_LEVEL_MAP.get(bloom_lvl, "") if bloom_lvl else ""
    branch_val = data.branch or "CSE"
    subject_val = data.subject or "Data Structures & Algorithms"
    topic_val = data.topic or "General"

    # If bloom_level not provided, infer using ML model
    if not bloom_lvl:
        pred = engine.predict(data.question_text, user_branch=branch_val, user_subject=subject_val)
        bloom_lvl = pred["predicted_bloom_level"]
        b_name = pred["predicted_bloom_name"]
        eng = pred.get("engineering_analysis")
        if eng:
            branch_val = eng.get("branch", branch_val)
            subject_val = eng.get("subject", subject_val)
            topic_val = eng.get("topic", topic_val)

    q_doc = {
        "user_id": current_user["user_id"],
        "question_text": data.question_text.strip(),
        "branch": branch_val,
        "subject": subject_val,
        "topic": topic_val,
        "bloom_level": bloom_lvl,
        "bloom_name": b_name,
        "marks": data.marks or 10.0,
        "tags": data.tags or [],
        "source": data.source or "manual"
    }

    qid = db_manager.in_memory.insert_question_bank(q_doc)
    q_doc["id"] = qid

    if db_manager.is_connected and db_manager.db is not None:
        try:
            db_manager.db.question_banks.insert_one(q_doc.copy())
        except Exception as e:
            print(f"[DB] MongoDB question_banks insert error: {e}")

    return QuestionBankItem(**q_doc)


@router.delete("/{question_id}")
def delete_question(
    question_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Deletes a question from the question bank."""
    uid = current_user["user_id"]
    deleted_mem = db_manager.in_memory.delete_question_bank(
        qid=question_id,
        user_id=uid
    )
    deleted_mongo = False
    if db_manager.is_connected and db_manager.db is not None:
        try:
            res = db_manager.db.question_banks.delete_one({"id": question_id, "user_id": uid})
            deleted_mongo = res.deleted_count > 0
        except Exception as e:
            print(f"[DB] MongoDB question_banks delete error: {e}")

    if not deleted_mem and not deleted_mongo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found or access denied."
        )
    return {"message": "Question removed from question bank."}
