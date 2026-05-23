from pydantic import BaseModel
from typing import Optional
from decimal import Decimal


class CompanySettingsRead(BaseModel):
    id: int
    company_name: str
    currency: str
    vat_rate: Optional[Decimal]
    vat_included_in_price: bool

    class Config:
        from_attributes = True


class CompanySettingsUpdate(BaseModel):
    company_name: Optional[str] = None
    currency: Optional[str] = None
    vat_rate: Optional[Decimal] = None
    vat_included_in_price: Optional[bool] = None
