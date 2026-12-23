"""
backend/routes/paper_studio.py - Teacher-Exclusive Smart Question Paper Studio API.
Protected by `require_role(["teacher"])` across all endpoints.
Supports MongoDB Atlas persistence (`paper_documents` collection) with resilient in-memory fallback,
debounced autosave, analyzed question synchronization, and open-source ReportLab A4 PDF export.
"""
import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Response, status

from backend.security import require_role
from backend.database import db_manager
from backend.schemas.paper_studio import (
    PaperDocumentCreate,
    PaperDocumentUpdate,
    PaperDocumentResponse,
    PaperDocumentSummary,
    PaperExportPdfRequest,
    PaperMetadata,
    PaperFormattingConfig,
)
from backend.services.paper_pdf_service import paper_pdf_service
from ml.lexicon import BLOOM_LEVEL_MAP

router = APIRouter(prefix="/paper-studio", tags=["Smart Question Paper Studio (Teachers)"])

TEMPLATES_CATALOG = [
    {
        "id": "vtu_cbcs",
        "name": "VTU CBCS Scheme (2023-24)",
        "description": "Official VTU CBCS layout with top-right Subject Code, 10 USN boxes, Module headers, OR rows, Bloom's Level & Marks columns.",
        "badge": "University Exam",
    },
    {
        "id": "vtu_mlc",
        "name": "VTU CBCS (M | L | C Grid)",
        "description": "Compact VTU examination template featuring the CBCS SCHEME header, USN boxes, and compact M / L / C (Marks, Level, CO) columns.",
        "badge": "OBE + CO",
    },
    {
        "id": "anna_part_ab",
        "name": "Part-A & Part-B End Semester",
        "description": "Two-part university structure with 12 Register No. boxes, boxed Paper Code, Part-A (10x2=20) and Part-B (5x16=80) with OR choices, CO & K-Level.",
        "badge": "Part A / Part B",
    },
    {
        "id": "autonomous_coep",
        "name": "Autonomous Institute (COEP Grid)",
        "description": "Autonomous examination sheet with Programme/Branch/Semester metadata, 9 PRN boxes, numbered Instructions, and Marks | CO | PO columns.",
        "badge": "CO / PO Mapping",
    },
    {
        "id": "simple_bordered",
        "name": "Simple Bordered Academic",
        "description": "Clean bordered university template with editable college header, course details, numbered questions, and marks column.",
        "badge": "Clean Classic",
    },
    {
        "id": "blank",
        "name": "Blank A4 Question Paper",
        "description": "Minimal A4 canvas with clean margins—start from scratch or insert analyzed questions freely.",
        "badge": "Custom Blank",
    },
]


def _normalize_doc_dict(doc: Dict[str, Any]) -> Dict[str, Any]:
    clean = dict(doc)
    clean.pop("_id", None)
    clean.setdefault("metadata", PaperMetadata().model_dump())
    clean.setdefault("formatting", PaperFormattingConfig().model_dump())
    clean.setdefault("version", 1)
    return clean


@router.get("/templates")
def list_templates(current_user: dict = Depends(require_role(["teacher"]))):
    """Returns metadata for all editable A4 templates (teachers only)."""
    return {"templates": TEMPLATES_CATALOG}


@router.get("/documents", response_model=List[PaperDocumentSummary])
def list_teacher_documents(
    limit: int = 50,
    current_user: dict = Depends(require_role(["teacher"]))
):
    """Lists all question paper documents owned by the authenticated teacher."""
    uid = current_user["user_id"]
    docs: List[Dict[str, Any]] = []

    if db_manager.is_connected and db_manager.db is not None:
        try:
            cursor = (
                db_manager.db.paper_documents
                .find({"user_id": uid})
                .sort("updated_at", -1)
                .limit(limit)
            )
            docs = [_normalize_doc_dict(d) for d in cursor]
            for d in docs:
                db_manager.in_memory.paper_documents[d["id"]] = d
        except Exception as e:
            print(f"[PaperStudio] MongoDB list error: {e}")

    if not docs:
        docs = db_manager.in_memory.list_paper_documents(user_id=uid, limit=limit)

    summaries = []
    for d in docs:
        meta = d.get("metadata") or {}
        summaries.append(
            PaperDocumentSummary(
                id=d["id"],
                title=d.get("title", "Untitled Question Paper"),
                template_id=d.get("template_id", "blank"),
                version=int(d.get("version", 1)),
                created_at=d.get("created_at", ""),
                updated_at=d.get("updated_at", ""),
                subject_name=meta.get("subject_name", ""),
                subject_code=meta.get("subject_code", ""),
            )
        )
    return summaries


