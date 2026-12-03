
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.session import get_db

from app.models.user import User
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse
)

from app.authorization.dependencies import (
    get_current_user,
    require_project_permission
)

from app.services.authorization import (
    VIEW_PROJECT,
    UPDATE_PROJECT,
    DELETE_PROJECT
)


router = APIRouter(
    prefix="/projects",
    tags=["Projects"]
)


# ==========================================
# 1. CREATE PROJECT
# ==========================================

@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED
)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    new_project = Project(
        name=project_data.name,
        description=project_data.description,
        owner_id=current_user.id
    )

    db.add(new_project)
    db.flush()

    owner_membership = ProjectMember(
        project_id=new_project.id,
        user_id=current_user.id,
        role="owner"
    )

    db.add(owner_membership)

    db.commit()
    db.refresh(new_project)

    return new_project


# ==========================================
# 2. GET ALL MY PROJECTS
# ==========================================

@router.get(
    "/",
    response_model=list[ProjectResponse]
)
def get_my_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    projects = (
        db.query(Project)
        .join(
            ProjectMember,
            Project.id == ProjectMember.project_id
        )
        .filter(
            ProjectMember.user_id == current_user.id
        )
        .all()
    )

    return projects


# ==========================================
# 3. DASHBOARD STATISTICS
# ==========================================

@router.get("/dashboard/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    project_ids = (
        db.query(ProjectMember.project_id)
        .filter(
            ProjectMember.user_id == current_user.id
        )
        .subquery()
    )

    total_projects = (
        db.query(func.count(Project.id))
        .filter(Project.id.in_(project_ids))
        .scalar()
    )

    active_projects = (
        db.query(func.count(Project.id))
        .filter(
            Project.id.in_(project_ids),
            Project.status == "active"
        )
        .scalar()
    )

    total_tasks = (
        db.query(func.count(Task.id))
        .filter(Task.project_id.in_(project_ids))
        .scalar()
    )

    completed_tasks = (
        db.query(func.count(Task.id))
        .filter(
            Task.project_id.in_(project_ids),
            Task.status == "completed"
        )
        .scalar()
    )

    pending_tasks = total_tasks - completed_tasks

    return {
        "total_projects": total_projects,
        "active_projects": active_projects,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks
    }


# ==========================================
# 4. VIEW PROJECT
# ==========================================

@router.get(
    "/{project_id}",
    response_model=ProjectResponse
)
def get_project(
    project: Project = Depends(
        require_project_permission(VIEW_PROJECT)
    )
):

    return project


# ==========================================
# 5. UPDATE PROJECT
# ==========================================

@router.put(
    "/{project_id}",
    response_model=ProjectResponse
)
def update_project(
    project_data: ProjectUpdate,
    project: Project = Depends(
        require_project_permission(UPDATE_PROJECT)
    ),
    db: Session = Depends(get_db)
):

    update_data = project_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update data provided"
        )

    if "name" in update_data and update_data["name"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Project name cannot be null"
        )

    if "status" in update_data and update_data["status"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Project status cannot be null"
        )

    for field, value in update_data.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    return project


# ==========================================
# 6. DELETE PROJECT
# ==========================================

@router.delete(
    "/{project_id}",
    status_code=status.HTTP_200_OK
)
def delete_project(
    project: Project = Depends(
        require_project_permission(DELETE_PROJECT)
    ),
    db: Session = Depends(get_db)
):

    db.delete(project)
    db.commit()

    return {
        "message": "Project deleted successfully"
    }


# ==========================================
# 7. REMOVE PROJECT MEMBER
# ==========================================

@router.delete(
    "/{project_id}/members/{user_id}",
    status_code=status.HTTP_200_OK
)
def remove_project_member(
    project_id: int,
    user_id: int,
    project: Project = Depends(
        require_project_permission(UPDATE_PROJECT)
    ),
    db: Session = Depends(get_db)
):

    membership = (
        db.query(ProjectMember)
        .filter(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id
        )
        .first()
    )

    if not membership:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project member not found"
        )

    if project.owner_id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project owner cannot be removed"
        )

    db.delete(membership)
    db.commit()

    return {
        "message": "Project member removed successfully"
    }

# ==========================================
# 8. GET PROJECT MEMBERS
# ==========================================

@router.get("/{project_id}/members")
def get_project_members(
    project_id: int,
    project: Project = Depends(
        require_project_permission(VIEW_PROJECT)
    ),
    db: Session = Depends(get_db)
):
    members = (
        db.query(User)
        .join(
            ProjectMember,
            User.id == ProjectMember.user_id
        )
        .filter(
            ProjectMember.project_id == project_id
        )
        .all()
    )

    return [
        {
            "id": member.id,
            "name": member.name,
            "email": member.email
        }
        for member in members
    ]

