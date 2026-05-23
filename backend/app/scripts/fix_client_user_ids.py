"""
One-off script: nullify crm_client_profiles.user_id values that don't match any users.id.
Run BEFORE the phase_2_3 Alembic migration.

Usage: PYTHONPATH=. python -m app.scripts.fix_client_user_ids
"""
from app.database import SessionLocal
from app.models.crm_clients import CrmClientProfile
from app.models.site_readonly import SiteUser


def run():
    db = SessionLocal()
    try:
        profiles_with_uid = db.query(CrmClientProfile).filter(CrmClientProfile.user_id.isnot(None)).all()
        if not profiles_with_uid:
            print("No profiles with user_id set. Nothing to do.")
            return

        valid_ids = {
            str(u.id)
            for u in db.query(SiteUser.id).all()
        }

        fixed = 0
        for profile in profiles_with_uid:
            if str(profile.user_id) not in valid_ids:
                profile.user_id = None
                fixed += 1

        db.commit()
        print(f"Fixed {fixed} profile(s) with invalid user_id.")
    finally:
        db.close()


if __name__ == "__main__":
    run()
