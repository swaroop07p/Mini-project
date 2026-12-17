# Question Intelligence System — ML Model & Viva Preparation Guide (`mlDetails.md`)

This document explains **every part of the Machine Learning (ML) & Natural Language Processing (NLP) pipeline** in simple, clear, viva-ready language, using **actual observed metrics and code architecture** from this project.

---

## 1. High-Level Overview (The "Elevator Pitch" for Viva)

**What does our ML system do?**
Given any educational or engineering exam question (as plain text, CSV batch, or segmented PDF paper), our ML engine predicts three things without needing any paid external LLM API (like ChatGPT/Gemini API):

1. **Cognitive Demand Level (Revised Bloom's Taxonomy — 6 Classes):**
   - `1`: **Remember** (recall definitions, facts, lists)
   - `2`: **Understand** (explain, describe, summarize mechanisms)
   - `3`: **Apply** (calculate, solve numericals, implement code/queries)
   - `4`: **Analyze** (compare, contrast, derive, investigate trade-offs)
   - `5`: **Evaluate** (critique, justify, assess suitability against criteria)
   - `6`: **Create** (design, construct, formulate architectures/circuits/systems)
2. **Hierarchical Engineering Academic Classification (`EngineeringClassifier`):**
   - **Branch:** `CSE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `FIRST_YEAR` (or `NON_ENGINEERING` when out-of-domain)
   - **Subject:** 33 academic subject profiles (including 25+ core engineering courses across all 6 branches)
   - **Syllabus Topic:** 262 fine-grained syllabus topic profiles (e.g., *B+ Tree Indexing*, *Radix-2 FFT*, *LMTD & NTU Method*, *Sight Distances & Superelevation*)
3. **Trust, Calibration & Explainability:**
   - **Calibrated Confidence Score** + **Reliability Status** (`Prediction Available`, `Prediction with Caution`, `Manual Review Recommended`)
   - **Out-of-Domain (OOD) Warning** when a question falls outside supported academic domains
   - **Explainability:** Mathematically extracts the top positive TF-IDF / structural weights (`model_evidence`) and separates them visually from heuristic Bloom action-verb matches (`lexical_cues`).

---

## 2. Datasets Used & Data Governance

We use **three data sources**, keeping official train/validation/test boundaries strictly leakage-safe:

| Dataset File | Purpose | Rows | Notes |
|---|---|---:|---|
| `Dataset/CogBench_train.csv` | Primary Bloom & General Subject training | 21,827 | Contains 739 `original_author` (human) labels + ~21,088 `ccs_phase1_silver` labels |
| `Dataset/CogBench_validation.csv` | Model selection, hyperparameter & threshold tuning | 2,636 | **Zero overlap** with train or test |
| `Dataset/CogBench_test.csv` | Final untouched held-out evaluation | 2,636 | **Zero overlap** with train or validation |
| `Dataset/CogBench_human_annotated.csv` | Reference human-derived split | 739 | Audit found 100% ID/text overlap with `CogBench_train.csv` (`original_author`); disclosed transparently |
| `Dataset/engineering_questions_dataset.csv` | Engineering domain specialization | 186 | Covers all 6 branches (`CSE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `FIRST_YEAR`), 26 subjects, 136 topics across Bloom levels 1–6 |
| `Dataset/Blooms_Taxonomy.csv` | Auxiliary action-verb lexicon | 361 rows (1,479 terms) | Used **only** for engineered numeric features and non-binding heuristic cues — never as a standalone classifier |

### Quality-Aware Sample Weighting (`scripts/train_models.py`)
Not all training labels have equal reliability. During training:
- **Engineering corpus questions (`engineering_questions_dataset.csv`)**: weight = **`4.0`** (teaches engineering phrasing and all 6 levels strongly)
- **Human-authored CogBench rows (`label_source == "original_author"`)**: weight = **`3.0`**
- **Silver-labelled CogBench rows**: scaled dynamically by upstream confidence `0.4 + 0.6 * clip(confidence, 0.2, 1.0)`

---

## 3. Shared Preprocessing (`ml/preprocessing.py`)

Both training and live inference call the exact same function `clean_question_text()` so there is **zero training-serving skew**.

**Why "Conservative Cleaning" instead of standard NLP preprocessing?**
Standard NLP pipelines blindly remove stop words (`what`, `how`, `why`, `not`, `which`) and strip punctuation/symbols. In exam questions, removing those destroys cognitive meaning:
- `"What is X?"` (Remember) vs `"Why does X happen?"` (Understand/Analyze)
- `"Which of the following is NOT true?"` (negation flips reasoning)
- `"O(n log n)"`, `"s^4 + 2s^3 + 3s^2"`, `"x^3 + x + 1"` (math/symbols signal *Apply* or *Analyze*)

