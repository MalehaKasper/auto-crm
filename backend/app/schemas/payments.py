from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import datetime


class PaymentCreate(BaseModel):
    invoice_id: int
    amount: Decimal
    method: str  # CASH | CARD | BANK_TRANSFER | OTHER


class PaymentRead(BaseModel):
    id: int
    invoice_id: int
    amount: Decimal
    method: str
    cash_session_id: Optional[int]
    created_at: datetime
    voided_at: Optional[datetime]

    class Config:
        from_attributes = True
