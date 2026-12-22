"""
backend/config.py - Environment and System Configuration.
"""
import os
from pathlib import Path
from typing import List

def _load_dotenv():
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val

_load_dotenv()

class Settings:
    PROJECT_NAME: str = "Question Intelligence System"
    VERSION: str = "2.0.0"
    API_PREFIX: str = "/api"
    
    # Security & JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "super-secret-question-intelligence-key-change-in-prod-2026")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24 * 7))) # 7 days
    
    # Database
    MONGODB_URI: str = os.getenv("MONGODB_URI", "")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "question_intelligence_system")
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "*"
    ]
    
    # Upload limits
    MAX_UPLOAD_SIZE_MB: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "15"))
    MAX_QUESTIONS_PER_BATCH: int = int(os.getenv("MAX_QUESTIONS_PER_BATCH", "500"))
    
    # Model Artifacts Paths
    BLOOM_MODEL_PATH: str = os.getenv("BLOOM_MODEL_PATH", "artifacts/bloom_classifier.joblib")
    ENGINEERING_MODEL_PATH: str = os.getenv("ENGINEERING_MODEL_PATH", "artifacts/engineering_classifier.joblib")
    SUBJECT_MODEL_PATH: str = os.getenv("SUBJECT_MODEL_PATH", "artifacts/subject_classifier.joblib")
    CALIBRATION_PATH: str = os.getenv("CALIBRATION_PATH", "artifacts/calibration_config.json")
    LEXICON_PATH: str = os.getenv("LEXICON_PATH", "Dataset/Blooms_Taxonomy.csv")
    MANIFEST_PATH: str = os.getenv("MANIFEST_PATH", "artifacts/manifest.json")
    METRICS_PATH: str = os.getenv("METRICS_PATH", "artifacts/metrics.json")

settings = Settings()
