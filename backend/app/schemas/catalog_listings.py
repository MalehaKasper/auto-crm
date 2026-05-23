from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal
from datetime import datetime


class CatalogListingCreate(BaseModel):
    type: str
    make: str
    model: str
    year: int
    year_max: Optional[int] = None
    mileage: Optional[int] = None
    mileage_max: Optional[int] = None
    price: Optional[Decimal] = None
    bargain_enabled: bool = True
    description: str
    vehicle_id: Optional[str] = None


class CatalogListingUpdate(BaseModel):
    make: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    year_max: Optional[int] = None
    mileage: Optional[int] = None
    mileage_max: Optional[int] = None
    price: Optional[Decimal] = None
    bargain_enabled: Optional[bool] = None
    description: Optional[str] = None
    status: Optional[str] = None
    vehicle_id: Optional[str] = None


class CatalogListingResponse(BaseModel):
    id: str
    type: str
    make: str
    model: str
    year: int
    year_max: Optional[int]
    mileage: Optional[int]
    mileage_max: Optional[int]
    price: Optional[Decimal]
    bargain_enabled: bool
    description: str
    photos: List[str]
    status: str
    vehicle_id: Optional[str]
    created_at: Optional[datetime]
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True


class UploadUrlRequest(BaseModel):
    filename: str
    content_type: str


class UploadUrlResponse(BaseModel):
    presigned_url: str
    public_url: str
    key: str


class PhotoRegisterRequest(BaseModel):
    key: str
    public_url: str


class PhotoDeleteRequest(BaseModel):
    key: str
