from sqlalchemy import Column, Integer, String, Numeric, Boolean, DateTime, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmPart(Base):
    __tablename__ = "crm_parts"

    id = Column(Integer, primary_key=True)
    part_number = Column(String(100), nullable=False, unique=True)
    name = Column(String(300), nullable=False)
    unit = Column(String(20), nullable=False, default="шт")
    sale_price = Column(Numeric(12, 2), nullable=False, default=0)
    cost_price = Column(Numeric(12, 2), nullable=False, default=0)
    min_quantity = Column(Numeric(10, 3), nullable=False, default=0)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class CrmPartAnalog(Base):
    __tablename__ = "crm_part_analogs"

    id = Column(Integer, primary_key=True)
    part_id = Column(Integer, nullable=False)
    analog_part_id = Column(Integer, nullable=False)

    __table_args__ = (
        UniqueConstraint("part_id", "analog_part_id", name="uq_part_analog_pair"),
    )
