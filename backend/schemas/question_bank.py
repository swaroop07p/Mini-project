"""
backend/schemas/question_bank.py - Question Bank Management Schemas.
"""
from pydantic import BaseModel, Field
from typing import Optional, List

class QuestionBankCreate(BaseModel):
    question_text: str = Field(..., min_length=5, max_length=5000)
    branch: Optional[str] = "CSE"
    subject: Optional[str] = "Data Structures & Algorithms"
    topic: Optional[str] = "General"
    bloom_level: Optional[int] = Field(default=None, ge=1, le=6)
    marks: Optional[float] = 10.0
    tags: List[str] = []
    source: Optional[str] = "manual" # manual, generated, uploaded, verified

class QuestionBankItem(BaseModel):
    id: str
    user_id: str
    question_text: str
    branch: str
    subject: str
    topic: str
    bloom_level: int
    bloom_name: str
    marks: float
    tags: List[str]
    source: str
    created_at: str

class QuestionBankFilter(BaseModel):
    branch: Optional[str] = None
    subject: Optional[str] = None
    topic: Optional[str] = None
    bloom_level: Optional[int] = None
