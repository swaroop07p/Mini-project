"""
backend/services/gemini_service.py - Official Google Gemini API Integration Service.
Uses the current `google-genai` Python SDK (`client.interactions.create`) with
structured JSON output to power Cognitive Intelligence Lab workflows:
  1. Robustness Engine: 5 semantic-preserving academic paraphrases
  2. 6-Level Studio: Fresh Bloom L1-L6 engineering questions
  3. Question Upgrader: Reframe one prompt across all 6 Bloom levels simultaneously
  4. Compound Decomposer: Split multi-clause questions into atomic sub-tasks

All generated/transformed text is subsequently evaluated by the local trained
ML Bloom's Taxonomy classifier (never trusting raw LLM labels unchecked).
"""
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from pydantic import BaseModel, Field

from google import genai
from google.genai import types
from backend.config import settings, parse_dotenv_file


class _ParaphraseEntry(BaseModel):
    reworded_question: str = Field(description="Clean meaning-preserving academic rewording of the original question.")
    variation_style: str = Field(description="Brief label of how phrasing changed, e.g. Active-to-passive shift or Synonym reformulation.")


class _RobustnessOutput(BaseModel):
    paraphrases: List[_ParaphraseEntry] = Field(description="Exactly 5 distinct meaning-preserving rewordings of the input question.")


class _ProgressionItem(BaseModel):
    level: int = Field(description="Bloom's Taxonomy cognitive level integer from 1 to 6.")
    question_text: str = Field(description="Authentic engineering exam question targeting this Bloom level.")
    cognitive_rationale: str = Field(description="Concise explanation of why this question evaluates this Bloom level.")
    suggested_marks: int = Field(description="Appropriate university exam marks allocation (e.g. 2, 5, 8, 10, 12).")


class _ProgressionOutput(BaseModel):
    questions: List[_ProgressionItem] = Field(description="Six engineering questions ordered sequentially for Bloom levels 1 through 6.")


class _UpgradedLevelItem(BaseModel):
    level: int = Field(description="Target Bloom's Taxonomy level integer from 1 to 6.")
    upgraded_question: str = Field(description="Self-contained exam question preserving the source concept while demanding this Bloom level.")
    targeted_cognitive_operation: str = Field(description="Short summary of the cognitive operation required at this level.")
    pedagogical_difference: str = Field(description="How cognitive demand shifts compared to the original question.")
    suggested_marks: int = Field(description="Suggested university exam marks for this level.")


class _UpgraderOutput(BaseModel):
    levels: List[_UpgradedLevelItem] = Field(description="Six transformed versions of the question spanning Bloom levels 1 to 6.")


class _DecomposedComponent(BaseModel):
    sub_question: str = Field(description="A clear standalone atomic sub-question extracted from the compound prompt.")
    cognitive_verbs: List[str] = Field(description="Key action verbs or cognitive cues present in this sub-question.")
    task_role: str = Field(description="Short label describing the component's role, e.g. Conceptual Explanation or Mathematical Derivation.")


class _DecomposerOutput(BaseModel):
    components: List[_DecomposedComponent] = Field(description="Ordered list of atomic sub-questions broken out from the compound prompt.")
    decomposition_summary: str = Field(description="Brief plain-English note explaining how the compound prompt was split.")


