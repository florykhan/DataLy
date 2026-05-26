from pydantic import BaseModel

class DatasetCreate(BaseModel):
    name: str

class DatasetResponse(BaseModel):
    id: int
    workspace_id: int
    user_id: int
    name: str
    file_path: str
    status: str
