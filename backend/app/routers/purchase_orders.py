from decimal import Decimal
from typing import List, Optional
from datetime import date as date_type
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_purchase_orders import CrmPurchaseOrder, CrmPurchaseOrderItem
from app.schemas.purchase_orders import (
    PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseOrderResponse, PurchaseOrderDetailResponse
)

router = APIRouter()


@router.get("", response_model=List[PurchaseOrderDetailResponse])
def list_purchase_orders(
    status: Optional[str] = Query(None),
    counterparty_id: Optional[int] = Query(None),
    _=Depends(require_permission("purchasing:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CrmPurchaseOrder)
    if status:
        q = q.filter(CrmPurchaseOrder.status == status)
    if counterparty_id:
        q = q.filter(CrmPurchaseOrder.counterparty_id == counterparty_id)
    return q.order_by(CrmPurchaseOrder.created_at.desc()).all()


@router.post("", response_model=PurchaseOrderDetailResponse, status_code=201)
def create_purchase_order(
    body: PurchaseOrderCreate,
    current_user=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    if not body.items:
        raise HTTPException(status_code=422, detail="Purchase order must have at least one item")
    order = CrmPurchaseOrder(
        counterparty_id=body.counterparty_id,
        notes=body.notes,
        created_by=current_user.id,
    )
    db.add(order)
    db.flush()
    for item_data in body.items:
        db.add(CrmPurchaseOrderItem(order_id=order.id, **item_data.model_dump()))
    db.commit()
    db.refresh(order)
    return order


@router.get("/{order_id}", response_model=PurchaseOrderDetailResponse)
def get_purchase_order(
    order_id: int,
    _=Depends(require_permission("purchasing:read")),
    db: Session = Depends(get_db),
):
    order = db.query(CrmPurchaseOrder).filter(CrmPurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return order


@router.patch("/{order_id}", response_model=PurchaseOrderDetailResponse)
def update_purchase_order(
    order_id: int,
    body: PurchaseOrderUpdate,
    _=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    order = db.query(CrmPurchaseOrder).filter(CrmPurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if order.status != "DRAFT":
        raise HTTPException(status_code=409, detail="Can only edit DRAFT purchase orders")
    if body.notes is not None:
        order.notes = body.notes
    if body.items is not None:
        for old_item in order.items:
            db.delete(old_item)
        db.flush()
        for item_data in body.items:
            db.add(CrmPurchaseOrderItem(order_id=order.id, **item_data.model_dump()))
    db.commit()
    db.refresh(order)
    return order


@router.delete("/{order_id}", status_code=204)
def delete_purchase_order(
    order_id: int,
    _=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    order = db.query(CrmPurchaseOrder).filter(CrmPurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if order.status != "DRAFT":
        raise HTTPException(status_code=409, detail="Can only delete DRAFT purchase orders")
    db.delete(order)
    db.commit()


@router.post("/{order_id}/receive", response_model=PurchaseOrderDetailResponse)
def receive_purchase_order(
    order_id: int,
    current_user=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    from app.services.inventory import create_transaction
    from app.services.expenses import create_expense_internal

    order = db.query(CrmPurchaseOrder).filter(CrmPurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if order.status != "DRAFT":
        raise HTTPException(status_code=409, detail="Only DRAFT orders can be received")

    for item in order.items:
        tx = create_transaction(
            item.part_id,
            item.warehouse_id,
            "INCOME",
            item.quantity,
            current_user.id,
            db,
            reference_id=item.id,
        )
        from app.models.crm_parts import CrmPart
        part = db.query(CrmPart).filter(CrmPart.id == item.part_id).first()
        create_expense_internal(
            amount=item.unit_cost * item.quantity,
            expense_date=date_type.today(),
            category_name="Закупівля",
            created_by=current_user.id,
            db=db,
            description=f"Закупівля: {part.name if part else item.part_id} (замовлення #{order.id})",
            counterparty_id=order.counterparty_id,
            inventory_transaction_id=tx.id,
        )

    order.status = "RECEIVED"
    db.commit()
    db.refresh(order)
    return order


@router.post("/{order_id}/pay", response_model=PurchaseOrderDetailResponse)
def pay_purchase_order(
    order_id: int,
    _=Depends(require_permission("purchasing:write")),
    db: Session = Depends(get_db),
):
    order = db.query(CrmPurchaseOrder).filter(CrmPurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    if order.status != "RECEIVED":
        raise HTTPException(status_code=409, detail="Only RECEIVED orders can be marked as paid")
    order.status = "PAID"
    db.commit()
    db.refresh(order)
    return order
