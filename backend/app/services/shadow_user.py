import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.models.site_readonly import SiteUser


def get_or_create_shadow_user(phone: str, db: Session) -> str:
    """Look up site users by phone. Create a SHADOW user if not found. Returns user id (UUID string)."""
    existing = db.query(SiteUser).filter(SiteUser.phone == phone).first()
    if existing:
        return existing.id

    now = datetime.now(timezone.utc)
    shadow = SiteUser(
        id=str(uuid.uuid4()),
        phone=phone,
        status="SHADOW",
        created_at=now,
        updated_at=now,
    )
    db.add(shadow)
    try:
        db.flush()
        return shadow.id
    except IntegrityError:
        db.rollback()
        found = db.query(SiteUser).filter(SiteUser.phone == phone).first()
        if found:
            return found.id
        raise
