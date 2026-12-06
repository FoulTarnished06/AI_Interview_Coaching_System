from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import get_settings

_url = get_settings().sqlalchemy_url
engine = create_engine(
    _url,
    pool_pre_ping=True,
    connect_args={"check_same_thread": False} if _url.startswith("sqlite") else {},
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def upgrade_schema() -> None:
    """Create missing tables, then add columns introduced after a table was first created.
    A small stand-in for migrations, enough for this project."""
    from sqlalchemy import inspect, text

    Base.metadata.create_all(bind=engine)
    added = {
        "answers": {"source": "VARCHAR(10) DEFAULT 'text'", "voice_metrics": "JSON"},
        "interview_sessions": {"mock_metrics": "JSON", "user_id": "VARCHAR(32)", "resume_text": "TEXT",
                               "job_description": "TEXT", "notes": "TEXT"},
        "questions": {"kind": "VARCHAR(20) DEFAULT 'main'", "parent_id": "VARCHAR(32)"},
    }
    inspector = inspect(engine)
    with engine.begin() as conn:
        for table, columns in added.items():
            existing = {c["name"] for c in inspector.get_columns(table)}
            for name, ddl in columns.items():
                if name not in existing:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}"))


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