@router.post("/documents", response_model=PaperDocumentResponse, status_code=status.HTTP_201_CREATED)
def create_document(
    payload: PaperDocumentCreate,
    current_user: dict = Depends(require_role(["teacher"]))
):
    """Creates a new persistent Question Paper document in MongoDB Atlas + memory."""
    now = datetime.now(timezone.utc).isoformat()
    doc_id = str(uuid.uuid4())
    doc = {
        "id": doc_id,
        "user_id": current_user["user_id"],
        "title": payload.title.strip(),
        "template_id": payload.template_id,
        "content_html": payload.content_html,
        "content_json": payload.content_json,
        "metadata": (payload.metadata or PaperMetadata()).model_dump(),
        "formatting": (payload.formatting or PaperFormattingConfig()).model_dump(),
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }

    db_manager.in_memory.insert_paper_document(doc)
    if db_manager.is_connected and db_manager.db is not None:
        try:
            db_manager.db.paper_documents.insert_one(dict(doc))
        except Exception as e:
            print(f"[PaperStudio] MongoDB insert error: {e}")

    return PaperDocumentResponse(**doc)


@router.get("/documents/{doc_id}", response_model=PaperDocumentResponse)
def get_document(
    doc_id: str,
    current_user: dict = Depends(require_role(["teacher"]))
):
    """Retrieves an owned Question Paper document."""
    uid = current_user["user_id"]
    doc = None

    if db_manager.is_connected and db_manager.db is not None:
        try:
            found = db_manager.db.paper_documents.find_one({"id": doc_id, "user_id": uid})
            if found:
                doc = _normalize_doc_dict(found)
                db_manager.in_memory.paper_documents[doc["id"]] = doc
        except Exception as e:
            print(f"[PaperStudio] MongoDB find error: {e}")

    if not doc:
        doc = db_manager.in_memory.find_paper_document(doc_id, uid)

    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question paper document not found or access denied.",
        )

    return PaperDocumentResponse(**_normalize_doc_dict(doc))


@router.put("/documents/{doc_id}", response_model=PaperDocumentResponse)
def update_document(
    doc_id: str,
    payload: PaperDocumentUpdate,
    current_user: dict = Depends(require_role(["teacher"]))
):
    """Autosaves or manually updates an owned Question Paper document."""
    uid = current_user["user_id"]
    updates: Dict[str, Any] = {}
    if payload.title is not None:
        updates["title"] = payload.title.strip()
    if payload.template_id is not None:
        updates["template_id"] = payload.template_id
    if payload.content_html is not None:
        updates["content_html"] = payload.content_html
    if payload.content_json is not None:
        updates["content_json"] = payload.content_json
    if payload.metadata is not None:
        updates["metadata"] = payload.metadata.model_dump()
    if payload.formatting is not None:
        updates["formatting"] = payload.formatting.model_dump()

    now = datetime.now(timezone.utc).isoformat()
    updated_doc = db_manager.in_memory.update_paper_document(doc_id, uid, updates)

    if db_manager.is_connected and db_manager.db is not None:
        try:
            existing_mongo = db_manager.db.paper_documents.find_one({"id": doc_id, "user_id": uid})
            if existing_mongo:
                next_ver = int(existing_mongo.get("version", 1)) + 1
                mongo_set = {**updates, "version": next_ver, "updated_at": now}
                db_manager.db.paper_documents.update_one(
                    {"id": doc_id, "user_id": uid},
                    {"$set": mongo_set}
                )
                refreshed = db_manager.db.paper_documents.find_one({"id": doc_id, "user_id": uid})
                if refreshed:
                    updated_doc = _normalize_doc_dict(refreshed)
                    db_manager.in_memory.paper_documents[doc_id] = updated_doc
            elif updated_doc is not None:
                # Sync in-memory doc up to MongoDB if missing
                db_manager.db.paper_documents.insert_one(dict(updated_doc))
        except Exception as e:
            print(f"[PaperStudio] MongoDB update error: {e}")

    if not updated_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question paper document not found or access denied.",
        )

    return PaperDocumentResponse(**_normalize_doc_dict(updated_doc))


