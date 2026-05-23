from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.models.crm_settings import Base


class CrmRole(Base):
    __tablename__ = "crm_roles"

    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False, unique=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    permissions = relationship("CrmRolePermission", back_populates="role", cascade="all, delete-orphan")
    staff_users = relationship("CrmStaffUser", back_populates="role")


class CrmRolePermission(Base):
    __tablename__ = "crm_role_permissions"

    id = Column(Integer, primary_key=True)
    role_id = Column(Integer, ForeignKey("crm_roles.id", ondelete="CASCADE"), nullable=False)
    permission = Column(String(100), nullable=False)

    role = relationship("CrmRole", back_populates="permissions")


class CrmStaffUser(Base):
    __tablename__ = "crm_staff_users"

    id = Column(Integer, primary_key=True)
    login = Column(String(100), nullable=False, unique=True)
    name = Column(String(200), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("crm_roles.id"), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    is_sysadmin = Column(Boolean, nullable=False, default=False)
    must_change_password = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    role = relationship("CrmRole", back_populates="staff_users")
