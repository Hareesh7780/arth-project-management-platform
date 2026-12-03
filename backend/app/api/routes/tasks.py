
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.db.session import get_db

from app.models.user import User
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskStatusUpdate,
    TaskResponse
)

from app.authorization.dependencies import (
    get_current_user,
    require_project_permission,
    require_task_permission
)

from app.services.authorization import (
    VIEW_PROJECT,
    CREATE_TASK,
    UPDATE_TASK,
    DELETE_TASK,
    COMPLETE_TASK
)


router = APIRouter(tags=["Tasks"])


# ==========================================
# 1. CREATE TASK
# ==========================================

@router.post(
    "/projects/{project_id}/tasks",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED
)
def create_task(
    task_data: TaskCreate,
    project: Project = Depends(
        require_project_permission(CREATE_TASK)
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    if task_data.priority not in {"low", "medium", "high"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid task priority"
        )

    if task_data.assigned_to is not None:
        membership = db.query(ProjectMember).filter(
            ProjectMember.project_id == project.id,
            ProjectMember.user_id == task_data.assigned_to
        ).first()

        is_project_owner = (
            project.owner_id == task_data.assigned_to
        )

        if membership is None and not is_project_owner:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Assigned user must belong to this project"
            )

    new_task = Task(
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        project_id=project.id,
        assigned_to=task_data.assigned_to,
        due_date=task_data.due_date,
        created_by=current_user.id,
        status="todo"
    )

    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    return new_task


# ==========================================
# 2. GET PROJECT TASKS
# SEARCH, FILTER AND PAGINATION
# ==========================================

@router.get(
    "/projects/{project_id}/tasks",
    response_model=list[TaskResponse]
)
def get_project_tasks(
    project: Project = Depends(
        require_project_permission(VIEW_PROJECT)
    ),
    db: Session = Depends(get_db),

    search: str | None = Query(
        default=None,
        description="Search tasks by title or description"
    ),

    task_status: str | None = Query(
        default=None,
        alias="status",
        description="Filter tasks by status"
    ),

    priority: str | None = Query(
        default=None,
        description="Filter tasks by priority"
    ),

    page: int = Query(
        default=1,
        ge=1,
        description="Page number"
    ),

    page_size: int = Query(
        default=10,
        ge=1,
        le=100,
        description="Number of tasks per page"
    )
):

    # Start with tasks belonging to this project
    query = db.query(Task).filter(
        Task.project_id == project.id
    )

    # Search by title or description
    if search and search.strip():
        search_term = f"%{search.strip()}%"

        query = query.filter(
            or_(
                Task.title.ilike(search_term),
                Task.description.ilike(search_term)
            )
        )

    # Filter by task status
    if task_status:
        query = query.filter(
            Task.status == task_status.lower()
        )

    # Filter by priority
    if priority:
        query = query.filter(
            Task.priority == priority.lower()
        )

    # Newest tasks first
    query = query.order_by(Task.created_at.desc())

    # Pagination
    offset = (page - 1) * page_size

    tasks = query.offset(offset).limit(page_size).all()

    return tasks


# ==========================================
# 3. VIEW SINGLE TASK
# ==========================================

@router.get(
    "/tasks/{task_id}",
    response_model=TaskResponse
)
def get_task(
    task: Task = Depends(
        require_task_permission(VIEW_PROJECT)
    )
):
    return task


# ==========================================
# 4. UPDATE TASK
# ==========================================

@router.put(
    "/tasks/{task_id}",
    response_model=TaskResponse
)
def update_task(
    task_data: TaskUpdate,
    task: Task = Depends(
        require_task_permission(UPDATE_TASK)
    ),
    db: Session = Depends(get_db)
):

    update_data = task_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update data provided"
        )

    if "title" in update_data and (
        update_data["title"] is None or
        not update_data["title"].strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Task title cannot be empty"
        )

    if "priority" in update_data:
        if update_data["priority"] not in {"low", "medium", "high"}:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Invalid task priority"
            )

    if "assigned_to" in update_data:
        new_assignee = update_data["assigned_to"]

        if new_assignee is not None:
            membership = db.query(ProjectMember).filter(
                ProjectMember.project_id == task.project_id,
                ProjectMember.user_id == new_assignee
            ).first()

            project = db.query(Project).filter(
                Project.id == task.project_id
            ).first()

            is_project_owner = (
                project is not None and
                project.owner_id == new_assignee
            )

            if membership is None and not is_project_owner:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Assigned user must belong to this project"
                )

    for field, value in update_data.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)

    return task


# ==========================================
# 5. DELETE TASK
# ==========================================

@router.delete("/tasks/{task_id}")
def delete_task(
    task: Task = Depends(
        require_task_permission(DELETE_TASK)
    ),
    db: Session = Depends(get_db)
):

    db.delete(task)
    db.commit()

    return {
        "message": "Task deleted successfully"
    }


# ==========================================
# 6. COMPLETE TASK
# ==========================================

@router.patch(
    "/tasks/{task_id}/complete",
    response_model=TaskResponse
)
def complete_task(
    status_data: TaskStatusUpdate,
    task: Task = Depends(
        require_task_permission(COMPLETE_TASK)
    ),
    db: Session = Depends(get_db)
):

    if status_data.status != "completed":
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Task status must be completed"
        )

    task.status = "completed"

    db.commit()
    db.refresh(task)

    return task
