from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_staff import CrmRole, CrmRolePermission, CrmStaffUser
from app.schemas.roles import RoleRead, RoleCreate, RolePermissionsUpdate

router = APIRouter()


def _role_to_read(role: CrmRole) -> RoleRead:
    return RoleRead(
        id=role.id,
        name=role.name,
        permissions=[p.permission for p in role.permissions],
        created_at=role.created_at,
    )


@router.get("", response_model=List[RoleRead])
def list_roles(
    _: CrmStaffUser = Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    return [_role_to_read(r) for r in db.query(CrmRole).all()]


@router.post("", response_model=RoleRead, status_code=201)
def create_role(
    body: RoleCreate,
    _: CrmStaffUser = Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    role = CrmRole(name=body.name)
    db.add(role)
    db.flush()
    for perm in body.permissions:
        db.add(CrmRolePermission(role_id=role.id, permission=perm))
    db.commit()
    db.refresh(role)
    return _role_to_read(role)


@router.put("/{role_id}/permissions", response_model=RoleRead)
def update_permissions(
    role_id: int,
    body: RolePermissionsUpdate,
    _: CrmStaffUser = Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    role = db.query(CrmRole).filter(CrmRole.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    db.query(CrmRolePermission).filter(CrmRolePermission.role_id == role_id).delete()
    for perm in body.permissions:
        db.add(CrmRolePermission(role_id=role_id, permission=perm))
    db.commit()
    db.refresh(role)
    return _role_to_read(role)


@router.delete("/{role_id}", status_code=204)
def delete_role(
    role_id: int,
    _: CrmStaffUser = Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    role = db.query(CrmRole).filter(CrmRole.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
    if role.staff_users:
        raise HTTPException(status_code=422, detail="Role has assigned users")
    db.delete(role)
    db.commit()
