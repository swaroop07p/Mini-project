"""
ml/inference.py - Production Inference Engine for Question Intelligence System (v2.0.0).
Provides multi-domain Bloom's Taxonomy prediction, hierarchical Engineering Academic classification
(Branch, Subject, and Topic), and transparent explainability evidence conforming to prompt.md.
"""
import os
import json
import joblib
import numpy as np
from typing import Optional
from ml.preprocessing import clean_question_text, basic_tokenize
from ml.lexicon import BLOOM_LEVEL_MAP, load_bloom_lexicon, find_lexicon_matches
from ml.engineering_model import EngineeringClassifier

class QuestionIntelligenceEngine:
    def __init__(
        self,
        bloom_model_path: str = "artifacts/bloom_classifier.joblib",
        subject_model_path: str = "artifacts/subject_classifier.joblib",
        engineering_model_path: str = "artifacts/engineering_classifier.joblib",
        calibration_path: str = "artifacts/calibration_config.json",
        lexicon_path: str = "Dataset/Blooms_Taxonomy.csv"
    ):
        if not os.path.exists(bloom_model_path):
            raise FileNotFoundError(f"Bloom classifier artifact not found at: {bloom_model_path}")
        if not os.path.exists(subject_model_path):
            raise FileNotFoundError(f"Subject classifier artifact not found at: {subject_model_path}")

        self.bloom_pipeline = joblib.load(bloom_model_path)
        self.subject_pipeline = joblib.load(subject_model_path)

        # Load or initialize Engineering Academic Classifier
        if os.path.exists(engineering_model_path):
            try:
                self.engineering_classifier = joblib.load(engineering_model_path)
            except Exception:
                self.engineering_classifier = EngineeringClassifier()
        else:
            self.engineering_classifier = EngineeringClassifier()

        with open(calibration_path, "r", encoding="utf-8") as f:
            self.calib_config = json.load(f)

        self.lexicon = load_bloom_lexicon(lexicon_path)
        self.supported_subjects = list(self.subject_pipeline.classes_)

        # Extract feature names and weights for explainability
        self._prepare_explainability()

    def _prepare_explainability(self):
        """
        Extracts feature names and classifier weights from the fitted pipeline.
        Handles both individual linear models and voting ensembles.
        """
        try:
            clf = self.bloom_pipeline.named_steps["classifier"]
            features_step = self.bloom_pipeline.named_steps["features"]
            self.feature_names = features_step.get_feature_names_out()

            # If it's a VotingClassifier, extract weights from the logistic regression component
            if hasattr(clf, "named_estimators_") and "lr" in clf.named_estimators_:
                self.coefficients = clf.named_estimators_["lr"].coef_
                self.classes_ = clf.named_estimators_["lr"].classes_
            elif hasattr(clf, "coef_"):
                self.coefficients = clf.coef_
                self.classes_ = clf.classes_
            else:
                self.coefficients = None
                self.classes_ = np.array([1, 2, 3, 4, 5, 6])
        except Exception:
            self.feature_names = None
            self.coefficients = None
            self.classes_ = np.array([1, 2, 3, 4, 5, 6])

    def _extract_model_evidence(self, question: str, predicted_class: int, top_k: int = 5) -> list[dict]:
        """
        Identifies top informative n-grams and structural cues that mathematically contributed to the predicted class.
        """
        if self.feature_names is None or self.coefficients is None:
            return []

        try:
            features_step = self.bloom_pipeline.named_steps["features"]
            x_vec = features_step.transform([question])

            class_idx = list(self.classes_).index(predicted_class)
            class_weights = self.coefficients[class_idx]

            coo = x_vec.tocoo()
            contributions = []
            for col, val in zip(coo.col, coo.data):
                feat_name = self.feature_names[col]
                clean_name = feat_name.replace("word_tfidf__", "").replace("char_tfidf__", "").replace("lexicon__", "")
                weight = class_weights[col]
                impact = float(val * weight)
                if impact > 0:
                    contributions.append({
                        "feature": clean_name,
                        "weight": float(weight),
                        "contribution": impact
                    })

            contributions.sort(key=lambda x: x["contribution"], reverse=True)
            return contributions[:top_k]
        except Exception:
            return []

    def predict(self, question_text: str, user_subject: Optional[str] = None, user_branch: Optional[str] = None) -> dict:
        """
        Full structured prediction conforming to prompt.md Section 14.4.
        Returns both Revised Bloom's Taxonomy cognitive demand and Engineering Academic Subject/Topic details.
        """
        raw_text = question_text or ""
        cleaned = clean_question_text(raw_text)
        tokens = basic_tokenize(cleaned)

        min_len = self.calib_config.get("min_question_length", 5)

        if len(cleaned) < min_len or len(tokens) == 0:
            return {
                "question_text": raw_text,
                "status": "manual_review",
                "status_reason": f"Input question is too short or empty (minimum {min_len} characters required).",
                "predicted_bloom_level": None,
                "predicted_bloom_name": None,
                "confidence": 0.0,
                "class_probabilities": {},
                "alternative_class": None,
                "engineering_analysis": None,
                "subject_prediction": None,
                "user_subject": user_subject,
                "user_branch": user_branch,
                "lexical_cues": [],
                "model_evidence": [],
                "is_out_of_domain": False,
                "model_version": "2.0.0",
                "disclaimer": "The input text was insufficient to generate a reliable cognitive demand estimate."
            }

        # 1. BLOOM CLASSIFIER INFERENCE
        probs = self.bloom_pipeline.predict_proba([cleaned])[0]
        pred_idx = int(np.argmax(probs))
        pred_level = int(self.bloom_pipeline.classes_[pred_idx])
        pred_name = BLOOM_LEVEL_MAP.get(pred_level, "Unknown")
        confidence = float(probs[pred_idx])

        class_probs = {
            BLOOM_LEVEL_MAP[i]: float(probs[i - 1])
            for i in range(1, 7)
        }

        # Alternative class
        sorted_indices = np.argsort(probs)[::-1]
        second_idx = sorted_indices[1]
        alt_level = int(self.bloom_pipeline.classes_[second_idx])
        alt_name = BLOOM_LEVEL_MAP.get(alt_level, "Unknown")
        alt_prob = float(probs[second_idx])
        margin = float(confidence - alt_prob)

        alternative_class = {
            "level": alt_level,
            "name": alt_name,
            "probability": alt_prob,
            "margin": margin
        }

        # 2. HIERARCHICAL ENGINEERING ACADEMIC CLASSIFICATION (Branch, Subject, Topic)
        eng_result = self.engineering_classifier.predict(
            cleaned,
            user_branch=user_branch,
            user_subject=user_subject
        )

        # 3. GENERAL COGBENCH SUBJECT PREDICTION (Backwards compatibility)
        subj_probs = self.subject_pipeline.predict_proba([cleaned])[0]
        subj_pred_idx = int(np.argmax(subj_probs))
        pred_subject = str(self.subject_pipeline.classes_[subj_pred_idx])
        subj_conf = float(subj_probs[subj_pred_idx])

        is_ood = bool(subj_conf < 0.20 and not eng_result["is_engineering"])

        general_subject_result = {
            "predicted_subject": pred_subject,
            "confidence": subj_conf,
            "is_supported": pred_subject in self.supported_subjects,
            "supported_subjects": self.supported_subjects
        }

        # 4. LEXICON MATCHING (ACTION VERB CUES)
        matches = find_lexicon_matches(cleaned, self.lexicon)
        lexical_cues = [
            {
                "term": m["term"],
                "bloom_level": m["level"],
                "bloom_name": m["name"],
                "start": m["start"],
                "end": m["end"]
            }
            for m in matches
        ]

        # 5. MODEL EVIDENCE
        model_evidence = self._extract_model_evidence(cleaned, pred_level, top_k=5)

        # 6. UNCERTAINTY POLICY & REJECTION THRESHOLDS
        thresh_avail = self.calib_config["threshold_available"]
        thresh_caut = self.calib_config["threshold_caution"]

        if is_ood:
            status = "caution"
            status_reason = f"Question appears out-of-domain or unfamiliar (low domain confidence {subj_conf:.2f})."
        elif confidence >= thresh_avail and margin >= 0.08:
            status = "available"
            status_reason = f"High prediction confidence ({confidence:.1%}) with clear class margin ({margin:.1%})."
        elif confidence >= thresh_caut:
            status = "caution"
            status_reason = f"Moderate prediction confidence ({confidence:.1%}). Alternative class '{alt_name}' is also plausible (margin {margin:.1%})."
        else:
            status = "manual_review"
            status_reason = f"Low confidence ({confidence:.1%}) with ambiguous signals across multiple Bloom levels."

        return {
            "question_text": raw_text,
            "cleaned_text": cleaned,
            "predicted_bloom_level": pred_level,
            "predicted_bloom_name": pred_name,
            "confidence": confidence,
            "class_probabilities": class_probs,
            "alternative_class": alternative_class,
            "status": status,
            "status_reason": status_reason,
            "engineering_analysis": eng_result,
            "subject_prediction": general_subject_result,
            "user_subject": user_subject,
            "user_branch": user_branch,
            "lexical_cues": lexical_cues,
            "model_evidence": model_evidence,
            "is_out_of_domain": is_ood,
            "model_version": "2.0.0",
            "disclaimer": "This prediction estimates suggested cognitive demand based on question wording. It does not measure student ability or difficulty and should be reviewed by an educator."
        }
