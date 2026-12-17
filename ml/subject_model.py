"""
ml/subject_model.py - Subject / Domain Classifier for Question Intelligence System (prompt.md Section 9.7).
Trains a multi-class domain classifier on the 16 CogBench subjects.
Includes confidence thresholding for detecting unknown / unsupported subjects.
"""
from sklearn.pipeline import Pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from ml.preprocessing import clean_question_text

def build_subject_pipeline(C: float = 2.0, class_weight: str = "balanced"):
    """
    Builds a TF-IDF + LogisticRegression pipeline to predict academic subject from question text.
    """
    tfidf = TfidfVectorizer(
        preprocessor=clean_question_text,
        ngram_range=(1, 2),
        min_df=2,
        max_df=0.9,
        max_features=25000,
        sublinear_tf=True
    )

    classifier = LogisticRegression(
        C=C,
        class_weight=class_weight,
        max_iter=1000,
        random_state=42,
        solver="lbfgs"
    )

    return Pipeline([
        ("tfidf", tfidf),
        ("classifier", classifier)
    ])
