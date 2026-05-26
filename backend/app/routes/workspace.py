from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.user import User
from app.models.workspace import Workspace
from app.schemas.workspace import WorkspaceCreate, WorkspaceResponse
from app.dependencies.auth import get_current_user
from app.routes.datasets import router as datasets_router

router = APIRouter()

@router.post(
        "/",
        response_model=WorkspaceResponse,
        status_code=status.HTTP_201_CREATED,
        tags=["Workspaces"]
)
def create_workspace(
    workspace_data: WorkspaceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    
    new_workspace = Workspace(
        name=workspace_data.name,
        owner_id=current_user.id
    )

    db.add(new_workspace)
    db.commit()
    db.refresh(new_workspace)

    return new_workspace


@router.get("/", response_model=list[WorkspaceResponse], tags=["Workspaces"])
def get_my_workspaces(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workspaces = db.query(Workspace).filter(Workspace.owner_id == current_user.id).all()

    return workspaces


@router.get("/{workspace_id}", response_model=WorkspaceResponse, tags=["Workspaces"])
def get_workspace(
    workspace_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workspace = db.query(Workspace).filter(
        Workspace.id == workspace_id,
        Workspace.owner_id == current_user.id
    ).first()

    if not workspace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found"
        )
    
    return workspace


@router.patch("/{workspace_id}", response_model=WorkspaceResponse, tags=["Workspaces"])
def update_workspace(
    workspace_id: int,
    workspace_data: WorkspaceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workspace = db.query(Workspace).filter(
            Workspace.id == workspace_id,
            Workspace.owner_id == current_user.id
            ).first()
    
    if not workspace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found"
        )
    
    workspace.name = workspace_data.name

    db.commit()
    db.refresh(workspace)

    return workspace


@router.delete("/{workspace_id}", tags=["Workspaces"])
def delete_workspace(
    workspace_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    workspace = db.query(Workspace).filter(
            Workspace.id == workspace_id,
            Workspace.owner_id == current_user.id
            ).first()
    
    if not workspace:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace not found"
        )
    
    db.delete(workspace)
    db.commit()

    return {"message": "Workspace deleted successfully"}


router.include_router(
    datasets_router,
    prefix="/{workspace_id}/datasets",
    tags=[]
)
    