@router.delete("/documents/{doc_id}")
def delete_document(
    doc_id: str,
    current_user: dict = Depends(require_role(["teacher"]))
):
    """Deletes an owned Question Paper document."""
    uid = current_user["user_id"]
    deleted_mem = db_manager.in_memory.delete_paper_document(doc_id, uid)
    deleted_mongo = False

    if db_manager.is_connected and db_manager.db is not None:
        try:
            res = db_manager.db.paper_documents.delete_one({"id": doc_id, "user_id": uid})
            deleted_mongo = res.deleted_count > 0
        except Exception as e:
            print(f"[PaperStudio] MongoDB delete error: {e}")

    if not deleted_mem and not deleted_mongo:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question paper document not found or access denied.",
        )

    return {"message": "Question paper deleted successfully."}


@router.get("/documents/{doc_id}/export-pdf")
def export_saved_document_pdf(
    doc_id: str,
    current_user: dict = Depends(require_role(["teacher"]))
):
    """Exports a saved Question Paper document as a formatted A4 PDF."""
    doc_obj = get_document(doc_id=doc_id, current_user=current_user)
    pdf_bytes = paper_pdf_service.generate_a4_pdf(doc_obj.model_dump())
    safe_title = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in doc_obj.title)[:60] or "question_paper"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_title}.pdf"'},
    )


@router.post("/export-pdf")
def export_live_pdf(
    payload: PaperExportPdfRequest,
    current_user: dict = Depends(require_role(["teacher"]))
):
    """Exports current editor preview content directly as an A4 PDF (even before manual flush)."""
    pdf_bytes = paper_pdf_service.generate_a4_pdf(payload.model_dump())
    safe_title = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in payload.title)[:60] or "question_paper"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_title}.pdf"'},
    )


