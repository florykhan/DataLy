from app.db.session import engine, Base

from app.db.models.user import User

def create_tables():
    Base.metadata.create_all(bind=engine)
    print("Tables created")

if __name__ == "__main__":
    create_tables()