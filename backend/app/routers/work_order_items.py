from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_work_orders import CrmWorkOrder, CrmWorkOrderItem
from app.schemas.work_orders import WorkOrderItemRead, WorkOrderItemCreate, WorkOrderItemUpdate

router = APIRouter()

MUTABLE_STATUSES = {"DRAFT", "IN_PROGRESS"}


def _assert_mutable(wo: CrmWorkOrder):
    if wo.status not in MUTABLE_STATUSES:
        raise HTTPException(status_code=422, detail=f"Cannot modify items on a {wo.status} work order")


@router.post("/{wo_id}/items", response_model=WorkOrderItemRead, status_code=201)
def add_item(
    wo_id: int,
    body: WorkOrderItemCreate,
    current_user=Depends(require_permission("workorders:write")),
    db: Session = Depends(get_db),
):
    wo = db.query(CrmWorkOrder).filter(CrmWorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")
    _assert_mutable(wo)
    item = CrmWorkOrderItem(work_order_id=wo_id, **body.model_dump())
    db.add(item)
    db.flush()

    if body.item_type == "PART" and body.part_id and body.warehouse_id:
        from app.services.inventory import reserve_stock
        reserve_stock(body.part_id, body.warehouse_id, Decimal(str(body.quantity)), item.id, current_user.id, db)

    db.commit()
    db.refresh(item)
    return item


@router.patch("/{wo_id}/items/{item_id}", response_model=WorkOrderItemRead)
def update_item(
    wo_id: int,
    item_id: int,
    body: WorkOrderItemUpdate,
    current_user=Depends(require_permission("workorders:write")),
    db: Session = Depends(get_db),
):
    wo = db.query(CrmWorkOrder).filter(CrmWorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")
    _assert_mutable(wo)
    item = db.query(CrmWorkOrderItem).filter(CrmWorkOrderItem.id == item_id, CrmWorkOrderItem.work_order_id == wo_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    # If PART item quantity is changing, adjust reservation
    if item.item_type == "PART" and item.part_id and item.warehouse_id and body.quantity is not None and body.quantity != item.quantity:
        from app.services.inventory import release_reservation, reserve_stock
        release_reservation(item.id, current_user.id, db)
        reserve_stock(item.part_id, item.warehouse_id, Decimal(str(body.quantity)), item.id, current_user.id, db)

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{wo_id}/items/{item_id}", status_code=204)
def delete_item(
    wo_id: int,
    item_id: int,
    current_user=Depends(require_permission("workorders:write")),
    db: Session = Depends(get_db),
):
    wo = db.query(CrmWorkOrder).filter(CrmWorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")
    _assert_mutable(wo)
    item = db.query(CrmWorkOrderItem).filter(CrmWorkOrderItem.id == item_id, CrmWorkOrderItem.work_order_id == wo_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    if item.item_type == "PART" and item.part_id and item.warehouse_id:
        from app.services.inventory import release_reservation
        release_reservation(item.id, current_user.id, db)

    db.delete(item)
    db.commit()
