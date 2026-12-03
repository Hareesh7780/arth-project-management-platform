
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.auth import UserRegister
from app.authorization.password import (
    hash_password,
    verify_password
)
from app.authorization.jwt import create_access_token


def register_user(db: Session, user_data: UserRegister):
    # Check whether email already exists
    existing_user = db.query(User).filter(
        User.email == user_data.email
    ).first()

    if existing_user:
        return None

    # Hash the password
    hashed_password = hash_password(user_data.password)

    # Create new user
    new_user = User(
        name=user_data.name,
        email=user_data.email,
        password_hash=hashed_password
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user


def authenticate_user(
    db: Session,
    email: str,
    password: str
):
    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        return None

    if not verify_password(password, user.password_hash):
        return None

    return user


def create_user_token(user: User):
    access_token = create_access_token(
        data={"sub": str(user.id)}
    )

    return access_token
