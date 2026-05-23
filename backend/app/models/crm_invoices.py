from sqlalchemy import Column, Integer, String, Numeric, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmInvoice(Base):
    __tablename__ = "crm_invoices"

    id = Column(Integer, primary_key=True)
    work_order_id = Column(Integer, ForeignKey("crm_work_orders.id"), nullable=False)
    status = Column(String(30), nullable=False, default="UNPAID")  # UNPAID | PARTIALLY_PAID | PAID | CANCELLED
    subtotal = Column(Numeric(14, 2), nullable=False, default=0)
    discount_percent = Column(Numeric(5, 2), nullable=False, default=0)
    vat_rate = Column(Numeric(5, 4), nullable=True)
    vat_amount = Column(Numeric(14, 2), nullable=False, default=0)
    total_amount = Column(Numeric(14, 2), nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    work_order = relationship("CrmWorkOrder", back_populates="invoice")
    items = relationship("CrmInvoiceItem", back_populates="invoice", cascade="all, delete-orphan")
    payments = relationship("CrmPayment", back_populates="invoice")


class CrmInvoiceItem(Base):
    __tablename__ = "crm_invoice_items"

    id = Column(Integer, primary_key=True)
    invoice_id = Column(Integer, ForeignKey("crm_invoices.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(300), nullable=False)
    item_type = Column(String(20), nullable=False)
    quantity = Column(Numeric(10, 3), nullable=False)
    unit_price = Column(Numeric(12, 2), nullable=False)
    discount_percent = Column(Numeric(5, 2), nullable=False, default=0)
    total = Column(Numeric(14, 2), nullable=False, default=0)

    invoice = relationship("CrmInvoice", back_populates="items")
