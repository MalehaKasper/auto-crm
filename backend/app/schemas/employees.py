from pydantic import BaseModel
from typing import Optional
from decimal import Decimal


class EmployeeRead(BaseModel):
    id: int
    name: str
    position: str
    rate_type: str
    rate_amount: Decimal
    phone: Optional[str]
    notes: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True


class EmployeeCreate(BaseModel):
    name: str
    position: str = ""
    rate_type: str  # HOURLY | FIXED
    rate_amount: Decimal = Decimal("0")
    phone: Optional[str] = None
    notes: Optional[str] = None


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    position: Optional[str] = None
    rate_type: Optional[str] = None
    rate_amount: Optional[Decimal] = None
    phone: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None
