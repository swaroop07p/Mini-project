import os
import re
import sys
import pandas as pd

PROJ_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if PROJ_ROOT not in sys.path:
    sys.path.insert(0, PROJ_ROOT)

from ml.engineering_taxonomy import ENGINEERING_TAXONOMY

FEAT1_DIR = os.path.dirname(os.path.abspath(__file__))
NEW_DS_DIR = r"D:\COLLEGE\5th SEM\MINI PROJ\new datasets\FEATURE 1"
CURATED_PATH = os.path.join(PROJ_ROOT, "Dataset", "engineering_questions_dataset.csv")
OUT_PATH = os.path.join(FEAT1_DIR, "merged_engineering_dataset.csv")


def match_vtu_subject_topic(text: str, allowed_branches=None):
    """
    Matches question text against ENGINEERING_TAXONOMY keywords and returns
    (branch, subject, topic, score) or None if no concrete keyword matches.
    """
    low = " " + re.sub(r"\s+", " ", str(text).lower()) + " "
    best = None
    best_score = 0

    for branch, bdata in ENGINEERING_TAXONOMY.items():
        if allowed_branches and branch not in allowed_branches:
            continue
        for subj, sdata in bdata["subjects"].items():
            score = 0
            for kw in sdata.get("keywords", []):
                if f" {kw.lower()} " in low or (len(kw) >= 5 and kw.lower() in low):
                    score += 2 if " " in kw else 1
            if score > best_score:
                best_score = score
                # Find best topic within winning subject (check topic_keywords + topic name words)
                best_topic = None
                best_t_score = 0
                for t_name in sdata.get("topics", []):
                    t_kws = list(sdata.get("topic_keywords", {}).get(t_name, []))
                    t_kws.extend([w for w in re.split(r"[^a-z0-9]+", t_name.lower()) if len(w) >= 4])
                    t_sc = sum(1 for tk in set(t_kws) if tk.lower() in low)
                    if t_sc > best_t_score:
                        best_t_score = t_sc
                        best_topic = t_name
                if best_topic:
                    best = (branch, subj, best_topic, score)

    return best if best_score >= 2 else None


rows = []
seen = set()

BLOOM_STR_MAP = {"remember": 1, "understand": 2, "apply": 3, "analyze": 4, "evaluate": 5, "create": 6}

def add_row(q, b, s, t, lvl=3):
    q_clean = re.sub(r"\s+", " ", str(q)).strip()
    if len(q_clean) < 15 or q_clean in seen or not t or str(t).strip().lower() == "general":
        return False
    seen.add(q_clean)
    if isinstance(lvl, str) and not lvl.strip().isdigit():
        lvl_int = BLOOM_STR_MAP.get(lvl.strip().lower(), 3)
    else:
        lvl_int = int(lvl)
    rows.append({
        "question_text": q_clean,
        "branch": b,
        "subject": s,
        "topic": t,
        "bloom_level": lvl_int,
    })
    return True

# 1. Curated engineering_questions_dataset.csv (303 rows)
curated = pd.read_csv(CURATED_PATH)
for _, r in curated.iterrows():
    add_row(r["question_text"], r["branch"], r["subject"], r["topic"], r["bloom_level"])
print("After curated:", len(rows))

# 2. GATE Question Classification Dataset
gate = pd.read_csv(os.path.join(NEW_DS_DIR, "GATE Question Classification Dataset", "questions-data.csv"))
gate_map = {
    "Programming and Data Structure": ("CSE", "Data Structures & Algorithms"),
    "Computer Organization and Architecture": ("CSE", "Computer Organization & Architecture"),
    "Computer Networks": ("CSE", "Computer Networks"),
    "Operating System": ("CSE", "Operating Systems"),
    "Theory of Computation": ("CSE", "Theory of Computation & Automata"),
    "Digital Logic": ("ECE", "Digital Electronics & Logic Design"),
    "Mathematics": ("FIRST_YEAR", "Engineering Mathematics"),
}
for _, r in gate.iterrows():
    t_raw = str(r["topic"]).strip()
    if t_raw not in gate_map:
        continue
    br, su = gate_map[t_raw]
    m = match_vtu_subject_topic(r["question"], allowed_branches=[br])
    if m and m[1] == su:
        add_row(r["question"], br, su, m[2], 3)
print("After GATE:", len(rows))

# 3. MMLU (college STEM only, routed to exact VTU subjects)
mmlu = pd.read_csv(os.path.join(NEW_DS_DIR, "httpshuggingface.codatasetscaismmlu", "mmlu_all_combined.csv"))
mmlu_branches = {
    "college_computer_science": ["CSE"],
    "machine_learning": ["CSE"],
    "computer_security": ["CSE"],
    "electrical_engineering": ["EEE", "ECE"],
    "college_physics": ["FIRST_YEAR"],
    "college_chemistry": ["FIRST_YEAR"],
    "college_mathematics": ["FIRST_YEAR"],
}
for _, r in mmlu.iterrows():
    ms = str(r["subject"]).strip()
    if ms not in mmlu_branches:
        continue
    m = match_vtu_subject_topic(r["question"], allowed_branches=mmlu_branches[ms])
    if m:
        add_row(r["question"], m[0], m[1], m[2], 3)
