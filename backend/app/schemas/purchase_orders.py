from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import datetime


class PurchaseOrderItemCreate(BaseModel):
    part_id: int
    warehouse_id: int
    quantity: Decimal
    unit_cost: Decimal


class PurchaseOrderItemResponse(BaseModel):
    id: int
    part_id: int
    warehouse_id: int
    quantity: Decimal
    unit_cost: Decimal

    class Config:
        from_attributes = True


class PurchaseOrderCreate(BaseModel):
    counterparty_id: int
    notes: Optional[str] = None
    items: List[PurchaseOrderItemCreate]


class PurchaseOrderUpdate(BaseModel):
    notes: Optional[str] = None
    items: Optional[List[PurchaseOrderItemCreate]] = None


class PurchaseOrderResponse(BaseModel):
    id: int
    counterparty_id: int
    status: str
    notes: Optional[str]
    created_by: int
    created_at: datetime

    class Config:
        from_attributes = True


class PurchaseOrderDetailResponse(BaseModel):
    id: int
    counterparty_id: int
    status: str
    notes: Optional[str]
    created_by: int
    created_at: datetime
    items: List[PurchaseOrderItemResponse] = []

    class Config:
        from_attributes = True
