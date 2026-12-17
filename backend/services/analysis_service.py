"""
backend/services/analysis_service.py - Orchestrates ML Inference and Analysis Operations.
Conforming to prompt.md Section 0.2, 5.2, 14.1, and 14.2.
"""
import uuid
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from ml.inference import QuestionIntelligenceEngine
from backend.config import settings
from backend.database import db_manager
from backend.schemas.analysis import SingleQuestionRequest, PredictionResponse, BatchAnalysisResponse, BatchAnalysisItem

_engine_instance: Optional[QuestionIntelligenceEngine] = None

def get_engine() -> QuestionIntelligenceEngine:
    """Preloaded singleton instance of the ML Question Intelligence Engine."""
    global _engine_instance
    if _engine_instance is None:
        _engine_instance = QuestionIntelligenceEngine(
            bloom_model_path=settings.BLOOM_MODEL_PATH,
            subject_model_path=settings.SUBJECT_MODEL_PATH,
            engineering_model_path=settings.ENGINEERING_MODEL_PATH,
            calibration_path=settings.CALIBRATION_PATH,
            lexicon_path=settings.LEXICON_PATH
        )
    return _engine_instance


class AnalysisService:
    def __init__(self):
        self.engine = get_engine()

    def analyze_single(self, request: SingleQuestionRequest, user_id: Optional[str] = None) -> PredictionResponse:
        """
        Executes single question analysis through the ML pipeline.
        Persists to history if requested and user is authenticated.
        """
        prediction_dict = self.engine.predict(
            request.question_text,
            user_subject=request.subject,
            user_branch=request.branch
        )
        prediction_dict["marks"] = request.marks
        record_id = str(uuid.uuid4())
        prediction_dict["id"] = record_id
        prediction_dict["timestamp"] = datetime.now(timezone.utc).isoformat()

        # Persist if requested and user is logged in
        if user_id and request.save_to_history:
            persistence_data = prediction_dict.copy()
            persistence_data["user_id"] = user_id
            persistence_data["source"] = "single"
            db_manager.in_memory.insert_analysis(persistence_data)
            if db_manager.is_connected and db_manager.db is not None:
                try:
                    db_manager.db.analyses.insert_one(persistence_data)
                except Exception as e:
                    print(f"[DB] MongoDB insert error: {e}")

        return PredictionResponse(**prediction_dict)

    def analyze_batch(self, question_rows: List[Dict[str, Any]], user_id: Optional[str] = None, filename: Optional[str] = None) -> BatchAnalysisResponse:
        """
        Executes batch question analysis with aggregate distribution statistics.
        """
        job_id = str(uuid.uuid4())
        results: List[BatchAnalysisItem] = []

        bloom_counts = {
            "Remember": 0, "Understand": 0, "Apply": 0,
            "Analyze": 0, "Evaluate": 0, "Create": 0
        }
        branch_counts: Dict[str, int] = {}
        subject_counts: Dict[str, int] = {}
        marks_by_bloom = {
            "Remember": 0.0, "Understand": 0.0, "Apply": 0.0,
            "Analyze": 0.0, "Evaluate": 0.0, "Create": 0.0
        }
        total_marks = 0.0
        has_any_marks = False

        for idx, row in enumerate(question_rows, 1):
            q_text = str(row.get("question_text", "")).strip()
            if not q_text:
                continue

            q_subject = row.get("subject")
            q_branch = row.get("branch")
            q_marks = row.get("marks")
            try:
                q_marks = float(q_marks) if q_marks is not None and str(q_marks).strip() != "" else None
            except ValueError:
                q_marks = None

            pred_dict = self.engine.predict(q_text, user_subject=q_subject, user_branch=q_branch)
            pred_dict["marks"] = q_marks
            pred_dict["id"] = str(uuid.uuid4())
            pred_dict["timestamp"] = datetime.now(timezone.utc).isoformat()

            pred_obj = PredictionResponse(**pred_dict)
            results.append(BatchAnalysisItem(
                row_index=idx,
                question_text=q_text,
                marks=q_marks,
                prediction=pred_obj
            ))

            b_name = pred_obj.predicted_bloom_name
            if b_name in bloom_counts:
                bloom_counts[b_name] += 1
                if q_marks is not None:
                    marks_by_bloom[b_name] += q_marks
                    total_marks += q_marks
                    has_any_marks = True

            eng = pred_obj.engineering_analysis
            if eng:
                branch = eng.branch
                branch_counts[branch] = branch_counts.get(branch, 0) + 1
                subj = eng.subject
                subject_counts[subj] = subject_counts.get(subj, 0) + 1

        total_valid = len(results)
        bloom_pct = {
            k: (v / total_valid * 100.0) if total_valid > 0 else 0.0
            for k, v in bloom_counts.items()
        }

        created_at = datetime.now(timezone.utc).isoformat()

        batch_response = BatchAnalysisResponse(
            job_id=job_id,
            filename=filename,
            total_questions=len(question_rows),
            valid_questions=total_valid,
            bloom_distribution=bloom_counts,
            bloom_percentage=bloom_pct,
            branch_distribution=branch_counts,
            subject_distribution=subject_counts,
            total_marks=total_marks if has_any_marks else None,
            marks_by_bloom=marks_by_bloom if has_any_marks else {},
            results=results,
            created_at=created_at
        )

        # Persist batch record if user is authenticated
        if user_id:
            batch_data = batch_response.model_dump()
            batch_data["user_id"] = user_id
            db_manager.in_memory.batch_jobs[job_id] = batch_data
            if db_manager.is_connected and db_manager.db is not None:
                try:
                    db_manager.db.batch_jobs.insert_one(batch_data)
                except Exception as e:
                    print(f"[DB] MongoDB batch_jobs insert error: {e}")

        return batch_response

analysis_service = AnalysisService()
