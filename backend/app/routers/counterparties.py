from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_counterparties import CrmCounterparty
from app.models.crm_purchase_orders import CrmPurchaseOrder
from app.schemas.counterparties import CounterpartyCreate, CounterpartyUpdate, CounterpartyResponse

router = APIRouter()


@router.get("", response_model=List[CounterpartyResponse])
def list_counterparties(
    q: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    _=Depends(require_permission("purchasing:read")),
    db: Session = Depends(get_db),
):
    query = db.query(CrmCounterparty).filter(CrmCounterparty.is_active == True)  # noqa: E712
    if type:
        query = query.filter(CrmCounterparty.type == type)
    if q:
        query = query.filter(
            (CrmCounterparty.name.ilike(f"%{q}%")) | (CrmCounterparty.edrpou.ilike(f"%{q}%"))
        )
    return query.order_by(CrmCounterparty.name).all()


@router.post("", response_model=CounterpartyResponse, status_code=201)
def create_counterparty(
    body: CounterpartyCreate,
    _=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    existing = db.query(CrmCounterparty).filter(CrmCounterparty.name == body.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Counterparty name already exists")
    cp = CrmCounterparty(**body.model_dump())
    db.add(cp)
    db.commit()
    db.refresh(cp)
    return cp


@router.get("/{cp_id}", response_model=CounterpartyResponse)
def get_counterparty(
    cp_id: int,
    _=Depends(require_permission("purchasing:read")),
    db: Session = Depends(get_db),
):
    cp = db.query(CrmCounterparty).filter(CrmCounterparty.id == cp_id).first()
    if not cp:
        raise HTTPException(status_code=404, detail="Counterparty not found")
    return cp


@router.patch("/{cp_id}", response_model=CounterpartyResponse)
def update_counterparty(
    cp_id: int,
    body: CounterpartyUpdate,
    _=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    cp = db.query(CrmCounterparty).filter(CrmCounterparty.id == cp_id).first()
    if not cp:
        raise HTTPException(status_code=404, detail="Counterparty not found")
    if body.name and body.name != cp.name:
        if db.query(CrmCounterparty).filter(CrmCounterparty.name == body.name).first():
            raise HTTPException(status_code=409, detail="Counterparty name already exists")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(cp, field, value)
    db.commit()
    db.refresh(cp)
    return cp


@router.delete("/{cp_id}", status_code=204)
def deactivate_counterparty(
    cp_id: int,
    _=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    cp = db.query(CrmCounterparty).filter(CrmCounterparty.id == cp_id).first()
    if not cp:
        raise HTTPException(status_code=404, detail="Counterparty not found")
    open_orders = db.query(CrmPurchaseOrder).filter(
        CrmPurchaseOrder.counterparty_id == cp_id,
        CrmPurchaseOrder.status == "DRAFT",
    ).count()
    if open_orders > 0:
        raise HTTPException(status_code=409, detail=f"Cannot deactivate: {open_orders} open purchase orders")
    cp.is_active = False
    db.commit()
