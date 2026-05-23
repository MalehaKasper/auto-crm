from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, Text, ForeignKey
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmExpenseCategory(Base):
    __tablename__ = "crm_expense_categories"

    id = Column(Integer, primary_key=True)
    name = Column(String(200), nullable=False, unique=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class CrmExpense(Base):
    __tablename__ = "crm_expenses"

    id = Column(Integer, primary_key=True)
    amount = Column(Numeric(12, 2), nullable=False)
    date = Column(Date, nullable=False)
    category_id = Column(Integer, ForeignKey("crm_expense_categories.id"), nullable=False)
    description = Column(Text, nullable=True)
    counterparty_id = Column(Integer, ForeignKey("crm_counterparties.id"), nullable=True)
    employee_id = Column(Integer, ForeignKey("crm_employees.id"), nullable=True)
    inventory_transaction_id = Column(Integer, ForeignKey("crm_inventory_transactions.id"), nullable=True)
    voided_at = Column(DateTime(timezone=True), nullable=True)
    created_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
