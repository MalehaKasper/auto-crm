from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmClientProfile(Base):
    __tablename__ = "crm_client_profiles"

    id = Column(Integer, primary_key=True)
    name = Column(String(200), nullable=False)
    phone = Column(String(30), nullable=True)
    email = Column(String(255), nullable=True)
    notes = Column(String(2000), nullable=True)
    user_id = Column(String(36), nullable=True)  # references site users.id (UUID string, no FK — cross-namespace)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
