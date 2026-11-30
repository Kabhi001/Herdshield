"""
Database connection and session management for HerdShield.
Supports MySQL with graceful local fallback if MySQL service is unconfigured.
"""

import logging
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.exc import OperationalError

from .config import DATABASE_URL, DEFAULT_SQLITE_URL

logger = logging.getLogger("herdshield.database")

Base = declarative_base()

def get_engine():
    """Tries to connect to primary DATABASE_URL (MySQL); falls back to SQLite if needed."""
    try:
        engine = create_engine(DATABASE_URL, pool_pre_ping=True)
        # Test connection
        with engine.connect() as conn:
            logger.info("Successfully connected to primary database: %s", DATABASE_URL.split("@")[-1] if "@" in DATABASE_URL else DATABASE_URL)
        return engine
    except OperationalError as e:
        logger.warning(
            "Primary database connection failed (%s). Falling back to development SQLite: %s",
            e,
            DEFAULT_SQLITE_URL,
        )
        fallback_engine = create_engine(
            DEFAULT_SQLITE_URL,
            connect_args={"check_same_thread": False}
        )
        return fallback_engine

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    """FastAPI Dependency for database session injection."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
