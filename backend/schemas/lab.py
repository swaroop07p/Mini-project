"""
backend/schemas/lab.py - Cognitive Intelligence Lab Schemas.
Conforming to prompt.md Section 13 (Modules 13.1 to 13.8).
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

# 1. Cognitive Robustness (13.1)
class RobustnessTestRequest(BaseModel):
    question_text: str = Field(..., min_length=5)

class ParaphraseResult(BaseModel):
    paraphrase: str
    predicted_bloom_level: int
    predicted_bloom_name: str
    confidence: float
    is_consistent: bool

class RobustnessTestResponse(BaseModel):
    original_question: str
    original_bloom_level: int
    original_bloom_name: str
    original_confidence: float
    paraphrase_consistency_score: float # PCS %
    prediction_agreement_count: int
    total_paraphrases: int
    confidence_variation: float
    paraphrase_results: List[ParaphraseResult]
    robustness_warning: Optional[str] = None

# 2. Six-Level Question Progression (13.3 A)
class SixLevelProgressionRequest(BaseModel):
    topic: str = Field(..., min_length=2)
    subject: Optional[str] = "Data Structures & Algorithms"
    branch: Optional[str] = "CSE"

class GeneratedProgressionItem(BaseModel):
    intended_bloom_level: int
    intended_bloom_name: str
    question_text: str
    predicted_bloom_level: int
    predicted_bloom_name: str
    confidence: float
    matches_intent: bool

class SixLevelProgressionResponse(BaseModel):
    topic: str
    subject: str
    branch: str
    questions: List[GeneratedProgressionItem]
    overall_alignment_score: float

# 3. Question Upgrader / Transformation (13.3 B)
class QuestionUpgraderRequest(BaseModel):
    question_text: str = Field(..., min_length=5)
    target_bloom_level: int = Field(..., ge=1, le=6)

class QuestionUpgraderResponse(BaseModel):
    original_question: str
    current_bloom_level: int
    current_bloom_name: str
    target_bloom_level: int
    target_bloom_name: str
    modified_question: str
    modified_predicted_level: int
    modified_predicted_name: str
    modified_confidence: float
    is_aligned: bool
    targeted_cognitive_operation: str
    pedagogical_difference: str

# 4. Compound-Question Decomposition (13.8)
class DecompositionRequest(BaseModel):
    question_text: str = Field(..., min_length=5)

class SubQuestionComponent(BaseModel):
    component_index: int
    sub_text: str
    predicted_bloom_level: int
    predicted_bloom_name: str
    confidence: float
    cognitive_cue: str

class DecompositionResponse(BaseModel):
    original_question: str
    is_compound: bool
    num_components: int
    components: List[SubQuestionComponent]
    overall_aggregation_policy: str
    dominant_bloom_level: int
    dominant_bloom_name: str

# 5. Assessment Blueprint Optimization (13.4)
class BlueprintTarget(BaseModel):
    bloom_level: int
    target_percentage: float # e.g. 20.0%

class BlueprintOptimizationRequest(BaseModel):
    title: str = "Mid-Term Assessment Blueprint"
    branch: str = "CSE"
    subject: str = "Data Structures & Algorithms"
    total_marks: float = 50.0
    total_questions: int = 5
    target_bloom_distribution: List[BlueprintTarget]
    question_bank_ids: Optional[List[str]] = None

class BlueprintQuestionSelection(BaseModel):
    question_id: str
    question_text: str
    bloom_level: int
    bloom_name: str
    marks: float
    topic: str

class BlueprintOptimizationResponse(BaseModel):
    title: str
    is_feasible: bool
    total_marks: float
    selected_questions: List[BlueprintQuestionSelection]
    actual_bloom_distribution: Dict[str, float]
    actual_marks_distribution: Dict[str, float]
    constraint_status: str
    missing_requirements_explanation: Optional[str] = None


# 6. Duplicate / Semantic Similarity & Question Quality Check (12.10 & 12.11)
class SimilarityCheckRequest(BaseModel):
    question_text: str = Field(..., min_length=5)
    threshold: float = Field(default=0.35, ge=0.05, le=0.99)


class SimilarityMatch(BaseModel):
    source: str # question_bank | analysis_history
    record_id: str
    question_text: str
    similarity_score: float
    match_type: str # exact_duplicate | semantically_similar
    bloom_level: Optional[int] = None
    bloom_name: Optional[str] = None
    subject: Optional[str] = None


class QuestionQualityFinding(BaseModel):
    code: str
    severity: str # info | warning
    message: str


class SimilarityAndQualityResponse(BaseModel):
    question_text: str
    compared_records_count: int
    matches: List[SimilarityMatch]
    quality_findings: List[QuestionQualityFinding]
    disclaimer: str
