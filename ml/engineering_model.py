"""
ml/engineering_model.py - Hierarchical Engineering Academic Classifier (Branch, Subject, and Topic).
Combines:
  1. Balanced supervised LogisticRegression trained on Dataset/engineering_questions_dataset.csv
     augmented with taxonomy prototype documents (zero class-imbalance bias).
  2. Multi-word phrase & keyword evidence scoring across all 25+ Engineering subjects and 120+ topics.
  3. Joint Branch <-> Subject consistency resolution so Branch is always derived from the winning Subject
     (or respects explicit user Branch override).
  4. Dedicated per-topic TF-IDF similarity + topic_keywords scoring within the winning Subject.
"""
import os
import re
from typing import Optional
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.pipeline import Pipeline
from ml.preprocessing import clean_question_text
from ml.engineering_taxonomy import ENGINEERING_TAXONOMY


class EngineeringClassifier:
    """
    Predicts:
      1. Engineering Branch (CSE, ECE, EEE, MECH, CIVIL, FIRST_YEAR)
      2. Engineering Subject (25 Core Academic Subjects)
      3. Syllabus Topic (120+ fine-grained topics)
    Supports explicit user overrides for branch and subject.
    """

    def __init__(self, dataset_path: str = "Dataset/engineering_questions_dataset.csv"):
        self.dataset_path = dataset_path
        self._build_subject_and_topic_profiles()
        self._train_models()

    def _build_subject_and_topic_profiles(self):
        """
        Builds rich semantic profiles and pre-compiled keyword lists for all
        branches, subjects, and fine-grained syllabus topics.
        """
        self.branch_profiles = {}
        self.subject_profiles = {}
        self.topic_profiles = {}

        for branch_code, b_data in ENGINEERING_TAXONOMY.items():
            branch_texts = []
            for subj_name, s_data in b_data["subjects"].items():
                subj_keywords = s_data.get("keywords", [])
                subj_topics = s_data.get("topics", [])
                topic_kw_map = s_data.get("topic_keywords", {})

                all_topic_kws = []
                for t in subj_topics:
                    all_topic_kws.extend(topic_kw_map.get(t, []))

                subj_text = (
                    f"{subj_name} {subj_name} "
                    + " ".join(subj_keywords)
                    + " "
                    + " ".join(subj_topics)
                    + " "
                    + " ".join(all_topic_kws)
                )

                self.subject_profiles[subj_name] = {
                    "branch": branch_code,
                    "text": subj_text,
                    "keywords": sorted(set(subj_keywords + all_topic_kws), key=len, reverse=True),
                    "topics": subj_topics,
                    "topic_keywords": topic_kw_map,
                }
                branch_texts.append(subj_text)

                for topic in subj_topics:
                    t_kws = topic_kw_map.get(topic, [])
                    if not t_kws:
                        t_kws = [
                            k for k in subj_keywords
                            if any(w in k for w in topic.lower().split() if len(w) > 2)
                        ]
                    topic_text = f"{topic} {topic} {subj_name} " + " ".join(t_kws)
                    self.topic_profiles[(subj_name, topic)] = {
                        "subject": subj_name,
                        "branch": branch_code,
                        "topic": topic,
                        "keywords": sorted(set(t_kws), key=len, reverse=True),
                        "text": topic_text,
                    }

            self.branch_profiles[branch_code] = {
                "name": b_data["name"],
                "text": " ".join(branch_texts),
            }

        # Subject TF-IDF matrix (word + char n-grams for spelling/terminology robustness)
        self.subject_names_list = list(self.subject_profiles.keys())
        all_subj_texts = [self.subject_profiles[s]["text"] for s in self.subject_names_list]
        self.profile_vectorizer = TfidfVectorizer(
            preprocessor=clean_question_text,
            ngram_range=(1, 2),
            sublinear_tf=True,
        )
        self.subject_tfidf_matrix = self.profile_vectorizer.fit_transform(all_subj_texts)

        # Topic TF-IDF matrix across all 120+ syllabus topics
        self.topic_keys_list = list(self.topic_profiles.keys())
        all_topic_texts = [self.topic_profiles[k]["text"] for k in self.topic_keys_list]
        self.topic_vectorizer = TfidfVectorizer(
            preprocessor=clean_question_text,
            ngram_range=(1, 2),
            sublinear_tf=True,
        )
        self.topic_tfidf_matrix = self.topic_vectorizer.fit_transform(all_topic_texts)

    def _train_models(self):
        """
        Trains balanced supervised classifiers on Dataset/engineering_questions_dataset.csv
        combined with taxonomy prototype profiles (and a small balanced CogBench sample
        for Physics/Math/CS generalization without drowning out specialized engineering subjects).
        """
        df_eng = pd.read_csv(self.dataset_path)

        all_texts = list(df_eng["question_text"])
        all_branches = list(df_eng["branch"])
        all_subjects = list(df_eng["subject"])

        # Add taxonomy profile documents twice as balanced prototypes for all 25 subjects
        for s_name, s_prof in self.subject_profiles.items():
            all_texts.append(s_prof["text"])
            all_branches.append(s_prof["branch"])
            all_subjects.append(s_name)

        # Small balanced supplement from CogBench (max 15 per subject so no single class dominates)
        cog_train_path = "Dataset/CogBench_train.csv"
        if os.path.exists(cog_train_path):
            cog_df = pd.read_csv(cog_train_path)
            for cog_subj, branch_map, eng_subj in [
                ("computer_science", "CSE", "Data Structures & Algorithms"),
                ("physics", "FIRST_YEAR", "Engineering Physics"),
                ("mathematics", "FIRST_YEAR", "Engineering Mathematics"),
            ]:
                sub_rows = list(cog_df[cog_df["subject"] == cog_subj]["question_text"])[:15]
                for q in sub_rows:
                    all_texts.append(q)
                    all_branches.append(branch_map)
                    all_subjects.append(eng_subj)

        self.branch_pipeline = Pipeline([
            (
                "tfidf",
                TfidfVectorizer(
                    preprocessor=clean_question_text,
                    ngram_range=(1, 2),
                    min_df=1,
                    sublinear_tf=True,
                ),
            ),
            ("clf", LogisticRegression(C=3.0, class_weight="balanced", max_iter=1500, random_state=42)),
        ])
        self.branch_pipeline.fit(all_texts, all_branches)

        self.subject_pipeline = Pipeline([
            (
                "tfidf",
                TfidfVectorizer(
                    preprocessor=clean_question_text,
                    ngram_range=(1, 2),
                    min_df=1,
                    sublinear_tf=True,
                ),
            ),
            ("clf", LogisticRegression(C=3.5, class_weight="balanced", max_iter=1500, random_state=42)),
        ])
        self.subject_pipeline.fit(all_texts, all_subjects)
        self._train_per_subject_topic_models()

    def _train_per_subject_topic_models(self):
        """Trains a dedicated per-subject LogisticRegression topic classifier."""
        self.subject_topic_models = {}
        if not os.path.exists(self.dataset_path):
            return
        df = pd.read_csv(self.dataset_path)
        for subj_name, s_prof in self.subject_profiles.items():
            sub_df = df[df["subject"] == subj_name]
            texts = list(sub_df["question_text"].astype(str))
            labels = list(sub_df["topic"].astype(str))
            for t in s_prof.get("topics", []):
                if (subj_name, t) in self.topic_profiles:
                    texts.append(self.topic_profiles[(subj_name, t)]["text"])
                    labels.append(t)
            if len(set(labels)) < 2:
                continue
            pipe = Pipeline([
                ("tfidf", TfidfVectorizer(preprocessor=clean_question_text, ngram_range=(1, 2), sublinear_tf=True)),
                ("lr", LogisticRegression(C=2.0, class_weight="balanced", max_iter=500, random_state=42)),
            ])
            pipe.fit(texts, labels)
            self.subject_topic_models[subj_name] = pipe

    @staticmethod
    def _keyword_hit_score(text_lower: str, keywords: list[str]) -> float:
        """Computes bounded domain keyword/phrase match strength."""
        if not keywords:
            return 0.0
        score = 0.0
        matched_words = set()
        for kw in keywords:
            kw_l = kw.lower().strip()
            if not kw_l or kw_l in matched_words:
                continue
            # Word-boundary matching for short tokens, substring for multi-word phrases
            if " " in kw_l or "-" in kw_l or "+" in kw_l:
                if kw_l in text_lower:
                    score += 0.35 if len(kw_l) >= 8 else 0.25
                    matched_words.add(kw_l)
            else:
                if re.search(r'\b' + re.escape(kw_l) + r'\b', text_lower):
                    score += 0.20 if len(kw_l) >= 6 else 0.14
                    matched_words.add(kw_l)
        return float(min(score, 1.0))

    def predict(self, question_text: str, user_branch: Optional[str] = None, user_subject: Optional[str] = None) -> dict:
        """
        Predicts Engineering Branch, Subject, and Syllabus Topic jointly with strict hierarchy consistency.
        """
        cleaned = clean_question_text(question_text)
        cleaned_lower = cleaned.lower()

        # Subject TF-IDF profile similarity
        q_vec = self.profile_vectorizer.transform([cleaned])
        sim_scores = cosine_similarity(self.subject_tfidf_matrix, q_vec).flatten()
        max_sim = float(np.max(sim_scores)) if len(sim_scores) > 0 else 0.0

        # Check explicit domain keyword hits across all subjects
        subj_kw_scores = [
            self._keyword_hit_score(cleaned_lower, self.subject_profiles[s]["keywords"])
            for s in self.subject_names_list
        ]
        max_kw = max(subj_kw_scores) if subj_kw_scores else 0.0

        has_user_branch = bool(user_branch and user_branch.upper() in ENGINEERING_TAXONOMY)
        has_user_subject = bool(user_subject and user_subject in self.subject_profiles)

        is_eng = bool(max_sim >= 0.045 or max_kw >= 0.14 or has_user_branch or has_user_subject)

        if not is_eng:
            return {
                "branch": "NON_ENGINEERING",
                "branch_name": "Non-Engineering / General Domain",
                "branch_confidence": 0.0,
                "all_branch_probabilities": {b: 0.0 for b in ENGINEERING_TAXONOMY.keys()},
                "subject": "General / Non-Engineering",
                "subject_confidence": 0.0,
                "top_candidate_subjects": [],
                "topic": "General Context",
                "topic_confidence": 0.0,
                "is_engineering": False,
            }

        # Branch probabilities (soft signal)
        branch_probs = self.branch_pipeline.predict_proba([cleaned])[0]
        branch_classes = list(self.branch_pipeline.classes_)
        branch_prob_map = {
            b: float(branch_probs[branch_classes.index(b)]) if b in branch_classes else 0.0
            for b in ENGINEERING_TAXONOMY.keys()
        }

        # Subject probabilities
        subj_probs = self.subject_pipeline.predict_proba([cleaned])[0]
        subj_classes = list(self.subject_pipeline.classes_)

        forced_branch: Optional[str] = user_branch.upper() if (has_user_branch and user_branch is not None) else None

        candidate_subjects = []
        for idx, s_name in enumerate(self.subject_names_list):
            s_branch = self.subject_profiles[s_name]["branch"]
            if forced_branch and s_branch != forced_branch:
                continue

            base_sim = float(sim_scores[idx])
            kw_hit = subj_kw_scores[idx]
            sup_prob = float(subj_probs[subj_classes.index(s_name)]) if s_name in subj_classes else 0.0
            b_prob = branch_prob_map.get(s_branch, 0.0)

            # Joint hierarchical score combining keyword evidence, TF-IDF similarity, supervised prob & branch prior
            joint_score = (
                0.38 * sup_prob
                + 0.34 * kw_hit
                + 0.18 * min(base_sim * 2.5, 1.0)
                + 0.10 * b_prob
            )
            candidate_subjects.append({
                "subject": s_name,
                "branch": s_branch,
                "score": float(joint_score),
                "sup_prob": sup_prob,
                "kw_hit": kw_hit,
            })

        candidate_subjects.sort(key=lambda x: x["score"], reverse=True)

        if has_user_subject and user_subject is not None:
            active_subject = str(user_subject)
            subj_conf = 1.0
        else:
            top_cand = candidate_subjects[0] if candidate_subjects else {"subject": subj_classes[int(np.argmax(subj_probs))], "score": 0.5}
            active_subject = str(top_cand["subject"])
            # Calibrate readable confidence relative to runner-up margin
            second_score = candidate_subjects[1]["score"] if len(candidate_subjects) > 1 else 0.0
            margin = max(top_cand["score"] - second_score, 0.0)
            subj_conf = float(min(max(0.45 + top_cand["score"] * 0.45 + margin * 0.35, 0.35), 0.99))

        # Guarantee Branch <-> Subject consistency
        if has_user_branch and forced_branch is not None:
            active_branch = str(forced_branch)
        else:
            active_branch = str(self.subject_profiles.get(active_subject, {}).get("branch", "CSE"))

        branch_full_name = ENGINEERING_TAXONOMY.get(active_branch, {}).get("name", active_branch)
        branch_conf = float(max(branch_prob_map.get(active_branch, 0.0), subj_conf * 0.92))

        # Topic Prediction strictly within active_subject (per-subject ML + keyword/TF-IDF blend)
        subject_topics = self.subject_profiles.get(active_subject, {}).get("topics", [])
        t_q_vec = self.topic_vectorizer.transform([cleaned])
        t_sim_all = cosine_similarity(self.topic_tfidf_matrix, t_q_vec).flatten()

        ml_topic_probs = {}
        t_model = getattr(self, "subject_topic_models", {}).get(active_subject)
        if t_model is not None:
            probs = t_model.predict_proba([cleaned])[0]
            ml_topic_probs = {cls: float(p) for cls, p in zip(t_model.classes_, probs)}

        topic_scored = []
        for topic in subject_topics:
            prof = self.topic_profiles.get((active_subject, topic))
            if not prof:
                continue
            t_idx = self.topic_keys_list.index((active_subject, topic))
            t_sim = float(t_sim_all[t_idx])
            t_kw = self._keyword_hit_score(cleaned_lower, prof["keywords"])
            t_words = [w.lower() for w in re.findall(r'\b\w+\b', topic) if len(w) > 2]
            name_overlap = sum(1 for w in t_words if w in cleaned_lower) / max(len(t_words), 1)

            heur_score = 0.50 * t_kw + 0.30 * min(t_sim * 2.5, 1.0) + 0.20 * name_overlap
            ml_p = ml_topic_probs.get(topic, 0.0)
            combined = (0.65 * ml_p + 0.35 * heur_score) if ml_topic_probs else heur_score
            topic_scored.append((topic, combined, ml_p))

        topic_scored.sort(key=lambda x: x[1], reverse=True)
        best_topic = topic_scored[0][0] if topic_scored else (subject_topics[0] if subject_topics else "General Topic")
        best_topic_score = topic_scored[0][1] if topic_scored else 0.0
        topic_conf = float(min(max(0.50 + best_topic_score * 0.55, 0.45), 0.98))

        return {
            "branch": active_branch,
            "branch_name": branch_full_name,
            "branch_confidence": branch_conf,
            "all_branch_probabilities": branch_prob_map,
            "subject": active_subject,
            "subject_confidence": subj_conf,
            "top_candidate_subjects": [
                {"subject": c["subject"], "branch": c["branch"], "score": c["score"]}
                for c in candidate_subjects[:3]
            ],
            "topic": best_topic,
            "topic_confidence": topic_conf,
            "topic_candidates": [
                {"topic": t, "probability": round(float(mp if ml_topic_probs else sc), 4)}
                for t, sc, mp in topic_scored[:3]
            ],
            "is_engineering": True,
        }
