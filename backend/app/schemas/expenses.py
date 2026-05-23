from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import date, datetime


class ExpenseCategoryCreate(BaseModel):
    name: str


class ExpenseCategoryUpdate(BaseModel):
    name: Optional[str] = None


class ExpenseCategoryResponse(BaseModel):
    id: int
    name: str
    created_at: datetime

    class Config:
        from_attributes = True


class ExpenseCreate(BaseModel):
    amount: Decimal
    date: date
    category_id: int
    description: Optional[str] = None
    counterparty_id: Optional[int] = None
    employee_id: Optional[int] = None


class ExpenseResponse(BaseModel):
    id: int
    amount: Decimal
    date: date
    category_id: int
    description: Optional[str]
    counterparty_id: Optional[int]
    employee_id: Optional[int]
    inventory_transaction_id: Optional[int]
    voided_at: Optional[datetime]
    created_by: int
    created_at: datetime

    class Config:
        from_attributes = True


class ExpenseCreateResponse(BaseModel):
    expense: ExpenseResponse
    budget_exceeded: Optional[bool]
    overage_amount: Optional[Decimal]
