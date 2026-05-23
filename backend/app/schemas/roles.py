from pydantic import BaseModel
from typing import List
from datetime import datetime


class RoleRead(BaseModel):
    id: int
    name: str
    permissions: List[str] = []
    created_at: datetime

    class Config:
        from_attributes = True


class RoleCreate(BaseModel):
    name: str
    permissions: List[str] = []


class RolePermissionsUpdate(BaseModel):
    permissions: List[str]
