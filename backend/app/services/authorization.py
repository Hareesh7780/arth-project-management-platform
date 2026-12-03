
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task


# ==========================================
# 1. AUTHORIZATION ACTIONS
# ==========================================

VIEW_PROJECT = "view_project"
UPDATE_PROJECT = "update_project"
DELETE_PROJECT = "delete_project"

CREATE_TASK = "create_task"
UPDATE_TASK = "update_task"
DELETE_TASK = "delete_task"
COMPLETE_TASK = "complete_task"


VALID_ACTIONS = {
    VIEW_PROJECT,
    UPDATE_PROJECT,
    DELETE_PROJECT,
    CREATE_TASK,
    UPDATE_TASK,
    DELETE_TASK,
    COMPLETE_TASK
}


# ==========================================
# 2. DENY ACCESS
# ==========================================

def deny_access():
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to perform this action"
    )


# ==========================================
# 3. GET PROJECT MEMBERSHIP
# ==========================================

def get_project_membership(
    db: Session,
    project_id: int,
    user_id: int
):
    return db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id
    ).first()


# ==========================================
# 4. CENTRALIZED PBAC ENGINE
# ==========================================

def authorize(
    db: Session,
    user: User,
    action: str,
    resource
) -> bool:

    if action not in VALID_ACTIONS:
        raise ValueError(
            f"Unknown authorization action: {action}"
        )

    # Identify the project associated with the resource
    if isinstance(resource, Project):
        project = resource

    elif isinstance(resource, Task):
        project = db.query(Project).filter(
            Project.id == resource.project_id
        ).first()

        if project is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )

    else:
        raise TypeError("Unsupported authorization resource")

    # Check project ownership
    is_owner = project.owner_id == user.id

    # Check project membership
    membership = get_project_membership(
        db=db,
        project_id=project.id,
        user_id=user.id
    )

    is_member = membership is not None

    # ======================================
    # POLICY 1: PROJECT VISIBILITY
    # ======================================

    if action == VIEW_PROJECT:
        if is_member:
            return True

        deny_access()

    # ======================================
    # POLICY 2: PROJECT UPDATE
    # ======================================

    if action == UPDATE_PROJECT:
        if is_owner:
            return True

        deny_access()

    # ======================================
    # POLICY 3: PROJECT DELETE
    # ======================================

    if action == DELETE_PROJECT:
        if is_owner:
            return True

        deny_access()

    # ======================================
    # POLICY 4: TASK CREATION
    # ======================================

    if action == CREATE_TASK:
        if is_member:
            return True

        deny_access()

    # ======================================
    # POLICY 5: TASK UPDATE
    # ======================================

    if action == UPDATE_TASK:
        if not isinstance(resource, Task):
            deny_access()

        if (
            resource.created_by == user.id
            or resource.assigned_to == user.id
        ):
            return True

        deny_access()

    # ======================================
    # POLICY 6: TASK DELETE
    # ======================================

    if action == DELETE_TASK:
        if (
            is_owner
            and isinstance(resource, Task)
            and resource.status.lower() == "todo"
        ):
            return True

        deny_access()

    # ======================================
    # POLICY 7: TASK COMPLETION
    # ======================================

    if action == COMPLETE_TASK:
        if not isinstance(resource, Task):
            deny_access()

        has_assignee = resource.assigned_to is not None
        has_title = bool((resource.title or "").strip())
        has_description = bool(
            (resource.description or "").strip()
        )

        if (
            has_assignee
            and has_title
            and has_description
        ):
            return True

        deny_access()

    deny_access()
