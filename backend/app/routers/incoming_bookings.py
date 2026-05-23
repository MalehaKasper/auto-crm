import time
from typing import List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth.dependencies import require_permission
from app.config import settings
from app.database import get_db
from app.models.crm_clients import CrmClientProfile
from app.models.crm_work_orders import CrmWorkOrder
from app.models.site_readonly import SiteBooking, SiteUser, SiteVehicle
from app.services.shadow_user import get_or_create_shadow_user

router = APIRouter()


class IncomingBookingResponse(BaseModel):
    id: str
    service_type: str
    status: str
    scheduled_at: Optional[str]
    notes: Optional[str]
    created_at: Optional[str]
    phone: Optional[str]
    client_name: Optional[str]
    vehicle_plate: Optional[str]
    vehicle_make: Optional[str]
    vehicle_model: Optional[str]
    vehicle_year: Optional[int]
    vehicle_id: Optional[str]
    work_order_id: Optional[int]

    class Config:
        from_attributes = True


def _format_booking(booking: SiteBooking, db: Session) -> IncomingBookingResponse:
    user: Optional[SiteUser] = booking.user if booking.user else None
    vehicle: Optional[SiteVehicle] = booking.vehicle if booking.vehicle else None

    wo = db.query(CrmWorkOrder).filter(
        CrmWorkOrder.source_booking_id == booking.id
    ).first()

    return IncomingBookingResponse(
        id=booking.id,
        service_type=booking.service_type,
        status=booking.status,
        scheduled_at=booking.scheduled_at.isoformat() if booking.scheduled_at else None,
        notes=booking.notes,
        created_at=booking.created_at.isoformat() if booking.created_at else None,
        phone=user.phone if user else None,
        client_name=user.name if user else None,
        vehicle_plate=vehicle.plate if vehicle else None,
        vehicle_make=vehicle.make if vehicle else None,
        vehicle_model=vehicle.model if vehicle else None,
        vehicle_year=vehicle.year if vehicle else None,
        vehicle_id=booking.vehicle_id,
        work_order_id=wo.id if wo else None,
    )


def _call_nestjs_status(booking_id: str, status: str, notes: Optional[str] = None):
    url = f"{settings.SITE_API_BASE_URL}/internal/bookings/{booking_id}/status"
    headers = {"x-internal-key": settings.INTERNAL_API_KEY, "Content-Type": "application/json"}
    payload = {"status": status}
    if notes:
        payload["notes"] = notes

    last_error: Optional[Exception] = None
    for attempt in range(3):
        try:
            resp = httpx.patch(url, json=payload, headers=headers, timeout=10)
            resp.raise_for_status()
            return
        except (httpx.HTTPError, httpx.RequestError) as e:
            last_error = e
            if attempt < 2:
                time.sleep(2 ** attempt)  # 1s, 2s

    raise HTTPException(status_code=502, detail=f"NestJS unreachable: {last_error}")


@router.get("", response_model=List[IncomingBookingResponse])
def list_incoming_bookings(
    status: Optional[str] = Query(None),
    _=Depends(require_permission("workorders:create")),
    db: Session = Depends(get_db),
):
    q = db.query(SiteBooking)
    if status:
        q = q.filter(SiteBooking.status == status.upper())
    bookings = q.order_by(SiteBooking.created_at.desc()).limit(200).all()
    return [_format_booking(b, db) for b in bookings]


@router.patch("/{booking_id}/confirm")
def confirm_booking(
    booking_id: str,
    _=Depends(require_permission("workorders:create")),
    db: Session = Depends(get_db),
):
    booking = db.query(SiteBooking).filter(SiteBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    _call_nestjs_status(booking_id, "CONFIRMED")
    return {"ok": True, "status": "CONFIRMED"}


@router.patch("/{booking_id}/cancel")
def cancel_booking(
    booking_id: str,
    notes: Optional[str] = Query(None),
    _=Depends(require_permission("workorders:create")),
    db: Session = Depends(get_db),
):
    booking = db.query(SiteBooking).filter(SiteBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    _call_nestjs_status(booking_id, "CANCELLED", notes)
    return {"ok": True, "status": "CANCELLED"}


@router.post("/{booking_id}/convert")
def convert_to_work_order(
    booking_id: str,
    _=Depends(require_permission("workorders:create")),
    db: Session = Depends(get_db),
):
    booking = db.query(SiteBooking).filter(SiteBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    existing_wo = db.query(CrmWorkOrder).filter(
        CrmWorkOrder.source_booking_id == booking_id
    ).first()
    if existing_wo:
        raise HTTPException(status_code=409, detail="Already converted", headers={"X-Work-Order-Id": str(existing_wo.id)})

    user: Optional[SiteUser] = booking.user
    vehicle: Optional[SiteVehicle] = booking.vehicle

    phone = user.phone if user else None

    # Ensure shadow user exists in site DB
    if phone:
        user_id = get_or_create_shadow_user(phone, db)
    else:
        user_id = None

    # Find or create crm_client_profile
    client: Optional[CrmClientProfile] = None
    if phone:
        client = db.query(CrmClientProfile).filter(CrmClientProfile.phone == phone).first()
    if client is None:
        client = CrmClientProfile(
            name=user.name or phone or "Клієнт",
            phone=phone,
            user_id=user_id,
        )
        db.add(client)
        db.flush()

    wo = CrmWorkOrder(
        client_id=client.id,
        vehicle_make=vehicle.make if vehicle else None,
        vehicle_model=vehicle.model if vehicle else None,
        vehicle_year=vehicle.year if vehicle else None,
        vehicle_plate=vehicle.plate if vehicle else None,
        notes=booking.notes,
        source_booking_id=booking_id,
    )
    db.add(wo)
    db.commit()
    db.refresh(wo)

    return {"work_order_id": wo.id}
