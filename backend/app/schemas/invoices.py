from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import datetime


class InvoiceItemRead(BaseModel):
    id: int
    name: str
    item_type: str
    quantity: Decimal
    unit_price: Decimal
    discount_percent: Decimal
    total: Decimal

    class Config:
        from_attributes = True


class InvoiceItemUpdate(BaseModel):
    discount_percent: Decimal


class InvoiceRead(BaseModel):
    id: int
    work_order_id: int
    status: str
    subtotal: Decimal
    discount_percent: Decimal
    vat_rate: Optional[Decimal]
    vat_amount: Decimal
    total_amount: Decimal
    created_at: datetime
    items: List[InvoiceItemRead] = []

    class Config:
        from_attributes = True


class InvoiceUpdate(BaseModel):
    discount_percent: Optional[Decimal] = None
