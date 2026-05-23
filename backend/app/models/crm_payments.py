from sqlalchemy import Column, Integer, String, Numeric, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmPayment(Base):
    __tablename__ = "crm_payments"

    id = Column(Integer, primary_key=True)
    invoice_id = Column(Integer, ForeignKey("crm_invoices.id"), nullable=False)
    amount = Column(Numeric(14, 2), nullable=False)
    method = Column(String(30), nullable=False)  # CASH | CARD | BANK_TRANSFER | OTHER
    cash_session_id = Column(Integer, ForeignKey("crm_cash_sessions.id"), nullable=True)
    created_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    voided_at = Column(DateTime(timezone=True), nullable=True)
    voided_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=True)

    invoice = relationship("CrmInvoice", back_populates="payments")
    cash_session = relationship("CrmCashSession", back_populates="payments")
