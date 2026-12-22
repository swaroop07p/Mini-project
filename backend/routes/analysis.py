"""
backend/routes/analysis.py - Analysis Routes (Single, Batch CSV, and PDF Exam Paper Processing).
Conforming to prompt.md Section 12.1, 12.4, 12.5, 14.2, and 15.4.
"""
from fastapi import APIRouter, HTTPException, status, Depends, UploadFile, File, Form
from typing import Optional, List
from backend.schemas.analysis import (
    SingleQuestionRequest,
    PredictionResponse,
    BatchAnalysisResponse,
    BatchQuestionsRequest,
    PDFExtractionResponse,
    PDFExtractedQuestion,
)
from backend.services.analysis_service import analysis_service
from backend.services.document_service import document_service
from backend.security import get_current_user
from backend.database import db_manager

router = APIRouter(prefix="/analyses", tags=["Analysis"])

@router.post("/single", response_model=PredictionResponse)
def analyze_single_authenticated(
    request: SingleQuestionRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Authenticated single question analysis.
    Executes prediction and persists to personal user history.
    """
    return analysis_service.analyze_single(request, user_id=current_user["user_id"])

@router.get("/history", response_model=List[PredictionResponse])
def get_analysis_history(
    limit: int = 50,
    skip: int = 0,
    current_user: dict = Depends(get_current_user)
):
    """Retrieves saved analysis history for the current authenticated user."""
    uid = current_user["user_id"]
    if db_manager.is_connected and db_manager.db is not None:
        try:
            cursor = (
                db_manager.db.analyses
                .find({"user_id": uid})
                .sort("timestamp", -1)
                .skip(skip)
                .limit(limit)
            )
            docs = []
            for r in cursor:
                r.pop("_id", None)
                db_manager.in_memory.analyses[r["id"]] = r
                docs.append(r)
            if docs:
                return [PredictionResponse(**r) for r in docs]
        except Exception as e:
            print(f"[DB] MongoDB history query warning: {e}")

    records = db_manager.in_memory.list_analyses_for_user(
        user_id=uid,
        limit=limit,
        skip=skip
    )
    return [PredictionResponse(**r) for r in records]


@router.get("/batches", response_model=List[BatchAnalysisResponse])
def get_batch_jobs(
    limit: int = 25,
    current_user: dict = Depends(get_current_user)
):
    """Lists saved batch/paper analysis jobs owned by the authenticated user."""
    uid = current_user["user_id"]
    if db_manager.is_connected and db_manager.db is not None:
        try:
            cursor = (
                db_manager.db.batch_jobs
                .find({"user_id": uid})
                .sort("created_at", -1)
                .limit(limit)
            )
            docs = []
            for j in cursor:
                j.pop("_id", None)
                db_manager.in_memory.batch_jobs[j["job_id"]] = j
                docs.append(j)
            if docs:
                return [BatchAnalysisResponse(**j) for j in docs]
        except Exception as e:
            print(f"[DB] MongoDB batches query warning: {e}")

    jobs = [
        j for j in db_manager.in_memory.batch_jobs.values()
        if j.get("user_id") == uid
    ]
    jobs.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return [BatchAnalysisResponse(**j) for j in jobs[:limit]]


@router.post("/batch-questions", response_model=BatchAnalysisResponse)
def analyze_confirmed_questions(
    request: BatchQuestionsRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Runs batch ML inference on user-confirmed/mapped questions from CSV or reviewed PDF extraction.
    """
    rows = [q.model_dump() for q in request.questions]
    return analysis_service.analyze_batch(
        question_rows=rows,
        user_id=current_user["user_id"],
        filename=request.filename
    )


@router.post("/pdf/extract", response_model=PDFExtractionResponse)
async def extract_pdf_for_review(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Extracts digital text and segments numbered questions + marks from an uploaded PDF
    for educator review and correction before running ML inference.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a .pdf document."
        )

    content = await file.read()
    extracted_rows, full_text = document_service.extract_pdf_questions(content, file.filename)
    questions = [
        PDFExtractedQuestion(
            index=idx,
            question_text=row["question_text"],
            marks=row.get("marks")
        )
        for idx, row in enumerate(extracted_rows, 1)
    ]
    return PDFExtractionResponse(
        filename=file.filename,
        total_extracted=len(questions),
        full_text_preview=full_text[:4000],
        questions=questions,
        extraction_notice=(
            "Automated PDF segmentation may misread complex layouts, equations, or diagrams. "
            "Review and edit questions/marks below before running classification."
        )
    )

@router.get("/{analysis_id}", response_model=PredictionResponse)
def get_analysis_by_id(
    analysis_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Retrieves an individual analysis owned by the user."""
    record = db_manager.in_memory.find_analysis_by_id(
        aid=analysis_id,
        user_id=current_user["user_id"]
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found or access denied."
        )
    return PredictionResponse(**record)

@router.delete("/{analysis_id}")
def delete_analysis_by_id(
    analysis_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Deletes an analysis owned by the current user."""
    deleted = db_manager.in_memory.delete_analysis(
        aid=analysis_id,
        user_id=current_user["user_id"]
    )
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found or access denied."
        )
    return {"message": "Analysis deleted successfully."}

@router.post("/batch-csv", response_model=BatchAnalysisResponse)
async def upload_batch_csv(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Uploads a CSV file of questions, parses question and metadata columns,
    and runs batch ML inference with complete Bloom and Engineering distributions.
    """
    if not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a .csv format."
        )

    content = await file.read()
    question_rows = document_service.parse_csv_questions(content, file.filename)
    batch_res = analysis_service.analyze_batch(
        question_rows=question_rows,
        user_id=current_user["user_id"],
        filename=file.filename
    )
    return batch_res

@router.post("/pdf", response_model=BatchAnalysisResponse)
async def upload_pdf_exam_paper(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Uploads a PDF question paper, extracts digital text, segments questions and marks,
    and returns question-level predictions with paper analytics.
    """
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be a .pdf document."
        )

    content = await file.read()
    question_rows, _ = document_service.extract_pdf_questions(content, file.filename)
    if not question_rows:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not segment any valid questions from this PDF. Try 'Extract for Review' to inspect the raw text."
        )
    batch_res = analysis_service.analyze_batch(
        question_rows=question_rows,
        user_id=current_user["user_id"],
        filename=file.filename
    )
    return batch_res