@router.get("/analyzed-questions")
def get_synchronized_analyzed_questions(
    current_user: dict = Depends(require_role(["teacher"]))
):
    """
    Synchronizes all questions analyzed by this teacher across:
      - Single Question Analyzer (`analyses`)
      - Batch CSV & PDF Paper Analyzer (`batch_jobs`)
    And cross-references approved Teacher-Verified Corrections (`feedback` where status == 'approved'),
    strictly preserving original model predictions alongside teacher-verified overrides.
    """
    uid = current_user["user_id"]

    # Gather single analyses
    singles: List[Dict[str, Any]] = []
    if db_manager.is_connected and db_manager.db is not None:
        try:
            cursor = db_manager.db.analyses.find({"user_id": uid}).sort("timestamp", -1).limit(200)
            for r in cursor:
                r.pop("_id", None)
                singles.append(r)
        except Exception:
            pass
    if not singles:
        singles = db_manager.in_memory.list_analyses_for_user(user_id=uid, limit=200)

    # Gather batch job questions
    batches: List[Dict[str, Any]] = []
    if db_manager.is_connected and db_manager.db is not None:
        try:
            cursor = db_manager.db.batch_jobs.find({"user_id": uid}).sort("created_at", -1).limit(25)
            for b in cursor:
                b.pop("_id", None)
                batches.append(b)
        except Exception:
            pass
    if not batches:
        batches = [
            b for b in db_manager.in_memory.batch_jobs.values()
            if b.get("user_id") == uid
        ]
        batches.sort(key=lambda x: x.get("created_at", ""), reverse=True)

    # Gather teacher feedback / approved corrections
    feedbacks: List[Dict[str, Any]] = []
    if db_manager.is_connected and db_manager.db is not None:
        try:
            for f in db_manager.db.feedback.find({}):
                f.pop("_id", None)
                feedbacks.append(f)
        except Exception:
            pass
    if not feedbacks:
        feedbacks = db_manager.in_memory.list_feedback()

    approved_by_aid = {
        f["analysis_id"]: f
        for f in feedbacks
        if f.get("status") == "approved" and f.get("analysis_id")
    }
    approved_by_text = {
        f["question_text"].strip().lower(): f
        for f in feedbacks
        if f.get("status") == "approved" and f.get("question_text")
    }
    pending_by_text = {
        f["question_text"].strip().lower(): f
        for f in feedbacks
        if f.get("status") == "pending" and f.get("question_text")
    }

    combined: List[Dict[str, Any]] = []
    seen_texts = set()

    def _build_entry(item_id: str, q_text: str, pred: Dict[str, Any], source_label: str, marks_val: Any, timestamp_val: str):
        norm = q_text.strip().lower()
        if not norm or norm in seen_texts:
            return
        seen_texts.add(norm)

        orig_lvl = pred.get("predicted_bloom_level")
        orig_name = pred.get("predicted_bloom_name") or (BLOOM_LEVEL_MAP.get(orig_lvl) if orig_lvl else None)
        eng = pred.get("engineering_analysis") or {}

        approved_corr = approved_by_aid.get(item_id) or approved_by_text.get(norm)
        pending_corr = pending_by_text.get(norm)

        combined.append({
            "id": item_id,
            "question_text": q_text.strip(),
            "marks": marks_val if marks_val is not None else pred.get("marks"),
            "model_bloom_level": orig_lvl,
            "model_bloom_name": orig_name,
            "effective_bloom_level": approved_corr["corrected_bloom_level"] if approved_corr else orig_lvl,
            "effective_bloom_name": approved_corr["corrected_bloom_name"] if approved_corr else orig_name,
            "verification_status": "teacher_verified" if approved_corr else ("pending_review" if pending_corr else "model_prediction"),
            "teacher_corrected_level": approved_corr["corrected_bloom_level"] if approved_corr else None,
            "teacher_corrected_name": approved_corr["corrected_bloom_name"] if approved_corr else None,
            "confidence": pred.get("confidence", 0.0),
            "branch": eng.get("branch") or pred.get("user_branch") or "",
            "subject": eng.get("subject") or pred.get("user_subject") or "",
            "topic": eng.get("topic") or "",
            "source_type": source_label,
            "timestamp": timestamp_val,
        })

    _source_labels = {
        "single": "Single Analysis",
        "lab_progression": "6-Level Studio",
        "lab_upgrader": "Question Upgrader",
    }

    for a in singles:
        src_key = str(a.get("source") or "single")
        _build_entry(
            item_id=a.get("id", str(uuid.uuid4())),
            q_text=a.get("question_text", ""),
            pred=a,
            source_label=_source_labels.get(src_key, "Single Analysis"),
            marks_val=a.get("marks"),
            timestamp_val=a.get("timestamp", ""),
        )

    for b in batches:
        fname = b.get("filename") or "Batch Paper"
        b_time = b.get("created_at", "")
        for res in b.get("results", []):
            pred = res.get("prediction") or {}
            _build_entry(
                item_id=pred.get("id") or f"{b.get('job_id')}_{res.get('row_index')}",
                q_text=res.get("question_text") or pred.get("question_text", ""),
                pred=pred,
                source_label=f"Paper: {fname}",
                marks_val=res.get("marks"),
                timestamp_val=b_time,
            )

    return {"items": combined, "total": len(combined)}
