from decimal import Decimal
from typing import Optional, List, Dict, Any
from datetime import date as date_type
from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.crm_inventory import CrmInventoryItem, CrmInventoryTransaction
from app.models.crm_parts import CrmPart, CrmPartAnalog
from app.models.crm_warehouses import CrmWarehouse


def get_or_create_inventory_item(part_id: int, warehouse_id: int, db: Session) -> CrmInventoryItem:
    item = (
        db.query(CrmInventoryItem)
        .filter(CrmInventoryItem.part_id == part_id, CrmInventoryItem.warehouse_id == warehouse_id)
        .with_for_update()
        .first()
    )
    if not item:
        item = CrmInventoryItem(part_id=part_id, warehouse_id=warehouse_id, quantity=Decimal("0"), reserved_quantity=Decimal("0"))
        db.add(item)
        db.flush()
    return item


def create_transaction(
    part_id: int,
    warehouse_id: int,
    tx_type: str,
    quantity_delta: Decimal,
    created_by: int,
    db: Session,
    reference_id: Optional[int] = None,
    notes: Optional[str] = None,
) -> CrmInventoryTransaction:
    item = get_or_create_inventory_item(part_id, warehouse_id, db)

    # Update counters based on transaction type
    if tx_type == "INCOME":
        item.quantity += quantity_delta
    elif tx_type == "RESERVATION":
        item.reserved_quantity += quantity_delta
    elif tx_type == "RELEASE":
        item.reserved_quantity -= quantity_delta
    elif tx_type == "WRITE_OFF_WORK":
        item.quantity -= quantity_delta
        item.reserved_quantity -= quantity_delta
    elif tx_type in ("WRITE_OFF_DEFECT", "WRITE_OFF_CONSUMPTION"):
        item.quantity -= quantity_delta
    elif tx_type == "WRITE_OFF_REVERSAL":
        item.quantity += quantity_delta
        item.reserved_quantity += quantity_delta
    elif tx_type == "ADJUSTMENT":
        item.quantity += quantity_delta  # delta can be negative

    tx = CrmInventoryTransaction(
        part_id=part_id,
        warehouse_id=warehouse_id,
        type=tx_type,
        quantity_delta=quantity_delta,
        reference_id=reference_id,
        created_by=created_by,
        notes=notes,
    )
    db.add(tx)
    db.flush()
    return tx


def reserve_stock(
    part_id: int,
    warehouse_id: int,
    quantity: Decimal,
    work_order_item_id: int,
    created_by: int,
    db: Session,
) -> CrmInventoryTransaction:
    item = get_or_create_inventory_item(part_id, warehouse_id, db)
    available = item.quantity - item.reserved_quantity
    if available < quantity:
        analogs = get_analog_suggestions(part_id, db)
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Insufficient stock",
                "available_quantity": float(available),
                "requested_quantity": float(quantity),
                "analogs": analogs,
            },
        )
    return create_transaction(part_id, warehouse_id, "RESERVATION", quantity, created_by, db, reference_id=work_order_item_id)


def release_reservation(work_order_item_id: int, created_by: int, db: Session):
    from app.models.crm_work_orders import CrmWorkOrderItem
    item = db.query(CrmWorkOrderItem).filter(CrmWorkOrderItem.id == work_order_item_id).first()
    if not item or not item.part_id or not item.warehouse_id:
        return
    create_transaction(item.part_id, item.warehouse_id, "RELEASE", item.quantity, created_by, db, reference_id=work_order_item_id)


def write_off_work_order(work_order_id: int, created_by: int, db: Session):
    from app.models.crm_work_orders import CrmWorkOrderItem
    from app.services.expenses import create_expense_internal

    items = (
        db.query(CrmWorkOrderItem)
        .filter(CrmWorkOrderItem.work_order_id == work_order_id, CrmWorkOrderItem.part_id.isnot(None))
        .all()
    )
    for item in items:
        tx = create_transaction(
            item.part_id,
            item.warehouse_id,
            "WRITE_OFF_WORK",
            item.quantity,
            created_by,
            db,
            reference_id=item.id,
        )
        part = db.query(CrmPart).filter(CrmPart.id == item.part_id).first()
        if part:
            amount = part.cost_price * item.quantity
            create_expense_internal(
                amount=amount,
                expense_date=date_type.today(),
                category_name="Закупівля",
                created_by=created_by,
                db=db,
                description=f"Списання запчастини: {part.name}",
                inventory_transaction_id=tx.id,
            )


