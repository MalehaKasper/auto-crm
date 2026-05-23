from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import get_current_staff, require_permission
from app.models.crm_staff import CrmStaffUser
from app.models.crm_settings import CrmCompanySettings
from app.schemas.settings import CompanySettingsRead, CompanySettingsUpdate

router = APIRouter()


@router.get("", response_model=CompanySettingsRead)
def get_settings(
    _: CrmStaffUser = Depends(get_current_staff),
    db: Session = Depends(get_db),
):
    row = db.query(CrmCompanySettings).first()
    if not row:
        raise HTTPException(status_code=404, detail="Settings not found")
    return row


@router.patch("", response_model=CompanySettingsRead)
def update_settings(
    body: CompanySettingsUpdate,
    _: CrmStaffUser = Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    row = db.query(CrmCompanySettings).first()
    if not row:
        raise HTTPException(status_code=404, detail="Settings not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row