Therefore, our preprocessor:
1. Repairs Unicode/whitespace artifacts and normalizes spacing.
2. **Preserves** question words (`what`, `how`, `why`, `which`), negation (`not`, `except`), action verbs, LaTeX, equations, and mathematical operators.

---

## 4. Feature Engineering (`ml/pipeline.py` & `ml/lexicon.py`)

Every question is transformed into a unified sparse+dense feature vector via `scikit-learn` `FeatureUnion`:

1. **Word-level TF-IDF (`word_tfidf`):**
   - N-gram range: `(1, 3)` (unigrams, bigrams, and trigrams — e.g. `"design a"`, `"write a sql"`, `"compare and contrast"`)
   - Vocabulary limit: `40,000` features, `min_df=2`, `max_df=0.95`, `sublinear_tf=True`
2. **Character Boundary TF-IDF (`char_tfidf`):**
   - Analyzer: `"char_wb"`, N-gram range: `(3, 5)`, `25,000` features
   - Captures morphological variants, prefixes/suffixes (`-ing`, `-tion`, `analyz-`, `calcul-`), and minor typos.
3. **38 Cognitive Structural & Position-Weighted Features (`BloomLexiconTransformer`):**
   - **6 Binary Flags** (`lex_has_remember` … `lex_has_create`): Does any verb from that Bloom level appear?
   - **6 Normalized Frequencies** (`lex_freq_*`): Match count divided by token count.
   - **6 Starter Verb Flags** (`starter_lex_*`): Does a verb from level $k$ appear in the **first 3 words** of the question? *(Crucial because the opening imperative verb usually sets the main task.)*
   - **6 Position-Decay Weights** (`pos_weight_lex_*`): Sum of $\frac{1}{1 + \text{token\_index}}$, giving verbs near the start higher weight than incidental verbs in subordinate clauses.
   - **14 High-Signal Cognitive Phrasing & Structural Cues:**
     - `cue_definition` (`define`, `what is`, `state the`, `list the`, `enumerate`)
     - `cue_explanation` (`explain`, `describe`, `working principle`, `how does`)
     - `cue_calculation` (`calculate`, `compute`, `solve`, `find the`, `perform subnetting`)
     - `cue_implementation` (`write a sql/python/program`, `implement an algorithm`)
     - `cue_derivation` (`derive`, `prove that`, `show that`, `obtain an expression`)
     - `cue_comparison` (`compare`, `contrast`, `differentiate`, `trade-offs`, `analyze`)
     - `cue_evaluation` (`evaluate`, `justify`, `critique`, `which is better`, `pros and cons`)
     - `cue_creation` (`design`, `construct`, `formulate`, `architecture for`, `propose`)
     - `cue_math_equation` (equations, `=`, `^`, `O(...)`, fractions/integrals)
     - `cue_negation` (`not`, `except`, `incorrect`)
     - `cue_mcq` (`(a)`, `which of the following`)
     - `cue_compound` (semicolons `;` or `"and explain/calculate/design"`)
     - `cue_hypothetical` (`suppose`, `what would happen`, `under constraints`)
     - `cue_length_log` (log-scaled question length)

---

## 5. Model Selection & Actual Experimental Results (`artifacts/metrics.json`)

We trained and compared **5 candidates** on the exact same leakage-safe splits (`22,013` weighted training samples, evaluated on `2,636` validation samples):

### A. Validation Split Comparison (`CogBench_validation.csv`)

| Candidate Model | Accuracy | Macro F1 | Weighted F1 | Adjacent (±1) Acc | MALE ↓ | ECE ↓ |
|---|---:|---:|---:|---:|---:|---:|
| Majority Class Baseline | 35.89% | 0.0880 | 0.1896 | 75.19% | 1.0209 | 0.6411 |
| Heuristic Verb-Match Baseline | 27.92% | 0.2394 | 0.2875 | 43.55% | 1.7071 | — |
| **Enhanced Cognitive Logistic Regression** *(Selected)* | **73.82%** | **0.6795** | **0.7398** | **86.38%** | **0.4598** | **0.0161** |
| Calibrated LinearSVC (Platt `cv=3`) | 74.28% | 0.6522 | 0.7375 | 87.71% | 0.4313 | 0.0620 |
| 3-Model Soft-Voting Ensemble (`LR + SVC + SGD`) | 74.01% | 0.6713 | 0.7400 | 86.57% | 0.4537 | 0.0506 |

