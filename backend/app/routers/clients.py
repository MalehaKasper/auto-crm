from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.auth.dependencies import get_current_staff, require_permission
from app.models.crm_clients import CrmClientProfile
from app.models.crm_work_orders import CrmWorkOrder
from app.services.shadow_user import get_or_create_shadow_user
from app.schemas.clients import ClientProfileRead, ClientProfileCreate, ClientProfileUpdate

router = APIRouter()


def _apply_shadow_user(client: CrmClientProfile, db: Session):
    if client.phone and client.user_id is None:
        client.user_id = get_or_create_shadow_user(client.phone, db)


@router.get("", response_model=List[ClientProfileRead])
def list_clients(
    q: str = Query(""),
    _=Depends(require_permission("clients:read")),
    db: Session = Depends(get_db),
):
    query = db.query(CrmClientProfile)
    if q:
        pattern = f"%{q}%"
        query = query.filter(
            (CrmClientProfile.name.ilike(pattern)) | (CrmClientProfile.phone.ilike(pattern))
        )
    return query.limit(50).all()


@router.post("", response_model=ClientProfileRead, status_code=201)
def create_client(
    body: ClientProfileCreate,
    _=Depends(require_permission("clients:write")),
    db: Session = Depends(get_db),
):
    client = CrmClientProfile(**body.model_dump())
    db.add(client)
    db.flush()
    _apply_shadow_user(client, db)
    db.commit()
    db.refresh(client)
    return client


@router.patch("/{client_id}", response_model=ClientProfileRead)
def update_client(
    client_id: int,
    body: ClientProfileUpdate,
    _=Depends(require_permission("clients:write")),
    db: Session = Depends(get_db),
):
    client = db.query(CrmClientProfile).filter(CrmClientProfile.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(client, field, value)
    _apply_shadow_user(client, db)
    db.commit()
    db.refresh(client)
    return client


@router.get("/{client_id}/work-orders")
def client_work_orders(
    client_id: int,
    _=Depends(require_permission("clients:read")),
    db: Session = Depends(get_db),
):
    if not db.query(CrmClientProfile).filter(CrmClientProfile.id == client_id).first():
        raise HTTPException(status_code=404, detail="Client not found")
    orders = db.query(CrmWorkOrder).filter(CrmWorkOrder.client_id == client_id).all()
    return [
        {
            "id": o.id,
            "status": o.status,
            "vehicle_make": o.vehicle_make,
            "vehicle_model": o.vehicle_model,
            "created_at": o.created_at,
        }
        for o in orders
    ]
