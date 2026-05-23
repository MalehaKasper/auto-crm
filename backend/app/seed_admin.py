"""
Run: PYTHONPATH=. python -m app.seed_admin
Creates the first admin staff user with all permissions if no staff users exist.
"""
import sys
from app.database import SessionLocal
from app.models.crm_staff import CrmStaffUser, CrmRole, CrmRolePermission
from app.auth.hashing import hash_password
from app.config import settings

ALL_PERMISSIONS = [
    "workorders:read", "workorders:create", "workorders:write",
    "invoices:read", "invoices:write",
    "cash:open_session", "cash:close_session", "cash:manage_transactions",
    "clients:read", "clients:write",
    "settings:write",
    "inventory:read", "inventory:write",
    "purchasing:read", "purchasing:write",
    "timesheet:read", "timesheet:write", "timesheet:approve",
    "expenses:read", "expenses:write",
    "budget:read", "budget:write",
    "catalog:listings:read", "catalog:listings:write",
    "catalog:inquiries:read", "catalog:inquiries:manage",
    "reports:financial", "reports:operations",
    "notes:read", "notes:write", "notes:manage",
]


def seed():
    db = SessionLocal()
    try:
        if db.query(CrmStaffUser).first():
            print("Staff users already exist. Skipping seed.")
            return

        if not settings.FIRST_ADMIN_LOGIN or not settings.FIRST_ADMIN_PASSWORD:
            print("ERROR: Set FIRST_ADMIN_LOGIN and FIRST_ADMIN_PASSWORD in .env")
            sys.exit(1)

        role = CrmRole(name="Admin")
        db.add(role)
        db.flush()

        for perm in ALL_PERMISSIONS:
            db.add(CrmRolePermission(role_id=role.id, permission=perm))

        user = CrmStaffUser(
            login=settings.FIRST_ADMIN_LOGIN,
            name="Admin",
            role_id=role.id,
            hashed_password=hash_password(settings.FIRST_ADMIN_PASSWORD),
            is_sysadmin=True,
            must_change_password=False,
        )
        db.add(user)
        db.commit()
        print(f"Sysadmin created: {settings.FIRST_ADMIN_LOGIN}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
