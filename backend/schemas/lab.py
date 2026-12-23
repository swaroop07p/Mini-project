"""
backend/schemas/lab.py - Cognitive Intelligence Lab Schemas.
Conforming to prompt.md Section 13 & 14.4 plus Gemini-powered workflows.
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


# 1. Robustness & Consistency Engine (13.3 A)
class RobustnessTestRequest(BaseModel):
    question_text: str = Field(..., min_length=5, max_length=5000)
    engine_mode: str = Field(default="gemini", description="gemini or local_ml")


class ParaphraseResult(BaseModel):
    paraphrase: str
    predicted_level: int
    predicted_name: str
    confidence: float
    match_baseline: bool
    variation_style: str = "Academic Paraphrase"


class RobustnessTestResponse(BaseModel):
    original_question: str
    baseline_level: int
    baseline_name: str
    baseline_confidence: float
    paraphrase_consistency_score: float
    stability_status: str  # High Stability, Moderate Stability, Sensitive to Phrasing
    paraphrase_results: List[ParaphraseResult]
    generation_source: str = "fallback"  # gemini | fallback
    llm_model: Optional[str] = None
    llm_notice: Optional[str] = None


# 2. 6-Level Progression Studio (13.2)
class SixLevelProgressionRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=300)
    subject: str = Field(default="Engineering")
    branch: str = Field(default="CSE")
    save_to_workspace: bool = Field(
        default=True,
        description="Save generated questions to Question Bank, Analysis History, and Paper Studio.",
    )


class ProgressionQuestion(BaseModel):
    level: int
    level_name: str
    question_text: str
    predicted_level: int
    predicted_name: str
    predicted_confidence: float = 0.0
    is_verified_alignment: bool
    suggested_marks: int = 8
    cognitive_rationale: str = ""
    saved_question_bank_id: Optional[str] = None
    saved_analysis_id: Optional[str] = None


class SixLevelProgressionResponse(BaseModel):
    topic: str
    subject: str
    branch: str
    questions: List[ProgressionQuestion]
    generation_source: str = "fallback"  # gemini | fallback
    llm_model: Optional[str] = None
    llm_notice: Optional[str] = None
    saved_to_bank_count: int = 0
    saved_to_history_count: int = 0


# 3. Question Upgrader / All-6-Level Transformation (13.3 B)
class QuestionUpgraderRequest(BaseModel):
    question_text: str = Field(..., min_length=5, max_length=5000)
    target_bloom_level: Optional[int] = Field(default=None, ge=1, le=6)
    branch: Optional[str] = None
    subject: Optional[str] = None
    save_to_workspace: bool = Field(
        default=True,
        description="Save all 6 transformed questions to Question Bank, History, and Paper Studio.",
    )


class UpgradedLevelItem(BaseModel):
    target_bloom_level: int
    target_bloom_name: str
    upgraded_question: str
    predicted_bloom_level: int
    predicted_bloom_name: str
    predicted_confidence: float
    is_aligned: bool
    targeted_cognitive_operation: str
    pedagogical_difference: str
    suggested_marks: int = 8
    saved_question_bank_id: Optional[str] = None
    saved_analysis_id: Optional[str] = None


class QuestionUpgraderResponse(BaseModel):
    original_question: str
    current_bloom_level: int
    current_bloom_name: str
    current_confidence: float = 0.0
    detected_branch: str = "CSE"
    detected_subject: str = "General Engineering"
    upgraded_levels: List[UpgradedLevelItem] = []
    # Compatibility fields (mapped to requested target_bloom_level or highest level)
    target_bloom_level: int
    target_bloom_name: str
    modified_question: str
    modified_predicted_level: int
    modified_predicted_name: str
    modified_confidence: float
    is_aligned: bool
    targeted_cognitive_operation: str
    pedagogical_difference: str
    generation_source: str = "fallback"  # gemini | fallback
    llm_model: Optional[str] = None
    llm_notice: Optional[str] = None
    saved_to_bank_count: int = 0
    saved_to_history_count: int = 0


# 4. Compound-Question Decomposition (13.8)
class DecompositionRequest(BaseModel):
    question_text: str = Field(..., min_length=5, max_length=5000)
    engine_mode: str = Field(default="gemini", description="gemini or local_ml")


class DecomposedComponent(BaseModel):
    sub_question: str
    predicted_level: int
    predicted_name: str
    confidence: float
    detected_cues: List[str]
    task_role: str = "Cognitive Task"


class DecompositionResponse(BaseModel):
    original_question: str
    is_compound: bool
    component_count: int
    overall_bloom_level: int
    overall_bloom_name: str
    aggregation_rule: str
    components: List[DecomposedComponent]
    decomposition_summary: str = ""
    generation_source: str = "fallback"  # gemini | fallback
    llm_model: Optional[str] = None
    llm_notice: Optional[str] = None


# 5. Assessment Blueprint Optimiser (13.6)
class BlueprintTarget(BaseModel):
    bloom_level: int = Field(..., ge=1, le=6)
    target_percentage: float = Field(..., ge=0.0, le=100.0)


class BlueprintOptimizationRequest(BaseModel):
    blueprint_title: str = Field(default="Balanced Engineering Mid-Term Assessment")
    branch: str = Field(default="CSE")
    subject: str = Field(default="Data Structures & Algorithms")
    total_marks: float = Field(..., gt=0)
    total_questions: int = Field(..., ge=1, le=100)
    target_bloom_distribution: List[BlueprintTarget]
    question_bank_ids: Optional[List[str]] = None


class BlueprintOptimizationResponse(BaseModel):
    is_feasible: bool
    blueprint_title: str
    total_questions_selected: int
    total_marks_selected: float
    actual_bloom_distribution: Dict[str, float]
    actual_bloom_counts: Dict[str, int] = {}
    target_bloom_distribution: Dict[str, float] = {}
    bloom_alignment_score: float = 0.0
    available_pool_count: int = 0
    selected_questions: List[Dict[str, Any]]
    missing_requirements_explanation: Optional[str] = None


# 6. Duplicate & Quality Audit (13.4 & 13.7)
class SimilarityAuditRequest(BaseModel):
    question_text: str = Field(..., min_length=5, max_length=5000)
    threshold: float = Field(default=0.35, ge=0.1, le=0.95)


class QualityFinding(BaseModel):
    code: str
    severity: str  # info | warning
    message: str


class SimilarityMatch(BaseModel):
    id: str
    record_id: str
    question_text: str
    similarity_score: float
    match_type: str = "similar"  # exact_duplicate | similar
    bloom_name: str
    subject: str


class SimilarityAuditResponse(BaseModel):
    question_text: str
    word_count: int
    is_compound: bool
    ambiguity_flags: List[str]
    quality_findings: List[QualityFinding] = []
    quality_score: float
    quality_status: str  # Clear, Needs Review, Ambiguous
    compared_records_count: int = 0
    matches_found: int
    matches: List[SimilarityMatch]
