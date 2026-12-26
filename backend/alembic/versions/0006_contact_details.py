"""Extra answers of a form submission (e.g. the feedback form's rating and consent)."""

from alembic import op
import sqlalchemy as sa

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("contact_submissions", sa.Column("details", sa.JSON(), nullable=True))


def downgrade():
    op.drop_column("contact_submissions", "details")
