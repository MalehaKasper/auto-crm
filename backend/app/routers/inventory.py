from decimal import Decimal
from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_inventory import CrmInventoryItem, CrmInventoryTransaction
from app.schemas.inventory import InventoryItemResponse, TransactionResponse, AdjustmentCreate, ManualWriteOffCreate

router = APIRouter()


def _item_to_response(item: CrmInventoryItem) -> InventoryItemResponse:
    return InventoryItemResponse(
        id=item.id,
        part_id=item.part_id,
        warehouse_id=item.warehouse_id,
        quantity=item.quantity,
        reserved_quantity=item.reserved_quantity,
        available_quantity=item.quantity - item.reserved_quantity,
    )


@router.get("", response_model=List[InventoryItemResponse])
def list_inventory(
    part_id: Optional[int] = Query(None),
    warehouse_id: Optional[int] = Query(None),
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CrmInventoryItem)
    if part_id:
        q = q.filter(CrmInventoryItem.part_id == part_id)
    if warehouse_id:
        q = q.filter(CrmInventoryItem.warehouse_id == warehouse_id)
    return [_item_to_response(i) for i in q.all()]


@router.get("/low-stock", response_model=List[InventoryItemResponse])
def low_stock(
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    from app.models.crm_parts import CrmPart
    from sqlalchemy import text
    items = db.query(CrmInventoryItem).join(CrmPart, CrmPart.id == CrmInventoryItem.part_id).filter(
        (CrmInventoryItem.quantity - CrmInventoryItem.reserved_quantity) < CrmPart.min_quantity
    ).all()
    return [_item_to_response(i) for i in items]


@router.get("/transactions", response_model=List[TransactionResponse])
def list_transactions(
    part_id: Optional[int] = Query(None),
    warehouse_id: Optional[int] = Query(None),
    tx_type: Optional[str] = Query(None, alias="type"),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    _=Depends(require_permission("inventory:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CrmInventoryTransaction)
    if part_id:
        q = q.filter(CrmInventoryTransaction.part_id == part_id)
    if warehouse_id:
        q = q.filter(CrmInventoryTransaction.warehouse_id == warehouse_id)
    if tx_type:
        q = q.filter(CrmInventoryTransaction.type == tx_type)
    if date_from:
        q = q.filter(CrmInventoryTransaction.created_at >= date_from)
    if date_to:
        q = q.filter(CrmInventoryTransaction.created_at <= date_to)
    return q.order_by(CrmInventoryTransaction.created_at.desc()).all()


@router.post("/adjustments", response_model=TransactionResponse, status_code=201)
def create_adjustment(
    body: AdjustmentCreate,
    current_user=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    from app.services.inventory import get_or_create_inventory_item, create_transaction
    item = get_or_create_inventory_item(body.part_id, body.warehouse_id, db)
    new_qty = item.quantity + body.quantity_delta
    if new_qty < 0:
        raise HTTPException(status_code=409, detail=f"Adjustment would make quantity negative (current: {item.quantity})")
    tx = create_transaction(
        body.part_id, body.warehouse_id, "ADJUSTMENT", body.quantity_delta, current_user.id, db, notes=body.notes
    )
    db.commit()
    db.refresh(tx)
    return tx


@router.post("/write-offs", response_model=TransactionResponse, status_code=201)
def create_manual_write_off(
    body: ManualWriteOffCreate,
    current_user=Depends(require_permission("inventory:write")),
    db: Session = Depends(get_db),
):
    from app.services.inventory import get_or_create_inventory_item, create_transaction
    from app.services.expenses import create_expense_internal
    from app.models.crm_parts import CrmPart
    from datetime import date as date_type

    if body.type not in ("WRITE_OFF_DEFECT", "WRITE_OFF_CONSUMPTION"):
        raise HTTPException(status_code=422, detail="type must be WRITE_OFF_DEFECT or WRITE_OFF_CONSUMPTION")
    item = get_or_create_inventory_item(body.part_id, body.warehouse_id, db)
    if item.quantity < body.quantity:
        raise HTTPException(status_code=409, detail=f"Insufficient stock: {item.quantity} available")
    tx = create_transaction(
        body.part_id, body.warehouse_id, body.type, body.quantity, current_user.id, db, notes=body.notes
    )
    part = db.query(CrmPart).filter(CrmPart.id == body.part_id).first()
    if part:
        create_expense_internal(
            amount=part.cost_price * body.quantity,
            expense_date=date_type.today(),
            category_name="Закупівля",
            created_by=current_user.id,
            db=db,
            description=f"Списання ({body.type}): {part.name}",
            inventory_transaction_id=tx.id,
        )
    db.commit()
    db.refresh(tx)
    return tx
