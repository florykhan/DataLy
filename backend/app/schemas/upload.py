from pydantic import BaseModel


class UploadResponse(BaseModel):
    dataset_id: str
    filename: str
    status: str
    message: str = "Upload received"
