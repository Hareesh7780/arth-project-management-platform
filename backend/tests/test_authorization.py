
import pytest

from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.models.user import User
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task

from app.services.authorization import (
    authorize,
    VIEW_PROJECT,
    UPDATE_PROJECT,
    DELETE_PROJECT,
    CREATE_TASK,
    UPDATE_TASK,
    DELETE_TASK,
    COMPLETE_TASK
)


# Separate SQLite database for testing
engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)

TestingSessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


@pytest.fixture
def db():
    Base.metadata.create_all(bind=engine)

    session = TestingSessionLocal()

    owner = User(
        name="Owner",
        email="owner@test.com",
        password_hash="test_hash"
    )

    member = User(
        name="Member",
        email="member@test.com",
        password_hash="test_hash"
    )

    outsider = User(
        name="Outsider",
        email="outsider@test.com",
        password_hash="test_hash"
    )

    db_users = [owner, member, outsider]
    session.add_all(db_users)
    session.flush()

    project = Project(
        name="Test Project",
        description="Project for authorization tests",
        owner_id=owner.id
    )

    session.add(project)
    session.flush()

    membership = ProjectMember(
        project_id=project.id,
        user_id=member.id,
        role="member"
    )

    owner_membership = ProjectMember(
        project_id=project.id,
        user_id=owner.id,
        role="owner"
    )

    session.add_all([membership, owner_membership])
    session.flush()

    task = Task(
        title="Test Task",
        description="Authorization test task",
        status="todo",
        priority="medium",
        project_id=project.id,
        assigned_to=member.id,
        created_by=owner.id
    )

    session.add(task)
    session.commit()

    yield {
        "db": session,
        "owner": owner,
        "member": member,
        "outsider": outsider,
        "project": project,
        "task": task
    }

    session.close()
    Base.metadata.drop_all(bind=engine)


# ==========================================
# POLICY 1: PROJECT VISIBILITY
# ==========================================

def test_project_member_can_view_project(db):

    assert authorize(
        db["db"],
        db["member"],
        VIEW_PROJECT,
        db["project"]
    ) is True


def test_non_member_cannot_view_project(db):

    with pytest.raises(HTTPException) as error:
        authorize(
            db["db"],
            db["outsider"],
            VIEW_PROJECT,
            db["project"]
        )

    assert error.value.status_code == 403


# ==========================================
# POLICY 2: PROJECT UPDATE
# ==========================================

def test_owner_can_update_project(db):

    assert authorize(
        db["db"],
        db["owner"],
        UPDATE_PROJECT,
        db["project"]
    ) is True


def test_member_cannot_update_project(db):

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["member"],
            UPDATE_PROJECT,
            db["project"]
        )


# ==========================================
# POLICY 3: PROJECT DELETE
# ==========================================

def test_owner_can_delete_project(db):

    assert authorize(
        db["db"],
        db["owner"],
        DELETE_PROJECT,
        db["project"]
    ) is True


def test_member_cannot_delete_project(db):

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["member"],
            DELETE_PROJECT,
            db["project"]
        )


# ==========================================
# POLICY 4: TASK CREATION
# ==========================================

def test_project_member_can_create_task(db):

    assert authorize(
        db["db"],
        db["member"],
        CREATE_TASK,
        db["project"]
    ) is True


def test_non_member_cannot_create_task(db):

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["outsider"],
            CREATE_TASK,
            db["project"]
        )


# ==========================================
# POLICY 5: TASK UPDATE
# ==========================================

def test_task_creator_can_update_task(db):

    assert authorize(
        db["db"],
        db["owner"],
        UPDATE_TASK,
        db["task"]
    ) is True


def test_assignee_can_update_task(db):

    assert authorize(
        db["db"],
        db["member"],
        UPDATE_TASK,
        db["task"]
    ) is True


def test_unrelated_user_cannot_update_task(db):

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["outsider"],
            UPDATE_TASK,
            db["task"]
        )


# ==========================================
# POLICY 6: TASK DELETE
# ==========================================

def test_owner_can_delete_todo_task(db):

    assert authorize(
        db["db"],
        db["owner"],
        DELETE_TASK,
        db["task"]
    ) is True


def test_member_cannot_delete_todo_task(db):

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["member"],
            DELETE_TASK,
            db["task"]
        )


def test_owner_cannot_delete_completed_task(db):

    db["task"].status = "completed"
    db["db"].commit()

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["owner"],
            DELETE_TASK,
            db["task"]
        )


# ==========================================
# POLICY 7: TASK COMPLETION
# ==========================================

def test_assigned_task_can_be_completed(db):

    assert authorize(
        db["db"],
        db["member"],
        COMPLETE_TASK,
        db["task"]
    ) is True


def test_unassigned_task_cannot_be_completed(db):

    db["task"].assigned_to = None
    db["db"].commit()

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["member"],
            COMPLETE_TASK,
            db["task"]
        )


def test_task_with_empty_title_cannot_be_completed(db):

    db["task"].title = "   "
    db["db"].commit()

    with pytest.raises(HTTPException):
        authorize(
            db["db"],
            db["member"],
            COMPLETE_TASK,
            db["task"]
        )
