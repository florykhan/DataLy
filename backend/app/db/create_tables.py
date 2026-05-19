"""
Dev script: python -m app.db.create_tables
"""

from app.db.session import init_db

if __name__ == "__main__":
    init_db()
    print("Tables created (if models are defined).")
