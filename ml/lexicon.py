"""
ml/lexicon.py - Bloom's Taxonomy Action-Verb Lexicon Processing and Advanced Cognitive Feature Transformer.
Following Section 7.6 and Section 9.10 of prompt.md.
Extracts 38 cognitive structural & position-weighted features:
  - 6 binary flags: has >= 1 match for level 1..6
  - 6 normalized frequencies: count of matches for level 1..6 / max(token_count, 1)
  - 6 starter flags: verb of level 1..6 appearing in first 3 tokens
  - 6 position-weighted counts: decay sum 1 / (1 + token_index)
  - 14 cognitive structural & pedagogical cues:
      definition, explanation, calculation, implementation, derivation, comparison,
      evaluation, creation, math, negation, mcq, compound, hypothetical, interrogative/length
"""
import os
import re
import math
import pandas as pd
import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin
from ml.preprocessing import clean_question_text, basic_tokenize

BLOOM_LEVEL_MAP = {
    1: "Remember",
    2: "Understand",
    3: "Apply",
    4: "Analyze",
    5: "Evaluate",
    6: "Create"
}
BLOOM_NAME_TO_LEVEL = {v: k for k, v in BLOOM_LEVEL_MAP.items()}

# Pre-compiled regex patterns for high-signal cognitive phrasing cues
CUE_DEFINITION = re.compile(
    r'\b(define|what\s+is|what\s+are|state\s+the|list\s+the|list\s+out|name\s+the|enumerate|'
    r'definition\s+of|give\s+the\s+definition|recall|identify\s+the|who\s+invented|when\s+was)\b',
    re.IGNORECASE,
)
CUE_EXPLANATION = re.compile(
    r'\b(explain|describe|discuss|how\s+does|how\s+do|illustrate|clarify|summarize|'
    r'briefly\s+explain|working\s+principle|mechanism\s+of|in\s+your\s+own\s+words|interpret)\b',
    re.IGNORECASE,
)
CUE_CALCULATION = re.compile(
    r'\b(calculate|compute|solve|determine|find\s+the|evaluate\s+the\s+value|simplify|'
    r'integrate|differentiate|convert|perform\s+subnetting|apply\s+the)\b',
    re.IGNORECASE,
)
CUE_IMPLEMENTATION = re.compile(
    r'\b(write\s+a\s+(sql|python|c|c\+\+|java|program|query|script|code|function)|'
    r'implement\s+(an?|the)|use\s+[\w\s]+\s+to\s+(solve|find|build|compute))\b',
    re.IGNORECASE,
)
CUE_DERIVATION = re.compile(
    r'\b(derive|prove\s+that|show\s+that|obtain\s+an?\s+expression|deduce)\b',
    re.IGNORECASE,
)
CUE_COMPARISON = re.compile(
    r'\b(compare|contrast|differentiate|distinguish|versus|vs\.?|difference\s+between|'
    r'differences\s+between|trade-?offs?|analyze|analyse|examine|dissect|break\s+down)\b',
    re.IGNORECASE,
)
CUE_EVALUATION = re.compile(
    r'\b(evaluate|justify|critique|assess|defend|recommend|which\s+is\s+better|'
    r'which\s+[\w\s]+\s+(is|are)\s+(better|preferable|optimal)|criteria|suitability|'
    r'advantages\s+and\s+(disadvantages|limitations)|merits\s+and\s+demerits|pros\s+and\s+cons)\b',
    re.IGNORECASE,
)
CUE_CREATION = re.compile(
    r'\b(design|construct|formulate|create\s+(an?|the)|architect|architecture\s+for|'
    r'develop\s+(an?|the)|propose\s+(an?|the)|devise\s+(an?|the)|synthesize|draw\s+an?\s+er)\b',
    re.IGNORECASE,
)
CUE_MATH = re.compile(
    r'(=|\\sum|\\int|O\(|[a-zA-Z]\^[0-9]|f\(x\)|d[xyt]/d[xyt]|\+|\*|\/|\^|\\sqrt|\\frac)',
    re.IGNORECASE,
)
CUE_NEGATION = re.compile(
    r'\b(not|except|which\s+of\s+the\s+following\s+is\s+(not|false|incorrect)|neither|nor)\b',
    re.IGNORECASE,
)
CUE_MCQ = re.compile(
    r'(\([a-dA-D]\)|\b[a-dA-D]\)|\bwhich\s+of\s+the\s+following\b|\bselect\s+the\s+correct\b)',
    re.IGNORECASE,
)
CUE_COMPOUND = re.compile(
    r'(;|\band\s+(?:explain|describe|calculate|compute|analyze|analyse|evaluate|design|compare|derive|justify)\b)',
    re.IGNORECASE,
)
CUE_HYPOTHETICAL = re.compile(
    r'\b(suppose|assume\s+that|what\s+would\s+happen|given\s+that|under\s+constraints?|if\s+the\s+system)\b',
    re.IGNORECASE,
)


