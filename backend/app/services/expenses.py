from decimal import Decimal
from datetime import date as date_type, datetime, timezone
from typing import Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.crm_expenses import CrmExpense, CrmExpenseCategory
from app.models.crm_budget import CrmCategoryBudget


def check_budget(category_id: int, expense_date: date_type, amount: Decimal, db: Session) -> Tuple[bool, Optional[Decimal]]:
    budget = (
        db.query(CrmCategoryBudget)
        .filter(
            CrmCategoryBudget.category_id == category_id,
            CrmCategoryBudget.period_start <= expense_date,
            CrmCategoryBudget.period_end >= expense_date,
        )
        .first()
    )
    if not budget:
        return False, None

    spent = db.query(func.sum(CrmExpense.amount)).filter(
        CrmExpense.category_id == category_id,
        CrmExpense.date >= budget.period_start,
        CrmExpense.date <= budget.period_end,
        CrmExpense.voided_at.is_(None),
    ).scalar() or Decimal("0")

    new_total = spent + amount
    if new_total > budget.amount:
        return True, new_total - budget.amount
    return False, None


def create_expense(
    amount: Decimal,
    expense_date: date_type,
    category_id: int,
    created_by: int,
    db: Session,
    description: Optional[str] = None,
    counterparty_id: Optional[int] = None,
    employee_id: Optional[int] = None,
    inventory_transaction_id: Optional[int] = None,
):
    exceeded, overage = check_budget(category_id, expense_date, amount, db)
    expense = CrmExpense(
        amount=amount,
        date=expense_date,
        category_id=category_id,
        description=description,
        counterparty_id=counterparty_id,
        employee_id=employee_id,
        inventory_transaction_id=inventory_transaction_id,
        created_by=created_by,
    )
    db.add(expense)
    db.flush()
    return expense, exceeded, overage


def create_expense_internal(
    amount: Decimal,
    expense_date: date_type,
    category_name: str,
    created_by: int,
    db: Session,
    description: Optional[str] = None,
    inventory_transaction_id: Optional[int] = None,
    counterparty_id: Optional[int] = None,
):
    category = db.query(CrmExpenseCategory).filter(CrmExpenseCategory.name == category_name).first()
    if not category:
        return None
    expense, _, _ = create_expense(
        amount=amount,
        expense_date=expense_date,
        category_id=category.id,
        created_by=created_by,
        db=db,
        description=description,
        inventory_transaction_id=inventory_transaction_id,
        counterparty_id=counterparty_id,
    )
    return expense


def void_expense(expense_id: int, db: Session):
    expense = db.query(CrmExpense).filter(CrmExpense.id == expense_id).first()
    if expense and not expense.voided_at:
        expense.voided_at = datetime.now(timezone.utc)
        db.flush()
