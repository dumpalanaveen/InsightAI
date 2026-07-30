"""
SQLAlchemy engine/session setup. SQLite is used both as the primary
application database and as the persistence layer for agent memory
(short-term = conversation turns, long-term = user preferences/insight
summaries).
"""
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from app.core.config import settings

os.makedirs("storage", exist_ok=True)

connect_args = {"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {}
engine = create_engine(settings.DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from app.db import models  # noqa: ensure models are registered
    Base.metadata.create_all(bind=engine)
