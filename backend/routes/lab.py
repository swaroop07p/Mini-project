"""
backend/routes/lab.py - Cognitive Intelligence Lab Routes.
Conforming to prompt.md Section 13 (Modules 13.1, 13.3, 13.4, 13.8).
"""
from fastapi import APIRouter, Depends
from backend.schemas.lab import (
    RobustnessTestRequest, RobustnessTestResponse,
    SixLevelProgressionRequest, SixLevelProgressionResponse,
    QuestionUpgraderRequest, QuestionUpgraderResponse,
    DecompositionRequest, DecompositionResponse,
    BlueprintOptimizationRequest, BlueprintOptimizationResponse,
    SimilarityCheckRequest, SimilarityAndQualityResponse
)
from backend.services.lab_service import lab_service
from backend.security import get_current_user

router = APIRouter(prefix="/lab", tags=["Cognitive Intelligence Lab"])

@router.post("/robustness", response_model=RobustnessTestResponse)
def test_robustness(
    request: RobustnessTestRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Cognitive Robustness & Consistency Testing Engine (13.1).
    Evaluates whether Bloom prediction stays consistent across meaning-preserving paraphrases.
    Calculates Paraphrase Consistency Score (PCS).
    """
    return lab_service.test_robustness(request.question_text)

@router.post("/progression", response_model=SixLevelProgressionResponse)
def generate_progression(
    request: SixLevelProgressionRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Cognitive Question Design Studio - Six-Level Progression (13.3 A).
    Generates a progression of questions spanning all six Bloom levels for a topic.
    """
    return lab_service.generate_progression(
        topic=request.topic,
        subject=request.subject or "Data Structures & Algorithms",
        branch=request.branch or "CSE"
    )

@router.post("/upgrade", response_model=QuestionUpgraderResponse)
def upgrade_question(
    request: QuestionUpgraderRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Question Improvement & Cognitive-Level Upgrader (13.3 B).
    Transforms an existing question to target a higher or different cognitive demand level.
    """
    return lab_service.upgrade_question(
        question_text=request.question_text,
        target_bloom_level=request.target_bloom_level
    )

@router.post("/decompose", response_model=DecompositionResponse)
def decompose_question(
    request: DecompositionRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Compound-Question Decomposition & Multi-Operation Analysis (13.8).
    Identifies multi-clause instructions and evaluates per-component cognitive demand.
    """
    return lab_service.decompose_question(request.question_text)

@router.post("/blueprint", response_model=BlueprintOptimizationResponse)
def optimize_blueprint(
    request: BlueprintOptimizationRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Assessment Blueprint Optimization Engine (13.4).
    Selects eligible questions from question bank matching marks and target Bloom distribution.
    """
    return lab_service.optimize_blueprint(request, user_id=current_user["user_id"])


@router.post("/similarity", response_model=SimilarityAndQualityResponse)
def check_similarity_and_quality(
    request: SimilarityCheckRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Duplicate / Semantic Similarity Detection & Question Quality Analyzer (12.10 & 12.11).
    """
    return lab_service.check_similarity_and_quality(
        question_text=request.question_text,
        user_id=current_user["user_id"],
        threshold=request.threshold
    )
