"""
audit_dataset.py - Comprehensive Dataset Audit and Leakage Check for CogBench & Bloom Lexicon
Following Section 8 of Master Build Prompt (prompt.md).
"""
import os
import json
import pandas as pd
import numpy as np

DATASET_DIR = "Dataset"
ARTIFACTS_DIR = "artifacts"
os.makedirs(ARTIFACTS_DIR, exist_ok=True)

files = {
    "train": os.path.join(DATASET_DIR, "CogBench_train.csv"),
    "validation": os.path.join(DATASET_DIR, "CogBench_validation.csv"),
    "test": os.path.join(DATASET_DIR, "CogBench_test.csv"),
    "human_annotated": os.path.join(DATASET_DIR, "CogBench_human_annotated.csv"),
    "lexicon": os.path.join(DATASET_DIR, "Blooms_Taxonomy.csv"),
}

audit_summary = {}

print("=" * 80)
print("1. DISCOVERY & BASIC INSPECTION")
print("=" * 80)

dfs = {}
for split_name in ["train", "validation", "test", "human_annotated"]:
    path = files[split_name]
    if not os.path.exists(path):
        raise FileNotFoundError(f"Missing required CogBench file: {path}")
    df = pd.read_csv(path)
    dfs[split_name] = df
    print(f"\n[{split_name.upper()}] File: {path}")
    print(f"  Rows: {len(df):,}, Columns: {list(df.columns)}")
    print(f"  Missing values:\n{df.isnull().sum().to_dict()}")

    # Bloom level vs bloom name agreement
    mismatches = 0
    bloom_map = {
        1: "Remember",
        2: "Understand",
        3: "Apply",
        4: "Analyze",
        5: "Evaluate",
        6: "Create"
    }
    if "bloom_level" in df.columns and "bloom_name" in df.columns:
        expected_names = df["bloom_level"].map(bloom_map)
        mismatches = (df["bloom_name"].str.strip().str.capitalize() != expected_names).sum()
        print(f"  Bloom level/name mismatches: {mismatches}")

    # Label sources
    if "label_source" in df.columns:
        print(f"  Label sources:\n{df['label_source'].value_counts().to_dict()}")

    # Upstream confidence
    if "confidence" in df.columns:
        conf_nulls = df["confidence"].isnull().sum()
        conf_stats = df["confidence"].dropna().describe().to_dict() if conf_nulls < len(df) else {}
        print(f"  Upstream confidence: {conf_nulls} nulls, stats: {conf_stats}")

# Check lexicon
lexicon_path = files["lexicon"]
print(f"\n[LEXICON] File: {lexicon_path}")
try:
    lex_df = pd.read_csv(lexicon_path, encoding="utf-8-sig")
except UnicodeDecodeError:
    lex_df = pd.read_csv(lexicon_path, encoding="latin1")

print(f"  Rows: {len(lex_df)}, Columns: {list(lex_df.columns)}")
lexicon_stats = {}
for col in lex_df.columns:
    items = lex_df[col].dropna().astype(str).str.strip()
    items = items[items != ""]
    multi_word = [w for w in items if " " in w or "-" in w]
    lexicon_stats[col] = {
        "non_empty_count": len(items),
        "multi_word_count": len(multi_word),
        "sample": list(items.head(5))
    }
print("  Lexicon column stats:")
for col, st in lexicon_stats.items():
    print(f"    {col}: {st['non_empty_count']} terms ({st['multi_word_count']} multi-word), e.g. {st['sample']}")

print("\n" + "=" * 80)
print("2. DUPLICATE AND SPLIT LEAKAGE AUDIT")
print("=" * 80)

# Check question_id uniqueness and overlaps
id_sets = {name: set(df["question_id"].dropna().astype(str)) for name, df in dfs.items() if "question_id" in df.columns}
for name, ids in id_sets.items():
    dups_in_split = len(dfs[name]) - len(ids)
    print(f"  Unique question_ids in {name}: {len(ids)} (Duplicates within split: {dups_in_split})")

overlaps = {}
splits = list(dfs.keys())
for i in range(len(splits)):
    for j in range(i + 1, len(splits)):
        s1, s2 = splits[i], splits[j]
        common_ids = id_sets[s1].intersection(id_sets[s2])
        print(f"  Overlap question_id [{s1} <-> {s2}]: {len(common_ids)}")
        overlaps[f"id_{s1}_{s2}"] = len(common_ids)

# Check exact normalized text overlap across splits
def normalize_text(text):
    if pd.isna(text):
        return ""
    return " ".join(str(text).strip().lower().split())

text_sets = {}
for name, df in dfs.items():
    df["norm_text"] = df["question_text"].apply(normalize_text)
    text_sets[name] = set(df["norm_text"])
    dups_text_split = len(df) - len(text_sets[name])
    print(f"  Unique normalized texts in {name}: {len(text_sets[name])} (Duplicates within split: {dups_text_split})")

text_overlaps = {}
for i in range(len(splits)):
    for j in range(i + 1, len(splits)):
        s1, s2 = splits[i], splits[j]
        common_texts = text_sets[s1].intersection(text_sets[s2])
        # remove empty string if present
        common_texts.discard("")
        print(f"  Overlap exact text [{s1} <-> {s2}]: {len(common_texts)}")
        text_overlaps[f"text_{s1}_{s2}"] = len(common_texts)

print("\n" + "=" * 80)
print("3. TARGET DISTRIBUTION & SUBJECT COVERAGE")
print("=" * 80)

for name, df in dfs.items():
    print(f"\n--- {name.upper()} Target Bloom Level Distribution ---")
    bloom_counts = df["bloom_level"].value_counts().sort_index().to_dict()
    print("  Counts:", bloom_counts)
    print("  Percentages:", {k: f"{v / len(df) * 100:.2f}%" for k, v in bloom_counts.items()})

print("\n--- TRAIN Subject Distribution ---")
train_subj_counts = dfs["train"]["subject"].value_counts().to_dict()
for subj, count in train_subj_counts.items():
    print(f"  {subj:20s}: {count:5d} ({count / len(dfs['train']) * 100:.2f}%)")

print("\n--- TEST Subject Distribution ---")
test_subj_counts = dfs["test"]["subject"].value_counts().to_dict()
for subj, count in test_subj_counts.items():
    print(f"  {subj:20s}: {count:5d} ({count / len(dfs['test']) * 100:.2f}%)")

# Save structured audit report
audit_report = {
    "file_paths": files,
    "row_counts": {name: len(df) for name, df in dfs.items()},
    "columns": {name: list(df.columns) for name, df in dfs.items()},
    "id_overlaps": overlaps,
    "text_overlaps": text_overlaps,
    "train_bloom_counts": {int(k): int(v) for k, v in dfs["train"]["bloom_level"].value_counts().to_dict().items()},
    "val_bloom_counts": {int(k): int(v) for k, v in dfs["validation"]["bloom_level"].value_counts().to_dict().items()},
    "test_bloom_counts": {int(k): int(v) for k, v in dfs["test"]["bloom_level"].value_counts().to_dict().items()},
    "human_bloom_counts": {int(k): int(v) for k, v in dfs["human_annotated"]["bloom_level"].value_counts().to_dict().items()},
    "train_subjects": train_subj_counts,
    "lexicon_stats": lexicon_stats
}

report_out = os.path.join(ARTIFACTS_DIR, "dataset_audit_report.json")
with open(report_out, "w", encoding="utf-8") as f:
    json.dump(audit_report, f, indent=2)

print(f"\nAudit report saved to: {report_out}")
