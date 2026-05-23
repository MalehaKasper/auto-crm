from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class NoteCreate(BaseModel):
    content: str
    work_order_id: Optional[int] = None


class NoteUpdate(BaseModel):
    content: str


class NoteResponse(BaseModel):
    id: int
    client_profile_id: int
    work_order_id: Optional[int]
    content: str
    created_by: Optional[int]
    created_by_name: Optional[str] = None
    created_at: Optional[datetime]
    updated_by: Optional[int]
    updated_by_name: Optional[str] = None
    updated_at: Optional[datetime]
    deleted_at: Optional[datetime]

    class Config:
        from_attributes = True


class NoteHistoryEntry(BaseModel):
    id: int
    note_id: int
    content: str
    changed_by: int
    changed_by_name: Optional[str] = None
    changed_at: Optional[datetime]

    class Config:
        from_attributes = True
