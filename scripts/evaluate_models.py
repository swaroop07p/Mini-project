"""
scripts/evaluate_models.py - Model Evaluation and Comparison Reporter.
Displays real, un-fabricated experiment metrics across all splits, models, and subjects.
"""
import os
import json
import pandas as pd

def main():
    metrics_path = "artifacts/metrics.json"
    if not os.path.exists(metrics_path):
        print(f"Error: {metrics_path} does not exist. Run train_models.py first.")
        return

    with open(metrics_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    print("=" * 80)
    print("QUESTION INTELLIGENCE SYSTEM - MODEL EVALUATION REPORT")
    print("=" * 80)
    print(f"Selected Production Model: {data['selected_model']}")

    # 1. Validation Candidates Comparison
    print("\n1. CANDIDATE MODELS COMPARISON (Validation Split - 2,636 questions):")
    val_rows = []
    for m_name, m in data["validation_candidates"].items():
        val_rows.append({
            "Model": m_name,
            "Accuracy": f"{m['accuracy']:.4f}",
            "Macro F1": f"{m['macro_f1']:.4f}",
            "Weighted F1": f"{m['weighted_f1']:.4f}",
            "Adjacent Acc": f"{m['adjacent_accuracy']:.4f}",
            "MALE": f"{m['mean_absolute_level_error']:.4f}",
            "ECE": f"{m.get('ece', float('nan')):.4f}"
        })
    print(pd.DataFrame(val_rows).to_string(index=False))

    # 2. Test Split Results
    test_m = data["test_metrics"]
    print("\n2. UNTOUCHED HELD-OUT TEST SPLIT EVALUATION (CogBench_test.csv - 2,636 questions):")
    print(f"  Accuracy:                 {test_m['accuracy']:.4f} ({test_m['accuracy']*100:.2f}%)")
    print(f"  Macro F1:                 {test_m['macro_f1']:.4f}")
    print(f"  Weighted F1:              {test_m['weighted_f1']:.4f}")
    print(f"  Adjacent Accuracy (+-1):  {test_m['adjacent_accuracy']:.4f} ({test_m['adjacent_accuracy']*100:.2f}%)")
    print(f"  Mean Abs Level Error:     {test_m['mean_absolute_level_error']:.4f}")
    print(f"  Linear Weighted Kappa:    {test_m['linear_weighted_kappa']:.4f}")
    print(f"  Quadratic Kappa:          {test_m['quadratic_weighted_kappa']:.4f}")
    print(f"  Expected Calib Error:     {test_m['ece']:.4f}")
    print(f"  Brier Score:              {test_m['brier_score']:.4f}")

    print("\n  Per-Class Performance on Test Set:")
    per_class_rows = []
    for c_name, c_stats in test_m["per_class"].items():
        per_class_rows.append({
            "Level": c_stats["level"],
            "Bloom Name": c_name,
            "Support": c_stats["support"],
            "Precision": f"{c_stats['precision']:.4f}",
            "Recall": f"{c_stats['recall']:.4f}",
            "F1-Score": f"{c_stats['f1_score']:.4f}"
        })
    print(pd.DataFrame(per_class_rows).to_string(index=False))

    # 3. Subject Classifier
    subj_m = data.get("subject_classifier_metrics", {})
    print("\n3. GENERAL SUBJECT / DOMAIN CLASSIFIER EVALUATION (16 Subjects):")
    print(f"  Validation Accuracy: {subj_m.get('validation_accuracy', 0.0):.4f}")
    print(f"  Test Accuracy:       {subj_m.get('test_accuracy', 0.0):.4f}")

    # 4. Domain Generalization
    print("\n4. DOMAIN GENERALIZATION (Per-Subject Performance on Test Set):")
    subj_rows = []
    for s_name, s_stats in sorted(data["per_subject_test_metrics"].items()):
        subj_rows.append({
            "Subject": s_name,
            "Support": s_stats["support"],
            "Accuracy": f"{s_stats['accuracy']:.4f}",
            "Macro F1": f"{s_stats['macro_f1']:.4f}",
            "Adj Acc": f"{s_stats['adjacent_accuracy']:.4f}"
        })
    print(pd.DataFrame(subj_rows).to_string(index=False))

    # 5. Human Benchmark
    hb_m = data["human_benchmark_metrics"]
    print("\n5. HUMAN-ANNOTATED BENCHMARK (CogBench_human_annotated.csv - 739 questions):")
    print(f"  Accuracy:         {hb_m['accuracy']:.4f}")
    print(f"  Macro F1:         {hb_m['macro_f1']:.4f}")
    print(f"  Adjacent Acc:     {hb_m['adjacent_accuracy']:.4f}")
    print(f"  Audit Note:       {hb_m.get('audit_note', 'N/A')}")
    print("=" * 80)

if __name__ == "__main__":
    main()
