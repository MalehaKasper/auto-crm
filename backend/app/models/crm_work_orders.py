from sqlalchemy import Column, Integer, String, Numeric, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmWorkOrder(Base):
    __tablename__ = "crm_work_orders"

    id = Column(Integer, primary_key=True)
    status = Column(String(30), nullable=False, default="DRAFT")  # DRAFT | IN_PROGRESS | READY_FOR_PAYMENT | CLOSED
    client_id = Column(Integer, ForeignKey("crm_client_profiles.id"), nullable=True)
    client_name_override = Column(String(200), nullable=True)
    client_phone_override = Column(String(30), nullable=True)
    vehicle_make = Column(String(100), nullable=True)
    vehicle_model = Column(String(100), nullable=True)
    vehicle_year = Column(Integer, nullable=True)
    vehicle_plate = Column(String(20), nullable=True)
    assigned_employee_id = Column(Integer, ForeignKey("crm_employees.id"), nullable=True)
    notes = Column(Text, nullable=True)
    source_booking_id = Column(String(36), nullable=True)   # references site bookings.id (UUID, no FK)
    started_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    items = relationship("CrmWorkOrderItem", back_populates="work_order", cascade="all, delete-orphan")
    invoice = relationship("CrmInvoice", back_populates="work_order", uselist=False)


class CrmWorkOrderItem(Base):
    __tablename__ = "crm_work_order_items"

    id = Column(Integer, primary_key=True)
    work_order_id = Column(Integer, ForeignKey("crm_work_orders.id", ondelete="CASCADE"), nullable=False)
    item_type = Column(String(20), nullable=False)  # SERVICE | PART
    name = Column(String(300), nullable=False)
    quantity = Column(Numeric(10, 3), nullable=False, default=1)
    unit_price = Column(Numeric(12, 2), nullable=False, default=0)
    part_id = Column(Integer, ForeignKey("crm_parts.id"), nullable=True)
    warehouse_id = Column(Integer, ForeignKey("crm_warehouses.id"), nullable=True)

    work_order = relationship("CrmWorkOrder", back_populates="items")
