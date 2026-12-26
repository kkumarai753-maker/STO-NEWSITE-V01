"""Likes and views of reels."""

from alembic import op
import sqlalchemy as sa

revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "reel_stats",
        sa.Column("item_id", sa.String(24), sa.ForeignKey("content_items.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("likes", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("views", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade():
    op.drop_table("reel_stats")
