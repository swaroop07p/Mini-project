"""
scripts/train_models.py - Advanced ML Pipeline Training, Ensembling, Calibration, and Evaluation.
Enhanced for Engineering Academics and Maximum Bloom's Taxonomy Classification Accuracy.
Strict adherence to prompt.md Sections 8, 9, 10, 11, and 22.
"""
import os
import sys
import time
import json
import joblib
import numpy as np
import pandas as pd

# Add root directory to python path
sys.path.insert(0, os.path.abspath("."))

from ml.preprocessing import clean_question_text
from ml.lexicon import load_bloom_lexicon, BLOOM_LEVEL_MAP, BloomLexiconTransformer
from ml.pipeline import (
    MajorityClassBaseline,
    HeuristicVerbBaseline,
    build_enhanced_lr_pipeline,
    build_calibrated_svc_pipeline,
    build_soft_voting_ensemble_pipeline
)
from ml.subject_model import build_subject_pipeline
from ml.engineering_model import EngineeringClassifier
from ml.metrics import calculate_comprehensive_metrics, BLOOM_NAMES
from sklearn.metrics import accuracy_score, f1_score

DATASET_DIR = "Dataset"
ARTIFACTS_DIR = "artifacts"
os.makedirs(ARTIFACTS_DIR, exist_ok=True)

