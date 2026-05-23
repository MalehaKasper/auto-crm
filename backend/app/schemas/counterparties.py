from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class CounterpartyCreate(BaseModel):
    name: str
    type: str = "SUPPLIER"  # SUPPLIER | OTHER
    edrpou: Optional[str] = None
    iban: Optional[str] = None
    bank_name: Optional[str] = None
    mfo: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None


class CounterpartyUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    edrpou: Optional[str] = None
    iban: Optional[str] = None
    bank_name: Optional[str] = None
    mfo: Optional[str] = None
    contact_person: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None


class CounterpartyResponse(BaseModel):
    id: int
    name: str
    type: str
    edrpou: Optional[str]
    iban: Optional[str]
    bank_name: Optional[str]
    mfo: Optional[str]
    contact_person: Optional[str]
    phone: Optional[str]
    email: Optional[str]
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
