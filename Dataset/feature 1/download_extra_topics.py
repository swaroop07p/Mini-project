import os
from datasets import load_dataset
import pandas as pd

OUT_DIR = os.path.dirname(os.path.abspath(__file__))

targets = [
    ("karanjaWakaba/civil-engineering-gemma-data", None, "civil_gemma_data.csv", 3000),
    ("batterydata/battery-device-data-qa", None, "battery_qa.csv", 1000),
    ("andersonbcdefg/math", None, "math_hf.csv", 2000),
    ("McGill-NLP/mlquestions", None, "mlquestions.csv", 2000),
]

for repo, cfg, fname, cap in targets:
    try:
        print(f"Downloading {repo}...")
        ds = load_dataset(repo, cfg) if cfg else load_dataset(repo)
        split_name = "train" if "train" in ds else list(ds.keys())[0]
        df = ds[split_name].to_pandas().head(cap)
        out_p = os.path.join(OUT_DIR, fname)
        df.to_csv(out_p, index=False)
        print(f"  Saved {len(df)} rows -> {fname} | cols={list(df.columns)}")
    except Exception as e:
        print(f"  FAILED {repo}: {e}")
