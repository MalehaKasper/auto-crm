from decimal import Decimal
from typing import List, Optional
from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission, get_current_staff
from app.models.crm_timesheet import CrmTimesheetEntry
from app.models.crm_employees import CrmEmployee
from app.schemas.timesheet import (
    TimesheetEntryCreate, TimesheetEntryUpdate, TimesheetApprovalRequest,
    BulkApproveRequest, TimesheetEntryResponse
)

router = APIRouter()

CAN_APPROVE = "timesheet:approve"


def _get_employee_for_user(staff_user_id: int, db: Session) -> Optional[CrmEmployee]:
    return db.query(CrmEmployee).filter(CrmEmployee.id == staff_user_id).first()


@router.get("", response_model=List[TimesheetEntryResponse])
def list_entries(
    employee_id: Optional[int] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[str] = Query(None),
    current_user=Depends(require_permission("timesheet:read")),
    db: Session = Depends(get_db),
):
    from app.models.crm_staff import CrmRolePermission
    can_approve = db.query(CrmRolePermission).filter(
        CrmRolePermission.role_id == current_user.role_id,
        CrmRolePermission.permission == CAN_APPROVE,
    ).first() is not None

    q = db.query(CrmTimesheetEntry)
    if not can_approve:
        # Scope to own entries only — find employee record matching staff user
        emp = db.query(CrmEmployee).filter(CrmEmployee.id == current_user.id).first()
        if emp:
            q = q.filter(CrmTimesheetEntry.employee_id == emp.id)
        else:
            return []
    else:
        if employee_id:
            q = q.filter(CrmTimesheetEntry.employee_id == employee_id)

    if date_from:
        q = q.filter(CrmTimesheetEntry.date >= date_from)
    if date_to:
        q = q.filter(CrmTimesheetEntry.date <= date_to)
    if status:
        q = q.filter(CrmTimesheetEntry.status == status)
    return q.order_by(CrmTimesheetEntry.date.desc()).all()


@router.post("", response_model=TimesheetEntryResponse, status_code=201)
def create_entry(
    body: TimesheetEntryCreate,
    current_user=Depends(require_permission("timesheet:write")),
    db: Session = Depends(get_db),
):
    from app.models.crm_staff import CrmRolePermission
    can_approve = db.query(CrmRolePermission).filter(
        CrmRolePermission.role_id == current_user.role_id,
        CrmRolePermission.permission == CAN_APPROVE,
    ).first() is not None

    if not can_approve and body.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot create timesheet entry for another employee")

    entry = CrmTimesheetEntry(**body.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.get("/{entry_id}", response_model=TimesheetEntryResponse)
def get_entry(
    entry_id: int,
    _=Depends(require_permission("timesheet:read")),
    db: Session = Depends(get_db),
):
    entry = db.query(CrmTimesheetEntry).filter(CrmTimesheetEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Timesheet entry not found")
    return entry


@router.patch("/{entry_id}", response_model=TimesheetEntryResponse)
def update_entry(
    entry_id: int,
    body: TimesheetEntryUpdate,
    current_user=Depends(require_permission("timesheet:write")),
    db: Session = Depends(get_db),
):
    entry = db.query(CrmTimesheetEntry).filter(CrmTimesheetEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Timesheet entry not found")
    if entry.status != "PENDING":
        raise HTTPException(status_code=409, detail="Only PENDING entries can be edited")
    if entry.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot edit another employee's timesheet entry")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(entry, field, value)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=204)
def delete_entry(
    entry_id: int,
    current_user=Depends(require_permission("timesheet:write")),
    db: Session = Depends(get_db),
):
    entry = db.query(CrmTimesheetEntry).filter(CrmTimesheetEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Timesheet entry not found")
    if entry.status != "PENDING":
        raise HTTPException(status_code=409, detail="Only PENDING entries can be deleted")
    if entry.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot delete another employee's timesheet entry")
    db.delete(entry)
    db.commit()


@router.post("/{entry_id}/approve", response_model=TimesheetEntryResponse)
def approve_entry(
    entry_id: int,
    body: TimesheetApprovalRequest,
    current_user=Depends(require_permission(CAN_APPROVE)),
    db: Session = Depends(get_db),
):
    entry = db.query(CrmTimesheetEntry).filter(CrmTimesheetEntry.id == entry_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Timesheet entry not found")
    if entry.status != "PENDING":
        raise HTTPException(status_code=409, detail="Only PENDING entries can be approved")
    if body.hours is not None and body.hours != entry.hours:
        entry.original_hours = entry.hours
        entry.hours = body.hours
    entry.status = "APPROVED"
    entry.approved_by = current_user.id
    entry.approved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(entry)
    return entry


@router.post("/bulk-approve", response_model=List[TimesheetEntryResponse])
def bulk_approve(
    body: BulkApproveRequest,
    current_user=Depends(require_permission(CAN_APPROVE)),
    db: Session = Depends(get_db),
):
    approved = []
    now = datetime.now(timezone.utc)
    for eid in body.entry_ids:
        entry = db.query(CrmTimesheetEntry).filter(CrmTimesheetEntry.id == eid).first()
        if not entry or entry.status != "PENDING":
            continue
        entry.status = "APPROVED"
        entry.approved_by = current_user.id
        entry.approved_at = now
        approved.append(entry)
    db.commit()
    return approved
