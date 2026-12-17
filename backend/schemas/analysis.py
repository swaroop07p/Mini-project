"""
backend/schemas/analysis.py - Request and Response Schemas for Single, Batch, and PDF Analysis.
Conforming to prompt.md Section 14.4.
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class SingleQuestionRequest(BaseModel):
    question_text: str = Field(..., min_length=2, max_length=5000, description="The educational or exam question text.")
    subject: Optional[str] = Field(default=None, description="Optional user subject hint/override.")
    branch: Optional[str] = Field(default=None, description="Optional engineering branch hint/override (CSE, ECE, EEE, MECH, CIVIL, FIRST_YEAR).")
    marks: Optional[float] = Field(default=None, description="Optional assigned marks for the question.")
    topic: Optional[str] = Field(default=None, description="Optional syllabus topic.")
    save_to_history: Optional[bool] = Field(default=True, description="Whether to persist to user history (authenticated only).")

class LexicalCue(BaseModel):
    term: str
    bloom_level: int
    bloom_name: str
    start: int
    end: int

class ModelEvidence(BaseModel):
    feature: str
    weight: float
    contribution: float

class AlternativeClass(BaseModel):
    level: int
    name: str
    probability: float
    margin: float

class EngineeringAnalysis(BaseModel):
    branch: str
    branch_name: str
    branch_confidence: float
    all_branch_probabilities: Dict[str, float]
    subject: str
    subject_confidence: float
    top_candidate_subjects: List[Dict[str, Any]]
    topic: str
    topic_confidence: float
    is_engineering: bool

class SubjectPrediction(BaseModel):
    predicted_subject: str
    confidence: float
    is_supported: bool
    supported_subjects: List[str]

class PredictionResponse(BaseModel):
    id: Optional[str] = None
    question_text: str
    cleaned_text: Optional[str] = None
    predicted_bloom_level: Optional[int] = None
    predicted_bloom_name: Optional[str] = None
    confidence: float
    class_probabilities: Dict[str, float]
    alternative_class: Optional[AlternativeClass] = None
    status: str # available, caution, manual_review
    status_reason: str
    engineering_analysis: Optional[EngineeringAnalysis] = None
    subject_prediction: Optional[SubjectPrediction] = None
    user_subject: Optional[str] = None
    user_branch: Optional[str] = None
    marks: Optional[float] = None
    lexical_cues: List[LexicalCue] = []
    model_evidence: List[ModelEvidence] = []
    is_out_of_domain: bool = False
    model_version: str = "2.0.0"
    disclaimer: str
    timestamp: Optional[str] = None

class BatchAnalysisItem(BaseModel):
    row_index: int
    question_text: str
    marks: Optional[float] = None
    prediction: PredictionResponse

class BatchAnalysisResponse(BaseModel):
    job_id: str
    filename: Optional[str] = None
    total_questions: int
    valid_questions: int
    bloom_distribution: Dict[str, int]
    bloom_percentage: Dict[str, float]
    branch_distribution: Dict[str, int]
    subject_distribution: Dict[str, int]
    total_marks: Optional[float] = None
    marks_by_bloom: Dict[str, float] = {}
    results: List[BatchAnalysisItem]
    created_at: str


class BatchQuestionInput(BaseModel):
    question_text: str = Field(..., min_length=2, max_length=5000)
    marks: Optional[float] = None
    subject: Optional[str] = None
    branch: Optional[str] = None


class BatchQuestionsRequest(BaseModel):
    filename: Optional[str] = "Confirmed Questions"
    questions: List[BatchQuestionInput] = Field(..., min_length=1, max_length=500)


class PDFExtractedQuestion(BaseModel):
    index: int
    question_text: str
    marks: Optional[float] = None


class PDFExtractionResponse(BaseModel):
    filename: str
    total_extracted: int
    full_text_preview: str
    questions: List[PDFExtractedQuestion]
    extraction_notice: str