def load_bloom_lexicon(csv_path: str = "Dataset/Blooms_Taxonomy.csv") -> dict:
    """
    Loads and normalizes the Bloom's Taxonomy verb lexicon CSV.
    """
    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"Lexicon file not found at: {csv_path}")

    try:
        df = pd.read_csv(csv_path, encoding="utf-8-sig")
    except UnicodeDecodeError:
        df = pd.read_csv(csv_path, encoding="latin1")

    categories = {}
    all_terms = []
    term_to_info = {}

    for level_num, level_name in BLOOM_LEVEL_MAP.items():
        if level_name in df.columns:
            raw_series = df[level_name].dropna().astype(str)
            cleaned_terms = set()
            for term in raw_series:
                norm = " ".join(term.strip().lower().split())
                if norm and len(norm) > 1:
                    cleaned_terms.add(norm)

            term_list = sorted(list(cleaned_terms), key=lambda x: len(x), reverse=True)
            categories[level_num] = {
                "name": level_name,
                "terms": term_list
            }
            for t in term_list:
                all_terms.append((t, level_num, level_name))
                term_to_info[t] = (level_num, level_name)

    all_terms_sorted = sorted(all_terms, key=lambda x: len(x[0]), reverse=True)
    escaped_terms = [re.escape(t) for t, _, _ in all_terms_sorted]
    pattern_str = r'\b(' + '|'.join(escaped_terms) + r')\b'
    compiled_regex = re.compile(pattern_str, re.IGNORECASE)

    return {
        "categories": categories,
        "all_terms_sorted": all_terms_sorted,
        "term_to_info": term_to_info,
        "compiled_regex": compiled_regex,
        "total_terms": len(all_terms_sorted)
    }


def find_lexicon_matches(text: str, lexicon: dict) -> list[dict]:
    """
    Finds non-overlapping occurrences of lexicon terms in text in a single pass.
    """
    cleaned = clean_question_text(text).lower()
    matches = []
    compiled_regex = lexicon["compiled_regex"]
    term_to_info = lexicon["term_to_info"]

    for m in compiled_regex.finditer(cleaned):
        term = m.group(0).lower()
        start, end = m.span()
        level_num, level_name = term_to_info.get(term, (None, None))
        if level_num is not None:
            matches.append({
                "term": term,
                "level": level_num,
                "name": level_name,
                "start": start,
                "end": end
            })

    return matches


