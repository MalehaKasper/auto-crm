from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import datetime


class PartCreate(BaseModel):
    part_number: str
    name: str
    unit: str = "шт"
    sale_price: Decimal = Decimal("0")
    cost_price: Decimal = Decimal("0")
    min_quantity: Decimal = Decimal("0")


class PartUpdate(BaseModel):
    part_number: Optional[str] = None
    name: Optional[str] = None
    unit: Optional[str] = None
    sale_price: Optional[Decimal] = None
    cost_price: Optional[Decimal] = None
    min_quantity: Optional[Decimal] = None
    is_active: Optional[bool] = None


class PartResponse(BaseModel):
    id: int
    part_number: str
    name: str
    unit: str
    sale_price: Decimal
    cost_price: Decimal
    min_quantity: Decimal
    is_active: bool
    low_stock: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class PartAnalogResponse(BaseModel):
    id: int
    part_id: int
    analog_part_id: int
    part_name: Optional[str] = None
    analog_part_name: Optional[str] = None

    class Config:
        from_attributes = True


class StockByWarehouseResponse(BaseModel):
    warehouse_id: int
    warehouse_name: str
    quantity: Decimal
    reserved_quantity: Decimal
    available_quantity: Decimal
