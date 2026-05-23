from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.crm_work_orders import CrmWorkOrder
from app.models.crm_employees import CrmEmployee

ALLOWED_TRANSITIONS = {
    "DRAFT": {"IN_PROGRESS"},
    "IN_PROGRESS": {"DRAFT", "READY_FOR_PAYMENT"},
    "READY_FOR_PAYMENT": {"IN_PROGRESS"},
    "CLOSED": set(),
}


def validate_transition(current: str, new: str):
    allowed = ALLOWED_TRANSITIONS.get(current, set())
    if new not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid transition: {current} → {new}. Allowed: {sorted(allowed) or 'none'}",
        )


def apply_status_change(work_order: CrmWorkOrder, new_status: str, current_user_id: int, db: Session):
    validate_transition(work_order.status, new_status)

    if new_status == "IN_PROGRESS" and work_order.status == "DRAFT":
        work_order.started_at = datetime.now(timezone.utc)

    if new_status == "READY_FOR_PAYMENT":
        _write_off_and_trigger_invoice(work_order, current_user_id, db)

    if new_status == "IN_PROGRESS" and work_order.status == "READY_FOR_PAYMENT":
        _reverse_write_off_and_cancel_invoice(work_order, current_user_id, db)

    work_order.status = new_status


def _write_off_and_trigger_invoice(work_order: CrmWorkOrder, current_user_id: int, db: Session):
    from app.services.invoices import create_invoice_from_work_order
    from app.services.inventory import write_off_work_order

    if work_order.invoice and work_order.invoice.status not in ("CANCELLED",):
        work_order.invoice.status = "CANCELLED"
        db.flush()

    write_off_work_order(work_order.id, current_user_id, db)
    create_invoice_from_work_order(work_order.id, db)


def _reverse_write_off_and_cancel_invoice(work_order: CrmWorkOrder, current_user_id: int, db: Session):
    from app.services.inventory import reverse_write_off

    reverse_write_off(work_order.id, current_user_id, db)
    if work_order.invoice and work_order.invoice.status not in ("CANCELLED",):
        work_order.invoice.status = "CANCELLED"
        db.flush()


def validate_employee_active(employee_id: int, db: Session):
    emp = db.query(CrmEmployee).filter(CrmEmployee.id == employee_id).first()
    if not emp:
        raise HTTPException(status_code=422, detail="Employee not found")
    if not emp.is_active:
        raise HTTPException(status_code=422, detail="Employee is not active")
