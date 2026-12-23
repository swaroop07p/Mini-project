"""
backend/routes/public.py - Public Guest API Endpoints.
Conforming to prompt.md Section 12.1 and 15.2.
"""
from fastapi import APIRouter, HTTPException, status
from backend.schemas.analysis import SingleQuestionRequest, PredictionResponse
from backend.services.analysis_service import analysis_service, get_engine
from backend.database import db_manager
from backend.config import settings
from ml.engineering_taxonomy import ENGINEERING_TAXONOMY

router = APIRouter(prefix="", tags=["Public"])

@router.api_route("/health", methods=["GET", "HEAD"])
def get_health():
    """Returns system status, ML model readiness, and database connectivity."""
    engine = get_engine()
    model_loaded = (engine is not None and engine.bloom_pipeline is not None)
    return {
        "status": "healthy" if model_loaded else "degraded",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "ml_model_loaded": model_loaded,
        "database_connected": db_manager.is_connected,
        "database_mode": "MongoDB Atlas" if db_manager.is_connected else "In-Memory Resilient Repository"
    }

@router.get("/public/capabilities")
def get_capabilities():
    """Returns platform capabilities, supported engineering branches, subjects, and limitations."""
    engine = get_engine()
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "supported_bloom_levels": [
            {"level": 1, "name": "Remember", "desc": "Retrieve facts, terms, and definitions"},
            {"level": 2, "name": "Understand", "desc": "Explain, interpret, and summarize meaning"},
            {"level": 3, "name": "Apply", "desc": "Execute calculations, algorithms, and procedures"},
            {"level": 4, "name": "Analyze", "desc": "Compare, contrast, and examine trade-offs"},
            {"level": 5, "name": "Evaluate", "desc": "Critique, assess against criteria, and justify"},
            {"level": 6, "name": "Create", "desc": "Design, formulate, and synthesize new structures"}
        ],
        "engineering_branches": [
            {"code": code, "name": data["name"], "subjects_count": len(data["subjects"])}
            for code, data in ENGINEERING_TAXONOMY.items()
        ],
        "engineering_taxonomy": {
            code: {
                "name": data["name"],
                "subjects": {
                    subj: sdata["topics"]
                    for subj, sdata in data["subjects"].items()
                }
            }
            for code, data in ENGINEERING_TAXONOMY.items()
        },
        "general_subjects": engine.supported_subjects if engine else [],
        "supported_file_types": [".csv", ".pdf"],
        "max_upload_size_mb": settings.MAX_UPLOAD_SIZE_MB,
        "disclaimer": "Predictions estimate suggested cognitive demand to assist educators; they do not measure student ability."
    }

@router.post("/public/analyze", response_model=PredictionResponse)
def public_analyze(request: SingleQuestionRequest):
    """
    Public single-question analyzer for guest visitors.
    Processes question via ML pipeline with full explainability.
    Does not persist guest data to history.
    """
    return analysis_service.analyze_single(request, user_id=None)
