from datetime import date, datetime, timezone
from calendar import monthrange
from decimal import Decimal
from typing import Optional, Literal
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, extract, case
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_payments import CrmPayment
from app.models.crm_expenses import CrmExpense, CrmExpenseCategory
from app.models.crm_timesheet import CrmTimesheetEntry
from app.models.crm_work_orders import CrmWorkOrder, CrmWorkOrderItem
from app.models.crm_employees import CrmEmployee
from app.models.crm_inventory import CrmInventoryItem
from app.models.crm_parts import CrmPart
from app.models.crm_warehouses import CrmWarehouse
from app.schemas.reports import (
    RevenueReport, RevenuePeriod,
    PLReport, PLPeriod,
    ExpensesByCategoryReport, ExpenseCategoryRow,
    MechanicsReport, MechanicRow,
    PopularServicesReport, PopularServiceRow,
    InventoryValueReport, InventoryValueRow,
)

router = APIRouter()


def _parse_date_range(date_from: Optional[str], date_to: Optional[str]):
    today = date.today()
    if date_from is None:
        df = date(today.year, today.month, 1)
    else:
        df = date.fromisoformat(date_from)

    if date_to is None:
        last_day = monthrange(today.year, today.month)[1]
        dt = date(today.year, today.month, last_day)
    else:
        dt = date.fromisoformat(date_to)

    if df > dt:
        raise HTTPException(status_code=422, detail="date_from must be <= date_to")
    return df, dt


@router.get("/revenue", response_model=RevenueReport)
def revenue_report(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    group_by: Literal["month", "week"] = Query("month"),
    _=Depends(require_permission("reports:financial")),
    db: Session = Depends(get_db),
):
    df, dt = _parse_date_range(date_from, date_to)

    if group_by == "month":
        period_expr = func.to_char(CrmPayment.created_at, "YYYY-MM")
    else:
        period_expr = func.to_char(CrmPayment.created_at, "IYYY-IW")

    rows = (
        db.query(period_expr.label("period"), func.sum(CrmPayment.amount).label("total"))
        .filter(func.date(CrmPayment.created_at) >= df, func.date(CrmPayment.created_at) <= dt)
        .group_by("period")
        .order_by("period")
        .all()
    )

    periods = []
    cumulative = Decimal("0")
    for row in rows:
        cumulative += Decimal(str(row.total))
        periods.append(RevenuePeriod(
            period_label=row.period,
            total_paid=Decimal(str(row.total)),
            cumulative=cumulative,
        ))
    return RevenueReport(periods=periods)


@router.get("/pl", response_model=PLReport)
def pl_report(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    _=Depends(require_permission("reports:financial")),
    db: Session = Depends(get_db),
):
    df, dt = _parse_date_range(date_from, date_to)
    period_expr_pay = func.to_char(CrmPayment.created_at, "YYYY-MM")
    period_expr_exp = func.to_char(CrmExpense.date, "YYYY-MM")

    revenue_rows = (
        db.query(period_expr_pay.label("period"), func.sum(CrmPayment.amount).label("total"))
        .filter(func.date(CrmPayment.created_at) >= df, func.date(CrmPayment.created_at) <= dt)
        .group_by("period").order_by("period").all()
    )
    expense_rows = (
        db.query(period_expr_exp.label("period"), func.sum(CrmExpense.amount).label("total"))
        .filter(CrmExpense.voided_at.is_(None), CrmExpense.date >= df, CrmExpense.date <= dt)
        .group_by("period").order_by("period").all()
    )

    rev_map = {r.period: Decimal(str(r.total)) for r in revenue_rows}
    exp_map = {r.period: Decimal(str(r.total)) for r in expense_rows}
    all_periods = sorted(set(rev_map) | set(exp_map))

    periods = []
    for p in all_periods:
        rev = rev_map.get(p, Decimal("0"))
        exp = exp_map.get(p, Decimal("0"))
        periods.append(PLPeriod(period_label=p, revenue=rev, expenses=exp, net=rev - exp))
    return PLReport(periods=periods)


