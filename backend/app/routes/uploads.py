"""
CSV upload endpoints.
Placeholder — implement via UploadService + storage layer.
"""

from fastapi import APIRouter, File, UploadFile

router = APIRouter()


@router.post("")
async def upload_csv(file: UploadFile = File(...)):
    # TODO: UploadService.handle_upload(file)
    return {
        "message": "Upload endpoint placeholder",
        "filename": file.filename,
    }
