"""
backend/schemas/feedback.py - Teacher Feedback and Disagreement Review Schemas.
Conforming to prompt.md Section 13.6.
"""
from pydantic import BaseModel, Field
from typing import Optional

class FeedbackSubmitRequest(BaseModel):
    analysis_id: Optional[str] = None
    question_text: str = Field(..., min_length=5)
    original_bloom_level: int = Field(..., ge=1, le=6)
    corrected_bloom_level: int = Field(..., ge=1, le=6)
    corrected_branch: Optional[str] = Field(default=None, max_length=64)
    corrected_subject: Optional[str] = Field(default=None, max_length=150)
    reason: Optional[str] = Field(default=None, max_length=1000)

class FeedbackItem(BaseModel):
    id: str
    user_id: str
    analysis_id: Optional[str] = None
    question_text: str
    original_bloom_level: int
    original_bloom_name: str
    corrected_bloom_level: int
    corrected_bloom_name: str
    corrected_branch: Optional[str] = None
    corrected_subject: Optional[str] = None
    reason: Optional[str] = None
    status: str = "pending" # pending, approved, rejected
    reviewer_id: Optional[str] = None
    created_at: str

class FeedbackReviewRequest(BaseModel):
    status: str = Field(..., description="approved or rejected")
