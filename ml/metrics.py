"""
ml/metrics.py - Evaluation Metrics for Bloom's Taxonomy Classifier (prompt.md Section 10.2).
Includes standard classification metrics and ordinal metrics (Adjacent Accuracy, MALE, Weighted Kappa, ECE).
"""
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    cohen_kappa_score,
    brier_score_loss
)

BLOOM_NAMES = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"]


def adjacent_accuracy(y_true, y_pred, tolerance=1) -> float:
    """
    Computes proportion of predictions within +/- tolerance ordinal levels.
    For Bloom's Taxonomy, predicting Apply (3) when true is Analyze (4) is distance 1.
    """
    y_t = np.array(y_true, dtype=int)
    y_p = np.array(y_pred, dtype=int)
    return float(np.mean(np.abs(y_t - y_p) <= tolerance))


def mean_absolute_level_error(y_true, y_pred) -> float:
    """
    Computes Mean Absolute Level Error (MALE) = average distance |y_true - y_pred|.
    """
    y_t = np.array(y_true, dtype=int)
    y_p = np.array(y_pred, dtype=int)
    return float(np.mean(np.abs(y_t - y_p)))


def expected_calibration_error(y_true, probs, n_bins=10) -> float:
    """
    Calculates Expected Calibration Error (ECE) for multi-class predictions.
    """
    confidences = np.max(probs, axis=1)
    predictions = np.argmax(probs, axis=1) + 1  # 1-indexed classes
    y_t = np.array(y_true, dtype=int)

    bin_boundaries = np.linspace(0, 1, n_bins + 1)
    ece = 0.0

    for i in range(n_bins):
        bin_lower = bin_boundaries[i]
        bin_upper = bin_boundaries[i + 1]
        in_bin = (confidences > bin_lower) & (confidences <= bin_upper)
        prop_in_bin = np.mean(in_bin)

        if prop_in_bin > 0:
            accuracy_in_bin = np.mean(predictions[in_bin] == y_t[in_bin])
            avg_confidence_in_bin = np.mean(confidences[in_bin])
            ece += np.abs(avg_confidence_in_bin - accuracy_in_bin) * prop_in_bin

    return float(ece)


def multiclass_brier_score(y_true, probs, n_classes=6) -> float:
    """
    Multi-class Brier score: mean squared difference between predicted probabilities and one-hot true targets.
    """
    y_t = np.array(y_true, dtype=int) - 1  # 0-indexed
    n_samples = len(y_t)
    one_hot = np.zeros((n_samples, n_classes))
    for i, label in enumerate(y_t):
        if 0 <= label < n_classes:
            one_hot[i, label] = 1.0
    return float(np.mean(np.sum((probs - one_hot) ** 2, axis=1)))


def calculate_comprehensive_metrics(y_true, y_pred, y_probs=None) -> dict:
    """
    Calculates all required metrics specified in prompt.md Section 10.2.
    """
    y_t = np.array(y_true, dtype=int)
    y_p = np.array(y_pred, dtype=int)

    classes = [1, 2, 3, 4, 5, 6]

    acc = float(accuracy_score(y_t, y_p))
    macro_p = float(precision_score(y_t, y_p, labels=classes, average="macro", zero_division=0))
    macro_r = float(recall_score(y_t, y_p, labels=classes, average="macro", zero_division=0))
    macro_f1 = float(f1_score(y_t, y_p, labels=classes, average="macro", zero_division=0))
    weighted_f1 = float(f1_score(y_t, y_p, labels=classes, average="weighted", zero_division=0))

    # Per-class metrics
    per_class_p = precision_score(y_t, y_p, labels=classes, average=None, zero_division=0)
    per_class_r = recall_score(y_t, y_p, labels=classes, average=None, zero_division=0)
    per_class_f1 = f1_score(y_t, y_p, labels=classes, average=None, zero_division=0)

    per_class = {}
    for idx, c in enumerate(classes):
        name = BLOOM_NAMES[idx]
        support = int(np.sum(y_t == c))
        per_class[name] = {
            "level": c,
            "precision": float(per_class_p[idx]),
            "recall": float(per_class_r[idx]),
            "f1_score": float(per_class_f1[idx]),
            "support": support
        }

    # Ordinal metrics
    adj_acc = adjacent_accuracy(y_t, y_p, tolerance=1)
    male = mean_absolute_level_error(y_t, y_p)
    linear_kappa = float(cohen_kappa_score(y_t, y_p, weights="linear", labels=classes))
    quadratic_kappa = float(cohen_kappa_score(y_t, y_p, weights="quadratic", labels=classes))

    # Confusion matrix
    cm = confusion_matrix(y_t, y_p, labels=classes).tolist()

    result = {
        "accuracy": acc,
        "macro_precision": macro_p,
        "macro_recall": macro_r,
        "macro_f1": macro_f1,
        "weighted_f1": weighted_f1,
        "adjacent_accuracy": adj_acc,
        "mean_absolute_level_error": male,
        "linear_weighted_kappa": linear_kappa,
        "quadratic_weighted_kappa": quadratic_kappa,
        "per_class": per_class,
        "confusion_matrix": cm,
        "class_labels": BLOOM_NAMES
    }

    if y_probs is not None:
        result["ece"] = expected_calibration_error(y_t, y_probs)
        result["brier_score"] = multiclass_brier_score(y_t, y_probs)

    return result
