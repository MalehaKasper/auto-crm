from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.auth.dependencies import get_current_staff
from app.auth.dependencies import require_permission
from app.models.crm_employees import CrmEmployee
from app.schemas.employees import EmployeeRead, EmployeeCreate, EmployeeUpdate

router = APIRouter()


@router.get("", response_model=List[EmployeeRead])
def list_employees(
    include_inactive: bool = Query(False),
    _=Depends(get_current_staff),
    db: Session = Depends(get_db),
):
    q = db.query(CrmEmployee)
    if not include_inactive:
        q = q.filter(CrmEmployee.is_active == True)
    return q.all()


@router.post("", response_model=EmployeeRead, status_code=201)
def create_employee(
    body: EmployeeCreate,
    _=Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    emp = CrmEmployee(**body.model_dump())
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return emp


@router.patch("/{emp_id}", response_model=EmployeeRead)
def update_employee(
    emp_id: int,
    body: EmployeeUpdate,
    _=Depends(require_permission("settings:write")),
    db: Session = Depends(get_db),
):
    emp = db.query(CrmEmployee).filter(CrmEmployee.id == emp_id).first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(emp, field, value)
    db.commit()
    db.refresh(emp)
    return emp
