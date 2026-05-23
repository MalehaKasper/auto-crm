from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal


class RevenuePeriod(BaseModel):
    period_label: str
    total_paid: Decimal
    cumulative: Decimal


class RevenueReport(BaseModel):
    periods: List[RevenuePeriod]


class PLPeriod(BaseModel):
    period_label: str
    revenue: Decimal
    expenses: Decimal
    net: Decimal


class PLReport(BaseModel):
    periods: List[PLPeriod]


class ExpenseCategoryRow(BaseModel):
    category_name: str
    total_amount: Decimal


class ExpensesByCategoryReport(BaseModel):
    rows: List[ExpenseCategoryRow]


class MechanicRow(BaseModel):
    employee_name: str
    approved_hours: Decimal
    work_orders_count: int


class MechanicsReport(BaseModel):
    rows: List[MechanicRow]


class PopularServiceRow(BaseModel):
    service_name: str
    count: int


class PopularServicesReport(BaseModel):
    rows: List[PopularServiceRow]


class InventoryValueRow(BaseModel):
    part_name: str
    warehouse_name: str
    quantity: Decimal
    cost_price: Decimal
    total_value: Decimal


class InventoryValueReport(BaseModel):
    rows: List[InventoryValueRow]
    grand_total: Decimal
