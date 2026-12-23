import os
from datasets import load_dataset
import pandas as pd

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
configs = {
    "Mechanical-Engineering": "kmmlu_en_mechanical_engineering.csv",
    "Civil-Engineering": "kmmlu_en_civil_engineering.csv",
}
for config_name, out_file in configs.items():
    print(f"Downloading {config_name}...")
    ds = load_dataset("bzantium/KMMLU-en", config_name)
    dfs = []
    for split_name in ds.keys():
        df_split = ds[split_name].to_pandas()
        df_split["split"] = split_name
        dfs.append(df_split)
    df_all = pd.concat(dfs, ignore_index=True)
    out_path = os.path.join(OUT_DIR, out_file)
    df_all.to_csv(out_path, index=False)
    print(f"Saved {len(df_all)} rows -> {out_path}")
