"""
backend/config.py - Environment and System Configuration.
"""
import os
from pathlib import Path
from typing import Dict, List


def parse_dotenv_file(env_path: Path) -> Dict[str, str]:
    """Parses a .env file cleanly (handles UTF-8 BOM, `export `, quotes, spaces)."""
    parsed: Dict[str, str] = {}
    if not env_path.exists():
        return parsed
    try:
        raw_text = env_path.read_text(encoding="utf-8-sig")
    except Exception:
        return parsed

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].strip()
        if "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip()
        # Strip surrounding single or double quotes cleanly
        if len(val) >= 2 and ((val[0] == '"' and val[-1] == '"') or (val[0] == "'" and val[-1] == "'")):
            val = val[1:-1].strip()
        else:
            # Strip trailing inline comments like `VALUE # comment` on unquoted lines
            if " #" in val:
                val = val.split(" #", 1)[0].strip()
        if key:
            parsed[key] = val
    return parsed


def load_dotenv(override_empty: bool = True) -> Dict[str, str]:
    """Loads environment variables from project root `.env` (or CWD `.env`)."""
    candidates = [
        Path(__file__).resolve().parent.parent / ".env",
        Path.cwd() / ".env",
    ]
    combined: Dict[str, str] = {}
    for path in candidates:
        if path.exists():
            data = parse_dotenv_file(path)
            for k, v in data.items():
                combined[k] = v
                existing = os.environ.get(k, "")
                if k not in os.environ or (override_empty and not existing.strip() and v):
                    os.environ[k] = v
            break
    return combined


load_dotenv()


BASE_DIR = Path(__file__).resolve().parent.parent


def _resolve_repo_path(path_str: str) -> str:
    p = Path(path_str)
    if p.is_absolute() or p.exists():
        return str(p)
    candidate = BASE_DIR / p
    return str(candidate) if candidate.exists() else str(p)


def _parse_cors_origins(raw_origins: str) -> List[str]:
    cleaned: List[str] = []
    for item in (raw_origins or "*").split(","):
        origin = item.strip()
        if not origin:
            continue
        if origin != "*":
            origin = origin.rstrip("/")
        if origin not in cleaned:
            cleaned.append(origin)
    return cleaned or ["*"]


class Settings:
    PROJECT_NAME: str = "Question Intelligence System"
    VERSION: str = "2.0.0"
    API_PREFIX: str = "/api"

    # Security & JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "super-secret-question-intelligence-key-change-in-prod-2026")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", str(60 * 24 * 7)))  # 7 days

    # Database
    MONGODB_URI: str = os.getenv("MONGODB_URI", "")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "question_intelligence_system")

    # Server & CORS
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    DEBUG: bool = os.getenv("DEBUG", "false").lower() in ("1", "true", "yes", "on")
    ALLOWED_ORIGINS: str = os.getenv("ALLOWED_ORIGINS", "*")
    CORS_ORIGINS: List[str] = _parse_cors_origins(
        os.getenv("CORS_ORIGINS") or os.getenv("ALLOWED_ORIGINS") or "*"
    )
    CORS_ORIGIN_REGEX: str = os.getenv("CORS_ORIGIN_REGEX", "").strip()

    # File upload limits
    MAX_UPLOAD_SIZE_MB: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "15"))

    # Artifacts Paths (resolved safely from repo root)
    BLOOM_MODEL_PATH: str = _resolve_repo_path(os.getenv("BLOOM_MODEL_PATH", "artifacts/bloom_classifier.joblib"))
    SUBJECT_MODEL_PATH: str = _resolve_repo_path(os.getenv("SUBJECT_MODEL_PATH", "artifacts/subject_classifier.joblib"))
    ENGINEERING_MODEL_PATH: str = _resolve_repo_path(os.getenv("ENGINEERING_MODEL_PATH", "artifacts/engineering_classifier.joblib"))
    CALIBRATION_PATH: str = _resolve_repo_path(os.getenv("CALIBRATION_PATH", "artifacts/calibration_config.json"))
    LEXICON_PATH: str = _resolve_repo_path(os.getenv("LEXICON_PATH", "Dataset/Blooms_Taxonomy.csv"))
    MANIFEST_PATH: str = _resolve_repo_path(os.getenv("MANIFEST_PATH", "artifacts/manifest.json"))
    METRICS_PATH: str = _resolve_repo_path(os.getenv("METRICS_PATH", "artifacts/metrics.json"))

    # Gemini API (Cognitive Intelligence Lab generative features)
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "") or os.getenv("GOOGLE_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


settings = Settings()
