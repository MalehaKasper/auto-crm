from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import datetime


class InventoryItemResponse(BaseModel):
    id: int
    part_id: int
    warehouse_id: int
    quantity: Decimal
    reserved_quantity: Decimal
    available_quantity: Decimal

    class Config:
        from_attributes = True


class TransactionResponse(BaseModel):
    id: int
    part_id: int
    warehouse_id: int
    type: str
    quantity_delta: Decimal
    reference_id: Optional[int]
    created_by: int
    created_at: datetime
    notes: Optional[str]

    class Config:
        from_attributes = True


class AdjustmentCreate(BaseModel):
    part_id: int
    warehouse_id: int
    quantity_delta: Decimal
    notes: str


class ManualWriteOffCreate(BaseModel):
    part_id: int
    warehouse_id: int
    quantity: Decimal
    type: str  # WRITE_OFF_DEFECT | WRITE_OFF_CONSUMPTION
    notes: Optional[str] = None