def main():
    start_total_time = time.time()
    print("=" * 80)
    print("QUESTION INTELLIGENCE SYSTEM - ADVANCED ML TRAINING & EVALUATION PIPELINE")
    print("=" * 80)

    # 1. LOAD DATASETS
    print("\n[Step 1/8] Loading dataset splits & engineering corpus...")
    train_df = pd.read_csv(os.path.join(DATASET_DIR, "CogBench_train.csv"))
    val_df = pd.read_csv(os.path.join(DATASET_DIR, "CogBench_validation.csv"))
    test_df = pd.read_csv(os.path.join(DATASET_DIR, "CogBench_test.csv"))
    human_df = pd.read_csv(os.path.join(DATASET_DIR, "CogBench_human_annotated.csv"))

    eng_path = os.path.join(DATASET_DIR, "engineering_questions_dataset.csv")
    has_eng = os.path.exists(eng_path)
    if has_eng:
        eng_df = pd.read_csv(eng_path)
        print(f"  Engineering Dataset: {len(eng_df):,} questions loaded (CSE, ECE, EEE, MECH, CIVIL, FIRST_YEAR).")
    else:
        eng_df = pd.DataFrame()

    print(f"  CogBench Train (raw):{len(train_df):,} rows")
    print(f"  CogBench Validation: {len(val_df):,} rows")
    print(f"  CogBench Test:       {len(test_df):,} rows")
    print(f"  Human Annotated:     {len(human_df):,} rows")

    # Remove overlapping human_annotated rows from train_df to prevent benchmark leakage
    human_ids = set(human_df["question_id"])
    human_texts = set(human_df["question_text"].astype(str).str.strip())
    before_count = len(train_df)
    train_df = train_df[
        (~train_df["question_id"].isin(human_ids)) &
        (~train_df["question_text"].astype(str).str.strip().isin(human_texts))
    ].reset_index(drop=True)
    print(f"  Leakage Fix Applied: removed {before_count - len(train_df):,} human_annotated rows from train_df -> {len(train_df):,} rows remaining.")

    # Combine training sets with quality-aware sample weights
    train_texts = list(train_df["question_text"])
    train_labels = list(train_df["bloom_level"])
    train_weights = []

    for _, row in train_df.iterrows():
        source = str(row.get("label_source", ""))
        conf = row.get("confidence", 0.85)
        conf = 0.85 if pd.isna(conf) else float(conf)
        
        if source == "original_author":
            train_weights.append(3.0)  # High weight for gold-standard human author labels
        else:
            # Silver labels scaled by upstream CCS confidence
            train_weights.append(float(0.4 + 0.6 * np.clip(conf, 0.2, 1.0)))

    # Add engineering questions with premium weight so the model learns engineering phrasing deeply
    if has_eng:
        train_texts.extend(list(eng_df["question_text"]))
        train_labels.extend(list(eng_df["bloom_level"]))
        train_weights.extend([4.0] * len(eng_df)) # Premium weight for engineering syllabus questions

    # Incorporate verified/submitted user feedback corrections if present
    fb_path = os.path.join(DATASET_DIR, "user_feedback_corrections.csv")
    if os.path.exists(fb_path):
        fb_df = pd.read_csv(fb_path)
        if not fb_df.empty:
            train_texts.extend(list(fb_df["question_text"]))
            train_labels.extend(list(fb_df["corrected_bloom_level"]))
            train_weights.extend([4.5] * len(fb_df))
            print(f"  User Feedback Corrections: {len(fb_df):,} corrections merged into Bloom training.")

            # Also merge valid Branch/Subject corrections into engineering_questions_dataset.csv
            if has_eng and "corrected_branch" in fb_df.columns and "corrected_subject" in fb_df.columns:
                existing_eng_q = set(eng_df["question_text"].astype(str).str.strip())
                new_eng_rows = []
                for _, frow in fb_df.iterrows():
                    qt = str(frow["question_text"]).strip()
                    br = str(frow.get("corrected_branch", "")).strip()
                    su = str(frow.get("corrected_subject", "")).strip()
                    if br and su and br != "nan" and su != "nan" and br != "NON_ENGINEERING" and qt not in existing_eng_q:
                        new_eng_rows.append({
                            "question_text": qt,
                            "branch": br,
                            "subject": su,
                            "topic": "General",
                            "bloom_level": int(frow["corrected_bloom_level"]),
                        })
                        existing_eng_q.add(qt)
                if new_eng_rows:
                    eng_df = pd.concat([eng_df, pd.DataFrame(new_eng_rows)], ignore_index=True)
                    eng_df.to_csv(eng_path, index=False)
                    print(f"  Merged {len(new_eng_rows)} branch/subject corrections into {eng_path} (total: {len(eng_df)}).")

    X_train = np.array(train_texts)
    y_train = np.array(train_labels, dtype=int)
    sample_weights_train = np.array(train_weights, dtype=float)

    # Address minority class imbalance for Bloom Level 6 (Create, ~2.4% of train)
    create_mask = (y_train == 6)
    sample_weights_train[create_mask] *= 1.35
    print(f"  Applied 1.35x minority-class boost to {int(np.sum(create_mask)):,} Level 6 (Create) training samples.")

    X_val = val_df["question_text"].values
    y_val = val_df["bloom_level"].values

    X_test = test_df["question_text"].values
    y_test = test_df["bloom_level"].values

    X_human = human_df["question_text"].values
    y_human = human_df["bloom_level"].values

    y_train_subj = train_df["subject"].values
    y_val_subj = val_df["subject"].values
    y_test_subj = test_df["subject"].values

    # 2. RUN BASELINES & CANDIDATE MODEL EXPERIMENTS ON VALIDATION SET
    print("\n[Step 2/8] Training and comparing candidate models on Validation split...")
    results_val = {}

    # Baseline 1: Majority Class
    print("\n--- Fitting Baseline 1: Majority Class ---")
    b_maj = MajorityClassBaseline()
    b_maj.fit(X_train, y_train)
    y_pred_maj = b_maj.predict(X_val)
    y_prob_maj = b_maj.predict_proba(X_val)
    results_val["Majority_Class"] = calculate_comprehensive_metrics(y_val, y_pred_maj, y_prob_maj)
    print(f"  Accuracy: {results_val['Majority_Class']['accuracy']:.4f}, Macro F1: {results_val['Majority_Class']['macro_f1']:.4f}")

    # Baseline 2: Heuristic Verb Match
    print("\n--- Fitting Baseline 2: Heuristic Verb Match ---")
    b_verb = HeuristicVerbBaseline(lexicon_path=os.path.join(DATASET_DIR, "Blooms_Taxonomy.csv"))
    b_verb.fit(X_train, y_train)
    y_pred_verb = b_verb.predict(X_val)
    results_val["Heuristic_Verb"] = calculate_comprehensive_metrics(y_val, y_pred_verb)
    print(f"  Accuracy: {results_val['Heuristic_Verb']['accuracy']:.4f}, Macro F1: {results_val['Heuristic_Verb']['macro_f1']:.4f}")

    # Candidate 1: Enhanced Logistic Regression (38 Cognitive Structural Features + Quality Weights)
    print("\n--- Fitting Candidate 1: Enhanced Cognitive Logistic Regression (Word+Char TF-IDF + 38 Structural Features) ---")
    t0 = time.time()
    cand_lr = build_enhanced_lr_pipeline(C=2.5, class_weight="balanced")
    cand_lr.fit(X_train, y_train, classifier__sample_weight=sample_weights_train)
    fit_time_lr = time.time() - t0
    y_pred_lr = cand_lr.predict(X_val)
    y_prob_lr = cand_lr.predict_proba(X_val)
    results_val["Enhanced_Cognitive_LR"] = calculate_comprehensive_metrics(y_val, y_pred_lr, y_prob_lr)
    results_val["Enhanced_Cognitive_LR"]["fit_time"] = fit_time_lr
    print(f"  Accuracy: {results_val['Enhanced_Cognitive_LR']['accuracy']:.4f}, Macro F1: {results_val['Enhanced_Cognitive_LR']['macro_f1']:.4f}, Adj Acc: {results_val['Enhanced_Cognitive_LR']['adjacent_accuracy']:.4f}, ECE: {results_val['Enhanced_Cognitive_LR']['ece']:.4f} (Fit: {fit_time_lr:.1f}s)")

    # Candidate 2: Calibrated LinearSVC (38 Cognitive Structural Features + Quality Weights)
    print("\n--- Fitting Candidate 2: Calibrated LinearSVC (Word+Char TF-IDF + 38 Structural Features) ---")
    t0 = time.time()
    cand_svc = build_calibrated_svc_pipeline(C=0.85, class_weight="balanced")
    cand_svc.fit(X_train, y_train, classifier__sample_weight=sample_weights_train)
    fit_time_svc = time.time() - t0
    y_pred_svc = cand_svc.predict(X_val)
    y_prob_svc = cand_svc.predict_proba(X_val)
    results_val["Calibrated_LinearSVC"] = calculate_comprehensive_metrics(y_val, y_pred_svc, y_prob_svc)
    results_val["Calibrated_LinearSVC"]["fit_time"] = fit_time_svc
    print(f"  Accuracy: {results_val['Calibrated_LinearSVC']['accuracy']:.4f}, Macro F1: {results_val['Calibrated_LinearSVC']['macro_f1']:.4f}, Adj Acc: {results_val['Calibrated_LinearSVC']['adjacent_accuracy']:.4f}, ECE: {results_val['Calibrated_LinearSVC']['ece']:.4f} (Fit: {fit_time_svc:.1f}s)")

    # Candidate 3: 3-Model Soft-Voting Ensemble (LR + Calibrated LinearSVC + SGD LogLoss)
    print("\n--- Fitting Candidate 3: 3-Model Soft-Voting Ensemble (LR + Calibrated LinearSVC + SGD) ---")
    t0 = time.time()
    cand_ensemble = build_soft_voting_ensemble_pipeline()
    cand_ensemble.fit(X_train, y_train, classifier__sample_weight=sample_weights_train)
    fit_time_ensemble = time.time() - t0
    y_pred_ensemble = cand_ensemble.predict(X_val)
    y_prob_ensemble = cand_ensemble.predict_proba(X_val)
    results_val["Soft_Voting_Ensemble"] = calculate_comprehensive_metrics(y_val, y_pred_ensemble, y_prob_ensemble)
    results_val["Soft_Voting_Ensemble"]["fit_time"] = fit_time_ensemble
    print(f"  Accuracy: {results_val['Soft_Voting_Ensemble']['accuracy']:.4f}, Macro F1: {results_val['Soft_Voting_Ensemble']['macro_f1']:.4f}, Adj Acc: {results_val['Soft_Voting_Ensemble']['adjacent_accuracy']:.4f}, ECE: {results_val['Soft_Voting_Ensemble']['ece']:.4f} (Fit: {fit_time_ensemble:.1f}s)")

    # 3. MODEL SELECTION ON VALIDATION EVIDENCE
    print("\n[Step 3/8] Model Selection Summary (Validation Split):")
    val_summary_table = []
    for model_name, m in results_val.items():
        val_summary_table.append({
            "Model": model_name,
            "Accuracy": f"{m['accuracy']:.4f}",
            "Macro F1": f"{m['macro_f1']:.4f}",
            "Weighted F1": f"{m['weighted_f1']:.4f}",
            "Adj Acc": f"{m['adjacent_accuracy']:.4f}",
            "MALE": f"{m['mean_absolute_level_error']:.4f}",
            "ECE": f"{m.get('ece', float('nan')):.4f}"
        })
    print(pd.DataFrame(val_summary_table).to_string(index=False))

    # Pick best validation model
    models_map = {
        "Enhanced_Cognitive_LR": cand_lr,
        "Calibrated_LinearSVC": cand_svc,
        "Soft_Voting_Ensemble": cand_ensemble
    }
    
    # Sort candidates by macro F1 descending
    best_candidate_name = max(["Enhanced_Cognitive_LR", "Calibrated_LinearSVC", "Soft_Voting_Ensemble"], 
                              key=lambda k: results_val[k]["macro_f1"])
    selected_pipeline = models_map[best_candidate_name]
    print(f"\n--> Selected Optimal Production Bloom Model: {best_candidate_name} (Macro F1: {results_val[best_candidate_name]['macro_f1']:.4f}, Accuracy: {results_val[best_candidate_name]['accuracy']:.4f})")

    # 4. TRAIN AND EVALUATE ENGINEERING CLASSIFIER & SUBJECT CLASSIFIER
    print("\n[Step 4/8] Training Hierarchical Engineering Academic Classifier (Branch, Subject, Topic)...")
    t0 = time.time()
    eng_classifier = EngineeringClassifier()
    fit_time_eng = time.time() - t0
    print(f"  Engineering Academic Classifier successfully initialized and fitted ({fit_time_eng:.1f}s).")

    # Evaluate on engineering questions (in-sample coverage sanity check + subject/topic accuracy)
    if has_eng:
        eng_preds = [eng_classifier.predict(q) for q in eng_df["question_text"]]
        branch_acc = float(np.mean([p["branch"] == true_b for p, true_b in zip(eng_preds, eng_df["branch"])]))
        subj_acc = float(np.mean([p["subject"] == true_s for p, true_s in zip(eng_preds, eng_df["subject"])]))
        topic_acc = float(np.mean([p["topic"] == true_t for p, true_t in zip(eng_preds, eng_df["topic"])]))
        print(f"  Engineering Evaluation ({len(eng_df)} Qs) -> Branch Acc: {branch_acc:.2%}, Subject Acc: {subj_acc:.2%}, Topic Acc: {topic_acc:.2%}")

    # Standard CogBench Subject Classifier
    print("  Training CogBench general subject classifier (16 subjects)...")
    subj_pipeline = build_subject_pipeline(C=2.0, class_weight="balanced")
    subj_pipeline.fit(train_df["question_text"].values, y_train_subj)
    val_subj_acc = float(accuracy_score(y_val_subj, subj_pipeline.predict(X_val)))
    test_subj_acc = float(accuracy_score(y_test_subj, subj_pipeline.predict(X_test)))
    print(f"  General Subject Model -> Validation Acc: {val_subj_acc:.4f}, Test Acc: {test_subj_acc:.4f}")

    # 5. CALIBRATION & REJECTION POLICY DESIGN ON VALIDATION SET
    print("\n[Step 5/8] Setting empirical confidence & rejection thresholds on Validation split...")
    val_probs = selected_pipeline.predict_proba(X_val)
    val_confs = np.max(val_probs, axis=1)
    val_preds = np.argmax(val_probs, axis=1) + 1
    val_correct = (val_preds == y_val)

    thresh_high = float(np.percentile(val_confs, 35)) # Top 65% confident
    thresh_low = float(np.percentile(val_confs, 12))  # Bottom 12% review

    high_mask = val_confs >= thresh_high
    mid_mask = (val_confs >= thresh_low) & (val_confs < thresh_high)
    low_mask = val_confs < thresh_low

    print(f"  Calibrated Confidence Thresholds (Validation-derived):")
    print(f"    Available (Conf >= {thresh_high:.4f}): {np.mean(high_mask)*100:.1f}% coverage, Accuracy: {np.mean(val_correct[high_mask])*100:.2f}%")
    print(f"    Caution   ({thresh_low:.4f} <= Conf < {thresh_high:.4f}): {np.mean(mid_mask)*100:.1f}% coverage, Accuracy: {np.mean(val_correct[mid_mask])*100:.2f}%")
    print(f"    Review    (Conf < {thresh_low:.4f}): {np.mean(low_mask)*100:.1f}% coverage, Accuracy: {np.mean(val_correct[low_mask])*100:.2f}%")

    calibration_config = {
        "threshold_available": thresh_high,
        "threshold_caution": thresh_low,
        "min_question_length": 5,
        "max_question_length": 5000,
        "validation_coverage": {
            "available_pct": float(np.mean(high_mask) * 100),
            "caution_pct": float(np.mean(mid_mask) * 100),
            "manual_review_pct": float(np.mean(low_mask) * 100),
            "available_accuracy": float(np.mean(val_correct[high_mask]) * 100),
            "caution_accuracy": float(np.mean(val_correct[mid_mask]) * 100),
            "review_accuracy": float(np.mean(val_correct[low_mask]) * 100)
        }
    }

    # 6. EVALUATION ON UNTOUCHED HELD-OUT TEST SPLIT
    print("\n[Step 6/8] Evaluating Selected Model on Untouched Test Split (CogBench_test.csv)...")
    test_probs = selected_pipeline.predict_proba(X_test)
    test_preds = selected_pipeline.predict(X_test)
    test_metrics = calculate_comprehensive_metrics(y_test, test_preds, test_probs)

    print(f"  Test Accuracy:              {test_metrics['accuracy']:.4f} ({test_metrics['accuracy']*100:.2f}%)")
    print(f"  Test Macro F1:              {test_metrics['macro_f1']:.4f}")
    print(f"  Test Weighted F1:           {test_metrics['weighted_f1']:.4f}")
    print(f"  Test Adjacent Accuracy:     {test_metrics['adjacent_accuracy']:.4f} ({test_metrics['adjacent_accuracy']*100:.2f}%)")
    print(f"  Test Mean Abs Level Error:  {test_metrics['mean_absolute_level_error']:.4f}")
    print(f"  Test Linear Kappa:          {test_metrics['linear_weighted_kappa']:.4f}")
    print(f"  Test Quadratic Kappa:       {test_metrics['quadratic_weighted_kappa']:.4f}")
    print(f"  Test ECE:                   {test_metrics['ece']:.4f}")
    print(f"  Test Brier Score:           {test_metrics['brier_score']:.4f}")

    print("\n  Per-class Performance on Test Split:")
    per_class_df = pd.DataFrame(test_metrics["per_class"]).T[["level", "support", "precision", "recall", "f1_score"]]
    print(per_class_df.to_string())

    print("\n  Confusion Matrix on Test Split:")
    cm_df = pd.DataFrame(test_metrics["confusion_matrix"], index=BLOOM_NAMES, columns=BLOOM_NAMES)
    print(cm_df.to_string())

    # 7. EVALUATION ON HUMAN-ANNOTATED BENCHMARK
    print("\n[Step 7/8] Evaluating on Human-Annotated Benchmark (CogBench_human_annotated.csv)...")
    human_probs = selected_pipeline.predict_proba(X_human)
    human_preds = selected_pipeline.predict(X_human)
    human_metrics = calculate_comprehensive_metrics(y_human, human_preds, human_probs)

    print(f"  Human Benchmark Accuracy:         {human_metrics['accuracy']:.4f}")
    print(f"  Human Benchmark Macro F1:         {human_metrics['macro_f1']:.4f}")
    print(f"  Human Benchmark Adjacent Acc:     {human_metrics['adjacent_accuracy']:.4f}")
    print(f"  Human Benchmark Quadratic Kappa:  {human_metrics['quadratic_weighted_kappa']:.4f}")

    # 8. PER-SUBJECT EVALUATION ON TEST SET
    print("\n--- Domain Generalization / Per-Subject Evaluation (Test Split) ---")
    per_subject_results = {}
    subjects_in_test = test_df["subject"].unique()
    subj_summary_rows = []

    for subj in sorted(subjects_in_test):
        subj_mask = (test_df["subject"] == subj).values
        if np.sum(subj_mask) > 0:
            y_t_subj = y_test[subj_mask]
            y_p_subj = test_preds[subj_mask]
            subj_acc = accuracy_score(y_t_subj, y_p_subj)
            subj_f1 = f1_score(y_t_subj, y_p_subj, average="macro", zero_division=0)
            adj_acc = float(np.mean(np.abs(y_t_subj - y_p_subj) <= 1))
            count = int(np.sum(subj_mask))

            per_subject_results[subj] = {
                "support": count,
                "accuracy": float(subj_acc),
                "macro_f1": float(subj_f1),
                "adjacent_accuracy": adj_acc
            }
            subj_summary_rows.append({
                "Subject": subj,
                "Support": count,
                "Accuracy": f"{subj_acc:.4f}",
                "Macro F1": f"{subj_f1:.4f}",
                "Adj Acc": f"{adj_acc:.4f}"
            })
    print(pd.DataFrame(subj_summary_rows).to_string(index=False))

    # 9. SAVE ARTIFACTS AND MANIFEST
    print("\n[Step 8/8] Saving Model Artifacts & Production Manifest...")
    bloom_model_path = os.path.join(ARTIFACTS_DIR, "bloom_classifier.joblib")
    subject_model_path = os.path.join(ARTIFACTS_DIR, "subject_classifier.joblib")
    eng_model_path = os.path.join(ARTIFACTS_DIR, "engineering_classifier.joblib")
    calib_path = os.path.join(ARTIFACTS_DIR, "calibration_config.json")
    metrics_path = os.path.join(ARTIFACTS_DIR, "metrics.json")
    manifest_path = os.path.join(ARTIFACTS_DIR, "manifest.json")

    joblib.dump(selected_pipeline, bloom_model_path)
    joblib.dump(subj_pipeline, subject_model_path)
    joblib.dump(eng_classifier, eng_model_path)

    with open(calib_path, "w", encoding="utf-8") as f:
        json.dump(calibration_config, f, indent=2)

    all_metrics = {
        "selected_model": best_candidate_name,
        "validation_candidates": results_val,
        "test_metrics": test_metrics,
        "human_benchmark_metrics": human_metrics,
        "per_subject_test_metrics": per_subject_results,
        "subject_classifier_metrics": {
            "validation_accuracy": val_subj_acc,
            "test_accuracy": test_subj_acc
        }
    }

    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(all_metrics, f, indent=2)

    manifest = {
        "model_name": "Question Intelligence System - Multi-Domain & Engineering Bloom Classifier",
        "model_version": "2.0.0",
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime()),
        "dataset": {
            "name": "CogBench + Engineering Academics Multi-Branch Dataset",
            "license": "CC BY 4.0",
            "train_samples": len(X_train),
            "val_samples": len(val_df),
            "test_samples": len(test_df),
            "human_annotated_samples": len(human_df),
            "engineering_corpus_samples": len(eng_df) if has_eng else 0
        },
        "pipeline_architecture": {
            "feature_extraction": "Word TF-IDF (1-3 ngrams, 40k) + Char TF-IDF (3-5 ngrams, 25k) + 38 Cognitive Structural Features",
            "classifier": best_candidate_name,
            "calibrated": True,
            "num_classes": 6,
            "class_mapping": BLOOM_LEVEL_MAP
        },
        "engineering_academic_classifier": {
            "supported_branches": ["CSE", "ECE", "EEE", "MECH", "CIVIL", "FIRST_YEAR"],
            "supported_subjects_count": len(eng_classifier.subject_profiles),
            "supported_topics_count": len(eng_classifier.topic_profiles),
            "fully_adjustable": True
        },
        "rejection_policy": {
            "threshold_available": thresh_high,
            "threshold_caution": thresh_low,
            "statuses": ["available", "caution", "manual_review"]
        },
        "evaluation_summary": {
            "test_accuracy": test_metrics["accuracy"],
            "test_macro_f1": test_metrics["macro_f1"],
            "test_adjacent_accuracy": test_metrics["adjacent_accuracy"],
            "test_male": test_metrics["mean_absolute_level_error"],
            "test_quadratic_kappa": test_metrics["quadratic_weighted_kappa"],
            "test_ece": test_metrics["ece"],
            "human_benchmark_accuracy": human_metrics["accuracy"],
            "human_benchmark_macro_f1": human_metrics["macro_f1"]
        },
        "artifacts": {
            "bloom_classifier": "artifacts/bloom_classifier.joblib",
            "engineering_classifier": "artifacts/engineering_classifier.joblib",
            "subject_classifier": "artifacts/subject_classifier.joblib",
            "calibration_config": "artifacts/calibration_config.json",
            "metrics": "artifacts/metrics.json"
        }
    }

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    total_duration = time.time() - start_total_time
    print(f"\n[DONE] Pipeline training and evaluation successfully completed in {total_duration:.1f}s.")
    print(f"Artifacts saved to: {ARTIFACTS_DIR}/")

if __name__ == "__main__":
    main()
