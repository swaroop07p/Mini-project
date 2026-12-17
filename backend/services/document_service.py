"""
backend/services/document_service.py - CSV Parsing & PDF Digital Text Extraction & Question Segmentation.
Conforming to prompt.md Section 12.4, 12.5, 14.2, and 14.3.
"""
import io
import re
import pandas as pd
from typing import List, Dict, Any, Tuple
from pypdf import PdfReader
from fastapi import HTTPException, status

class DocumentService:
    @staticmethod
    def parse_csv_questions(file_content: bytes, filename: str) -> List[Dict[str, Any]]:
        """
        Parses uploaded CSV bytes, maps question and metadata columns,
        and returns list of question dicts.
        """
        try:
            # Try utf-8-sig first, then utf-8, then latin1
            try:
                df = pd.read_csv(io.BytesIO(file_content), encoding="utf-8-sig")
            except UnicodeDecodeError:
                df = pd.read_csv(io.BytesIO(file_content), encoding="latin1")
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to parse CSV file: {str(e)}"
            )

        if df.empty:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The uploaded CSV file is empty."
            )

        # Identify question column
        col_lower = {str(c).strip().lower(): c for c in df.columns}
        q_col = None
        for candidate in ["question_text", "question", "questions", "q_text", "prompt", "item"]:
            if candidate in col_lower:
                q_col = col_lower[candidate]
                break

        if not q_col:
            # Fall back to first text column
            for col in df.columns:
                if df[col].dtype == object:
                    q_col = col
                    break

        if not q_col:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not detect a question text column in the CSV. Expected column name like 'question_text' or 'question'."
            )

        # Optional columns
        marks_col = col_lower.get("marks") or col_lower.get("mark") or col_lower.get("score")
        subject_col = col_lower.get("subject") or col_lower.get("course")
        branch_col = col_lower.get("branch") or col_lower.get("dept") or col_lower.get("department")

        rows = []
        for _, row in df.iterrows():
            q_val = row.get(q_col)
            if pd.isna(q_val) or not str(q_val).strip():
                continue

            item = {
                "question_text": str(q_val).strip(),
                "marks": row.get(marks_col) if marks_col else None,
                "subject": str(row.get(subject_col)).strip() if subject_col and not pd.isna(row.get(subject_col)) else None,
                "branch": str(row.get(branch_col)).strip() if branch_col and not pd.isna(row.get(branch_col)) else None
            }
            rows.append(item)

        if not rows:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No valid question rows found in the CSV."
            )

        return rows

    @staticmethod
    def extract_pdf_questions(file_content: bytes, filename: str) -> Tuple[List[Dict[str, Any]], str]:
        """
        Extracts digital selectable text from PDF using pypdf, segments into questions,
        and attempts to extract marks where present.
        """
        try:
            reader = PdfReader(io.BytesIO(file_content))
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unable to read PDF file: {str(e)}"
            )

        if len(reader.pages) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded PDF has 0 pages."
            )

        full_text = ""
        for page_idx, page in enumerate(reader.pages, 1):
            extracted = page.extract_text() or ""
            full_text += f"\n--- Page {page_idx} ---\n" + extracted

        if not full_text.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="The PDF contains no digital selectable text. Scanned document review required."
            )

        # Question segmentation regex pattern
        # Matches patterns like:
        # 1. Question...
        # Q1. Question...
        # 1(a) Question...
        # Question 1: ...
        q_pattern = re.compile(
            r'(?:^|\n)\s*(?:Q\.?\s*\d+|\b\d+\s*[\.\)]|\b\d+\s*\([a-zA-Z]\)|\b[a-zA-Z]\s*[\.\)]|\bQuestion\s*\d+[:\.]?)\s+',
            re.MULTILINE
        )

        marks_pattern = re.compile(
            r'\[\s*(\d+(?:\.\d+)?)\s*(?:M|marks?|pts?)?\s*\]|\(\s*(\d+(?:\.\d+)?)\s*(?:M|marks?|pts?)\s*\)',
            re.IGNORECASE
        )

        splits = list(q_pattern.finditer(full_text))
        extracted_questions = []

        if splits:
            for i in range(len(splits)):
                start = splits[i].end()
                end = splits[i + 1].start() if i + 1 < len(splits) else len(full_text)
                raw_chunk = full_text[start:end].strip()

                # Clean header artifacts
                chunk = re.sub(r'--- Page \d+ ---', '', raw_chunk).strip()
                if len(chunk) < 5:
                    continue

                # Search marks
                marks_val = None
                m_match = marks_pattern.search(chunk)
                if m_match:
                    try:
                        marks_val = float(m_match.group(1) or m_match.group(2))
                    except ValueError:
                        marks_val = None

                extracted_questions.append({
                    "question_text": chunk,
                    "marks": marks_val
                })
        else:
            # Fallback: split by double newlines or sentences if no explicit numbers found
            paragraphs = [p.strip() for p in full_text.split("\n\n") if len(p.strip()) > 15]
            for p in paragraphs:
                if not p.startswith("--- Page"):
                    extracted_questions.append({
                        "question_text": p,
                        "marks": None
                    })

        return extracted_questions, full_text

document_service = DocumentService()
