"""
tests/test_ml_pipeline.py - Comprehensive Unit and Integration Tests for ML Pipeline (v2.0.0).
Uses Python's standard unittest framework for standalone reproducibility.
"""
import os
import sys
import json
import unittest
import numpy as np

sys.path.insert(0, os.path.abspath("."))

from ml.preprocessing import clean_question_text, basic_tokenize
from ml.lexicon import load_bloom_lexicon, BloomLexiconTransformer, BLOOM_LEVEL_MAP
from ml.inference import QuestionIntelligenceEngine
from ml.engineering_taxonomy import ENGINEERING_TAXONOMY


class TestMLPipeline(unittest.TestCase):

    def test_artifacts_exist(self):
        expected_files = [
            "artifacts/bloom_classifier.joblib",
            "artifacts/engineering_classifier.joblib",
            "artifacts/subject_classifier.joblib",
            "artifacts/calibration_config.json",
            "artifacts/manifest.json",
            "artifacts/metrics.json",
            "artifacts/dataset_audit_report.json"
        ]
        for path in expected_files:
            self.assertTrue(os.path.exists(path), f"Artifact missing: {path}")
            self.assertGreater(os.path.getsize(path), 0, f"Artifact empty: {path}")

    def test_manifest_structure(self):
        with open("artifacts/manifest.json", "r", encoding="utf-8") as f:
            manifest = json.load(f)

        self.assertIn("model_name", manifest)
        self.assertIn("model_version", manifest)
        self.assertIn("dataset", manifest)
        self.assertIn("pipeline_architecture", manifest)
        self.assertIn("engineering_academic_classifier", manifest)
        self.assertEqual(manifest["pipeline_architecture"]["num_classes"], 6)
        self.assertIn("CSE", manifest["engineering_academic_classifier"]["supported_branches"])

    def test_preprocessing(self):
        raw_html = "What is &lt;div&gt; &amp; &quot;span&quot;?"
        cleaned = clean_question_text(raw_html)
        self.assertIn("<div>", cleaned)
        self.assertIn("&", cleaned)

        messy = "  Explain   how    recursion \n\n works.  "
        cleaned_messy = clean_question_text(messy)
        self.assertEqual(cleaned_messy, "Explain how recursion works.")

        tokens = basic_tokenize("Which algorithm does not sort in-place?")
        self.assertIn("which", tokens)
        self.assertIn("not", tokens)

    def test_lexicon_transformer(self):
        transformer = BloomLexiconTransformer(lexicon_path="Dataset/Blooms_Taxonomy.csv")
        sample_texts = [
            "Define an algorithm.",
            "Explain how bubble sort works.",
            "Calculate the derivative of f(x) = 3x^2.",
            "Compare linear search versus binary search."
        ]
        features = transformer.transform(sample_texts)
        self.assertIsInstance(features, np.ndarray)
        self.assertEqual(features.shape, (4, 38))
        feature_names = transformer.get_feature_names_out()
        self.assertEqual(len(feature_names), 38)
        self.assertIn("cue_comparison", feature_names)
        self.assertIn("cue_calculation", feature_names)

    def test_engine_inference_full_structure(self):
        engine = QuestionIntelligenceEngine()
        question = "Design an AVL tree insertion procedure that rebalances the tree using single and double rotations."
        res = engine.predict(question, user_subject="Data Structures & Algorithms", user_branch="CSE")

        expected_keys = [
            "question_text", "cleaned_text", "predicted_bloom_level", "predicted_bloom_name",
            "confidence", "class_probabilities", "alternative_class", "status",
            "status_reason", "engineering_analysis", "subject_prediction", "user_subject",
            "user_branch", "lexical_cues", "model_evidence", "is_out_of_domain",
            "model_version", "disclaimer"
        ]
        for key in expected_keys:
            self.assertIn(key, res, f"Missing key: {key}")

        self.assertIn(res["predicted_bloom_level"], [1, 2, 3, 4, 5, 6])
        self.assertIn(res["predicted_bloom_name"], list(BLOOM_LEVEL_MAP.values()))
        self.assertGreaterEqual(res["confidence"], 0.0)
        self.assertLessEqual(res["confidence"], 1.0)
        self.assertIn(res["status"], ["available", "caution", "manual_review"])

        probs = res["class_probabilities"]
        self.assertEqual(len(probs), 6)
        self.assertAlmostEqual(sum(probs.values()), 1.0, places=3)

    def test_engineering_academic_prediction(self):
        engine = QuestionIntelligenceEngine()
        
        # Test CSE Question
        res_cse = engine.predict("Normalize the given relation R(A, B, C, D) with functional dependencies into BCNF.")
        eng_cse = res_cse["engineering_analysis"]
        self.assertEqual(eng_cse["branch"], "CSE")
        self.assertEqual(eng_cse["subject"], "Database Management Systems")
        self.assertIn("Normalization", eng_cse["topic"])

        # Test ECE Question
        res_ece = engine.predict("Design a 4-bit synchronous binary up/down counter using JK flip-flops.")
        eng_ece = res_ece["engineering_analysis"]
        self.assertEqual(eng_ece["branch"], "ECE")
        self.assertEqual(eng_ece["subject"], "Digital Electronics & Logic Design")

        # Test User Override / Adjustability
        res_override = engine.predict("Calculate the power dissipated in the circuit.", user_branch="EEE")
        self.assertEqual(res_override["engineering_analysis"]["branch"], "EEE")

    def test_engine_short_text_manual_review(self):
        engine = QuestionIntelligenceEngine()
        res = engine.predict("Hi")
        self.assertEqual(res["status"], "manual_review")
        self.assertIsNone(res["predicted_bloom_level"])
        self.assertIn("too short", res["status_reason"].lower())

    def test_engine_out_of_domain_warning(self):
        engine = QuestionIntelligenceEngine()
        res = engine.predict("Hey bro who won the cricket match yesterday evening?")
        self.assertIn(res["status"], ["caution", "manual_review"])


if __name__ == "__main__":
    unittest.main()
