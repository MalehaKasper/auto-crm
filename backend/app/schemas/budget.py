from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import date, datetime


class BudgetCreate(BaseModel):
    category_id: int
    amount: Decimal
    period_start: date
    period_end: date
    label: Optional[str] = None


class BudgetUpdate(BaseModel):
    amount: Optional[Decimal] = None
    period_start: Optional[date] = None
    period_end: Optional[date] = None
    label: Optional[str] = None


class BudgetResponse(BaseModel):
    id: int
    category_id: int
    amount: Decimal
    period_start: date
    period_end: date
    label: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class BudgetSummaryItem(BaseModel):
    category_id: int
    category_name: str
    budgeted: Optional[Decimal]
    actual: Decimal
    remaining: Optional[Decimal]
    over_budget: bool
