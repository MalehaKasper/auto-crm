from sqlalchemy import Column, Integer, String, Numeric, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmPurchaseOrder(Base):
    __tablename__ = "crm_purchase_orders"

    id = Column(Integer, primary_key=True)
    counterparty_id = Column(Integer, ForeignKey("crm_counterparties.id"), nullable=False)
    status = Column(String(20), nullable=False, default="DRAFT")  # DRAFT | RECEIVED | PAID
    notes = Column(Text, nullable=True)
    created_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    items = relationship("CrmPurchaseOrderItem", back_populates="order", cascade="all, delete-orphan")


class CrmPurchaseOrderItem(Base):
    __tablename__ = "crm_purchase_order_items"

    id = Column(Integer, primary_key=True)
    order_id = Column(Integer, ForeignKey("crm_purchase_orders.id", ondelete="CASCADE"), nullable=False)
    part_id = Column(Integer, ForeignKey("crm_parts.id"), nullable=False)
    warehouse_id = Column(Integer, ForeignKey("crm_warehouses.id"), nullable=False)
    quantity = Column(Numeric(10, 3), nullable=False)
    unit_cost = Column(Numeric(12, 2), nullable=False)

    order = relationship("CrmPurchaseOrder", back_populates="items")
