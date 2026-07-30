"""
InsightAI backend entry point.

Modular architecture:
  core/      -> config, security, shared dependencies
  db/        -> SQLAlchemy engine, session, ORM models (app data + memory)
  schemas/   -> Pydantic request/response models
  routers/   -> API route modules (auth, datasets, documents, chat, analytics, reports)
  services/  -> business logic (Gemini, RAG/Chroma, pandas, Plotly, memory, reports)
  services/agents/ -> LangGraph multi-agent workflow (Data/RAG/Viz/Recommendation/Report agents)
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.database import init_db
from app.routers import auth, datasets, documents, chat, analytics, reports

app = FastAPI(
    title=settings.APP_NAME,
    description="AI Data Analyst Platform — RAG + multi-agent workflows powered by Google Gemini.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


app.include_router(auth.router)
app.include_router(datasets.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(analytics.router)
app.include_router(reports.router)


@app.get("/")
def root():
    return {"app": settings.APP_NAME, "status": "running", "docs": "/docs"}


@app.get("/api/health")
def health():
    return {"status": "ok"}
