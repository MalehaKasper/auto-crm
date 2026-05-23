from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmCategoryBudget(Base):
    __tablename__ = "crm_category_budgets"

    id = Column(Integer, primary_key=True)
    category_id = Column(Integer, ForeignKey("crm_expense_categories.id"), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    period_start = Column(Date, nullable=False)
    period_end = Column(Date, nullable=False)
    label = Column(String(200), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
