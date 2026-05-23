from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import datetime


class CashSessionRead(BaseModel):
    id: int
    cashier_id: int
    opening_balance: Decimal
    closing_balance: Optional[Decimal]
    expected_balance: Optional[Decimal]
    discrepancy: Optional[Decimal]
    opened_at: datetime
    closed_at: Optional[datetime]

    class Config:
        from_attributes = True


class CashSessionCreate(BaseModel):
    opening_balance: Decimal = Decimal("0")


class CashSessionClose(BaseModel):
    closing_balance: Decimal


class CashTransactionRead(BaseModel):
    id: int
    session_id: int
    transaction_type: str
    amount: Decimal
    description: Optional[str]
    payment_id: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True


class CashTransactionCreate(BaseModel):
    transaction_type: str  # CASH_OUT only for manual entries
    amount: Decimal
    description: Optional[str] = None
