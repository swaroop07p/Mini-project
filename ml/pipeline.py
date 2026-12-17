"""
ml/pipeline.py - Advanced Model Pipeline Builders and Ensembles for Question Intelligence System.
Implements:
  - MajorityClassBaseline
  - HeuristicVerbBaseline
  - Enhanced Logistic Regression Pipeline (Word + Char TF-IDF + 38 Cognitive Features)
  - Calibrated LinearSVC Pipeline
  - SGD Log-Loss / Hinge Calibrated Classifier
  - 3-Model Soft-Voting Ensemble (LR + Calibrated LinearSVC + Calibrated SGD)
"""
import numpy as np
from sklearn.base import BaseEstimator, ClassifierMixin
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.linear_model import LogisticRegression, SGDClassifier
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.ensemble import VotingClassifier
from ml.lexicon import BloomLexiconTransformer, find_lexicon_matches, load_bloom_lexicon
from ml.preprocessing import clean_question_text


class MajorityClassBaseline(BaseEstimator, ClassifierMixin):
    def __init__(self):
        self.majority_class_ = 4

    def fit(self, X, y, sample_weight=None):
        vals, counts = np.unique(y, return_counts=True)
        self.majority_class_ = vals[np.argmax(counts)]
        self.classes_ = np.array([1, 2, 3, 4, 5, 6])
        return self

    def predict(self, X):
        return np.full(len(X), self.majority_class_)

    def predict_proba(self, X):
        probs = np.zeros((len(X), 6))
        idx = int(self.majority_class_) - 1
        probs[:, idx] = 1.0
        return probs


class HeuristicVerbBaseline(BaseEstimator, ClassifierMixin):
    def __init__(self, lexicon_path: str = "Dataset/Blooms_Taxonomy.csv"):
        self.lexicon_path = lexicon_path
        self.lexicon = load_bloom_lexicon(lexicon_path)
        self.classes_ = np.array([1, 2, 3, 4, 5, 6])
        self.default_class_ = 4

    def fit(self, X, y, sample_weight=None):
        vals, counts = np.unique(y, return_counts=True)
        self.default_class_ = vals[np.argmax(counts)]
        return self

    def predict(self, X):
        preds = []
        for text in X:
            matches = find_lexicon_matches(text, self.lexicon)
            if not matches:
                preds.append(self.default_class_)
            else:
                counts = [0] * 6
                for m in matches:
                    counts[m["level"] - 1] += 1
                best_level = int(np.argmax(counts)) + 1
                preds.append(best_level)
        return np.array(preds)


def build_feature_union(lexicon_path: str = "Dataset/Blooms_Taxonomy.csv"):
    """
    Constructs multi-level feature union combining:
      1. Word-level TF-IDF (1-3 ngrams, 40k features)
      2. Character boundary TF-IDF (3-5 ngrams, 25k features)
      3. 38 Cognitive Structural & Position-weighted Lexicon features
    """
    word_tfidf = TfidfVectorizer(
        preprocessor=clean_question_text,
        ngram_range=(1, 3),
        min_df=2,
        max_df=0.95,
        max_features=40000,
        sublinear_tf=True
    )

    char_tfidf = TfidfVectorizer(
        preprocessor=clean_question_text,
        analyzer="char_wb",
        ngram_range=(3, 5),
        min_df=3,
        max_features=25000,
        sublinear_tf=True
    )

    lexicon_features = BloomLexiconTransformer(lexicon_path=lexicon_path)

    return FeatureUnion([
        ("word_tfidf", word_tfidf),
        ("char_tfidf", char_tfidf),
        ("lexicon", lexicon_features)
    ])


def build_enhanced_lr_pipeline(C: float = 2.5, class_weight: str = "balanced", lexicon_path: str = "Dataset/Blooms_Taxonomy.csv"):
    """
    Enhanced Logistic Regression pipeline with 38 cognitive structural features.
    """
    features = build_feature_union(lexicon_path=lexicon_path)
    classifier = LogisticRegression(
        C=C,
        class_weight=class_weight,
        max_iter=2000,
        random_state=42,
        solver="lbfgs"
    )
    return Pipeline([
        ("features", features),
        ("classifier", classifier)
    ])


def build_calibrated_svc_pipeline(C: float = 0.85, class_weight: str = "balanced", lexicon_path: str = "Dataset/Blooms_Taxonomy.csv"):
    """
    Calibrated LinearSVC pipeline with 3-fold Platt scaling.
    """
    features = build_feature_union(lexicon_path=lexicon_path)
    base_svc = LinearSVC(
        C=C,
        class_weight=class_weight,
        max_iter=3000,
        random_state=42
    )
    calibrated_svc = CalibratedClassifierCV(estimator=base_svc, cv=3, method="sigmoid")
    return Pipeline([
        ("features", features),
        ("classifier", calibrated_svc)
    ])


def build_soft_voting_ensemble_pipeline(lexicon_path: str = "Dataset/Blooms_Taxonomy.csv"):
    """
    3-Model Soft Voting Ensemble combining:
      1. Balanced LogisticRegression (C=2.5)
      2. Calibrated LinearSVC (C=0.85)
      3. Regularized LogisticRegression (C=1.2) / Calibrated SGDClassifier
    """
    features = build_feature_union(lexicon_path=lexicon_path)

    lr_high = LogisticRegression(
        C=2.5,
        class_weight="balanced",
        max_iter=2000,
        random_state=42,
        solver="lbfgs"
    )

    base_svc = LinearSVC(
        C=0.85,
        class_weight="balanced",
        max_iter=3000,
        random_state=42
    )
    cal_svc = CalibratedClassifierCV(estimator=base_svc, cv=3, method="sigmoid")

    sgd_clf = SGDClassifier(
        loss="log_loss",
        alpha=2e-5,
        class_weight="balanced",
        max_iter=1500,
        tol=1e-4,
        random_state=42
    )

    voting_clf = VotingClassifier(
        estimators=[
            ("lr", lr_high),
            ("svc", cal_svc),
            ("sgd", sgd_clf)
        ],
        voting="soft",
        weights=[1.1, 1.3, 0.8]
    )

    return Pipeline([
        ("features", features),
        ("classifier", voting_clf)
    ])
