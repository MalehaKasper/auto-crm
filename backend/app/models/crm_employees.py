from sqlalchemy import Column, Integer, String, Boolean, Numeric
from app.models.crm_settings import Base


class CrmEmployee(Base):
    __tablename__ = "crm_employees"

    id = Column(Integer, primary_key=True)
    name = Column(String(200), nullable=False)
    position = Column(String(200), nullable=False, default="")
    rate_type = Column(String(20), nullable=False)  # HOURLY | FIXED
    rate_amount = Column(Numeric(10, 2), nullable=False, default=0)
    phone = Column(String(30), nullable=True)
    notes = Column(String(1000), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
