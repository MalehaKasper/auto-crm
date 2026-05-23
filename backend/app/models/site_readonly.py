from sqlalchemy import Column, String, DateTime, Integer, Boolean, Numeric, Text, ForeignKey
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import declarative_base, relationship

SiteBase = declarative_base()


class SiteUser(SiteBase):
    """Mirror of site users table. Alembic will NOT migrate this."""
    __tablename__ = "users"

    id = Column(String(36), primary_key=True)
    phone = Column(String(30), nullable=True, unique=True)
    name = Column(String(200), nullable=True)
    email = Column(String(200), nullable=True, unique=True)
    status = Column(String(20), nullable=True)          # 'SHADOW' | 'REGISTERED'
    password_hash = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=True)


class CatalogListing(SiteBase):
    """Mirror of site catalog_listings table. Alembic will NOT migrate this."""
    __tablename__ = "catalog_listings"

    id = Column(String(36), primary_key=True)
    type = Column(String(10), nullable=False)            # 'SALE' | 'WANTED'
    make = Column(String(100), nullable=False)
    model = Column(String(100), nullable=False)
    year = Column(Integer, nullable=False)
    year_max = Column(Integer, nullable=True)
    mileage = Column(Integer, nullable=True)
    mileage_max = Column(Integer, nullable=True)
    price = Column(Numeric(12, 2), nullable=True)
    bargain_enabled = Column(Boolean, nullable=False, default=True)
    description = Column(Text, nullable=False)
    photos = Column(ARRAY(String), nullable=False, default=list)
    status = Column(String(20), nullable=False, default="AVAILABLE")
    vehicle_id = Column(String(36), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=True)


class CatalogInquiry(SiteBase):
    """Mirror of site catalog_inquiries table. Alembic will NOT migrate this."""
    __tablename__ = "catalog_inquiries"

    id = Column(String(36), primary_key=True)
    type = Column(String(20), nullable=False)            # BUY | EXCHANGE | QUESTION | CALLBACK | EVALUATE
    status = Column(String(20), nullable=False, default="NEW")
    phone = Column(String(30), nullable=False)
    name = Column(String(200), nullable=False)
    message = Column(Text, nullable=True)
    offered_price = Column(Numeric(12, 2), nullable=True)
    trade_vehicle_make = Column(String(100), nullable=True)
    trade_vehicle_model = Column(String(100), nullable=True)
    trade_vehicle_year = Column(Integer, nullable=True)
    trade_vehicle_mileage = Column(Integer, nullable=True)
    trade_vehicle_plate = Column(String(20), nullable=True)
    listing_id = Column(String(36), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)


class SiteVehicle(SiteBase):
    """Mirror of site vehicles table. Alembic will NOT migrate this."""
    __tablename__ = "vehicles"

    id = Column(String(36), primary_key=True)
    plate = Column(String(20), nullable=True)
    vin = Column(String(17), nullable=True)
    make = Column(String(100), nullable=True)
    model = Column(String(100), nullable=True)
    year = Column(Integer, nullable=True)
    color = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=True)

    bookings = relationship("SiteBooking", back_populates="vehicle", lazy="select")


class SiteBooking(SiteBase):
    """Mirror of site bookings table. Alembic will NOT migrate this."""
    __tablename__ = "bookings"

    id = Column(String(36), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    vehicle_id = Column(String(36), ForeignKey("vehicles.id"), nullable=False)
    service_type = Column(String(10), nullable=False)    # 'STO' | 'TIRE'
    status = Column(String(20), nullable=False, default="PENDING")
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("SiteUser", foreign_keys=[user_id], lazy="select")
    vehicle = relationship("SiteVehicle", back_populates="bookings", lazy="select")
