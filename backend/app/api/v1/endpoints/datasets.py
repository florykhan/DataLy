"""
Dataset metadata and dashboard data endpoints.
Placeholder — return persisted profile results from DatasetService.
"""

from fastapi import APIRouter

router = APIRouter()


@router.get("")
def list_datasets():
    return {"datasets": [], "message": "List datasets placeholder"}


@router.get("/{dataset_id}")
def get_dataset(dataset_id: str):
    return {
        "id": dataset_id,
        "message": "Dataset detail placeholder",
        "preview": [],
        "columns": [],
        "summary_stats": {},
        "chart_recommendations": [],
    }
