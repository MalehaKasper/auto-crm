import secrets
from fastapi import APIRouter, Depends, HTTPException, status, Response, Cookie
from sqlalchemy.orm import Session
from typing import Optional
from app.database import get_db
from app.models.crm_staff import CrmStaffUser, CrmRolePermission
from app.auth.hashing import verify_password, hash_password
from app.auth.jwt import create_access_token, create_refresh_token, decode_token
from app.auth.dependencies import get_current_staff
from app.schemas.auth import LoginRequest, TokenResponse, ChangePasswordRequest
from app.config import settings

router = APIRouter()

REFRESH_COOKIE = "crm_refresh_token"


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user = db.query(CrmStaffUser).filter(CrmStaffUser.login == body.login, CrmStaffUser.is_active == True).first()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if user.is_sysadmin:
        if not body.key:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="sysadmin_key_required")
        if not secrets.compare_digest(body.key, settings.SYSADMIN_KEY):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    access = create_access_token(user.id, user.role_id, user.must_change_password)
    refresh = create_refresh_token(user.id)
    response.set_cookie(REFRESH_COOKIE, refresh, httponly=True, samesite="lax", max_age=30 * 86400)
    return TokenResponse(access_token=access, password_change_required=user.must_change_password)


@router.post("/refresh", response_model=TokenResponse)
def refresh(response: Response, crm_refresh_token: Optional[str] = Cookie(None), db: Session = Depends(get_db)):
    if not crm_refresh_token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="No refresh token")
    payload = decode_token(crm_refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
    user = db.query(CrmStaffUser).filter(CrmStaffUser.id == int(payload["sub"]), CrmStaffUser.is_active == True).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    access = create_access_token(user.id, user.role_id, user.must_change_password)
    new_refresh = create_refresh_token(user.id)
    response.set_cookie(REFRESH_COOKIE, new_refresh, httponly=True, samesite="lax", max_age=30 * 86400)
    return TokenResponse(access_token=access, password_change_required=user.must_change_password)


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(REFRESH_COOKIE)
    return {"ok": True}


@router.get("/me")
def get_me(current_user: CrmStaffUser = Depends(get_current_staff), db: Session = Depends(get_db)):
    perms = db.query(CrmRolePermission).filter(CrmRolePermission.role_id == current_user.role_id).all()
    return {
        "id": current_user.id,
        "name": current_user.name,
        "login": current_user.login,
        "role_name": current_user.role.name if current_user.role else None,
        "permissions": [p.permission for p in perms],
    }


@router.post("/change-password")
def change_password(
    body: ChangePasswordRequest,
    current_user: CrmStaffUser = Depends(get_current_staff),
    db: Session = Depends(get_db),
):
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    current_user.hashed_password = hash_password(body.new_password)
    current_user.must_change_password = False
    db.commit()
    return {"ok": True}
