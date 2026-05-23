from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import date, datetime


class TimesheetEntryCreate(BaseModel):
    employee_id: int
    date: date
    hours: Decimal
    work_order_id: Optional[int] = None


class TimesheetEntryUpdate(BaseModel):
    hours: Optional[Decimal] = None
    work_order_id: Optional[int] = None


class TimesheetApprovalRequest(BaseModel):
    hours: Optional[Decimal] = None  # If provided, manager is correcting


class BulkApproveRequest(BaseModel):
    entry_ids: List[int]


class TimesheetEntryResponse(BaseModel):
    id: int
    employee_id: int
    work_order_id: Optional[int]
    date: date
    hours: Decimal
    original_hours: Optional[Decimal]
    status: str
    approved_by: Optional[int]
    approved_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True
