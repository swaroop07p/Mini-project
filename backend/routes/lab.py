"""
backend/routes/lab.py - Cognitive Intelligence Lab Endpoints.
Conforming to prompt.md Section 13 and 15.6.
Integrates Gemini LLM capabilities alongside our trained ML Bloom classifier
and full workspace persistence.
"""
from fastapi import APIRouter, Depends
from backend.schemas.lab import (
    RobustnessTestRequest,
    RobustnessTestResponse,
    SixLevelProgressionRequest,
    SixLevelProgressionResponse,
    QuestionUpgraderRequest,
    QuestionUpgraderResponse,
    DecompositionRequest,
    DecompositionResponse,
    BlueprintOptimizationRequest,
    BlueprintOptimizationResponse,
    SimilarityAuditRequest,
    SimilarityAuditResponse,
)
from backend.services.lab_service import lab_service
from backend.services.gemini_service import gemini_lab_service
from backend.security import get_current_user

router = APIRouter(prefix="/lab", tags=["Cognitive Intelligence Lab"])


@router.get("/status")
def get_lab_status(current_user: dict = Depends(get_current_user)):
    """Reports Gemini LLM availability status for Cognitive Lab indicators."""
    return {
        "gemini_configured": gemini_lab_service.is_configured(),
        "ml_engine_loaded": lab_service.engine is not None,
    }


@router.post("/robustness", response_model=RobustnessTestResponse)
def test_robustness(
    request: RobustnessTestRequest,
    current_user: dict = Depends(get_current_user),
):
    """Paraphrase consistency and adversarial robustness evaluation using Gemini + ML model."""
    return lab_service.test_robustness(request.question_text, engine_mode=request.engine_mode)


@router.post("/progression", response_model=SixLevelProgressionResponse)
def generate_progression(
    request: SixLevelProgressionRequest,
    current_user: dict = Depends(get_current_user),
):
    """Generates a 6-level Bloom's Taxonomy question progression via Gemini + ML verification + DB sync."""
    return lab_service.generate_progression(
        topic=request.topic,
        subject=request.subject,
        branch=request.branch,
        user_id=current_user["user_id"],
        save_to_workspace=request.save_to_workspace,
    )


@router.post("/upgrade", response_model=QuestionUpgraderResponse)
def upgrade_question(
    request: QuestionUpgraderRequest,
    current_user: dict = Depends(get_current_user),
):
    """Reframes a question across all 6 Bloom levels via Gemini + ML verification + DB sync."""
    return lab_service.upgrade_question(
        question_text=request.question_text,
        target_bloom_level=request.target_bloom_level,
        branch=request.branch,
        subject=request.subject,
        user_id=current_user["user_id"],
        save_to_workspace=request.save_to_workspace,
    )


@router.post("/decompose", response_model=DecompositionResponse)
def decompose_question(
    request: DecompositionRequest,
    current_user: dict = Depends(get_current_user),
):
    """Compound-question multi-clause cognitive decomposition via Gemini + ML classifier."""
    return lab_service.decompose_question(request.question_text, engine_mode=request.engine_mode)


@router.post("/blueprint", response_model=BlueprintOptimizationResponse)
def optimize_blueprint(
    request: BlueprintOptimizationRequest,
    current_user: dict = Depends(get_current_user),
):
    """Optimizes selection from Question Bank to match Bloom distribution and total marks."""
    return lab_service.optimize_blueprint(request, user_id=current_user["user_id"])


@router.post("/similarity", response_model=SimilarityAuditResponse)
def check_similarity_and_quality(
    request: SimilarityAuditRequest,
    current_user: dict = Depends(get_current_user),
):
    """Audits question clarity and detects near-duplicate phrasing against question bank & history."""
    return lab_service.check_similarity_and_quality(
        question_text=request.question_text,
        user_id=current_user["user_id"],
        threshold=request.threshold,
    )
