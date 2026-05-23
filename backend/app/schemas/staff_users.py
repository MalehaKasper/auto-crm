from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class StaffUserRead(BaseModel):
    id: int
    login: str
    name: str
    role_id: int
    is_active: bool
    must_change_password: bool
    created_at: datetime

    class Config:
        from_attributes = True


class StaffUserCreate(BaseModel):
    login: str
    name: str
    role_id: int
    password: str


class StaffUserUpdate(BaseModel):
    name: Optional[str] = None
    role_id: Optional[int] = None
    is_active: Optional[bool] = None
