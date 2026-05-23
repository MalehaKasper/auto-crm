from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmClientNote(Base):
    __tablename__ = "crm_client_notes"

    id = Column(Integer, primary_key=True)
    client_profile_id = Column(Integer, ForeignKey("crm_client_profiles.id"), nullable=False)
    work_order_id = Column(Integer, ForeignKey("crm_work_orders.id"), nullable=True)
    content = Column(Text, nullable=False)
    created_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=True)
    deleted_at = Column(DateTime(timezone=True), nullable=True)


class CrmClientNoteHistory(Base):
    __tablename__ = "crm_client_note_history"

    id = Column(Integer, primary_key=True)
    note_id = Column(Integer, ForeignKey("crm_client_notes.id"), nullable=False)
    content = Column(Text, nullable=False)
    changed_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=False)
    changed_at = Column(DateTime(timezone=True), server_default=func.now())
