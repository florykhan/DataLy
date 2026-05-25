from typing import Any

from pydantic import BaseModel

class DatasetCreate(BaseModel):
    id: int
    workspace_id: int
    user_id: int
    name: str
    file_path: str


class DatasetResponse(BaseModel):
    id: int
    workspace_id: int
    user_id: int
    name: str
    file_path: str
    status: str