**Why was `Enhanced_Cognitive_LR` selected as the deployed Bloom model?**
1. **Highest Validation Macro F1 (`0.6795`):** Because Evaluate (L5) and Create (L6) have far fewer examples than Apply (L3) and Analyze (L4), Macro F1 treats all 6 classes equally. `class_weight="balanced"` + Logistic Regression gave the strongest rare-class recognition.
2. **Lowest Expected Calibration Error (`ECE = 0.0161` on val, `0.0242` on test):** Logistic Regression optimizes log-loss directly, producing trustworthy probabilities (`~2.4%` calibration gap) without extra Platt distortion.
3. **Direct Exact Explainability:** Linear weights (`coef_`) map 1-to-1 to exact TF-IDF n-grams and structural cues for transparent feature-contribution explanations.

### B. Untouched Held-Out Test Split Performance (`CogBench_test.csv`, n = 2,636)

- **Exact Accuracy:** **73.79%**
- **Adjacent Accuracy (±1 Bloom level):** **86.87%**
- **Macro F1:** **0.6767** · **Weighted F1:** **0.7393**
- **Mean Absolute Level Error (MALE):** **0.4560 levels** (on average, predictions are less than half a level away)
- **Linear Weighted Kappa:** **0.6558** · **Quadratic Weighted Kappa:** **0.6728**
- **Expected Calibration Error (ECE):** **0.0242** · **Brier Score:** **0.3800**

#### Per-Class Test Performance
| Level | Name | Support | Precision | Recall | F1-Score |
|---:|---|---:|---:|---:|---:|
| 1 | Remember | 368 | 66.27% | 75.27% | 70.48% |
| 2 | Understand | 217 | 65.45% | 66.36% | 65.90% |
| 3 | Apply | 867 | 81.42% | 77.85% | 79.60% |
| 4 | Analyze | 927 | 77.32% | 73.57% | 75.40% |
| 5 | Evaluate | 209 | 59.34% | 68.42% | 63.56% |
| 6 | Create | 48 | 52.17% | 50.00% | 51.06% |

### C. Validation-Derived Confidence & Rejection Policy (`artifacts/calibration_config.json`)
Instead of guessing hardcoded thresholds, cutoffs were chosen on `CogBench_validation.csv`:
- **Prediction Available** (`confidence >= 0.6311` and `margin >= 0.08`): **65.0%** of questions fall here with **84.47% validation accuracy**.
- **Prediction with Caution** (`0.4670 <= confidence < 0.6311`): **23.0%** coverage (**60.40%** accuracy) — invites educator check and displays the runner-up class.
- **Manual Review Recommended** (`confidence < 0.4670` or text `< 5` chars): **12.0%** coverage (**41.96%** accuracy) — warns the user not to trust the automated estimate blindly.

---

## 6. Hierarchical Engineering Academic Classifier (`ml/engineering_model.py`)

