# Question Intelligence System

A domain-aware, explainable Revised Bloom's Taxonomy classification and educational assessment analytics platform tailored for multi-disciplinary and Engineering Academics (`CSE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `FIRST_YEAR`).

## Project Structure

- `ml/` — Machine learning preprocessing, Bloom lexicon transformer (32 structural/position features), soft-voting Bloom ensemble, hierarchical engineering branch/subject/topic classifier, calibration, and inference engine (`QuestionIntelligenceEngine`).
- `artifacts/` — Saved `.joblib` model pipelines, `calibration_config.json`, `manifest.json`, `metrics.json`, and `dataset_audit_report.json`.
- `backend/` — FastAPI layered backend (`routes/`, `services/`, `schemas/`, `security.py`, `database.py`, `config.py`, `main.py`).
- `frontend/` — React + Vite + Tailwind CSS responsive client (`pages/`, `components/`, `contexts/`, `services/`, `utils/`).
- `tests/` — Automated test suites for the ML pipeline (`test_ml_pipeline.py`) and Backend API (`test_backend_api.py`).

---

## Configuration & Optional Keys

- **Paid LLM / External AI API Keys:** **None required.** All Bloom classification, engineering branch/subject/topic prediction, explainability, cognitive robustness testing, question upgrading, decomposition, and analytics run locally using the trained scikit-learn models.
- **Backend (`.env` at project root, copy from `.env.example`):**
  - `JWT_SECRET`: Replace the default development secret with a strong random string in production.
  - `MONGODB_URI` *(optional)*: Paste a MongoDB Atlas connection string (`mongodb+srv://...`) for persistent cloud storage. When left blank, the backend automatically uses its built-in resilient in-memory repository.
- **Frontend (`frontend/.env`, optional, copy from `frontend/.env.example`):**
  - `VITE_API_BASE_URL`: Defaults to `/api` (proxied to `http://127.0.0.1:8000` by Vite during local development). Set to your deployed backend URL in production.

---

## Running Locally

### 1. Start the FastAPI Backend
From the project root:
```powershell
.\.venv\Scripts\uvicorn.exe backend.main:app --reload --port 8000
```
- API Docs: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/health`

### 2. Start the React + Vite Frontend
In a second terminal from `frontend/`:
```powershell
cd frontend
npm run dev
```
- Web App: `http://localhost:5173`

---

## Testing

```powershell
# ML Pipeline Tests
.\.venv\Scripts\python.exe -m unittest tests/test_ml_pipeline.py -v

# Backend API Integration Tests
.\.venv\Scripts\python.exe -m unittest tests/test_backend_api.py -v

# Frontend Production Build Verification
cd frontend
npm run build
```

---

## Dataset Attribution & Responsible Use

- **CogBench Dataset** (`CC BY 4.0`): https://huggingface.co/datasets/mouryat9/CogBench (contains ~26,360 silver-labelled items from an upstream CCS model alongside 739 human-derived items).
- **Auxiliary Lexicon:** Project-provided `Dataset/Blooms_Taxonomy.csv` used strictly as lexical cues and numeric signals, never as standalone classification ground truth.
- **Limitations:** Predictions estimate suggested cognitive demand to assist educators; they do not measure student difficulty or replace pedagogical judgment.
