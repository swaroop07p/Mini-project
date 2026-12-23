"""
backend/main.py - FastAPI Application Entrypoint.
Conforming to prompt.md architectural blueprint:
- Monorepo structure (backend/, ml/, frontend/)
- Clean separation of concern
- Lifespan preloading of ML models
- Argon2id & JWT Authentication
- Multi-collection endpoints
"""
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend.config import settings
from backend.database import db_manager
from backend.services.analysis_service import get_engine
from backend.routes import (
    public,
    auth,
    analysis,
    question_bank,
    lab,
    feedback,
    analytics,
    reports,
    paper_studio
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan manager.
    Initializes database connectivity and warms up the ML Question Intelligence Engine.
    """
    print(f"==================================================")
    print(f"   {settings.PROJECT_NAME} v{settings.VERSION}")
    print(f"==================================================")
    # 1. Connect to Database (MongoDB Atlas with in-memory fallback)
    db_manager.connect()

    # 2. Warm up ML model engine (Bloom ensemble, Engineering classifier, Lexicon)
    print("[Engine] Preloading ML model artifacts...")
    try:
        engine = get_engine()
        print(f"[Engine] ML Models loaded successfully. Supported subjects: {len(engine.supported_subjects)}")
    except Exception as e:
        print(f"[Engine] WARNING: ML model initialization encountered error: {e}")

    yield

    # Teardown
    print("[Shutdown] Closing database connections...")
    db_manager.close()
    print("[Shutdown] Completed clean shutdown.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=(
        "Production-grade cognitive intelligence platform for automated Bloom's Taxonomy "
        "classification and hierarchical engineering academic subject/branch analysis."
    ),
    lifespan=lifespan
)

# CORS Middleware configuration (handles both explicit Vercel domains and wildcard fallback cleanly)
_wildcard_cors = settings.CORS_ORIGINS == ["*"] and not settings.CORS_ORIGIN_REGEX
app.add_middleware(
    CORSMiddleware,
    allow_origins=[] if (settings.CORS_ORIGIN_REGEX and settings.CORS_ORIGINS == ["*"]) else settings.CORS_ORIGINS,
    allow_origin_regex=settings.CORS_ORIGIN_REGEX or None,
    allow_credentials=not _wildcard_cors,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Exception handlers
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred.", "error_type": exc.__class__.__name__}
    )

# Include all API Routers under /api
app.include_router(public.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(analysis.router, prefix="/api")
app.include_router(question_bank.router, prefix="/api")
app.include_router(lab.router, prefix="/api")
app.include_router(feedback.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(reports.router, prefix="/api")
app.include_router(paper_studio.router, prefix="/api")


@app.api_route("/", methods=["GET", "HEAD"])
def root_redirect():
    """Root redirect returning system info and API documentation links."""
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "documentation": "/docs",
        "health": "/api/health",
        "capabilities": "/api/public/capabilities"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
