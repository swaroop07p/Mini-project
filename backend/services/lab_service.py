"""
backend/services/lab_service.py - Cognitive Intelligence Lab Business Services.
Implements all 6 Cognitive Lab features integrating the Gemini API (via google-genai)
for generative/linguistic transformations, the trained ML Bloom classification
pipeline for prediction verification, full workspace persistence (Question Bank,
History, Paper Studio), and mathematical Blueprint Optimisation.
"""
import re
import uuid
from collections import Counter
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from backend.services.analysis_service import get_engine
from backend.services.gemini_service import gemini_lab_service
from backend.database import db_manager
from ml.lexicon import BLOOM_LEVEL_MAP
from backend.schemas.lab import (
    RobustnessTestResponse,
    ParaphraseResult,
    SixLevelProgressionResponse,
    ProgressionQuestion,
    QuestionUpgraderResponse,
    UpgradedLevelItem,
    DecompositionResponse,
    DecomposedComponent,
    BlueprintOptimizationRequest,
    BlueprintOptimizationResponse,
    SimilarityAuditResponse,
    SimilarityMatch,
    QualityFinding,
)


class LabService:
    DEFAULT_MARKS_BY_LEVEL = {
        1: 2,
        2: 5,
        3: 8,
        4: 8,
        5: 10,
        6: 12,
    }

    LEVEL_COGNITIVE_OPS = {
        1: ("Recall factual definitions, terminology, and key lists", "Tests foundational memory retrieval rather than deep reasoning."),
        2: ("Explain concepts, mechanisms, and working principles clearly", "Shifts from rote naming to demonstrating conceptual comprehension."),
        3: ("Apply algorithms, formulas, or methods to concrete cases", "Moves into practical procedural execution on specific inputs or problems."),
        4: ("Compare techniques, dissect structure, and examine trade-offs", "Introduces analytical decomposition and architectural comparison."),
        5: ("Critically judge, justify, and assess suitability under criteria", "Elevates demand to evidence-based engineering critique and evaluation."),
        6: ("Design, formulate, and synthesize an original system or approach", "Highest cognitive demand requiring end-to-end engineering synthesis."),
    }

    def __init__(self):
        self.engine = get_engine()
        self._para_tokenizer = None
        self._para_model = None
        self._para_load_attempted = False
        self._decomp_tokenizer = None
        self._decomp_model = None
        self._decomp_load_attempted = False

    def _load_paraphrase_model(self):
        if self._para_load_attempted:
            return
        self._para_load_attempted = True
        try:
            import os
            from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
            model_dir = os.path.join("artifacts", "paraphrase_model")
            if os.path.isdir(model_dir):
                self._para_tokenizer = AutoTokenizer.from_pretrained(model_dir)
                self._para_model = AutoModelForSeq2SeqLM.from_pretrained(model_dir)
                self._para_model.eval()
        except Exception:
            self._para_tokenizer = None
            self._para_model = None

    def _generate_ml_paraphrases(self, text: str) -> List[Dict[str, str]]:
        self._load_paraphrase_model()
        if self._para_model is None or self._para_tokenizer is None:
            return []
        try:
            inp = self._para_tokenizer(f"paraphrase: {text}", return_tensors="pt", max_length=128, truncation=True)
            outs = self._para_model.generate(**inp, max_new_tokens=64, num_beams=5, num_return_sequences=5, do_sample=False)
            norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
            orig_norm = norm(text)
            orig_nums = set(re.findall(r'\b\d+(?:\.\d+)?\b', text))
            orig_acronyms = set(re.findall(r'\b[A-Z]{2,}\b', text))
            valid = []
            seen_norm = {orig_norm}
            for o in outs:
                cand = self._para_tokenizer.decode(o, skip_special_tokens=True).strip()
                if len(cand) < 8:
                    continue
                c_norm = norm(cand)
                if c_norm in seen_norm:
                    continue
                if set(re.findall(r'\b\d+(?:\.\d+)?\b', cand)) != orig_nums:
                    continue
                if not orig_acronyms.issubset(set(re.findall(r'\b[A-Z]{2,}\b', cand))):
                    continue
                seen_norm.add(c_norm)
                valid.append({"reworded_question": cand, "variation_style": "Flan-T5 ML Paraphrase"})
            return valid
        except Exception:
            return []

    def _load_decomposition_model(self):
        if self._decomp_load_attempted:
            return
        self._decomp_load_attempted = True
        try:
            import os
            from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
            model_dir = os.path.join("artifacts", "decomposition_model")
            if os.path.isdir(model_dir):
                self._decomp_tokenizer = AutoTokenizer.from_pretrained(model_dir)
                self._decomp_model = AutoModelForSeq2SeqLM.from_pretrained(model_dir)
                self._decomp_model.eval()
        except Exception:
            self._decomp_tokenizer = None
            self._decomp_model = None

    def _generate_ml_decomposition(self, text: str) -> List[str]:
        self._load_decomposition_model()
        if self._decomp_model is None or self._decomp_tokenizer is None:
            return []
        try:
            inp = self._decomp_tokenizer(f"decompose: {text}", return_tensors="pt", max_length=160, truncation=True)
            out = self._decomp_model.generate(**inp, max_new_tokens=128, num_beams=4, no_repeat_ngram_size=3)
            decoded = self._decomp_tokenizer.decode(out[0], skip_special_tokens=True).strip()
            raw_steps = [s.strip() for s in decoded.split("||")]
            clean_steps = []
            seen = set()
            for s in raw_steps:
                if re.search(r'#\d+', s):
                    return []
                s = re.sub(r'^(?:returns?)\s+', '', s, flags=re.IGNORECASE).strip()
                s = re.sub(r"\s+'s\b", "'s", s)
                if len(s) < 6:
                    continue
                s = s[0].upper() + s[1:]
                key = s.lower()
                if key in seen:
                    return []
                seen.add(key)
                clean_steps.append(s)
            return clean_steps if len(clean_steps) >= 2 else []
        except Exception:
            return []

    # -------------------------------------------------------------------------
    # Shared Persistence Helper: Question Bank + Analysis History + Paper Studio
    # -------------------------------------------------------------------------
    def _fetch_all_user_bank_questions(self, user_id: str) -> List[Dict[str, Any]]:
        """Reads Question Bank items from MongoDB (if connected) and in-memory cache."""
        merged: Dict[str, Dict[str, Any]] = {}
        if db_manager.is_connected and db_manager.db is not None:
            try:
                for doc in db_manager.db.question_banks.find({"user_id": user_id}).sort("created_at", -1):
                    doc.pop("_id", None)
                    qid = doc.get("id")
                    if qid:
                        db_manager.in_memory.question_banks[qid] = doc
                        merged[qid] = doc
            except Exception as e:
                print(f"[Lab] MongoDB question_banks read warning: {e}")

        for doc in db_manager.in_memory.list_question_bank(user_id=user_id):
            qid = doc.get("id")
            if qid and qid not in merged:
                merged[qid] = doc

        items = list(merged.values())
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return items

    def _persist_lab_question(
        self,
        user_id: Optional[str],
        question_text: str,
        prediction_dict: Dict[str, Any],
        branch: str,
        subject: str,
        topic: str,
        marks: float,
        source: str,
        tags: Optional[List[str]] = None,
    ) -> Tuple[Optional[str], Optional[str], bool, bool]:
        """
        Saves a Lab-generated/upgraded question to BOTH:
          1. `question_banks` (Question Bank + Blueprint Optimiser candidate pool)
          2. `analyses` (History & Paper Studio Right-Side Analyzed Questions Panel)
        Returns `(bank_id, analysis_id, newly_saved_bank, newly_saved_analysis)`.
        """
        if not user_id or not question_text or not question_text.strip():
            return None, None, False, False

        clean_q = question_text.strip()
        norm_q = clean_q.lower()
        now_iso = datetime.now(timezone.utc).isoformat()
        eng = prediction_dict.get("engineering_analysis") or {}
        eff_branch = branch or eng.get("branch") or "CSE"
        eff_subject = subject or eng.get("subject") or "General Engineering"
        eff_topic = topic or eng.get("topic") or "General"
        bloom_lvl = int(prediction_dict.get("predicted_bloom_level") or 2)
        bloom_name = prediction_dict.get("predicted_bloom_name") or BLOOM_LEVEL_MAP.get(bloom_lvl, "Understand")

        # 1. Check Question Bank deduplication for this user
        existing_bank = self._fetch_all_user_bank_questions(user_id)
        existing_bank_match = next(
            (q for q in existing_bank if (q.get("question_text") or "").strip().lower() == norm_q),
            None,
        )
        bank_id = None
        new_bank = False
        if existing_bank_match:
            bank_id = existing_bank_match.get("id")
        else:
            q_doc = {
                "id": str(uuid.uuid4()),
                "user_id": user_id,
                "question_text": clean_q,
                "branch": eff_branch,
                "subject": eff_subject,
                "topic": eff_topic,
                "bloom_level": bloom_lvl,
                "bloom_name": bloom_name,
                "marks": float(marks or 8.0),
                "tags": tags or [eff_branch, source],
                "source": source,
                "created_at": now_iso,
            }
            bank_id = db_manager.in_memory.insert_question_bank(q_doc)
            if db_manager.is_connected and db_manager.db is not None:
                try:
                    db_manager.db.question_banks.insert_one(q_doc.copy())
                except Exception as e:
                    print(f"[Lab] MongoDB question_banks insert warning: {e}")
            new_bank = True

        # 2. Check Analyses deduplication for this user (for History & Paper Studio)
        existing_analyses = list(db_manager.in_memory.list_analyses_for_user(user_id=user_id, limit=250))
        if db_manager.is_connected and db_manager.db is not None:
            try:
                existing_mongo = db_manager.db.analyses.find_one({"user_id": user_id, "question_text": clean_q})
                if existing_mongo:
                    existing_mongo.pop("_id", None)
                    existing_analyses.append(existing_mongo)
            except Exception:
                pass

        existing_analysis_match = next(
            (a for a in existing_analyses if (a.get("question_text") or "").strip().lower() == norm_q),
            None,
        )
        analysis_id = None
        new_analysis = False
        if existing_analysis_match:
            analysis_id = existing_analysis_match.get("id")
        else:
            a_doc = prediction_dict.copy()
            a_doc["id"] = str(uuid.uuid4())
            a_doc["user_id"] = user_id
            a_doc["marks"] = float(marks or 8.0)
            a_doc["user_branch"] = eff_branch
            a_doc["user_subject"] = eff_subject
            a_doc["source"] = source
            a_doc["timestamp"] = now_iso
            analysis_id = db_manager.in_memory.insert_analysis(a_doc)
            if db_manager.is_connected and db_manager.db is not None:
                try:
                    db_manager.db.analyses.insert_one(a_doc.copy())
                except Exception as e:
                    print(f"[Lab] MongoDB analyses insert warning: {e}")
            new_analysis = True

        return bank_id, analysis_id, new_bank, new_analysis

    # -------------------------------------------------------------------------
    # 1. Robustness Engine (Gemini 5x Rewording + ML Prediction)
    # -------------------------------------------------------------------------
    def test_robustness(self, question_text: str, engine_mode: str = "gemini") -> RobustnessTestResponse:
        """
        Generates 5 semantic-preserving rewordings using Gemini LLM or Local Flan-T5 ML
        (with offline rule-based fallback) and predicts each via our trained ML Bloom classifier.
        """
        baseline_pred = self.engine.predict(question_text)
        base_lvl = baseline_pred["predicted_bloom_level"] or 2
        base_name = baseline_pred["predicted_bloom_name"] or "Understand"
        base_conf = baseline_pred["confidence"]

        gemini_paraphrases, err_msg, model_used = ([], None, None)
        if engine_mode != "local_ml":
            gemini_paraphrases, err_msg, model_used = gemini_lab_service.reword_for_robustness(question_text)

        if gemini_paraphrases and len(gemini_paraphrases) > 0:
            paraphrase_specs = gemini_paraphrases
            gen_source = "gemini"
            llm_notice = None
        else:
            ml_specs = self._generate_ml_paraphrases(question_text)
            fb_specs = self._generate_paraphrases_fallback(question_text)
            seen_q = {question_text.strip().lower()}
            paraphrase_specs = []
            for item in ml_specs + fb_specs:
                k = item["reworded_question"].strip().lower()
                if k not in seen_q:
                    seen_q.add(k)
                    paraphrase_specs.append(item)
            if ml_specs:
                gen_source = "local_ml"
                llm_notice = None if engine_mode == "local_ml" else (err_msg or "Using local Flan-T5 paraphrase model.")
            else:
                gen_source = "fallback"
                llm_notice = err_msg or "Generated with built-in syntactic rephraser."

        results: List[ParaphraseResult] = []
        matches = 0

        for item in paraphrase_specs[:5]:
            p_text = item["reworded_question"]
            style = item.get("variation_style", "Academic Paraphrase")
            p_pred = self.engine.predict(p_text)
            p_lvl = p_pred["predicted_bloom_level"] or 2
            p_name = p_pred["predicted_bloom_name"] or "Understand"
            p_conf = p_pred["confidence"]
            is_match = (p_lvl == base_lvl)
            if is_match:
                matches += 1
            results.append(ParaphraseResult(
                paraphrase=p_text,
                predicted_level=p_lvl,
                predicted_name=p_name,
                confidence=round(p_conf, 4),
                match_baseline=is_match,
                variation_style=style,
            ))

        pcs = round((matches / len(results)) * 100.0, 2) if results else 100.0
        if pcs >= 80.0:
            status = "High Stability"
        elif pcs >= 50.0:
            status = "Moderate Stability"
        else:
            status = "Sensitive to Phrasing"

        return RobustnessTestResponse(
            original_question=question_text,
            baseline_level=base_lvl,
            baseline_name=base_name,
            baseline_confidence=round(base_conf, 4),
            paraphrase_consistency_score=pcs,
            stability_status=status,
            paraphrase_results=results,
            generation_source=gen_source,
            llm_model=model_used or None,
            llm_notice=llm_notice,
        )

    def _generate_paraphrases_fallback(self, text: str) -> List[Dict[str, str]]:
        """Offline syntactic paraphrase generator when Gemini API is unavailable."""
        q = text.strip()
        q_clean = re.sub(r"[?.]+$", "", q).strip()
        specs: List[Dict[str, str]] = []

        replacements = [
            (r"^Explain\b", "Describe in detail", "Verb Synonym Substitution"),
            (r"^Define\b", "State the formal definition of", "Academic Definition Framing"),
            (r"^Compare\b", "Analyze and differentiate between", "Comparative Restructure"),
            (r"^Calculate\b", "Compute and determine", "Quantitative Restructure"),
            (r"^Design\b", "Formulate and architect", "Synthesis Restructure"),
            (r"^Evaluate\b", "Critically assess", "Evaluative Synonym Shift"),
            (r"^List\b", "Enumerate", "Concise Enumeration Shift"),
            (r"^Write\b", "Implement", "Procedural Action Shift"),
        ]

        modified = False
        for pat, rep, style_label in replacements:
            if re.search(pat, q, re.IGNORECASE):
                specs.append({
                    "reworded_question": re.sub(pat, rep, q, flags=re.IGNORECASE),
                    "variation_style": style_label,
                })
                modified = True
                break
        if not modified:
            specs.append({
                "reworded_question": f"With clear technical reasoning, {q[0].lower() + q[1:]}",
                "variation_style": "Contextual Prefix Framing",
            })

        specs.append({
            "reworded_question": f"In the context of engineering fundamentals, {q[0].lower() + q[1:]}",
            "variation_style": "Domain Context Opening",
        })
        specs.append({
            "reworded_question": f"Demonstrate clearly how to address the following: {q_clean}.",
            "variation_style": "Directive Prompt Wrap",
        })
        specs.append({
            "reworded_question": f"Addressing all essential technical concepts, {q[0].lower() + q[1:]}",
            "variation_style": "Comprehensive Constraint Clause",
        })

        p5 = q
        if "advantages and disadvantages" in q.lower():
            p5 = re.sub(r"advantages and disadvantages", "merits and limitations", q, flags=re.IGNORECASE)
        elif "working principle" in q.lower():
            p5 = re.sub(r"working principle", "operational mechanism", q, flags=re.IGNORECASE)
        else:
            p5 = f"Examine carefully and respond: {q_clean}."
        specs.append({
            "reworded_question": p5,
            "variation_style": "Lexical & Structural Shift",
        })

        # Deduplicate while preserving 5 items
        unique: List[Dict[str, str]] = []
        seen = {q.lower()}
        for item in specs:
            r = item["reworded_question"].strip()
            if r.lower() not in seen:
                seen.add(r.lower())
                unique.append(item)
        while len(unique) < 5:
            idx = len(unique) + 1
            unique.append({
                "reworded_question": f"Part ({idx}): {q_clean}?",
                "variation_style": "Exam Prompt Variant",
            })
        return unique[:5]

    # -------------------------------------------------------------------------
    # 2. 6-Level Progression Studio (Gemini Generation + ML Verify + DB Sync)
    # -------------------------------------------------------------------------
    def generate_progression(
        self,
        topic: str,
        subject: str,
        branch: str,
        user_id: Optional[str] = None,
        save_to_workspace: bool = True,
    ) -> SixLevelProgressionResponse:
        """
        Generates 6 distinct Bloom-level engineering questions via Gemini LLM
        (with offline fallback), verifies every generated question through our
        trained ML pipeline, and saves them to Question Bank, History, and
        Paper Studio Analyzed Questions.
        """
        gemini_items, err_msg, model_used = gemini_lab_service.generate_six_level_questions(
            topic=topic,
            subject=subject,
            branch=branch,
        )

        if gemini_items:
            raw_levels = {item["level"]: item for item in gemini_items}
            gen_source = "gemini"
            llm_notice = None
        else:
            raw_levels = self._generate_progression_fallback(topic=topic, subject=subject)
            gen_source = "fallback"
            llm_notice = err_msg or "Generated with built-in academic question templates."

        questions: List[ProgressionQuestion] = []
        saved_bank_count = 0
        saved_history_count = 0

        for lvl in range(1, 7):
            item = raw_levels.get(lvl) or self._generate_progression_fallback(topic, subject)[lvl]
            q_text = item["question_text"]
            sugg_marks = int(item.get("suggested_marks") or self.DEFAULT_MARKS_BY_LEVEL.get(lvl, 8))
            rationale = item.get("cognitive_rationale") or self.LEVEL_COGNITIVE_OPS[lvl][0]

            pred = self.engine.predict(q_text, user_subject=subject, user_branch=branch)
            pred_lvl = int(pred["predicted_bloom_level"] or lvl)
            pred_name = pred["predicted_bloom_name"] or BLOOM_LEVEL_MAP[pred_lvl]
            pred_conf = round(float(pred["confidence"]), 4)

            bank_id = None
            analysis_id = None
            if save_to_workspace and user_id:
                bank_id, analysis_id, new_b, new_a = self._persist_lab_question(
                    user_id=user_id,
                    question_text=q_text,
                    prediction_dict=pred,
                    branch=branch,
                    subject=subject,
                    topic=topic,
                    marks=float(sugg_marks),
                    source="lab_progression",
                    tags=[branch, f"L{pred_lvl}", "6-Level Studio"],
                )
                if new_b:
                    saved_bank_count += 1
                if new_a:
                    saved_history_count += 1

            questions.append(ProgressionQuestion(
                level=lvl,
                level_name=BLOOM_LEVEL_MAP[lvl],
                question_text=q_text,
                predicted_level=pred_lvl,
                predicted_name=pred_name,
                predicted_confidence=pred_conf,
                is_verified_alignment=(pred_lvl == lvl),
                suggested_marks=sugg_marks,
                cognitive_rationale=rationale,
                saved_question_bank_id=bank_id,
                saved_analysis_id=analysis_id,
            ))

        return SixLevelProgressionResponse(
            topic=topic,
            subject=subject,
            branch=branch,
            questions=questions,
            generation_source=gen_source,
            llm_model=model_used or None,
            llm_notice=llm_notice,
            saved_to_bank_count=saved_bank_count,
            saved_to_history_count=saved_history_count,
        )

    def _generate_progression_fallback(self, topic: str, subject: str) -> Dict[int, Dict[str, Any]]:
        return {
            1: {
                "level": 1,
                "question_text": f"Define {topic} and list its fundamental components in {subject}.",
                "suggested_marks": 2,
                "cognitive_rationale": "Assesses direct recall of core terminology and definitions.",
            },
            2: {
                "level": 2,
                "question_text": f"Explain the working mechanism of {topic} and illustrate how it operates with a neat example.",
                "suggested_marks": 5,
                "cognitive_rationale": "Tests conceptual comprehension and explanatory clarity.",
            },
            3: {
                "level": 3,
                "question_text": f"Apply the principles of {topic} to solve a standard practical problem in {subject}, showing step-by-step execution.",
                "suggested_marks": 8,
                "cognitive_rationale": "Evaluates procedural execution of methods on a concrete problem.",
            },
            4: {
                "level": 4,
                "question_text": f"Analyze the structural trade-offs of {topic} and compare its efficiency against alternative {subject} techniques.",
                "suggested_marks": 8,
                "cognitive_rationale": "Requires breaking down performance characteristics and comparing alternatives.",
            },
            5: {
                "level": 5,
                "question_text": f"Evaluate and justify under which engineering constraints {topic} is the optimal choice versus competing designs.",
                "suggested_marks": 10,
                "cognitive_rationale": "Demands critical engineering judgment defended against technical criteria.",
            },
            6: {
                "level": 6,
                "question_text": f"Design a fault-tolerant, scalable engineering architecture incorporating {topic} to meet real-world {subject} performance constraints.",
                "suggested_marks": 12,
                "cognitive_rationale": "Requires creative synthesis of an original architecture under constraints.",
            },
        }

    # -------------------------------------------------------------------------
    # 3. Question Upgrader / Transform Across ALL 6 Levels + ML Verify + DB Sync
    # -------------------------------------------------------------------------
    def upgrade_question(
        self,
        question_text: str,
        target_bloom_level: Optional[int] = None,
        branch: Optional[str] = None,
        subject: Optional[str] = None,
        user_id: Optional[str] = None,
        save_to_workspace: bool = True,
    ) -> QuestionUpgraderResponse:
        """
        Reframes a seed question simultaneously across ALL 6 Bloom levels (L1-L6)
        using Gemini LLM (with offline fallback), verifies every level with our
        trained ML pipeline, and persists them to Question Bank, History, and
        Paper Studio Analyzed Questions.
        """
        orig_pred = self.engine.predict(question_text, user_subject=subject, user_branch=branch)
        orig_lvl = int(orig_pred["predicted_bloom_level"] or 1)
        orig_name = orig_pred["predicted_bloom_name"] or BLOOM_LEVEL_MAP[orig_lvl]
        orig_conf = round(float(orig_pred["confidence"]), 4)
        eng = orig_pred.get("engineering_analysis") or {}
        eff_branch = branch or eng.get("branch") or "CSE"
        eff_subject = subject or eng.get("subject") or "General Engineering"
        eff_topic = eng.get("topic") or "General"

        gemini_levels, err_msg, model_used = gemini_lab_service.upgrade_all_six_levels(
            question_text=question_text,
            subject_hint=eff_subject,
            branch_hint=eff_branch,
        )

        if gemini_levels:
            raw_levels = {item["level"]: item for item in gemini_levels}
            gen_source = "gemini"
            llm_notice = None
        else:
            raw_levels = self._upgrade_six_levels_fallback(question_text)
            gen_source = "fallback"
            llm_notice = err_msg or "Generated with built-in Bloom level transformation rules."

        upgraded_items: List[UpgradedLevelItem] = []
        saved_bank_count = 0
        saved_history_count = 0

        for lvl in range(1, 7):
            item = raw_levels.get(lvl) or self._upgrade_six_levels_fallback(question_text)[lvl]
            up_q = item["upgraded_question"]
            sugg_marks = int(item.get("suggested_marks") or self.DEFAULT_MARKS_BY_LEVEL.get(lvl, 8))
            op_desc = item.get("targeted_cognitive_operation") or self.LEVEL_COGNITIVE_OPS[lvl][0]
            diff_desc = item.get("pedagogical_difference") or self.LEVEL_COGNITIVE_OPS[lvl][1]

            up_pred = self.engine.predict(up_q, user_subject=eff_subject, user_branch=eff_branch)
            pred_lvl = int(up_pred["predicted_bloom_level"] or lvl)
            pred_name = up_pred["predicted_bloom_name"] or BLOOM_LEVEL_MAP[pred_lvl]
            pred_conf = round(float(up_pred["confidence"]), 4)

            bank_id = None
            analysis_id = None
            if save_to_workspace and user_id:
                bank_id, analysis_id, new_b, new_a = self._persist_lab_question(
                    user_id=user_id,
                    question_text=up_q,
                    prediction_dict=up_pred,
                    branch=eff_branch,
                    subject=eff_subject,
                    topic=eff_topic,
                    marks=float(sugg_marks),
                    source="lab_upgrader",
                    tags=[eff_branch, f"L{pred_lvl}", "Question Upgrader"],
                )
                if new_b:
                    saved_bank_count += 1
                if new_a:
                    saved_history_count += 1

            upgraded_items.append(UpgradedLevelItem(
                target_bloom_level=lvl,
                target_bloom_name=BLOOM_LEVEL_MAP[lvl],
                upgraded_question=up_q,
                predicted_bloom_level=pred_lvl,
                predicted_bloom_name=pred_name,
                predicted_confidence=pred_conf,
                is_aligned=(pred_lvl == lvl),
                targeted_cognitive_operation=op_desc,
                pedagogical_difference=diff_desc,
                suggested_marks=sugg_marks,
                saved_question_bank_id=bank_id,
                saved_analysis_id=analysis_id,
            ))

        # Populate compatibility single-target fields (defaults to L6 or requested target)
        compat_lvl = target_bloom_level if target_bloom_level in range(1, 7) else 6
        compat_item = next(
            (u for u in upgraded_items if u.target_bloom_level == compat_lvl),
            upgraded_items[-1],
        )

        return QuestionUpgraderResponse(
            original_question=question_text,
            current_bloom_level=orig_lvl,
            current_bloom_name=orig_name,
            current_confidence=orig_conf,
            detected_branch=eff_branch,
            detected_subject=eff_subject,
            upgraded_levels=upgraded_items,
            target_bloom_level=compat_item.target_bloom_level,
            target_bloom_name=compat_item.target_bloom_name,
            modified_question=compat_item.upgraded_question,
            modified_predicted_level=compat_item.predicted_bloom_level,
            modified_predicted_name=compat_item.predicted_bloom_name,
            modified_confidence=compat_item.predicted_confidence,
            is_aligned=compat_item.is_aligned,
            targeted_cognitive_operation=compat_item.targeted_cognitive_operation,
            pedagogical_difference=compat_item.pedagogical_difference,
            generation_source=gen_source,
            llm_model=model_used or None,
            llm_notice=llm_notice,
            saved_to_bank_count=saved_bank_count,
            saved_to_history_count=saved_history_count,
        )

    def _upgrade_six_levels_fallback(self, question_text: str) -> Dict[int, Dict[str, Any]]:
        core = re.sub(
            r"^(Define|State|List|Name|Recall|Explain|Describe|Discuss|Illustrate|Calculate|Compute|Solve|"
            r"Implement|Write|Compare|Analyze|Analyse|Evaluate|Justify|Critique|Design|Create|Formulate|Construct)\s+(the\s+)?",
            "",
            question_text.strip(),
            flags=re.IGNORECASE,
        ).rstrip("?. ")
        if not core:
            core = question_text.strip().rstrip("?. ")

        templates = {
            1: (f"Define and list the key characteristics of {core}.", 2),
            2: (f"Explain the fundamental working principle and significance of {core}.", 5),
            3: (f"Apply {core} to solve a practical engineering scenario, demonstrating each step clearly.", 8),
            4: (f"Compare and analyze the trade-offs, bottlenecks, and performance behavior of {core}.", 8),
            5: (f"Evaluate the suitability of {core} for production engineering systems and justify your recommendation.", 10),
            6: (f"Design a scalable engineering solution or architecture centered on {core} to meet strict reliability constraints.", 12),
        }
        return {
            lvl: {
                "level": lvl,
                "upgraded_question": txt,
                "targeted_cognitive_operation": self.LEVEL_COGNITIVE_OPS[lvl][0],
                "pedagogical_difference": self.LEVEL_COGNITIVE_OPS[lvl][1],
                "suggested_marks": m,
            }
            for lvl, (txt, m) in templates.items()
        }

    # -------------------------------------------------------------------------
    # 4. Compound-Question Decomposition (Gemini LLM + ML Per Component)
    # -------------------------------------------------------------------------
    def decompose_question(self, question_text: str, engine_mode: str = "gemini") -> DecompositionResponse:
        """
        Splits compound prompts using Gemini LLM or Local Flan-T5 ML (with clean regex fallback),
        and runs the trained ML Bloom classifier on each atomic sub-question.
        """
        gemini_data, err_msg, model_used = (None, None, None)
        if engine_mode != "local_ml":
            gemini_data, err_msg, model_used = gemini_lab_service.decompose_compound_question(question_text)

        if gemini_data and gemini_data.get("components"):
            raw_comps = gemini_data["components"]
            summary = gemini_data.get("decomposition_summary", "")
            gen_source = "gemini"
            llm_notice = None
        else:
            ml_parts = self._generate_ml_decomposition(question_text)
            if ml_parts:
                raw_parts = ml_parts
                gen_source = "local_ml"
                llm_notice = None if engine_mode == "local_ml" else (err_msg or "Using local Flan-T5 decomposition model.")
            else:
                raw_parts = [
                    p.strip()
                    for p in re.split(r";|\band\s+(?=(?:explain|describe|calculate|compute|analyze|analyse|evaluate|design|compare|derive|justify|write|implement|find|determine|list|define))", question_text.strip(), flags=re.IGNORECASE)
                    if p and p.strip()
                ]
                if not raw_parts:
                    raw_parts = [question_text.strip()]
                gen_source = "fallback"
                llm_notice = err_msg or "Decomposed with rule-based splitter."
            raw_comps = [
                {
                    "sub_question": part,
                    "cognitive_verbs": [],
                    "task_role": "Cognitive Sub-Task",
                }
                for part in raw_parts
            ]
            summary = "Segmented compound prompt at cognitive verb conjunctions and clause boundaries."
            gen_source = "fallback"
            llm_notice = err_msg or "Decomposed with built-in syntactic clause parser."

        components: List[DecomposedComponent] = []
        max_lvl = 1

        for comp_spec in raw_comps:
            sub_q = comp_spec["sub_question"].strip()
            if not sub_q:
                continue
            pred = self.engine.predict(sub_q)
            lvl = int(pred["predicted_bloom_level"] or 2)
            name = pred["predicted_bloom_name"] or BLOOM_LEVEL_MAP[lvl]
            conf = round(float(pred["confidence"]), 4)
            cues = [c["term"] for c in pred.get("lexical_cues", [])]
            # Merge Gemini-identified action verbs when ML cues didn't catch all of them
            for v in comp_spec.get("cognitive_verbs", []):
                if v and v.lower() not in {c.lower() for c in cues}:
                    cues.append(v)

            if lvl > max_lvl:
                max_lvl = lvl

            components.append(DecomposedComponent(
                sub_question=sub_q,
                predicted_level=lvl,
                predicted_name=name,
                confidence=conf,
                detected_cues=cues,
                task_role=comp_spec.get("task_role", "Cognitive Task"),
            ))

        if not components:
            fallback_pred = self.engine.predict(question_text)
            lvl = int(fallback_pred["predicted_bloom_level"] or 2)
            components.append(DecomposedComponent(
                sub_question=question_text.strip(),
                predicted_level=lvl,
                predicted_name=fallback_pred["predicted_bloom_name"] or BLOOM_LEVEL_MAP[lvl],
                confidence=round(float(fallback_pred["confidence"]), 4),
                detected_cues=[c["term"] for c in fallback_pred.get("lexical_cues", [])],
                task_role="Primary Question Task",
            ))
            max_lvl = lvl

        return DecompositionResponse(
            original_question=question_text,
            is_compound=len(components) > 1,
            component_count=len(components),
            overall_bloom_level=max_lvl,
            overall_bloom_name=BLOOM_LEVEL_MAP[max_lvl],
            aggregation_rule="Overall Question Demand = Maximum Cognitive Demand across decomposed sub-tasks",
            components=components,
            decomposition_summary=summary,
            generation_source=gen_source,
            llm_model=model_used or None,
            llm_notice=llm_notice,
        )

    # -------------------------------------------------------------------------
    # 5. Assessment Blueprint Optimiser (True Multi-Pass Percentage & Marks Solver)
    # -------------------------------------------------------------------------
    def optimize_blueprint(self, req: BlueprintOptimizationRequest, user_id: str) -> BlueprintOptimizationResponse:
        """
        Optimizes question selection from Question Bank (synced across MongoDB & memory)
        to strictly match target Bloom's Taxonomy percentages, total question count,
        and total marks using largest-remainder quotas + marks-aware deficit fill + local swap refinement.
        """
        all_bank = self._fetch_all_user_bank_questions(user_id)

        # Normalize target Bloom percentages (levels 1..6)
        raw_target_pct = {lvl: 0.0 for lvl in range(1, 7)}
        for t in req.target_bloom_distribution:
            raw_target_pct[int(t.bloom_level)] = float(max(0.0, t.target_percentage))

        pct_sum = sum(raw_target_pct.values())
        norm_target_pct = (
            {lvl: (val / pct_sum) * 100.0 for lvl, val in raw_target_pct.items()}
            if pct_sum > 0
            else {lvl: (100.0 / 6.0) for lvl in range(1, 7)}
        )
        target_bloom_dist_named = {
            BLOOM_LEVEL_MAP[lvl]: round(norm_target_pct[lvl], 1)
            for lvl in range(1, 7)
        }

        # Filter candidates flexibly: supports ALL branches/subjects or exact/substring match
        branch_filter = (req.branch or "").strip()
        subject_filter = (req.subject or "").strip()
        filter_ids = set(req.question_bank_ids or [])

        candidates: List[Dict[str, Any]] = []
        for q in all_bank:
            if filter_ids and q.get("id") not in filter_ids:
                continue
            if branch_filter and branch_filter.upper() not in ("ALL", "ANY"):
                if (q.get("branch") or "").strip().upper() != branch_filter.upper():
                    continue
            if subject_filter and subject_filter.upper() not in ("ALL", "ANY", "ALL SUBJECTS"):
                q_subj = (q.get("subject") or "").strip().lower()
                s_low = subject_filter.lower()
                if s_low != q_subj and s_low not in q_subj and q_subj not in s_low:
                    continue
            candidates.append(q)

        n_req = req.total_questions
        if len(candidates) < n_req:
            return BlueprintOptimizationResponse(
                is_feasible=False,
                blueprint_title=req.blueprint_title,
                total_questions_selected=len(candidates),
                total_marks_selected=sum(float(q.get("marks") or 0.0) for q in candidates),
                actual_bloom_distribution={BLOOM_LEVEL_MAP[i]: 0.0 for i in range(1, 7)},
                actual_bloom_counts={BLOOM_LEVEL_MAP[i]: 0 for i in range(1, 7)},
                target_bloom_distribution=target_bloom_dist_named,
                bloom_alignment_score=0.0,
                available_pool_count=len(candidates),
                selected_questions=candidates,
                missing_requirements_explanation=(
                    f"Question bank has {len(candidates)} matching question(s) for "
                    f"{req.branch} / {req.subject}, but {n_req} are required. "
                    f"Generate more questions in 6-Level Studio or select 'All Subjects'."
                ),
            )

        # Compute exact integer target count per level via Hamilton Largest-Remainder Method
        exact_quotas = {lvl: (norm_target_pct[lvl] / 100.0) * n_req for lvl in range(1, 7)}
        target_counts = {lvl: int(exact_quotas[lvl]) for lvl in range(1, 7)}
        remainder = n_req - sum(target_counts.values())
        if remainder > 0:
            remainders_sorted = sorted(
                range(1, 7),
                key=lambda l: (exact_quotas[l] - target_counts[l], norm_target_pct[l]),
                reverse=True,
            )
            for l in remainders_sorted[:remainder]:
                target_counts[l] += 1

        # Group candidates by Bloom level
        by_level: Dict[int, List[Dict[str, Any]]] = {lvl: [] for lvl in range(1, 7)}
        for q in candidates:
            lvl = max(1, min(6, int(q.get("bloom_level") or 2)))
            by_level[lvl].append(q)

        selected: List[Dict[str, Any]] = []
        selected_ids = set()
        selected_counts = Counter()
        running_marks = 0.0

        def _ideal_mark_per_slot() -> float:
            rem_slots = max(1, n_req - len(selected))
            return max(0.0, (req.total_marks - running_marks) / rem_slots)

        # Phase 1: Satisfy target counts per Bloom level (prioritize scarcest non-zero buckets first)
        active_levels = [lvl for lvl in range(1, 7) if target_counts[lvl] > 0]
        active_levels.sort(key=lambda l: len(by_level[l]) / max(1, target_counts[l]))

        for lvl in active_levels:
            pool = [q for q in by_level[lvl] if q.get("id") not in selected_ids]
            needed = target_counts[lvl]
            while needed > 0 and pool:
                ideal_m = _ideal_mark_per_slot()
                # Prefer marks near ideal slot mark + topic diversity
                used_topics = {(s.get("topic") or "").lower() for s in selected}
                pool.sort(
                    key=lambda q: (
                        abs(float(q.get("marks") or 0.0) - ideal_m),
                        1 if (q.get("topic") or "").lower() in used_topics else 0,
                    )
                )
                chosen = pool.pop(0)
                selected.append(chosen)
                selected_ids.add(chosen.get("id"))
                selected_counts[lvl] += 1
                running_marks += float(chosen.get("marks") or 0.0)
                needed -= 1

        # Phase 2: Fill remaining slots if any Bloom bucket ran short
        remaining_pool = [q for q in candidates if q.get("id") not in selected_ids]
        while len(selected) < n_req and remaining_pool:
            ideal_m = _ideal_mark_per_slot()
            used_topics = {(s.get("topic") or "").lower() for s in selected}

            def _fill_score(q: Dict[str, Any]) -> Tuple[int, float, float, int]:
                lvl = max(1, min(6, int(q.get("bloom_level") or 2)))
                deficit = target_counts[lvl] - selected_counts[lvl]
                # Prefer levels with remaining positive deficit, then smallest overshoot above target%
                tier = 0 if deficit > 0 else (1 if target_counts[lvl] > 0 else 2)
                overshoot = max(0, selected_counts[lvl] + 1 - target_counts[lvl])
                mark_diff = abs(float(q.get("marks") or 0.0) - ideal_m)
                dup_topic = 1 if (q.get("topic") or "").lower() in used_topics else 0
                return (tier, float(overshoot), mark_diff, dup_topic)

            remaining_pool.sort(key=_fill_score)
            chosen = remaining_pool.pop(0)
            lvl = max(1, min(6, int(chosen.get("bloom_level") or 2)))
            selected.append(chosen)
            selected_ids.add(chosen.get("id"))
            selected_counts[lvl] += 1
            running_marks += float(chosen.get("marks") or 0.0)

        # Phase 3: Local Swap Refinement to minimize (Bloom count L1 deviation, marks error, -topic diversity)
        def _objective(items: List[Dict[str, Any]]) -> Tuple[float, float, float]:
            cnts = Counter(max(1, min(6, int(x.get("bloom_level") or 2))) for x in items)
            bloom_err = sum(abs(cnts[l] - target_counts[l]) for l in range(1, 7))
            marks_err = abs(sum(float(x.get("marks") or 0.0) for x in items) - req.total_marks)
            unique_topics = len({(x.get("topic") or "").strip().lower() for x in items if x.get("topic")})
            return (float(bloom_err), float(marks_err), -float(unique_topics))

        current_obj = _objective(selected)
        unused = [q for q in candidates if q.get("id") not in selected_ids]

        improved = True
        iters = 0
        while improved and unused and iters < 200:
            improved = False
            iters += 1
            best_swap = None
            best_obj = current_obj
            for i in range(len(selected)):
                for j in range(len(unused)):
                    trial = selected.copy()
                    trial[i] = unused[j]
                    obj = _objective(trial)
                    if obj < best_obj:
                        best_obj = obj
                        best_swap = (i, j)
            if best_swap is not None:
                i, j = best_swap
                removed = selected[i]
                added = unused[j]
                selected[i] = added
                unused[j] = removed
                current_obj = best_obj
                improved = True

        # Order cleanly by Bloom level L1 -> L6 for readable exam paper progression
        selected.sort(key=lambda q: (int(q.get("bloom_level") or 2), -(float(q.get("marks") or 0.0))))

        # Compute final distribution metrics
        final_counts = {lvl: 0 for lvl in range(1, 7)}
        total_m = 0.0
        for q in selected:
            lvl = max(1, min(6, int(q.get("bloom_level") or 2)))
            final_counts[lvl] += 1
            total_m += float(q.get("marks") or 0.0)

        actual_dist_pct = {
            BLOOM_LEVEL_MAP[lvl]: round((final_counts[lvl] / len(selected)) * 100.0, 1)
            for lvl in range(1, 7)
        }
        actual_counts_named = {BLOOM_LEVEL_MAP[lvl]: final_counts[lvl] for lvl in range(1, 7)}

        # Compute Bloom alignment score: 100 - 0.5 * sum(|actual% - target%|)
        pct_deviation = sum(abs(actual_dist_pct[BLOOM_LEVEL_MAP[l]] - norm_target_pct[l]) for l in range(1, 7))
        alignment_score = round(max(0.0, 100.0 - 0.5 * pct_deviation), 1)

        # Build helpful gap note if pool lacked certain Bloom levels or exact total marks
        shortfalls = []
        for lvl in range(1, 7):
            diff = target_counts[lvl] - final_counts[lvl]
            if diff > 0:
                shortfalls.append(f"L{lvl} {BLOOM_LEVEL_MAP[lvl]} (short by {diff})")

        notes = []
        if shortfalls:
            notes.append(f"Candidate pool lacked enough questions for: {', '.join(shortfalls)}. Substituted closest available levels.")
        marks_diff = total_m - req.total_marks
        if abs(marks_diff) > 0.01:
            direction = "above" if marks_diff > 0 else "below"
            notes.append(f"Selected total marks ({total_m:.1f}) is {abs(marks_diff):.1f} marks {direction} target ({req.total_marks:.1f}).")
        note_str = " ".join(notes) if notes else None

        return BlueprintOptimizationResponse(
            is_feasible=True,
            blueprint_title=req.blueprint_title,
            total_questions_selected=len(selected),
            total_marks_selected=round(total_m, 1),
            actual_bloom_distribution=actual_dist_pct,
            actual_bloom_counts=actual_counts_named,
            target_bloom_distribution=target_bloom_dist_named,
            bloom_alignment_score=alignment_score,
            available_pool_count=len(candidates),
            selected_questions=selected,
            missing_requirements_explanation=note_str,
        )

    # -------------------------------------------------------------------------
    # 6. Duplicate & Quality Audit (Kept intact)
    # -------------------------------------------------------------------------
    def check_similarity_and_quality(
        self,
        question_text: str,
        user_id: Optional[str] = None,
        threshold: float = 0.35,
    ) -> SimilarityAuditResponse:
        """
        Audits question quality (compound detection, word count, ambiguity heuristics)
        and computes TF-IDF cosine similarity against question bank and recent analyses.
        """
        words = question_text.strip().split()
        wc = len(words)
        flags: List[str] = []
        findings: List[QualityFinding] = []

        if wc < 5:
            msg = "Question contains fewer than 5 words and may lack specification."
            flags.append(f"Very Short: {msg}")
            findings.append(QualityFinding(code="TOO_SHORT", severity="warning", message=msg))
        if wc > 60:
            msg = "Question exceeds 60 words; consider decomposing into sub-questions."
            flags.append(f"Verbose: {msg}")
            findings.append(QualityFinding(code="VERBOSE", severity="warning", message=msg))

        decomp = self.decompose_question(question_text)
        is_comp = decomp.is_compound
        if is_comp:
            msg = f"Contains {decomp.component_count} distinct cognitive tasks."
            flags.append(f"Compound Obligation: {msg}")
            findings.append(QualityFinding(code="COMPOUND", severity="warning", message=msg))

        vague_phrases = ["etc", "write short notes", "anything about", "briefly explain all"]
        for vp in vague_phrases:
            if vp in question_text.lower():
                msg = f"Vague phrase '{vp}' detected; may cause inconsistent grading."
                flags.append(f"Vague Phrasing Detected: '{vp}' may cause inconsistent grading.")
                findings.append(QualityFinding(code="VAGUE_PHRASE", severity="warning", message=msg))

        if not findings:
            findings.append(QualityFinding(
                code="CLEAR",
                severity="info",
                message="Question phrasing is clear, atomic, and well-scoped for assessment.",
            ))

        q_score = 100.0 - (len(flags) * 18.0)
        q_score = max(30.0, min(100.0, q_score))

        if q_score >= 85:
            q_status = "Clear"
        elif q_score >= 65:
            q_status = "Needs Review"
        else:
            q_status = "Ambiguous"

        corpus_items = []
        if user_id:
            bank_items = self._fetch_all_user_bank_questions(user_id)
            for item in bank_items:
                corpus_items.append({
                    "id": item["id"],
                    "text": item["question_text"],
                    "bloom": item.get("bloom_name", "Unknown"),
                    "subject": item.get("subject", "General"),
                })

            analyses = db_manager.in_memory.list_analyses_for_user(user_id, limit=100)
            for a in analyses:
                if not any(c["text"].lower() == a["question_text"].lower() for c in corpus_items):
                    eng = a.get("engineering_analysis") or {}
                    corpus_items.append({
                        "id": a["id"],
                        "text": a["question_text"],
                        "bloom": a.get("predicted_bloom_name", "Unknown"),
                        "subject": eng.get("subject", "General"),
                    })

        matches: List[SimilarityMatch] = []
        if corpus_items:
            texts = [question_text] + [c["text"] for c in corpus_items]
            vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
            try:
                tfidf_mat = vectorizer.fit_transform(texts)
                sims = cosine_similarity(tfidf_mat[0:1], tfidf_mat[1:]).flatten()
                scored_indices = sorted(
                    enumerate(sims),
                    key=lambda x: x[1],
                    reverse=True,
                )
                for idx, sim_val in scored_indices:
                    if sim_val >= threshold:
                        c = corpus_items[idx]
                        s_val = round(float(sim_val), 4)
                        matches.append(SimilarityMatch(
                            id=c["id"],
                            record_id=c["id"],
                            question_text=c["text"],
                            similarity_score=s_val,
                            match_type="exact_duplicate" if s_val >= 0.96 else "similar",
                            bloom_name=c["bloom"],
                            subject=c["subject"],
                        ))
                        if len(matches) >= 5:
                            break
            except Exception:
                pass

        return SimilarityAuditResponse(
            question_text=question_text,
            word_count=wc,
            is_compound=is_comp,
            ambiguity_flags=flags,
            quality_findings=findings,
            quality_score=round(q_score, 1),
            quality_status=q_status,
            compared_records_count=len(corpus_items),
            matches_found=len(matches),
            matches=matches,
        )


lab_service = LabService()
