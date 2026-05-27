# Database

SQLAlchemy engine, session factory, and migration tooling.

- `session.py` - `get_db()` dependency for FastAPI.
- `base.py` - declarative base for ORM models in `app/models/`.
- `create_tables.py` - dev helper to create tables (Alembic later).

ORM **entity classes** live in `app/models/`, not here.
