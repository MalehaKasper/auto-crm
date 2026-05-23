from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.auth.dependencies import require_permission
from app.auth.hashing import hash_password
from app.models.crm_staff import CrmStaffUser, CrmRole
from app.schemas.staff_users import StaffUserRead, StaffUserCreate, StaffUserUpdate

router = APIRouter()


@router.get("", response_model=List[StaffUserRead])
def list_staff(
    _=Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    return db.query(CrmStaffUser).all()


@router.post("", response_model=StaffUserRead, status_code=201)
def create_staff(
    body: StaffUserCreate,
    _=Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    if not db.query(CrmRole).filter(CrmRole.id == body.role_id).first():
        raise HTTPException(status_code=422, detail="Role not found")
    if db.query(CrmStaffUser).filter(CrmStaffUser.login == body.login).first():
        raise HTTPException(status_code=409, detail="Login already in use")
    user = CrmStaffUser(
        login=body.login,
        name=body.name,
        role_id=body.role_id,
        hashed_password=hash_password(body.password),
        must_change_password=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.patch("/{user_id}", response_model=StaffUserRead)
def update_staff(
    user_id: int,
    body: StaffUserUpdate,
    _=Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    user = db.query(CrmStaffUser).filter(CrmStaffUser.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Staff user not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/{user_id}", status_code=204)
def delete_staff(
    user_id: int,
    _=Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    user = db.query(CrmStaffUser).filter(CrmStaffUser.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Staff user not found")
    db.delete(user)
    db.commit()
