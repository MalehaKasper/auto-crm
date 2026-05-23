from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmCounterparty(Base):
    __tablename__ = "crm_counterparties"

    id = Column(Integer, primary_key=True)
    name = Column(String(300), nullable=False, unique=True)
    type = Column(String(20), nullable=False, default="SUPPLIER")  # SUPPLIER | OTHER
    edrpou = Column(String(20), nullable=True)
    iban = Column(String(34), nullable=True)
    bank_name = Column(String(200), nullable=True)
    mfo = Column(String(10), nullable=True)
    contact_person = Column(String(200), nullable=True)
    phone = Column(String(30), nullable=True)
    email = Column(String(200), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
