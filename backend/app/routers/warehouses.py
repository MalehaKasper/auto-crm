from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_warehouses import CrmWarehouse
from app.models.crm_inventory import CrmInventoryItem
from app.schemas.warehouses import WarehouseCreate, WarehouseUpdate, WarehouseResponse

router = APIRouter()


@router.get("", response_model=List[WarehouseResponse])
def list_warehouses(
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    return db.query(CrmWarehouse).filter(CrmWarehouse.is_active == True).order_by(CrmWarehouse.name).all()  # noqa: E712


@router.post("", response_model=WarehouseResponse, status_code=201)
def create_warehouse(
    body: WarehouseCreate,
    _=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    existing = db.query(CrmWarehouse).filter(CrmWarehouse.name == body.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Warehouse name already exists")
    wh = CrmWarehouse(**body.model_dump())
    db.add(wh)
    db.commit()
    db.refresh(wh)
    return wh


@router.get("/{wh_id}", response_model=WarehouseResponse)
def get_warehouse(
    wh_id: int,
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    wh = db.query(CrmWarehouse).filter(CrmWarehouse.id == wh_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Warehouse not found")
    return wh


@router.patch("/{wh_id}", response_model=WarehouseResponse)
def update_warehouse(
    wh_id: int,
    body: WarehouseUpdate,
    _=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    wh = db.query(CrmWarehouse).filter(CrmWarehouse.id == wh_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Warehouse not found")
    if body.name and body.name != wh.name:
        existing = db.query(CrmWarehouse).filter(CrmWarehouse.name == body.name).first()
        if existing:
            raise HTTPException(status_code=409, detail="Warehouse name already exists")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(wh, field, value)
    db.commit()
    db.refresh(wh)
    return wh


@router.delete("/{wh_id}", status_code=204)
def deactivate_warehouse(
    wh_id: int,
    _=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    wh = db.query(CrmWarehouse).filter(CrmWarehouse.id == wh_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Warehouse not found")
    from sqlalchemy import func
    stock_count = db.query(CrmInventoryItem).filter(
        CrmInventoryItem.warehouse_id == wh_id,
        CrmInventoryItem.quantity > 0,
    ).count()
    if stock_count > 0:
        raise HTTPException(status_code=409, detail=f"Cannot deactivate: {stock_count} parts have stock in this warehouse")
    wh.is_active = False
    db.commit()
