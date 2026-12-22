"""
backend/schemas/paper_studio.py - Request and Response Schemas for Smart Question Paper Studio.
Protected exclusively for users logged in with role == 'teacher'.
"""
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


class PaperFormattingConfig(BaseModel):
    page_size: str = Field(default="A4")
    page_border: bool = Field(default=True)
    border_style: str = Field(default="single")  # none | single | double
    table_borders: bool = Field(default=True)
    font_family: str = Field(default="serif")  # serif | sans
    base_font_size: int = Field(default=11, ge=9, le=16)
    margin_mm: int = Field(default=14, ge=8, le=25)


class PaperMetadata(BaseModel):
    college_name: str = ""
    institute_subtitle: str = ""
    exam_title: str = ""
    subject_code: str = ""
    subject_name: str = ""
    department: str = ""
    semester: str = ""
    academic_year: str = ""
    duration: str = "03 Hours"
    max_marks: str = "100"
    header_text: str = ""
    footer_left: str = ""
    footer_right: str = ""
    show_page_numbers: bool = True


class PaperDocumentCreate(BaseModel):
    title: str = Field(default="Untitled Question Paper", min_length=1, max_length=250)
    template_id: str = Field(default="vtu_cbcs")
    content_html: str = Field(default="", max_length=500000)
    content_json: Optional[Dict[str, Any]] = None
    metadata: Optional[PaperMetadata] = None
    formatting: Optional[PaperFormattingConfig] = None


class PaperDocumentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=250)
    template_id: Optional[str] = None
    content_html: Optional[str] = Field(default=None, max_length=500000)
    content_json: Optional[Dict[str, Any]] = None
    metadata: Optional[PaperMetadata] = None
    formatting: Optional[PaperFormattingConfig] = None


class PaperDocumentResponse(BaseModel):
    id: str
    user_id: str
    title: str
    template_id: str
    content_html: str
    content_json: Optional[Dict[str, Any]] = None
    metadata: PaperMetadata = Field(default_factory=PaperMetadata)
    formatting: PaperFormattingConfig = Field(default_factory=PaperFormattingConfig)
    version: int = 1
    created_at: str
    updated_at: str


class PaperDocumentSummary(BaseModel):
    id: str
    title: str
    template_id: str
    version: int
    created_at: str
    updated_at: str
    subject_name: str = ""
    subject_code: str = ""


class PaperExportPdfRequest(BaseModel):
    title: str = "Question Paper"
    template_id: str = "blank"
    content_html: str = Field(..., min_length=1, max_length=500000)
    metadata: Optional[PaperMetadata] = None
    formatting: Optional[PaperFormattingConfig] = None
