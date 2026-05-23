from sqlalchemy import Column, Integer, String, Numeric, Boolean
from sqlalchemy.orm import declarative_base

Base = declarative_base()


class CrmCompanySettings(Base):
    __tablename__ = "crm_company_settings"

    id = Column(Integer, primary_key=True, default=1)
    company_name = Column(String(200), nullable=False, default="")
    currency = Column(String(3), nullable=False, default="UAH")
    vat_rate = Column(Numeric(5, 4), nullable=True)
    vat_included_in_price = Column(Boolean, nullable=False, default=False)
