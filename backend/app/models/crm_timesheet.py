from sqlalchemy import Column, Integer, Numeric, Date, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmTimesheetEntry(Base):
    __tablename__ = "crm_timesheet_entries"

    id = Column(Integer, primary_key=True)
    employee_id = Column(Integer, ForeignKey("crm_employees.id"), nullable=False)
    work_order_id = Column(Integer, ForeignKey("crm_work_orders.id"), nullable=True)
    date = Column(Date, nullable=False)
    hours = Column(Numeric(5, 2), nullable=False)
    original_hours = Column(Numeric(5, 2), nullable=True)
    status = Column(String(20), nullable=False, default="PENDING")  # PENDING | APPROVED | REJECTED
    approved_by = Column(Integer, ForeignKey("crm_staff_users.id"), nullable=True)
    approved_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
