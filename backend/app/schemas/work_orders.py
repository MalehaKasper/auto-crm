from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import datetime


class WorkOrderItemRead(BaseModel):
    id: int
    item_type: str
    name: str
    quantity: Decimal
    unit_price: Decimal
    part_id: Optional[int] = None
    warehouse_id: Optional[int] = None

    class Config:
        from_attributes = True


class WorkOrderItemCreate(BaseModel):
    item_type: str  # SERVICE | PART
    name: str
    quantity: Decimal = Decimal("1")
    unit_price: Decimal = Decimal("0")
    part_id: Optional[int] = None
    warehouse_id: Optional[int] = None


class WorkOrderItemUpdate(BaseModel):
    name: Optional[str] = None
    quantity: Optional[Decimal] = None
    unit_price: Optional[Decimal] = None
    part_id: Optional[int] = None
    warehouse_id: Optional[int] = None


class WorkOrderRead(BaseModel):
    id: int
    status: str
    client_id: Optional[int]
    client_name_override: Optional[str]
    client_phone_override: Optional[str]
    vehicle_make: Optional[str]
    vehicle_model: Optional[str]
    vehicle_year: Optional[int]
    vehicle_plate: Optional[str]
    assigned_employee_id: Optional[int]
    notes: Optional[str]
    source_booking_id: Optional[str] = None
    started_at: Optional[datetime]
    created_at: datetime
    items: List[WorkOrderItemRead] = []
    invoice_id: Optional[int] = None
    warning: Optional[str] = None  # runtime-only, not persisted

    class Config:
        from_attributes = True


class WorkOrderCreate(BaseModel):
    client_id: Optional[int] = None
    client_name_override: Optional[str] = None
    client_phone_override: Optional[str] = None
    vehicle_make: Optional[str] = None
    vehicle_model: Optional[str] = None
    vehicle_year: Optional[int] = None
    vehicle_plate: Optional[str] = None
    assigned_employee_id: Optional[int] = None
    notes: Optional[str] = None
    source_booking_id: Optional[str] = None


class WorkOrderUpdate(BaseModel):
    status: Optional[str] = None
    assigned_employee_id: Optional[int] = None
    notes: Optional[str] = None
    vehicle_make: Optional[str] = None
    vehicle_model: Optional[str] = None
    vehicle_year: Optional[int] = None
    vehicle_plate: Optional[str] = None