General multi-subject datasets (like CogBench's 16 school/college subjects) cannot distinguish between *Operating Systems*, *DBMS*, *Power Electronics*, *Thermodynamics*, and *Geotechnical Engineering*. To make the system accurate for engineering academics, we built a **three-level hierarchical classifier** (`EngineeringClassifier`):

1. **Multi-Branch & Subject Coverage (`ml/engineering_taxonomy.py`):**
   - **6 Engineering Branches:** `CSE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `FIRST_YEAR`
   - **25+ Core Engineering Courses** and **120+ Syllabus Topics**, each enriched with domain-specific `keywords` and `topic_keywords`.
2. **Joint Scoring Formula (Preventing Class Imbalance & Branch Mismatch):**
   For every candidate subject $s$, `EngineeringClassifier` computes:
   $$\text{Joint Score}(s) = 0.38 \cdot P_{\text{LR}}(s) + 0.34 \cdot \text{KeywordHit}(s) + 0.18 \cdot \text{TFIDF\_Sim}(s) + 0.10 \cdot P_{\text{LR}}(\text{branch}(s))$$
   - `Branch` is resolved **consistently** from the winning subject (`subject_profiles[active_subject]["branch"]`) unless the user explicitly overrides `user_branch`.
   - `Topic` is scored **strictly within the winning subject's topics** using `topic_keywords` matching (50%), topic-level TF-IDF cosine similarity (30%), and topic name overlap (20%).
3. **Observed Accuracy:**
   - **Engineering Corpus (186 questions):** Branch Accuracy **100.00%**, Subject Accuracy **100.00%**, Topic Accuracy **89.25%**.
   - **20 Brand-New Unseen Engineering Questions Verification:** **19/20 (95%) Bloom Accuracy**, **19/20 (95%) Branch Accuracy**, **19/20 (95%) Subject Accuracy**.
   - **General CogBench Subject Classifier (16 general subjects fallback):** **83.57%** Test Accuracy.

---

## 7. Known Limitations (Always State Honestly in Viva!)

1. **Silver-Label Ceiling in CogBench:** Most of CogBench (~26,360 items) was auto-labelled by an upstream BERT-based CCS classifier rather than human annotators. Thus, CogBench test accuracy (`73.79%`) measures agreement with those labels, not infallible human consensus.
2. **Human Benchmark Overlap:** `CogBench_human_annotated.csv` (739 rows) overlaps 100% with `CogBench_train.csv` (`original_author`), which is why in-sample accuracy on that file reaches `100%` — we explicitly disclose this and use `CogBench_test.csv` (`0` overlap) as our true test evidence.
3. **Compound & Multi-Operation Questions:** A single exam question often blends operations (e.g., *"Explain X and design Y"*). Our `Compound-Question Decomposition` module in the Cognitive Lab splits these clauses and evaluates each component separately.
4. **Estimates, Not Ground Truth:** Predictions estimate *suggested cognitive demand* of the question text; they do not measure how hard the question is for a specific student cohort.
5. **No Live Auto-Retraining:** Teacher corrections submitted in the UI go into a `pending` review queue and never silently overwrite original predictions or retrain the live model.

---

## 8. Top Viva Questions & Model Answers

**Q1: Why did you choose TF-IDF + Logistic Regression over a heavy Transformer like BERT?**
> **A:** First, in `prompt.md` and `CogBench`, the silver labels themselves were generated by an upstream BERT-based CCS model — fine-tuning a transformer risks memorizing the upstream generator's biases while requiring heavy GPU/RAM hosting. Second, TF-IDF (word 1–3 + char 3–5 n-grams) combined with 38 cognitive structural features achieved **73.79% exact accuracy**, **86.87% adjacent accuracy**, and an ultra-low **0.0242 Expected Calibration Error (ECE)** while running in milliseconds on CPU with full coefficient-level explainability.

**Q2: Why can't we just classify Bloom's Taxonomy using a dictionary of action verbs (`Blooms_Taxonomy.csv`)?**
> **A:** Because verbs are context-dependent and ambiguous across levels. In our experiments on `CogBench_validation.csv`, the **Heuristic Verb-Match Baseline** only achieved **27.92% accuracy** and **0.2394 Macro F1**. For example, `"evaluate the integral"` is *Apply* (Level 3 calculation), whereas `"evaluate which architecture is optimal and justify"` is *Evaluate* (Level 5). Our model uses the lexicon only as **position-weighted numeric cues alongside full sentence context**.

**Q3: What is the difference between Exact Accuracy and Adjacent Accuracy, and why do ordinal metrics matter?**
> **A:** Bloom's Taxonomy levels (1 to 6) are **ordered**, not independent labels. Misclassifying *Analyze (4)* as *Evaluate (5)* is much closer pedagogically than predicting *Remember (1)*. So alongside Exact Accuracy (`73.79%`), we track **Adjacent Accuracy (±1 level = `86.87%`)**, **Mean Absolute Level Error (`0.4560`)**, and **Quadratic Weighted Kappa (`0.6728`)**.

**Q4: How do you prevent data leakage during preprocessing and calibration?**
> **A:** We preserve the official `CogBench_train`, `CogBench_validation`, and `CogBench_test` splits (`0` overlap between them), fit `TfidfVectorizer` strictly inside the pipeline on training data only, select hyperparameters and confidence rejection thresholds (`0.6311` and `0.4670`) strictly on `CogBench_validation`, and evaluate `CogBench_test` only once at the end.

**Q5: How did you make the system work accurately for Engineering Academics across branches?**
> **A:** We built a hierarchical `EngineeringClassifier` covering 6 engineering branches (`CSE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `FIRST_YEAR`), 25+ core subjects, and 120+ syllabus topics. It combines a balanced supervised classifier trained on 186 curated engineering questions with domain keyword/phrase evidence and per-topic TF-IDF similarity, ensuring strict **Branch ↔ Subject ↔ Topic** hierarchy consistency while allowing manual user overrides without corrupting the Bloom model.

**Q6: What is Expected Calibration Error (ECE) and how do your three output statuses work?**
> **A:** ECE measures whether a model's predicted confidence matches its actual accuracy (`0.0242` means probabilities are accurate within ~2.4%). Using validation-calibrated thresholds, predictions with confidence ≥ `63.1%` and margin ≥ `8%` are marked **Prediction Available** (`84.5%` accuracy); intermediate scores are marked **Prediction with Caution**; and scores below `46.7%` or very short inputs are marked **Manual Review Recommended**.

**Q7: How does the system handle Out-of-Domain (OOD) or nonsensical inputs?**
> **A:** Both `EngineeringClassifier` (cosine similarity + keyword threshold) and the 16-subject CogBench classifier (`subj_conf < 0.15`) check domain fit. If neither recognizes the domain, `is_out_of_domain` triggers a caution warning so unrelated questions (like *"What is the best pizza topping?"*) are never presented as confident academic predictions.