class GeminiLabService:
    """
    Stateless wrapper around the official `google-genai` Interactions API
    for structured Cognitive Intelligence Lab generation.
    """

    DEFAULT_SYSTEM_INSTRUCTION = (
        "You are an expert Engineering Education & Revised Bloom's Taxonomy professor. "
        "You craft rigorous, crystal-clear university engineering exam questions (VTU/AICTE style). "
        "Strictly follow the requested JSON schema. Do not include markdown fences or commentary outside fields."
    )

    MODEL_CANDIDATES = [
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
        "gemini-helium",
    ]

    PLACEHOLDER_KEYS = {"", "your_gemini_api_key_here", "your_api_key_here", "replace_me"}

    def __init__(self):
        self._client: Optional[genai.Client] = None
        self._cached_key: Optional[str] = None
        self._last_working_model: Optional[str] = None

    def _read_fresh_dotenv(self) -> Dict[str, str]:
        """Re-reads `.env` from disk so key edits work immediately without restarting uvicorn."""
        for env_path in (
            Path(__file__).resolve().parent.parent.parent / ".env",
            Path.cwd() / ".env",
        ):
            if env_path.exists():
                return parse_dotenv_file(env_path)
        return {}

    def get_api_key(self) -> str:
        """
        Reads GEMINI_API_KEY (or GOOGLE_API_KEY) dynamically from `.env` + environment.
        Prioritizes freshly saved non-empty keys in `.env` if runtime env is empty/placeholder.
        """
        env_map = self._read_fresh_dotenv()
        candidates = [
            os.environ.get("GEMINI_API_KEY", ""),
            env_map.get("GEMINI_API_KEY", ""),
            os.environ.get("GOOGLE_API_KEY", ""),
            env_map.get("GOOGLE_API_KEY", ""),
            settings.GEMINI_API_KEY or "",
        ]
        for raw in candidates:
            cleaned = (raw or "").strip().strip('"').strip("'")
            if cleaned and cleaned.lower() not in self.PLACEHOLDER_KEYS:
                os.environ["GEMINI_API_KEY"] = cleaned
                settings.GEMINI_API_KEY = cleaned
                return cleaned
        return ""

    def is_configured(self) -> bool:
        return bool(self.get_api_key())

    def _get_client(self) -> genai.Client:
        api_key = self.get_api_key()
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is not configured in .env or environment.")
        if self._client is None or self._cached_key != api_key:
            self._client = genai.Client(api_key=api_key, http_options={"timeout": 30000})
            self._cached_key = api_key
        return self._client

    def _candidate_models(self) -> List[str]:
        env_map = self._read_fresh_dotenv()
        configured = (
            env_map.get("GEMINI_MODEL")
            or os.getenv("GEMINI_MODEL")
            or settings.GEMINI_MODEL
            or "gemini-3.5-flash-lite"
        ).strip()
        ordered: List[str] = []
        if self._last_working_model:
            ordered.append(self._last_working_model)
        # Keep fast ~1s flash-lite models first even if legacy .env.example had gemini-helium (which averages ~43s)
        if configured and configured != "gemini-helium":
            ordered.append(configured)
        ordered.extend(self.MODEL_CANDIDATES)
        if configured == "gemini-helium":
            ordered.append("gemini-helium")
        seen = set()
        result = []
        for m in ordered:
            if m and m not in seen:
                seen.add(m)
                result.append(m)
        return result

    def _run_structured(
        self,
        prompt: str,
        schema_cls: type[BaseModel],
        temperature: float = 0.65,
    ) -> Tuple[Optional[BaseModel], Optional[str], str]:
        """
        Executes a stateless Gemini call with structured JSON schema output.
        Tries official Interactions API (`client.interactions.create`) first,
        then `client.models.generate_content` if needed.
        Returns `(parsed_model, error_message, model_used)`.
        """
        if not self.is_configured():
            return None, "GEMINI_API_KEY not set in .env; using built-in offline engine.", ""

        try:
            client = self._get_client()
        except Exception as e:
            return None, str(e), ""

        last_err = None
        models_to_try = self._candidate_models()

        # 1. Official Interactions API (current v1 default, ~1-2s with minimal thinking on flash-lite)
        for model_name in models_to_try:
            try:
                interaction = client.interactions.create(
                    model=model_name,
                    input=prompt,
                    system_instruction=self.DEFAULT_SYSTEM_INSTRUCTION,
                    store=False,
                    generation_config={
                        "temperature": temperature,
                        "thinking_level": "minimal",
                    },
                    response_format={
                        "type": "text",
                        "mime_type": "application/json",
                        "schema": schema_cls.model_json_schema(),
                    },
                    timeout=25.0,
                )
                raw_text = (interaction.output_text or "").strip()
                if not raw_text:
                    raise ValueError(f"Empty output returned by {model_name}")
                parsed = schema_cls.model_validate_json(raw_text)
                self._last_working_model = model_name
                return parsed, None, model_name
            except Exception as exc:
                last_err = str(exc)
                err_lower = last_err.lower()
                if "api_key_invalid" in err_lower or "api key not valid" in err_lower:
                    return None, "Invalid GEMINI_API_KEY; please verify your Google AI Studio key in .env.", model_name
                continue

        # 2. Secondary path: Official `client.models.generate_content` via same `google-genai` SDK
        for model_name in models_to_try:
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=self.DEFAULT_SYSTEM_INSTRUCTION,
                        temperature=temperature,
                        response_mime_type="application/json",
                        response_schema=schema_cls,
                    ),
                )
                raw_text = (getattr(response, "text", None) or "").strip()
                if not raw_text:
                    raise ValueError(f"Empty generate_content output returned by {model_name}")
                parsed = schema_cls.model_validate_json(raw_text)
                self._last_working_model = model_name
                return parsed, None, model_name
            except Exception as exc:
                last_err = str(exc)
                err_lower = last_err.lower()
                if "api_key_invalid" in err_lower or "api key not valid" in err_lower:
                    return None, "Invalid GEMINI_API_KEY; please verify your Google AI Studio key in .env.", model_name
                continue

        return None, f"Gemini API fallback triggered ({last_err or 'unknown error'}).", ""

    def reword_for_robustness(self, question_text: str) -> Tuple[Optional[List[Dict[str, str]]], Optional[str], str]:
        """Generates 5 meaning-preserving paraphrases for cognitive robustness testing."""
        prompt = f"""Generate EXACTLY 5 distinct paraphrased/reworded versions of the following academic exam question.

Original Question:
\"\"\"{question_text.strip()}\"\"\"

Requirements:
1. Every rewording MUST preserve the EXACT cognitive rigor / Bloom's Taxonomy intent, domain terminology, and scope of the original question (do NOT make an evaluation question into a simple definition question, or vice-versa).
2. Vary sentence structure, leading verbs/synonyms, active/passive voice, and academic phrasing noticeably across all 5 versions.
3. Make every version sound like an authentic, clean university examination question.
4. Provide a concise `variation_style` label describing the rewording technique used."""
        parsed, err, model_used = self._run_structured(prompt, _RobustnessOutput, temperature=0.75)
        if parsed is None:
            return None, err, model_used
        cleaned = [
            {
                "reworded_question": p.reworded_question.strip(),
                "variation_style": (p.variation_style or "Semantic Paraphrase").strip(),
            }
            for p in parsed.paraphrases
            if p.reworded_question and p.reworded_question.strip()
        ]
        return cleaned[:5], None, model_used

    def generate_six_level_questions(
        self,
        topic: str,
        subject: str,
        branch: str,
    ) -> Tuple[Optional[List[Dict[str, Any]]], Optional[str], str]:
        """Generates 6 fresh engineering exam questions across Bloom levels L1..L6."""
        prompt = f"""Create a structured 6-question Cognitive Progression Set across ALL 6 levels of Revised Bloom's Taxonomy for:
- Engineering Branch: {branch}
- Subject: {subject}
- Topic: {topic}

Generate ONE complete, realistic engineering exam question for EACH level:
- Level 1 (Remember): Recall exact definitions, properties, classifications, or key facts cleanly.
- Level 2 (Understand): Explain mechanisms, concepts, working principles, or summarize with technical clarity.
- Level 3 (Apply): Solve a concrete problem, implement an algorithm/code/circuit, or trace an example on given parameters.
- Level 4 (Analyze): Compare competing approaches, dissect trade-offs, identify bottlenecks, or examine structural relationships.
- Level 5 (Evaluate): Critically assess, justify architecture choices against constraints/metrics, or critique suitability.
- Level 6 (Create): Design, formulate, or synthesize a novel system/architecture/algorithm solving specific engineering constraints.

Every question should be immediately usable on a university exam paper—specific to '{topic}' in '{subject}', with realistic parameters where appropriate."""
        parsed, err, model_used = self._run_structured(prompt, _ProgressionOutput, temperature=0.7)
        if parsed is None:
            return None, err, model_used
        by_level: Dict[int, Dict[str, Any]] = {}
        for item in parsed.questions:
            lvl = max(1, min(6, int(item.level)))
            if lvl not in by_level and item.question_text.strip():
                by_level[lvl] = {
                    "level": lvl,
                    "question_text": item.question_text.strip(),
                    "cognitive_rationale": item.cognitive_rationale.strip(),
                    "suggested_marks": max(1, min(25, int(item.suggested_marks or 8))),
                }
        if len(by_level) < 4:
            return None, "Gemini returned incomplete Bloom level progression; using fallback.", model_used
        return [by_level[k] for k in sorted(by_level.keys())], None, model_used

    def upgrade_all_six_levels(
        self,
        question_text: str,
        subject_hint: Optional[str] = None,
        branch_hint: Optional[str] = None,
    ) -> Tuple[Optional[List[Dict[str, Any]]], Optional[str], str]:
        """Reframes a given input question simultaneously across all 6 Bloom levels (L1..L6)."""
        domain_ctx = ""
        if branch_hint or subject_hint:
            domain_ctx = f"\nAcademic Context: Branch={branch_hint or 'Engineering'}, Subject={subject_hint or 'General Engineering'}."
        prompt = f"""Take the following seed engineering question and transform/reframe its core technical concept across ALL 6 levels of Revised Bloom's Taxonomy (L1 through L6).

Seed Question:
\"\"\"{question_text.strip()}\"\"\"{domain_ctx}

Generate ONE polished exam-ready question for EACH level 1..6 keeping the SAME core technical concept while strictly scaling the cognitive demand:
- Level 1 (Remember): Pure factual recall / definition / listing of core properties.
- Level 2 (Understand): Conceptual explanation / illustration of mechanism or principle.
- Level 3 (Apply): Practical problem solving, calculation, implementation, or execution scenario on concrete inputs.
- Level 4 (Analyze): Technical comparison, bottleneck/structural breakdown, or trade-off analysis.
- Level 5 (Evaluate): Engineering justification, suitability critique, or decision defense under explicit criteria.
- Level 6 (Create): Open-ended system/algorithm/experiment design synthesizing a new solution under engineering constraints."""
        parsed, err, model_used = self._run_structured(prompt, _UpgraderOutput, temperature=0.7)
        if parsed is None:
            return None, err, model_used
        by_level: Dict[int, Dict[str, Any]] = {}
        for item in parsed.levels:
            lvl = max(1, min(6, int(item.level)))
            if lvl not in by_level and item.upgraded_question.strip():
                by_level[lvl] = {
                    "level": lvl,
                    "upgraded_question": item.upgraded_question.strip(),
                    "targeted_cognitive_operation": item.targeted_cognitive_operation.strip(),
                    "pedagogical_difference": item.pedagogical_difference.strip(),
                    "suggested_marks": max(1, min(25, int(item.suggested_marks or 8))),
                }
        if len(by_level) < 4:
            return None, "Gemini returned incomplete 6-level transformation; using fallback.", model_used
        return [by_level[k] for k in sorted(by_level.keys())], None, model_used

    def decompose_compound_question(
        self,
        question_text: str,
    ) -> Tuple[Optional[Dict[str, Any]], Optional[str], str]:
        """Intelligently splits a compound/multi-part question into standalone atomic sub-questions."""
        prompt = f"""Analyze and decompose the following exam question into independent, grammatically complete atomic sub-questions (one cognitive task per item).

Original Question:
\"\"\"{question_text.strip()}\"\"\"

Rules:
1. If the prompt combines multiple instructions (e.g., "Explain X, derive Y, and evaluate Z" or parts (a)/(b)/(c)), split each cognitive obligation cleanly into a standalone sub-question with full subject context (do NOT lose the noun/subject in subsequent parts like "and calculate its efficiency" -> expand to "Calculate the efficiency of the transformer under half-load.").
2. If the question is already single/atomic, return just 1 clean component.
3. Preserve all equations, constraints, and numerical values accurately.
4. For each component, extract its main action verbs (`cognitive_verbs`) and assign a short `task_role`."""
        parsed, err, model_used = self._run_structured(prompt, _DecomposerOutput, temperature=0.3)
        if parsed is None:
            return None, err, model_used
        comps = [
            {
                "sub_question": c.sub_question.strip(),
                "cognitive_verbs": [v.strip() for v in c.cognitive_verbs if v.strip()],
                "task_role": (c.task_role or "Cognitive Task").strip(),
            }
            for c in parsed.components
            if c.sub_question and c.sub_question.strip()
        ]
        if not comps:
            return None, "Gemini returned empty component list; using fallback.", model_used
        return {
            "components": comps,
            "decomposition_summary": (parsed.decomposition_summary or "").strip(),
        }, None, model_used


gemini_lab_service = GeminiLabService()
