
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db

from app.models.user import User
from app.models.project import Project
from app.models.task import Task

from app.services.authorization import (
    authorize,
)


oauth2_scheme = HTTPBearer()


# ==========================================
# 1. JWT AUTHENTICATION
# ==========================================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm]
        )

        user_id = payload.get("sub")

        if user_id is None:
            raise credentials_exception

        user_id = int(user_id)

    except (JWTError, ValueError, TypeError):
        raise credentials_exception

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if user is None:
        raise credentials_exception

    return user


# ==========================================
# 2. PROJECT AUTHORIZATION DEPENDENCY
# ==========================================

def require_project_permission(action: str):

    def permission_dependency(
        project_id: int,
        db: Session = Depends(get_db),
        current_user: User = Depends(get_current_user)
    ):

        project = db.query(Project).filter(
            Project.id == project_id
        ).first()

        if project is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Project not found"
            )

        authorize(
            db=db,
            user=current_user,
            action=action,
            resource=project
        )

        return project

    return permission_dependency


# ==========================================
# 3. TASK AUTHORIZATION DEPENDENCY
# ==========================================

def require_task_permission(action: str):

    def permission_dependency(
        task_id: int,
        db: Session = Depends(get_db),
        current_user: User = Depends(get_current_user)
    ):

        task = db.query(Task).filter(
            Task.id == task_id
        ).first()

        if task is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Task not found"
            )

        authorize(
            db=db,
            user=current_user,
            action=action,
            resource=task
        )

        return task

    return permission_dependency
