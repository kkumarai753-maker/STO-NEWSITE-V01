"""Store CVs in the database (career_resumes) instead of a disk folder, so the
API can run on serverless hosts such as Vercel where the disk is temporary."""

from alembic import op
import sqlalchemy as sa

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "career_resumes",
        sa.Column("key", sa.String(80), primary_key=True),
        sa.Column("data", sa.LargeBinary(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )


def downgrade():
    op.drop_table("career_resumes")
