# Import all ORM models here so that SQLAlchemy's metadata registry is
# populated before alembic or create_all() is called.
from app.database.base_class import Base  # noqa: F401
from app.features.users.models import User  # noqa: F401
from app.features.scanner.models import Scan, ScanArtifact  # noqa: F401
