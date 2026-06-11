from fastapi import APIRouter, Depends, HTTPException, status, File, Form, UploadFile
from sqlalchemy.orm import Session

from app.schemas.dataset import ChatRequest, ChatResponse, DatasetDetail, DatasetResponse
from app.db.session import get_db
from app.models.dataset import Dataset
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.services.ai_summary_service import generate_summary_from_json
from app.services.ai_chat_service import (
    ChatConfigError,
    ChatGenerationError,
    answer_question,
)
from app.services.dataset_service import _load_profile, _to_summary
from app.utils.logging import get_logger

logger = get_logger(__name__)

router = APIRouter()

@router.get("/", response_model=list[DatasetResponse], tags=["Datasets"])
def get_all_datasets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
    ):
    datasets = db.query(Dataset).filter(
        Dataset.user_id == current_user.id
    ).all()

    return datasets


@router.get("/{dataset_id}", response_model=DatasetDetail, tags=["Datasets"])
def get_dataset(
    dataset_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
    ):
    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.user_id == current_user.id
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found"
        )
    
    profile = _load_profile(dataset)
    ai_summary = None
    if dataset.status == "completed" and dataset.profile_json:
        ai_summary = generate_summary_from_json(dataset.profile_json)
    return DatasetDetail(
        **_to_summary(dataset).model_dump(),
        file_path=dataset.file_path,
        processed_path=dataset.processed_path,
        profile=profile,
        ai_summary=ai_summary,
    )


@router.post("/{dataset_id}/chat", response_model=ChatResponse, tags=["Datasets"])
def chat_with_dataset(
    dataset_id: str,
    body: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Ask the DataLy AI assistant a question about a dataset (profile-only)."""
    message = (body.message or "").strip()
    if not message:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Message must not be empty",
        )

    dataset = db.query(Dataset).filter(
        Dataset.id == dataset_id,
        Dataset.user_id == current_user.id,
    ).first()

    if not dataset:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found",
        )

    if dataset.status != "completed" or not dataset.profile_json:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Dataset profile is not ready yet. Please wait for profiling to complete.",
        )

    try:
        answer, model = answer_question(
            dataset.profile_json, message, dataset.name, body.history
        )
    except ChatConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"AI assistant is not configured: {exc}",
        )
    except ChatGenerationError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI assistant failed to generate a response. Please try again.",
        )

    return ChatResponse(
        dataset_id=dataset_id,
        message=message,
        answer=answer,
        model=model,
    )
