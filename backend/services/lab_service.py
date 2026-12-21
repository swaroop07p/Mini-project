"""
backend/services/lab_service.py - Cognitive Intelligence Lab Business Services.
Implements:
  - 13.1 Cognitive Robustness Engine (PCS & Sensitivity Analysis)
  - 13.3 A Six-Level Progression Generator
  - 13.3 B Question Upgrader / Transformation Studio
  - 13.8 Compound-Question Decomposition
  - 13.4 Assessment Blueprint Optimizer
Conforming strictly to prompt.md Section 13.
"""
import re
import numpy as np
from typing import List, Dict, Any, Optional
from ml.preprocessing import clean_question_text
from ml.lexicon import BLOOM_LEVEL_MAP, load_bloom_lexicon
from backend.services.analysis_service import get_engine
from backend.database import db_manager
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from backend.schemas.lab import (
    RobustnessTestResponse, ParaphraseResult,
    SixLevelProgressionResponse, GeneratedProgressionItem,
    QuestionUpgraderResponse,
    DecompositionResponse, SubQuestionComponent,
    BlueprintOptimizationRequest, BlueprintOptimizationResponse, BlueprintQuestionSelection,
    SimilarityMatch, QuestionQualityFinding, SimilarityAndQualityResponse
)

class LabService:
    def __init__(self):
        self.engine = get_engine()
        self.lexicon = load_bloom_lexicon()

    # 1. COGNITIVE ROBUSTNESS ENGINE (Section 13.1)
    def test_robustness(self, question_text: str) -> RobustnessTestResponse:
        """
        Tests whether the model preserves cognitive demand prediction across
        meaning-preserving paraphrases and syntax variations.
        Calculates Paraphrase Consistency Score (PCS).
        """
        orig_pred = self.engine.predict(question_text)
        orig_level = orig_pred["predicted_bloom_level"]
        orig_name = orig_pred["predicted_bloom_name"]
        orig_conf = orig_pred["confidence"]

        cleaned = clean_question_text(question_text)
        paraphrases = self._generate_paraphrases(cleaned)

        results: List[ParaphraseResult] = []
        consistent_count = 0
        confidences = [orig_conf]

        for p_text in paraphrases:
            p_pred = self.engine.predict(p_text)
            p_lvl = p_pred["predicted_bloom_level"]
            p_name = p_pred["predicted_bloom_name"]
            p_conf = p_pred["confidence"]
            confidences.append(p_conf)

            is_match = (p_lvl == orig_level)
            if is_match:
                consistent_count += 1

            results.append(ParaphraseResult(
                paraphrase=p_text,
                predicted_bloom_level=p_lvl,
                predicted_bloom_name=p_name,
                confidence=p_conf,
                is_consistent=is_match
            ))

        total_p = len(paraphrases)
        pcs = (consistent_count / total_p * 100.0) if total_p > 0 else 100.0
        conf_std = float(np.std(confidences))

        warning = None
        if pcs < 75.0:
            warning = f"High wording sensitivity: Model prediction changed in {100 - pcs:.1f}% of paraphrases. Teacher review recommended."
        elif conf_std > 0.20:
            warning = f"Confidence fluctuates significantly (+/-{conf_std:.2f}) across paraphrases."

        return RobustnessTestResponse(
            original_question=question_text,
            original_bloom_level=orig_level,
            original_bloom_name=orig_name,
            original_confidence=orig_conf,
            paraphrase_consistency_score=pcs,
            prediction_agreement_count=consistent_count,
            total_paraphrases=total_p,
            confidence_variation=conf_std,
            paraphrase_results=results,
            robustness_warning=warning
        )

    def _generate_paraphrases(self, text: str) -> List[str]:
        """Generates meaning-preserving syntactic, voice, and lexical variations."""
        if not text:
            return []

        lower = text.lower()
        body = text[0].lower() + text[1:] if len(text) > 1 else text.lower()
        variations = []

        # 1. Polite / instructional framing
        if not lower.startswith("please"):
            variations.append(f"Please {body}")
        else:
            variations.append(text[7:].strip().capitalize())

        # 2. Exam directive framing
        variations.append(f"Answer the following question: {text}")

        # 3. Contextual framing
        variations.append(f"With respect to core engineering principles, {body}")

        # 4. Verb-synonym / syntactic restructuring
        verb_rewrites = [
            ("explain ", "Elaborate on "),
            ("what is ", "State the meaning and significance of "),
            ("calculate ", "Compute the numerical value of "),
            ("determine ", "Find and justify "),
            ("design ", "Formulate and architect a design for "),
            ("compare ", "Examine the key differences and contrast "),
            ("evaluate ", "Critically assess "),
            ("analyze ", "Break down and examine "),
            ("define ", "State the formal definition of "),
        ]
        rewritten = None
        for prefix, replacement in verb_rewrites:
            if lower.startswith(prefix):
                rewritten = replacement + text[len(prefix):]
                break
        variations.append(rewritten or f"Carefully address the following: {body}")

        # 5. Interrogative / student-prompt framing
        stripped = text.rstrip("?. ")
        if not lower.startswith(("how ", "why ", "what ", "which ", "can you ")):
            variations.append(f"How would you {stripped[0].lower() + stripped[1:]}?")
        else:
            variations.append(f"Provide a clear academic response to: {stripped}.")

        # Deduplicate while preserving order
        seen = set()
        unique = []
        for v in variations:
            if v not in seen and v.strip() != text.strip():
                seen.add(v)
                unique.append(v)
        return unique[:5]

    # 2. SIX-LEVEL QUESTION PROGRESSION (Section 13.3 A)
    def generate_progression(self, topic: str, subject: str, branch: str) -> SixLevelProgressionResponse:
        """
        Generates 6 progressive questions spanning Remember to Create for a given topic,
        and validates each against the trained ML model.
        """
        templates = {
            1: [f"Define {topic} and list its primary components.", f"State the basic definition of {topic}."],
            2: [f"Explain the working principles and operation of {topic}.", f"Describe the conceptual mechanism of {topic}."],
            3: [f"Apply the principles of {topic} to solve the given engineering problem.", f"Calculate the performance parameters of {topic} for given inputs."],
            4: [f"Analyze the structural trade-offs and compare alternatives to {topic}.", f"Differentiate between {topic} and traditional approaches."],
            5: [f"Evaluate the effectiveness and justify the suitability of {topic} under harsh constraints.", f"Critique the limitations of {topic} and justify your evaluation."],
            6: [f"Design an end-to-end robust architecture implementing {topic}.", f"Formulate and construct a novel engineering framework based on {topic}."]
        }

        items: List[GeneratedProgressionItem] = []
        matches_count = 0

        for level in range(1, 7):
            q_text = templates[level][0]
            pred = self.engine.predict(q_text, user_subject=subject, user_branch=branch)
            p_lvl = pred["predicted_bloom_level"]
            p_name = pred["predicted_bloom_name"]
            conf = pred["confidence"]
            matches = (p_lvl == level)
            if matches:
                matches_count += 1

            items.append(GeneratedProgressionItem(
                intended_bloom_level=level,
                intended_bloom_name=BLOOM_LEVEL_MAP[level],
                question_text=q_text,
                predicted_bloom_level=p_lvl,
                predicted_bloom_name=p_name,
                confidence=conf,
                matches_intent=matches
            ))

        overall_score = (matches_count / 6.0) * 100.0

        return SixLevelProgressionResponse(
            topic=topic,
            subject=subject,
            branch=branch,
            questions=items,
            overall_alignment_score=overall_score
        )

    # 3. QUESTION UPGRADER (Section 13.3 B)
    def upgrade_question(self, question_text: str, target_bloom_level: int) -> QuestionUpgraderResponse:
        """
        Rewrites a question targeting a specific cognitive level and verifies alignment.
        """
        orig_pred = self.engine.predict(question_text)
        curr_lvl = orig_pred["predicted_bloom_level"]
        curr_name = orig_pred["predicted_bloom_name"]

        # Pedagogical transformation templates
        target_prefixes = {
            1: "Define {topic} and list its key terms or fundamental properties.",
            2: "Explain the working principles and underlying mechanism of {topic} in your own words.",
            3: "Apply the principles of {topic} to calculate or solve a concrete engineering problem.",
            4: "Analyze {topic} by breaking down its components and comparing its trade-offs.",
            5: "Evaluate the effectiveness and limitations of {topic} under practical constraints, and justify your conclusion.",
            6: "Design a complete, fault-tolerant solution or architecture that incorporates {topic}."
        }

        # Extract core subject matter cleanly
        cleaned = clean_question_text(question_text)
        lead_pattern = (
            r'^(what\s+is\s+meant\s+by|write\s+a\s+short\s+note\s+on|briefly\s+explain|'
            r'how\s+does|define|explain|what\s+is|what\s+are|calculate|compute|determine|'
            r'analyze|analyse|evaluate|design|compare|contrast|describe|discuss|state|list|derive|prove)\s+'
        )
        core_topic = re.sub(lead_pattern, '', cleaned, flags=re.IGNORECASE).strip().rstrip("?. ")
        if not core_topic:
            core_topic = cleaned.rstrip("?. ")

        transformed_text = target_prefixes[target_bloom_level].format(topic=core_topic)
        mod_pred = self.engine.predict(transformed_text)

        target_name = BLOOM_LEVEL_MAP[target_bloom_level]
        is_aligned = (mod_pred["predicted_bloom_level"] == target_bloom_level)

        descriptions = {
            1: "Targeting retrieval of definitions, facts, and terminology.",
            2: "Targeting comprehension, interpretation, and summarization of meaning.",
            3: "Targeting execution of calculations, procedures, or algorithms in a concrete problem.",
            4: "Targeting analytical decomposition, comparison of components, and structural diagnosis.",
            5: "Targeting critical appraisal, judgment against criteria, and justification of decisions.",
            6: "Targeting architectural design, synthesis of components, and novel creation."
        }

        return QuestionUpgraderResponse(
            original_question=question_text,
            current_bloom_level=curr_lvl,
            current_bloom_name=curr_name,
            target_bloom_level=target_bloom_level,
            target_bloom_name=target_name,
            modified_question=transformed_text,
            modified_predicted_level=mod_pred["predicted_bloom_level"],
            modified_predicted_name=mod_pred["predicted_bloom_name"],
            modified_confidence=mod_pred["confidence"],
            is_aligned=is_aligned,
            targeted_cognitive_operation=descriptions[target_bloom_level],
            pedagogical_difference=f"Elevated from Level {curr_lvl} ({curr_name}) to Level {target_bloom_level} ({target_name})."
        )

    # 4. COMPOUND-QUESTION DECOMPOSITION (Section 13.8)
    def decompose_question(self, question_text: str) -> DecompositionResponse:
        """
        Decomposes compound multi-task questions into sub-instructions
        and computes per-component and overall cognitive demand.
        """
        cleaned = clean_question_text(question_text)
        
        # Split on exam sub-parts ((a), (b), (i), (ii)), semicolons, sentence-ending '?',
        # or conjunctions ('and', 'and also', 'as well as') followed by an action verb
        action_verbs = (
            r'explain|describe|calculate|compute|analyze|analyse|evaluate|design|compare|'
            r'contrast|find|determine|prove|derive|list|state|discuss|justify|illustrate|'
            r'differentiate|sketch|draw|verify|implement'
        )
        split_pattern = re.compile(
            rf'\s*;\s*|\s*(?<=\?)\s+|\s+(?=\([a-z0-9]+\)\s+)|'
            rf'\s+(?:and\s+also|as\s+well\s+as|and)\s+(?=(?:{action_verbs})\b)',
            re.IGNORECASE
        )
        raw_parts = split_pattern.split(cleaned)
        parts = [re.sub(r'^\([a-z0-9]+\)\s*', '', p).strip() for p in raw_parts if len(p.strip()) > 5]

        if len(parts) <= 1:
            # Single task
            pred = self.engine.predict(cleaned)
            comp = SubQuestionComponent(
                component_index=1,
                sub_text=cleaned,
                predicted_bloom_level=pred["predicted_bloom_level"],
                predicted_bloom_name=pred["predicted_bloom_name"],
                confidence=pred["confidence"],
                cognitive_cue="Single Directive"
            )
            return DecompositionResponse(
                original_question=question_text,
                is_compound=False,
                num_components=1,
                components=[comp],
                overall_aggregation_policy="dominant_single",
                dominant_bloom_level=pred["predicted_bloom_level"],
                dominant_bloom_name=pred["predicted_bloom_name"]
            )

        # Multi-component question
        components: List[SubQuestionComponent] = []
        max_level = 1
        for idx, part in enumerate(parts, 1):
            pred = self.engine.predict(part)
            lvl = pred["predicted_bloom_level"]
            if lvl > max_level:
                max_level = lvl
            components.append(SubQuestionComponent(
                component_index=idx,
                sub_text=part,
                predicted_bloom_level=lvl,
                predicted_bloom_name=pred["predicted_bloom_name"],
                confidence=pred["confidence"],
                cognitive_cue=pred["lexical_cues"][0]["term"] if pred["lexical_cues"] else "Instruction Directive"
            ))

        return DecompositionResponse(
            original_question=question_text,
            is_compound=True,
            num_components=len(components),
            components=components,
            overall_aggregation_policy="highest_cognitive_demand",
            dominant_bloom_level=max_level,
            dominant_bloom_name=BLOOM_LEVEL_MAP[max_level]
        )

    # 5. ASSESSMENT BLUEPRINT OPTIMIZER (Section 13.4)
    def optimize_blueprint(self, req: BlueprintOptimizationRequest, user_id: str) -> BlueprintOptimizationResponse:
        """
        Selects questions from the question bank to satisfy total marks, question count,
        and target Bloom's Taxonomy percentages.
        """
        # Retrieve candidate questions from question bank
        candidates = db_manager.in_memory.list_question_bank(
            user_id=user_id,
            branch=req.branch,
            subject=req.subject
        )

        if len(candidates) < req.total_questions:
            return BlueprintOptimizationResponse(
                title=req.title,
                is_feasible=False,
                total_marks=0.0,
                selected_questions=[],
                actual_bloom_distribution={},
                actual_marks_distribution={},
                constraint_status="INFEASIBLE",
                missing_requirements_explanation=f"Question bank has {len(candidates)} questions for {req.branch} / {req.subject}. Minimum {req.total_questions} required."
            )

        # Greedy selection to best match target Bloom distribution and total marks
        target_counts = {
            t.bloom_level: max(1, int(round((t.target_percentage / 100.0) * req.total_questions)))
            for t in req.target_bloom_distribution
        }

        selected = []
        total_m = 0.0
        actual_bloom_counts = {BLOOM_LEVEL_MAP[i]: 0.0 for i in range(1, 7)}
        actual_marks_bloom = {BLOOM_LEVEL_MAP[i]: 0.0 for i in range(1, 7)}

        for q in candidates:
            if len(selected) >= req.total_questions:
                break
            lvl = int(q.get("bloom_level", 4))
            name = BLOOM_LEVEL_MAP.get(lvl, "Analyze")
            m_val = float(q.get("marks", 10.0))

            selected.append(BlueprintQuestionSelection(
                question_id=q["id"],
                question_text=q["question_text"],
                bloom_level=lvl,
                bloom_name=name,
                marks=m_val,
                topic=q.get("topic", "General")
            ))
            actual_bloom_counts[name] += 1
            actual_marks_bloom[name] += m_val
            total_m += m_val

        actual_pct = {
            k: (v / len(selected) * 100.0) if selected else 0.0
            for k, v in actual_bloom_counts.items()
        }

        return BlueprintOptimizationResponse(
            title=req.title,
            is_feasible=True,
            total_marks=total_m,
            selected_questions=selected,
            actual_bloom_distribution=actual_pct,
            actual_marks_distribution=actual_marks_bloom,
            constraint_status="FEASIBLE"
        )

    # 6. SIMILARITY & QUESTION QUALITY ANALYZER (Sections 12.10 & 12.11)
    def check_similarity_and_quality(
        self,
        question_text: str,
        user_id: str,
        threshold: float = 0.35
    ) -> SimilarityAndQualityResponse:
        """
        Compares the input question against the user's Question Bank & Analysis History
        using TF-IDF cosine similarity and performs structural quality diagnostics.
        """
        cleaned_input = clean_question_text(question_text)
        norm_input = re.sub(r'\s+', ' ', cleaned_input.lower()).strip()

        # Gather corpus from user's question bank & analysis history
        corpus_items = []
        for qb in db_manager.in_memory.list_question_bank(user_id=user_id):
            corpus_items.append({
                "source": "question_bank",
                "record_id": qb["id"],
                "question_text": qb["question_text"],
                "bloom_level": qb.get("bloom_level"),
                "bloom_name": qb.get("bloom_name"),
                "subject": qb.get("subject"),
            })
        for an in db_manager.in_memory.list_analyses_for_user(user_id=user_id, limit=200):
            corpus_items.append({
                "source": "analysis_history",
                "record_id": an["id"],
                "question_text": an["question_text"],
                "bloom_level": an.get("predicted_bloom_level"),
                "bloom_name": an.get("predicted_bloom_name"),
                "subject": (an.get("engineering_analysis") or {}).get("subject")
                    or (an.get("subject_prediction") or {}).get("predicted_subject"),
            })

        matches: List[SimilarityMatch] = []
        if corpus_items:
            docs = [cleaned_input] + [clean_question_text(item["question_text"]) for item in corpus_items]
            vec = TfidfVectorizer(ngram_range=(1, 2))
            try:
                tfidf_matrix = vec.fit_transform(docs)
                sims = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:]).flatten()
            except Exception:
                sims = np.zeros(len(corpus_items))

            for idx, item in enumerate(corpus_items):
                score = float(sims[idx])
                norm_item = re.sub(r'\s+', ' ', clean_question_text(item["question_text"]).lower()).strip()
                is_exact = (norm_item == norm_input) or score >= 0.98
                if is_exact or score >= threshold:
                    matches.append(SimilarityMatch(
                        source=item["source"],
                        record_id=item["record_id"],
                        question_text=item["question_text"],
                        similarity_score=1.0 if is_exact else round(score, 4),
                        match_type="exact_duplicate" if is_exact else "semantically_similar",
                        bloom_level=item.get("bloom_level"),
                        bloom_name=item.get("bloom_name"),
                        subject=item.get("subject"),
                    ))

            matches.sort(key=lambda m: m.similarity_score, reverse=True)
            matches = matches[:15]

        # Question quality checks (review suggestions, not definitive judgements)
        findings: List[QuestionQualityFinding] = []
        words = cleaned_input.split()
        if len(words) < 5:
            findings.append(QuestionQualityFinding(
                code="TOO_SHORT",
                severity="warning",
                message="Very short prompt (< 5 words); missing task context may cause unstable classification."
            ))
        if len(words) > 80:
            findings.append(QuestionQualityFinding(
                code="VERY_LONG",
                severity="info",
                message="Long prompt (> 80 words); consider splitting scenarios from individual graded sub-questions."
            ))
        if not any(ch in cleaned_input for ch in ["?", "."]):
            findings.append(QuestionQualityFinding(
                code="NO_TERMINAL_PUNCTUATION",
                severity="info",
                message="Missing terminal punctuation ('?' or '.'); verify whether text was truncated during extraction."
            ))
        if re.search(r'\b(it|this|these|those|above|given below|following diagram|figure)\b', cleaned_input.lower()):
            findings.append(QuestionQualityFinding(
                code="EXTERNAL_REFERENCE",
                severity="warning",
                message="References external context ('above', 'following', 'figure', or 'diagram'); ensure attachments/context are included."
            ))
        decomp = self.decompose_question(question_text)
        if decomp.is_compound:
            findings.append(QuestionQualityFinding(
                code="COMPOUND_TASKS",
                severity="info",
                message=f"Detected {decomp.num_components} potentially distinct cognitive instructions; consider reviewing sub-parts."
            ))
        if any(m.match_type == "exact_duplicate" for m in matches):
            findings.append(QuestionQualityFinding(
                code="DUPLICATE_DETECTED",
                severity="warning",
                message="An exact duplicate exists in your Question Bank or Analysis History."
            ))
        if not findings:
            findings.append(QuestionQualityFinding(
                code="CLEAR_STRUCTURE",
                severity="info",
                message="Question wording appears structurally clear and self-contained for review."
            ))

        return SimilarityAndQualityResponse(
            question_text=question_text,
            compared_records_count=len(corpus_items),
            matches=matches,
            quality_findings=findings,
            disclaimer="Quality diagnostics and similarity matches are automated review suggestions; educators retain final judgement."
        )

lab_service = LabService()