@router.get("/expenses-by-category", response_model=ExpensesByCategoryReport)
def expenses_by_category(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    _=Depends(require_permission("reports:financial")),
    db: Session = Depends(get_db),
):
    df, dt = _parse_date_range(date_from, date_to)
    rows = (
        db.query(CrmExpenseCategory.name, func.sum(CrmExpense.amount).label("total"))
        .join(CrmExpense, CrmExpense.category_id == CrmExpenseCategory.id)
        .filter(CrmExpense.voided_at.is_(None), CrmExpense.date >= df, CrmExpense.date <= dt)
        .group_by(CrmExpenseCategory.name)
        .order_by(func.sum(CrmExpense.amount).desc())
        .all()
    )
    return ExpensesByCategoryReport(rows=[
        ExpenseCategoryRow(category_name=r.name, total_amount=Decimal(str(r.total)))
        for r in rows
    ])


@router.get("/mechanics", response_model=MechanicsReport)
def mechanics_report(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    _=Depends(require_permission("reports:operations")),
    db: Session = Depends(get_db),
):
    df, dt = _parse_date_range(date_from, date_to)

    hours_rows = (
        db.query(CrmTimesheetEntry.employee_id, func.sum(CrmTimesheetEntry.hours).label("total_hours"))
        .filter(
            CrmTimesheetEntry.status == "APPROVED",
            CrmTimesheetEntry.date >= df,
            CrmTimesheetEntry.date <= dt,
        )
        .group_by(CrmTimesheetEntry.employee_id)
        .all()
    )

    wo_rows = (
        db.query(CrmWorkOrder.assigned_employee_id, func.count(CrmWorkOrder.id).label("count"))
        .filter(
            CrmWorkOrder.assigned_employee_id.isnot(None),
            func.date(CrmWorkOrder.created_at) >= df,
            func.date(CrmWorkOrder.created_at) <= dt,
        )
        .group_by(CrmWorkOrder.assigned_employee_id)
        .all()
    )

    hours_map = {r.employee_id: Decimal(str(r.total_hours)) for r in hours_rows}
    wo_map = {r.assigned_employee_id: r.count for r in wo_rows}
    all_emp_ids = set(hours_map) | set(wo_map)

    rows = []
    for emp_id in all_emp_ids:
        emp = db.query(CrmEmployee).filter(CrmEmployee.id == emp_id).first()
        rows.append(MechanicRow(
            employee_name=emp.name if emp else f"Employee #{emp_id}",
            approved_hours=hours_map.get(emp_id, Decimal("0")),
            work_orders_count=wo_map.get(emp_id, 0),
        ))
    rows.sort(key=lambda r: r.approved_hours, reverse=True)
    return MechanicsReport(rows=rows)


@router.get("/popular-services", response_model=PopularServicesReport)
def popular_services(
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    _=Depends(require_permission("reports:operations")),
    db: Session = Depends(get_db),
):
    df, dt = _parse_date_range(date_from, date_to)
    rows = (
        db.query(CrmWorkOrderItem.name, func.count(CrmWorkOrderItem.id).label("count"))
        .join(CrmWorkOrder, CrmWorkOrder.id == CrmWorkOrderItem.work_order_id)
        .filter(
            CrmWorkOrderItem.item_type == "SERVICE",
            func.date(CrmWorkOrder.created_at) >= df,
            func.date(CrmWorkOrder.created_at) <= dt,
        )
        .group_by(CrmWorkOrderItem.name)
        .order_by(func.count(CrmWorkOrderItem.id).desc())
        .limit(20)
        .all()
    )
    return PopularServicesReport(rows=[
        PopularServiceRow(service_name=r.name, count=r.count) for r in rows
    ])


@router.get("/inventory-value", response_model=InventoryValueReport)
def inventory_value(
    _=Depends(require_permission("reports:operations")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(
            CrmPart.name.label("part_name"),
            CrmWarehouse.name.label("warehouse_name"),
            CrmInventoryItem.quantity,
            CrmPart.cost_price,
        )
        .join(CrmPart, CrmPart.id == CrmInventoryItem.part_id)
        .join(CrmWarehouse, CrmWarehouse.id == CrmInventoryItem.warehouse_id)
        .filter(CrmInventoryItem.quantity > 0)
        .all()
    )

    result_rows = []
    grand_total = Decimal("0")
    for r in rows:
        qty = Decimal(str(r.quantity))
        cost = Decimal(str(r.cost_price))
        total = qty * cost
        grand_total += total
        result_rows.append(InventoryValueRow(
            part_name=r.part_name,
            warehouse_name=r.warehouse_name,
            quantity=qty,
            cost_price=cost,
            total_value=total,
        ))
    return InventoryValueReport(rows=result_rows, grand_total=grand_total)
