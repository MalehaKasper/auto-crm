from decimal import Decimal
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_parts import CrmPart, CrmPartAnalog
from app.models.crm_inventory import CrmInventoryItem
from app.models.crm_warehouses import CrmWarehouse
from app.schemas.parts import PartCreate, PartUpdate, PartResponse, PartAnalogResponse, StockByWarehouseResponse

router = APIRouter()


def _build_part_response(part: CrmPart, db: Session) -> PartResponse:
    total_available = db.query(
        func.sum(CrmInventoryItem.quantity - CrmInventoryItem.reserved_quantity)
    ).filter(CrmInventoryItem.part_id == part.id).scalar() or Decimal("0")
    low_stock = total_available < part.min_quantity
    r = PartResponse.model_validate(part)
    r.low_stock = low_stock
    return r


@router.get("", response_model=List[PartResponse])
def list_parts(
    q: Optional[str] = Query(None),
    active_only: bool = Query(True),
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    query = db.query(CrmPart)
    if active_only:
        query = query.filter(CrmPart.is_active == True)  # noqa: E712
    if q:
        query = query.filter(
            (CrmPart.name.ilike(f"%{q}%")) | (CrmPart.part_number.ilike(f"%{q}%"))
        )
    parts = query.order_by(CrmPart.name).all()
    return [_build_part_response(p, db) for p in parts]


@router.post("", response_model=PartResponse, status_code=201)
def create_part(
    body: PartCreate,
    _=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    existing = db.query(CrmPart).filter(CrmPart.part_number == body.part_number).first()
    if existing:
        raise HTTPException(status_code=409, detail="Part number already exists")
    part = CrmPart(**body.model_dump())
    db.add(part)
    db.commit()
    db.refresh(part)
    return _build_part_response(part, db)


@router.get("/{part_id}", response_model=PartResponse)
def get_part(
    part_id: int,
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    part = db.query(CrmPart).filter(CrmPart.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")
    return _build_part_response(part, db)


@router.patch("/{part_id}", response_model=PartResponse)
def update_part(
    part_id: int,
    body: PartUpdate,
    _=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    part = db.query(CrmPart).filter(CrmPart.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")
    if body.part_number and body.part_number != part.part_number:
        if db.query(CrmPart).filter(CrmPart.part_number == body.part_number).first():
            raise HTTPException(status_code=409, detail="Part number already exists")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(part, field, value)
    db.commit()
    db.refresh(part)
    return _build_part_response(part, db)


@router.get("/{part_id}/stock", response_model=List[StockByWarehouseResponse])
def get_part_stock(
    part_id: int,
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    part = db.query(CrmPart).filter(CrmPart.id == part_id).first()
    if not part:
        raise HTTPException(status_code=404, detail="Part not found")
    items = db.query(CrmInventoryItem).filter(CrmInventoryItem.part_id == part_id).all()
    result = []
    for item in items:
        wh = db.query(CrmWarehouse).filter(CrmWarehouse.id == item.warehouse_id).first()
        result.append(StockByWarehouseResponse(
            warehouse_id=item.warehouse_id,
            warehouse_name=wh.name if wh else "Unknown",
            quantity=item.quantity,
            reserved_quantity=item.reserved_quantity,
            available_quantity=item.quantity - item.reserved_quantity,
        ))
    return result


@router.get("/{part_id}/analogs", response_model=List[PartAnalogResponse])
def get_part_analogs(
    part_id: int,
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    analogs = db.query(CrmPartAnalog).filter(
        (CrmPartAnalog.part_id == part_id) | (CrmPartAnalog.analog_part_id == part_id)
    ).all()
    result = []
    for analog in analogs:
        part_a = db.query(CrmPart).filter(CrmPart.id == analog.part_id).first()
        part_b = db.query(CrmPart).filter(CrmPart.id == analog.analog_part_id).first()
        r = PartAnalogResponse.model_validate(analog)
        r.part_name = part_a.name if part_a else None
        r.analog_part_name = part_b.name if part_b else None
        result.append(r)
    return result


@router.post("/{part_id}/analogs", response_model=PartAnalogResponse, status_code=201)
def add_analog(
    part_id: int,
    body: dict,
    _=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    analog_part_id = body.get("analog_part_id")
    if not analog_part_id:
        raise HTTPException(status_code=422, detail="analog_part_id required")
    if part_id == analog_part_id:
        raise HTTPException(status_code=422, detail="A part cannot be its own analog")
    existing = db.query(CrmPartAnalog).filter(
        ((CrmPartAnalog.part_id == part_id) & (CrmPartAnalog.analog_part_id == analog_part_id)) |
        ((CrmPartAnalog.part_id == analog_part_id) & (CrmPartAnalog.analog_part_id == part_id))
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="Analog pair already exists")
    analog = CrmPartAnalog(part_id=part_id, analog_part_id=analog_part_id)
    db.add(analog)
    db.commit()
    db.refresh(analog)
    part_a = db.query(CrmPart).filter(CrmPart.id == analog.part_id).first()
    part_b = db.query(CrmPart).filter(CrmPart.id == analog.analog_part_id).first()
    r = PartAnalogResponse.model_validate(analog)
    r.part_name = part_a.name if part_a else None
    r.analog_part_name = part_b.name if part_b else None
    return r


@router.delete("/{part_id}/analogs/{analog_id}", status_code=204)
def remove_analog(
    part_id: int,
    analog_id: int,
    _=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    analog = db.query(CrmPartAnalog).filter(
        CrmPartAnalog.id == analog_id,
        (CrmPartAnalog.part_id == part_id) | (CrmPartAnalog.analog_part_id == part_id)
    ).first()
    if not analog:
        raise HTTPException(status_code=404, detail="Analog not found")
    db.delete(analog)
    db.commit()
