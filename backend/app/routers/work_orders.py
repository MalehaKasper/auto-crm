import logging
import time
from datetime import datetime, timezone
from typing import List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.auth.dependencies import require_permission, get_current_staff
from app.config import settings
from app.database import get_db
from app.models.crm_work_orders import CrmWorkOrder
from app.models.site_readonly import SiteBooking
from app.schemas.work_orders import WorkOrderRead, WorkOrderCreate, WorkOrderUpdate
from app.services.work_orders import apply_status_change, validate_employee_active

logger = logging.getLogger(__name__)

router = APIRouter()

EDITABLE_STATUSES = {"DRAFT", "IN_PROGRESS"}


def _writeback_service_record(wo: CrmWorkOrder, db: Session) -> Optional[str]:
    """Call NestJS to write service record. Returns warning key on failure, None on success."""
    if not wo.source_booking_id:
        return None

    booking = db.query(SiteBooking).filter(SiteBooking.id == wo.source_booking_id).first()
    if not booking:
        return None

    vehicle_id = booking.vehicle_id
    items_summary = ", ".join(i.name for i in wo.items) if wo.items else wo.notes or "Роботи виконані"
    payload = {
        "vehicleId": vehicle_id,
        "bookingId": wo.source_booking_id,
        "serviceType": booking.service_type,
        "description": items_summary,
        "performedAt": datetime.now(timezone.utc).isoformat(),
    }
    if wo.vehicle_plate:
        pass  # vehicle already identified by vehicleId

    url = f"{settings.SITE_API_BASE_URL}/internal/service-records"
    headers = {"x-internal-key": settings.INTERNAL_API_KEY, "Content-Type": "application/json"}

    for attempt in range(3):
        try:
            resp = httpx.post(url, json=payload, headers=headers, timeout=10)
            resp.raise_for_status()
            return None
        except (httpx.HTTPError, httpx.RequestError) as e:
            logger.error("Service record writeback attempt %d failed: %s", attempt + 1, e)
            if attempt < 2:
                time.sleep(2 ** attempt)

    return "service_record_write_failed"


def _wo_to_read(wo: CrmWorkOrder) -> dict:
    return WorkOrderRead(
        **{c.key: getattr(wo, c.key) for c in wo.__table__.columns},
        items=wo.items,
        invoice_id=wo.invoice.id if wo.invoice else None,
    )


@router.get("", response_model=List[WorkOrderRead])
def list_work_orders(
    status: Optional[str] = Query(None),
    _=Depends(require_permission("workorders:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CrmWorkOrder)
    if status:
        q = q.filter(CrmWorkOrder.status == status)
    return [_wo_to_read(wo) for wo in q.order_by(CrmWorkOrder.created_at.desc()).all()]


@router.get("/{wo_id}", response_model=WorkOrderRead)
def get_work_order(
    wo_id: int,
    _=Depends(require_permission("workorders:read")),
    db: Session = Depends(get_db),
):
    wo = db.query(CrmWorkOrder).filter(CrmWorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")
    return _wo_to_read(wo)


@router.post("", response_model=WorkOrderRead, status_code=201)
def create_work_order(
    body: WorkOrderCreate,
    _=Depends(require_permission("workorders:create")),
    db: Session = Depends(get_db),
):
    if body.assigned_employee_id:
        validate_employee_active(body.assigned_employee_id, db)
    wo = CrmWorkOrder(**body.model_dump())
    db.add(wo)
    db.commit()
    db.refresh(wo)
    return _wo_to_read(wo)


@router.patch("/{wo_id}", response_model=WorkOrderRead)
def update_work_order(
    wo_id: int,
    body: WorkOrderUpdate,
    current_user=Depends(require_permission("workorders:write")),
    db: Session = Depends(get_db),
):
    wo = db.query(CrmWorkOrder).filter(CrmWorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")

    if body.assigned_employee_id is not None:
        validate_employee_active(body.assigned_employee_id, db)
        wo.assigned_employee_id = body.assigned_employee_id

    warning = None
    if body.status is not None:
        prev_status = wo.status
        apply_status_change(wo, body.status, current_user.id, db)
        if body.status == "READY_FOR_PAYMENT" and prev_status == "IN_PROGRESS":
            warning = _writeback_service_record(wo, db)

    for field in ("notes", "vehicle_make", "vehicle_model", "vehicle_year", "vehicle_plate"):
        val = getattr(body, field)
        if val is not None:
            setattr(wo, field, val)

    db.commit()
    db.refresh(wo)
    result = _wo_to_read(wo)
    if warning:
        result.warning = warning
    return result
