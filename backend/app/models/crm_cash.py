from sqlalchemy import Column, Integer, String, Numeric, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmCashSession(Base):
    __tablename__ = "crm_cash_sessions"

    id = Column(Integer, primary_key=True)
    cashier_id = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=False)
    opening_balance = Column(Numeric(14, 2), nullable=False, default=0)
    closing_balance = Column(Numeric(14, 2), nullable=True)
    expected_balance = Column(Numeric(14, 2), nullable=True)
    discrepancy = Column(Numeric(14, 2), nullable=True)
    opened_at = Column(DateTime(timezone=True), server_default=func.now())
    closed_at = Column(DateTime(timezone=True), nullable=True)

    transactions = relationship("CrmCashTransaction", back_populates="session", cascade="all, delete-orphan")
    payments = relationship("CrmPayment", back_populates="cash_session")


class CrmCashTransaction(Base):
    __tablename__ = "crm_cash_transactions"

    id = Column(Integer, primary_key=True)
    session_id = Column(Integer, ForeignKey("crm_cash_sessions.id", ondelete="CASCADE"), nullable=False)
    transaction_type = Column(String(20), nullable=False)  # CASH_IN | CASH_OUT
    amount = Column(Numeric(14, 2), nullable=False)
    description = Column(String(500), nullable=True)
    payment_id = Column(Integer, ForeignKey("crm_payments.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("CrmCashSession", back_populates="transactions")
