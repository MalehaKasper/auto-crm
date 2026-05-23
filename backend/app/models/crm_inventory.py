from sqlalchemy import Column, Integer, String, Numeric, DateTime, Text, ForeignKey, UniqueConstraint
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmInventoryItem(Base):
    __tablename__ = "crm_inventory_items"

    id = Column(Integer, primary_key=True)
    part_id = Column(Integer, ForeignKey("crm_parts.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("crm_warehouses.id"), nullable=False)
    quantity = Column(Numeric(10, 3), nullable=False, default=0)
    reserved_quantity = Column(Numeric(10, 3), nullable=False, default=0)

    __table_args__ = (
        UniqueConstraint("part_id", "warehouse_id", name="uq_inventory_part_warehouse"),
    )


class CrmInventoryTransaction(Base):
    __tablename__ = "crm_inventory_transactions"

    id = Column(Integer, primary_key=True)
    part_id = Column(Integer, ForeignKey("crm_parts.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("crm_warehouses.id"), nullable=False)
    # INCOME | RESERVATION | RELEASE | WRITE_OFF_WORK | WRITE_OFF_DEFECT |
    # WRITE_OFF_CONSUMPTION | WRITE_OFF_REVERSAL | ADJUSTMENT
    type = Column(String(30), nullable=False)
    quantity_delta = Column(Numeric(10, 3), nullable=False)
    reference_id = Column(Integer, nullable=True)  # work_order_item_id or purchase_order_item_id
    created_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    notes = Column(Text, nullable=True)
