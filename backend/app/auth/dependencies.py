from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.jwt import decode_token
from app.models.crm_staff import CrmStaffUser, CrmRolePermission

bearer = HTTPBearer()


def get_current_staff(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> CrmStaffUser:
    payload = decode_token(credentials.credentials)
    if not payload:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = db.query(CrmStaffUser).filter(CrmStaffUser.id == int(payload["sub"]), CrmStaffUser.is_active == True).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")
    return user


def require_permission(perm: str):
    def dependency(
        current_user: CrmStaffUser = Depends(get_current_staff),
        db: Session = Depends(get_db),
    ) -> CrmStaffUser:
        has_perm = db.query(CrmRolePermission).filter(
            CrmRolePermission.role_id == current_user.role_id,
            CrmRolePermission.permission == perm,
        ).first()
        if not has_perm:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=f"Permission required: {perm}")
        return current_user
    return dependency
