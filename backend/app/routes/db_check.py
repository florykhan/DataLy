from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.db.session import get_db

router = APIRouter()

@router.get("/")
def check_database_connection(db: Session = Depends(get_db)):
    res = db.execute(text("SELECT 1")).scalar()

    return {"database": "connected", "result": res}