print("After MMLU STEM:", len(rows))

# 4. EduBloom (STEM subjects capped at 400 each, routed to VTU)
edu = pd.read_csv(os.path.join(NEW_DS_DIR, "EduBloom Bloom Taxonomy Questions Dataset", "questions.csv"))
edu_branches = {
    "Computer Science": ["CSE"],
    "Physics": ["FIRST_YEAR"],
    "Chemistry": ["FIRST_YEAR"],
    "Mathematics": ["FIRST_YEAR"],
    "Statistics": ["FIRST_YEAR"],
    "Environmental Science": ["CIVIL"],
}
edu_counts = {k: 0 for k in edu_branches}
for _, r in edu.iterrows():
    es = str(r["subject"]).strip()
    if es not in edu_branches or edu_counts[es] >= 400:
        continue
    m = match_vtu_subject_topic(r["question"], allowed_branches=edu_branches[es])
    if m:
        if add_row(r["question"], m[0], m[1], m[2], r["bloom_level"]):
            edu_counts[es] += 1
print("After EduBloom STEM:", len(rows))

# 5. Electrical-engineering + ElectricalElectronicsIR -> ECE / EEE
ee = pd.read_csv(os.path.join(NEW_DS_DIR, "STEM-AI-mtl_Electrical-engineering", "electrical_engineering_train.csv"))
for _, r in ee.iterrows():
    m = match_vtu_subject_topic(r["input"], allowed_branches=["EEE", "ECE"])
    if m:
        add_row(r["input"], m[0], m[1], m[2], 3)

ee_ir = pd.read_csv(os.path.join(NEW_DS_DIR, "disham993_ElectricalElectronicsIR", "electrical_electronics_ir_train.csv"), nrows=3000)
ee_ir_added = 0
for _, r in ee_ir.iterrows():
    if ee_ir_added >= 1000:
        break
    m = match_vtu_subject_topic(r["question"], allowed_branches=["EEE", "ECE"])
    if m and add_row(r["question"], m[0], m[1], m[2], 3):
        ee_ir_added += 1
print("After EEE/ECE:", len(rows))

# 6. KMMLU-en Mechanical-Engineering -> MECH (up to 1,500)
mech = pd.read_csv(os.path.join(FEAT1_DIR, "kmmlu_en_mechanical_engineering.csv"))
mech_added = 0
for _, r in mech.iterrows():
    if mech_added >= 1500:
        break
    m = match_vtu_subject_topic(r["question"], allowed_branches=["MECH"])
    if m and add_row(r["question"], m[0], m[1], m[2], 3):
        mech_added += 1
print("After KMMLU MECH:", len(rows))

# 7. KMMLU-en Civil-Engineering -> CIVIL (up to 1,500)
civil = pd.read_csv(os.path.join(FEAT1_DIR, "kmmlu_en_civil_engineering.csv"))
civil_added = 0
for _, r in civil.iterrows():
    if civil_added >= 1500:
        break
    m = match_vtu_subject_topic(r["question"], allowed_branches=["CIVIL"])
    if m and add_row(r["question"], m[0], m[1], m[2], 3):
        civil_added += 1
print("After KMMLU CIVIL:", len(rows))

# 8. Extra Topic Datasets (Civil Gemma, Battery QA, Math HF)
cg_path = os.path.join(FEAT1_DIR, "civil_gemma_data.csv")
if os.path.exists(cg_path):
    cg = pd.read_csv(cg_path)
    cg_added = 0
    for _, r in cg.iterrows():
        if cg_added >= 500:
            break
        q_txt = str(r["input"]) if pd.notna(r["input"]) and len(str(r["input"]).strip()) > 15 else str(r["instruction"])
        m = match_vtu_subject_topic(q_txt, allowed_branches=["CIVIL"])
        if m and add_row(q_txt, m[0], m[1], m[2], 3):
            cg_added += 1

bq_path = os.path.join(FEAT1_DIR, "battery_qa.csv")
if os.path.exists(bq_path):
    bq = pd.read_csv(bq_path)
    for _, r in bq.iterrows():
        m = match_vtu_subject_topic(r["question"], allowed_branches=["FIRST_YEAR"])
        if m:
            add_row(r["question"], "FIRST_YEAR", "Engineering Chemistry", m[2], 3)

mh_path = os.path.join(FEAT1_DIR, "math_hf.csv")
if os.path.exists(mh_path):
    mh = pd.read_csv(mh_path)
    mh_added = 0
    for _, r in mh.iterrows():
        if mh_added >= 400:
            break
        m = match_vtu_subject_topic(r["message_1"], allowed_branches=["FIRST_YEAR"])
        if m and m[1] == "Engineering Mathematics" and add_row(r["message_1"], "FIRST_YEAR", "Engineering Mathematics", m[2], 3):
            mh_added += 1
print("After Extra Topic Datasets:", len(rows))

out_df = pd.DataFrame(rows)
out_df.to_csv(OUT_PATH, index=False)
print("\nSaved:", OUT_PATH, "Total rows:", len(out_df))
print("Branch distribution:\n", out_df["branch"].value_counts().to_string())
