"""
backend/services/document_service.py - CSV Parsing & PDF Digital Text Extraction & Question Segmentation.
Conforming to prompt.md Section 12.4, 12.5, 14.2, and 14.3.
"""
import glob
import importlib
import io
import math
import os
import re
import shutil
import pandas as pd
from typing import List, Dict, Any, Optional, Tuple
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
            q_text = DocumentService._clean_cell(row.get(q_col))
            if not q_text:
                continue

            item = {
                "question_text": q_text,
                "marks": row.get(marks_col) if marks_col else None,
                "subject": DocumentService._clean_cell(row.get(subject_col)) if subject_col else None,
                "branch": DocumentService._clean_cell(row.get(branch_col)) if branch_col else None,
            }
            rows.append(item)

        if not rows:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No valid question rows found in the CSV."
            )

        return rows

    @staticmethod
    def _clean_cell(val: Any) -> Optional[str]:
        """Extracts a stripped non-empty string from a DataFrame cell without ambiguous pd.isna bool unions."""
        if val is None or (isinstance(val, float) and math.isnan(val)):
            return None
        if isinstance(val, type(pd.NA)):
            return None
        text = str(val).strip()
        if not text or text.lower() in ("nan", "nat", "none", "<na>"):
            return None
        return text

    @staticmethod
    def _ocr_pdf_fallback(file_content: bytes) -> str:
        """
        Optional OCR fallback for scanned/image-only PDFs when pytesseract + pdf2image
        are available in the runtime environment. Auto-detects Windows default install paths.
        """
        try:
            pytesseract = importlib.import_module("pytesseract")
            pdf2image_mod = importlib.import_module("pdf2image")
            convert_from_bytes = getattr(pdf2image_mod, "convert_from_bytes")
        except ImportError:
            return ""

        # Auto-detect Tesseract on Windows if not on PATH
        if not shutil.which("tesseract"):
            for candidate in [
                r"C:\Program Files\Tesseract-OCR\tesseract.exe",
                r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
            ]:
                if os.path.exists(candidate):
                    pytesseract.pytesseract.tesseract_cmd = candidate
                    break

        # Auto-detect Poppler bin folder on Windows if not on PATH
        poppler_path = None
        if not shutil.which("pdftoppm"):
            winget_links = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Links")
            if os.path.exists(os.path.join(winget_links, "pdftoppm.exe")):
                poppler_path = winget_links
            else:
                matches = glob.glob(
                    os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages", "*Poppler*", "**", "pdftoppm.exe"),
                    recursive=True,
                )
                if matches:
                    poppler_path = os.path.dirname(matches[0])

        try:
            ocr_kwargs: Dict[str, Any] = {"dpi": 200}
            if poppler_path:
                ocr_kwargs["poppler_path"] = poppler_path
            images = convert_from_bytes(file_content, **ocr_kwargs)
            ocr_pages = []
            for idx, img in enumerate(images, 1):
                txt = pytesseract.image_to_string(img) or ""
                if txt.strip():
                    ocr_pages.append(f"\n--- Page {idx} (OCR) ---\n{txt}")
            return "".join(ocr_pages)
        except Exception:
            return ""

    @staticmethod
    def _clean_pdf_chunk(raw_chunk: str) -> str:
        """Cleans headers, page markers, subject codes, CO/PO footers, OR/Section lines, and wrapped line breaks."""
        boilerplate = re.compile(
            r'^(?:---\s*Page\s*\d+(?:\s*\(OCR\))?\s*---|'
            r'Page\s+\d+\s+of\s+\d+|'
            r'OR|'
            r'PART\s*[-:]?\s*[A-Z0-9]+|'
            r'SECTION\s*[-:]?\s*[A-Z0-9]+|'
            r'MODULE\s*[-:]?\s*\d+|'
            r'UNIT\s*[-:]?\s*\d+|'
            r'[A-Z0-9]{4,12}/[A-Z0-9]{1,6}|'
            r'\*?Bloom.?s\s+Taxonomy\s+Level.*|'
            r'It\s+is\s+also\s+desirable\s+to\s+indicate.*|'
            r'attained\s+by\s+every\s+bit\s+of\s+questions\.?|'
            r'\*+\s*END\s+OF\s+(?:QUESTION\s+)?PAPER\s*\*+|'
            r'(?:Max\.?\s*Marks|Time)\s*[:\-].*)$',
            re.IGNORECASE
        )
        cleaned_lines = []
        for line in raw_chunk.splitlines():
            s = line.strip()
            if not s or boilerplate.match(s):
                continue
            cleaned_lines.append(s)

        # Join wrapped lines and fix hyphenated line-breaks (e.g. "algo- rithm" -> "algorithm")
        joined = " ".join(cleaned_lines)
        joined = re.sub(r'(\w+)-\s+(\w+)', r'\1\2', joined)
        joined = re.sub(r'\s+', ' ', joined).strip()
        return joined

    @staticmethod
    def _preprocess_exam_text(full_text: str) -> str:
        """
        Strips college/exam header blocks (Note:, Constants:, USN, Subject) before the first
        question/module and truncates trailing CO/PO/Bloom mapping tables.
        """
        # 1. Truncate trailing CO/PO/Bloom mapping tables (e.g. Pages 3-4 of VTU papers)
        table_cutoff = re.search(
            r'(?:^|\n)\s*(?:Table\s+showing\s+the\s+Bloom|Question\s+Bloom.?s\s+Taxonomy\s+Level\s+attached|CO\s*[-–]\s*PO\s+Mapping)',
            full_text,
            re.IGNORECASE | re.MULTILINE,
        )
        if table_cutoff:
            full_text = full_text[:table_cutoff.start()]

        # 2. Skip college/exam header & Note/Constants instructions before the first Module/Q1
        first_q_anchor = re.search(
            r'(?:^|\n)\s*(?:Module\s*[-:]?\s*1|Unit\s*[-:]?\s*1|PART\s*[-:]?\s*A|Q\.?\s*0?1\b|Question\s*1\b)',
            full_text,
            re.IGNORECASE | re.MULTILINE,
        )
        if first_q_anchor:
            full_text = full_text[first_q_anchor.start():]

        return full_text

    def extract_pdf_questions(self, file_content: bytes, filename: str) -> Tuple[List[Dict[str, Any]], str]:
        """
        Extracts digital selectable text from PDF using pypdf (with optional OCR fallback),
        strips exam headers/CO-PO tables/leaked Bloom tags, segments questions & sub-questions,
        and extracts marks.
        """
        if not file_content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded PDF file is empty."
            )
        if len(file_content) > 15 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="PDF exceeds the 15 MB size limit."
            )

        try:
            reader = PdfReader(io.BytesIO(file_content))
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unable to read PDF file: {str(e)}"
            )

        if reader.is_encrypted:
            try:
                if reader.decrypt("") == 0:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="PDF is password-protected and cannot be read."
                    )
            except HTTPException:
                raise
            except Exception:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="PDF is encrypted and cannot be decrypted."
                )

        if len(reader.pages) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded PDF has 0 pages."
            )

        full_text = ""
        raw_char_count = 0
        for page_idx, page in enumerate(reader.pages, 1):
            extracted = page.extract_text() or ""
            raw_char_count += len(extracted.strip())
            full_text += f"\n--- Page {page_idx} ---\n" + extracted

        # Scanned / image-only PDF detection (including scanned PDFs with a short URL/watermark)
        avg_chars_per_page = raw_char_count / max(1, len(reader.pages))
        alpha_word_count = len(re.findall(r'[A-Za-z]{2,}', full_text))
        if raw_char_count < 25 or avg_chars_per_page < 120 or alpha_word_count < 15:
            ocr_text = self._ocr_pdf_fallback(file_content)
            if len(ocr_text.strip()) >= 25:
                full_text = ocr_text
            elif raw_char_count < 25:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        "No selectable text found in this PDF (it appears to be a scanned image). "
                        "Upload a digital-text PDF, or install pytesseract + poppler for OCR support."
                    )
                )

        cleaned_doc = self._preprocess_exam_text(full_text)

        # Question & sub-question segmentation pattern:
        # Matches Q.01 a, Q1., 1(a), (a), Question 1:, 1., and line-start sub-parts like "b Describe..."
        q_pattern = re.compile(
            r'(?:^|\n)\s*(?:'
            r'Q\.?\s*\d+[\.\):]?\s*[a-dA-D]?'
            r'|\d+\s*\([a-zA-Z0-9]+\)'
            r'|\([a-zA-Z]\)'
            r'|Question\s*\d+[:\.]?'
            r'|\d+\s*[\.\)]'
            r'|[a-d](?=\s+[A-Z])'
            r')\s+',
            re.MULTILINE
        )

        # Supports [5M], [10 Marks], (5 marks), [5+5=10M]
        marks_pattern = re.compile(
            r'\[\s*(?:\d+\s*\+\s*\d+\s*=\s*)?(\d+(?:\.\d+)?)\s*(?:M|marks?|pts?)?\s*\]|'
            r'\(\s*(?:\d+\s*\+\s*\d+\s*=\s*)?(\d+(?:\.\d+)?)\s*(?:M|marks?|pts?)\s*\)',
            re.IGNORECASE
        )
        # Trailing university Bloom+Marks columns like "L2 8", "L3 5" (strip L-tag so ML never leaks it)
        trailing_bloom_marks = re.compile(r'\s+\bL[1-6]\b(?:\s+(\d+(?:\.\d+)?))?\s*$', re.IGNORECASE)

        splits = list(q_pattern.finditer(cleaned_doc))
        extracted_questions = []

        if splits:
            for i in range(len(splits)):
                start = splits[i].end()
                end = splits[i + 1].start() if i + 1 < len(splits) else len(cleaned_doc)
                chunk = self._clean_pdf_chunk(cleaned_doc[start:end])

                marks_val = None
                m_match = marks_pattern.search(chunk)
                if m_match:
                    try:
                        marks_val = float(m_match.group(1) or m_match.group(2))
                    except ValueError:
                        marks_val = None

                # Strip leaked trailing "L2 8" / "L3 5" tags and capture marks if not already set
                bm_match = trailing_bloom_marks.search(chunk)
                if bm_match:
                    if marks_val is None and bm_match.group(1):
                        try:
                            marks_val = float(bm_match.group(1))
                        except ValueError:
                            pass
                    chunk = chunk[:bm_match.start()].strip()

                # Filter out empty/stray fragments (e.g., blank "c L3 8")
                alpha_words = re.findall(r'[A-Za-z]{2,}', chunk)
                if len(chunk) < 15 or len(alpha_words) < 3:
                    continue

                extracted_questions.append({
                    "question_text": chunk,
                    "marks": marks_val
                })
        else:
            paragraphs = [self._clean_pdf_chunk(p) for p in re.split(r'\n\s*\n', cleaned_doc)]
            for p in paragraphs:
                alpha_words = re.findall(r'[A-Za-z]{2,}', p)
                if len(p) >= 15 and len(alpha_words) >= 3:
                    m_match = marks_pattern.search(p)
                    marks_val = None
                    if m_match:
                        try:
                            marks_val = float(m_match.group(1) or m_match.group(2))
                        except ValueError:
                            marks_val = None
                    extracted_questions.append({
                        "question_text": p,
                        "marks": marks_val
                    })

        return extracted_questions, full_text

document_service = DocumentService()
