
"""add project member roles and task creator

Revision ID: 547003f4131b
Revises: 9afa16a5ed97
Create Date: 2026-12-02 13:56:16.525590
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '547003f4131b'
down_revision: Union[str, Sequence[str], None] = '9afa16a5ed97'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add project member role
    op.add_column(
        'project_members',
        sa.Column(
            'role',
            sa.String(length=20),
            server_default='member',
            nullable=False
        )
    )

    # 2. Add created_by as nullable initially
    op.add_column(
        'tasks',
        sa.Column(
            'created_by',
            sa.Integer(),
            nullable=True
        )
    )

    # 3. Populate existing tasks using their project owner
    op.execute(
        sa.text("""
            UPDATE tasks
            SET created_by = projects.owner_id
            FROM projects
            WHERE tasks.project_id = projects.id
              AND tasks.created_by IS NULL
        """)
    )

    # 4. Make created_by mandatory after backfilling
    op.alter_column(
        'tasks',
        'created_by',
        existing_type=sa.Integer(),
        nullable=False
    )

    # 5. Create index
    op.create_index(
        'ix_tasks_created_by',
        'tasks',
        ['created_by'],
        unique=False
    )

    # 6. Create named foreign key
    op.create_foreign_key(
        'fk_tasks_created_by_users',
        'tasks',
        'users',
        ['created_by'],
        ['id']
    )


def downgrade() -> None:
    # Remove foreign key
    op.drop_constraint(
        'fk_tasks_created_by_users',
        'tasks',
        type_='foreignkey'
    )

    # Remove index
    op.drop_index(
        'ix_tasks_created_by',
        table_name='tasks'
    )

    # Remove created_by
    op.drop_column('tasks', 'created_by')

    # Remove role
    op.drop_column('project_members', 'role')
