from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import datetime


class CatalogInquiryResponse(BaseModel):
    id: str
    type: str
    status: str
    phone: str
    name: str
    message: Optional[str]
    offered_price: Optional[Decimal]
    trade_vehicle_make: Optional[str]
    trade_vehicle_model: Optional[str]
    trade_vehicle_year: Optional[int]
    trade_vehicle_mileage: Optional[int]
    trade_vehicle_plate: Optional[str]
    listing_id: Optional[str]
    listing_make: Optional[str] = None
    listing_model: Optional[str] = None
    listing_year: Optional[int] = None
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


class CatalogInquiryStatusUpdate(BaseModel):
    status: str