class BloomLexiconTransformer(BaseEstimator, TransformerMixin):
    """
    scikit-learn Transformer extracting 38 cognitive structural & position-weighted features.
    """

    def __init__(self, lexicon_path: str = "Dataset/Blooms_Taxonomy.csv"):
        self.lexicon_path = lexicon_path
        self._load_lexicon()

    def _load_lexicon(self):
        self.lexicon_ = load_bloom_lexicon(self.lexicon_path)

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        if not hasattr(self, "lexicon_") or self.lexicon_ is None:
            self._load_lexicon()

        features = []
        compiled_regex = self.lexicon_["compiled_regex"]
        term_to_info = self.lexicon_["term_to_info"]

        for text in X:
            cleaned = clean_question_text(text)
            cleaned_lower = cleaned.lower()
            tokens = basic_tokenize(cleaned)
            token_count = len(tokens)
            denom = max(token_count, 1.0)

            binary_flags = [0.0] * 6
            counts = [0.0] * 6
            starter_flags = [0.0] * 6
            pos_weights = [0.0] * 6

            token_offsets = []
            cur_idx = 0
            for t in tokens:
                pos = cleaned_lower.find(t.lower(), cur_idx)
                if pos != -1:
                    token_offsets.append(pos)
                    cur_idx = pos + len(t)
                else:
                    token_offsets.append(cur_idx)

            for m in compiled_regex.finditer(cleaned_lower):
                term = m.group(0).lower()
                level_num, _ = term_to_info.get(term, (None, None))
                if level_num is not None:
                    idx = level_num - 1
                    binary_flags[idx] = 1.0
                    counts[idx] += 1.0

                    match_start = m.start()
                    tok_idx = 0
                    for ti, toff in enumerate(token_offsets):
                        if match_start >= toff:
                            tok_idx = ti
                        else:
                            break

                    if tok_idx <= 2:
                        starter_flags[idx] = 1.0

                    pos_weights[idx] += 1.0 / (1.0 + tok_idx)

            norm_freqs = [c / denom for c in counts]

            structural_cues = [
                1.0 if CUE_DEFINITION.search(cleaned) else 0.0,
                1.0 if CUE_EXPLANATION.search(cleaned) else 0.0,
                1.0 if CUE_CALCULATION.search(cleaned) else 0.0,
                1.0 if CUE_IMPLEMENTATION.search(cleaned) else 0.0,
                1.0 if CUE_DERIVATION.search(cleaned) else 0.0,
                1.0 if CUE_COMPARISON.search(cleaned) else 0.0,
                1.0 if CUE_EVALUATION.search(cleaned) else 0.0,
                1.0 if CUE_CREATION.search(cleaned) else 0.0,
                1.0 if CUE_MATH.search(cleaned) else 0.0,
                1.0 if CUE_NEGATION.search(cleaned) else 0.0,
                1.0 if CUE_MCQ.search(cleaned) else 0.0,
                1.0 if CUE_COMPOUND.search(cleaned) else 0.0,
                1.0 if CUE_HYPOTHETICAL.search(cleaned) else 0.0,
                min(math.log1p(token_count) / 4.5, 1.0),
            ]

            sample_feats = (
                binary_flags +
                norm_freqs +
                starter_flags +
                pos_weights +
                structural_cues
            )
            features.append(sample_feats)

        return np.array(features, dtype=np.float32)

    def get_feature_names_out(self, input_features=None):
        names = []
        for i in range(1, 7):
            names.append(f"lex_has_{BLOOM_LEVEL_MAP[i].lower()}")
        for i in range(1, 7):
            names.append(f"lex_freq_{BLOOM_LEVEL_MAP[i].lower()}")
        for i in range(1, 7):
            names.append(f"starter_lex_{BLOOM_LEVEL_MAP[i].lower()}")
        for i in range(1, 7):
            names.append(f"pos_weight_lex_{BLOOM_LEVEL_MAP[i].lower()}")
        names.extend([
            "cue_definition", "cue_explanation", "cue_calculation",
            "cue_implementation", "cue_derivation", "cue_comparison",
            "cue_evaluation", "cue_creation", "cue_math_equation",
            "cue_negation", "cue_mcq", "cue_compound",
            "cue_hypothetical", "cue_length_log"
        ])
        return np.array(names, dtype=object)

    def __getstate__(self):
        state = self.__dict__.copy()
        state.pop("lexicon_", None)
        return state

    def __setstate__(self, state):
        self.__dict__.update(state)
        self._load_lexicon()