def reverse_write_off(work_order_id: int, created_by: int, db: Session):
    from app.models.crm_work_orders import CrmWorkOrderItem
    from app.models.crm_expenses import CrmExpense
    from datetime import datetime, timezone

    items = (
        db.query(CrmWorkOrderItem)
        .filter(CrmWorkOrderItem.work_order_id == work_order_id, CrmWorkOrderItem.part_id.isnot(None))
        .all()
    )
    for item in items:
        # Find the WRITE_OFF_WORK transaction for this item
        tx = (
            db.query(CrmInventoryTransaction)
            .filter(
                CrmInventoryTransaction.reference_id == item.id,
                CrmInventoryTransaction.type == "WRITE_OFF_WORK",
            )
            .order_by(CrmInventoryTransaction.id.desc())
            .first()
        )
        if not tx:
            continue
        create_transaction(
            item.part_id,
            item.warehouse_id,
            "WRITE_OFF_REVERSAL",
            item.quantity,
            created_by,
            db,
            reference_id=item.id,
        )
        # Void linked expense
        expense = (
            db.query(CrmExpense)
            .filter(CrmExpense.inventory_transaction_id == tx.id, CrmExpense.voided_at.is_(None))
            .first()
        )
        if expense:
            expense.voided_at = datetime.now(timezone.utc)


def recalculate_stock(part_id: int, warehouse_id: int, db: Session):
    from sqlalchemy import case
    result = db.query(
        func.sum(
            case(
                (CrmInventoryTransaction.type.in_(["INCOME", "WRITE_OFF_REVERSAL"]), CrmInventoryTransaction.quantity_delta),
                (CrmInventoryTransaction.type.in_(["WRITE_OFF_WORK", "WRITE_OFF_DEFECT", "WRITE_OFF_CONSUMPTION"]), -CrmInventoryTransaction.quantity_delta),
                (CrmInventoryTransaction.type == "ADJUSTMENT", CrmInventoryTransaction.quantity_delta),
                else_=Decimal("0"),
            )
        ).label("quantity"),
        func.sum(
            case(
                (CrmInventoryTransaction.type == "RESERVATION", CrmInventoryTransaction.quantity_delta),
                (CrmInventoryTransaction.type.in_(["RELEASE", "WRITE_OFF_WORK", "WRITE_OFF_REVERSAL"]), -CrmInventoryTransaction.quantity_delta),
                else_=Decimal("0"),
            )
        ).label("reserved"),
    ).filter(
        CrmInventoryTransaction.part_id == part_id,
        CrmInventoryTransaction.warehouse_id == warehouse_id,
    ).first()

    item = get_or_create_inventory_item(part_id, warehouse_id, db)
    item.quantity = result.quantity or Decimal("0")
    item.reserved_quantity = result.reserved or Decimal("0")
    db.flush()


def get_analog_suggestions(part_id: int, db: Session) -> List[Dict[str, Any]]:
    analogs = db.query(CrmPartAnalog).filter(
        (CrmPartAnalog.part_id == part_id) | (CrmPartAnalog.analog_part_id == part_id)
    ).all()

    result = []
    for analog in analogs:
        aid = analog.analog_part_id if analog.part_id == part_id else analog.part_id
        part = db.query(CrmPart).filter(CrmPart.id == aid, CrmPart.is_active == True).first()  # noqa: E712
        if not part:
            continue
        stock_rows = db.query(CrmInventoryItem).filter(CrmInventoryItem.part_id == aid).all()
        for row in stock_rows:
            available = row.quantity - row.reserved_quantity
            if available > 0:
                warehouse = db.query(CrmWarehouse).filter(CrmWarehouse.id == row.warehouse_id).first()
                result.append({
                    "part_id": aid,
                    "part_name": part.name,
                    "part_number": part.part_number,
                    "warehouse_id": row.warehouse_id,
                    "warehouse_name": warehouse.name if warehouse else None,
                    "available_quantity": float(available),
                })
    return result
