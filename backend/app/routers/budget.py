from decimal import Decimal
from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_budget import CrmCategoryBudget
from app.models.crm_expenses import CrmExpenseCategory, CrmExpense
from app.schemas.budget import BudgetCreate, BudgetUpdate, BudgetResponse, BudgetSummaryItem

router = APIRouter()


@router.get("", response_model=List[BudgetSummaryItem])
def budget_summary(
    date_from: date = Query(...),
    date_to: date = Query(...),
    _=Depends(require_permission("budget:read")),
    db: Session = Depends(get_db),
):
    categories = db.query(CrmExpenseCategory).all()
    result = []
    for cat in categories:
        budget = db.query(CrmCategoryBudget).filter(
            CrmCategoryBudget.category_id == cat.id,
            CrmCategoryBudget.period_start <= date_from,
            CrmCategoryBudget.period_end >= date_to,
        ).first()

        actual = db.query(func.sum(CrmExpense.amount)).filter(
            CrmExpense.category_id == cat.id,
            CrmExpense.date >= date_from,
            CrmExpense.date <= date_to,
            CrmExpense.voided_at.is_(None),
        ).scalar() or Decimal("0")

        budgeted = budget.amount if budget else None
        remaining = (budgeted - actual) if budgeted is not None else None
        over_budget = budgeted is not None and actual > budgeted

        result.append(BudgetSummaryItem(
            category_id=cat.id,
            category_name=cat.name,
            budgeted=budgeted,
            actual=actual,
            remaining=remaining,
            over_budget=over_budget,
        ))
    return result


@router.get("/periods", response_model=List[BudgetResponse])
def list_budgets(
    category_id: Optional[int] = Query(None),
    _=Depends(require_permission("budget:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CrmCategoryBudget)
    if category_id:
        q = q.filter(CrmCategoryBudget.category_id == category_id)
    return q.order_by(CrmCategoryBudget.period_start.desc()).all()


@router.post("", response_model=BudgetResponse, status_code=201)
def create_budget(
    body: BudgetCreate,
    _=Depends(require_permission("budget:write")),
    db: Session = Depends(get_db),
):
    overlap = db.query(CrmCategoryBudget).filter(
        CrmCategoryBudget.category_id == body.category_id,
        CrmCategoryBudget.period_start <= body.period_end,
        CrmCategoryBudget.period_end >= body.period_start,
    ).first()
    if overlap:
        raise HTTPException(status_code=409, detail="Budget period overlaps an existing budget for this category")
    budget = CrmCategoryBudget(**body.model_dump())
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return budget


@router.patch("/{budget_id}", response_model=BudgetResponse)
def update_budget(
    budget_id: int,
    body: BudgetUpdate,
    _=Depends(require_permission("budget:write")),
    db: Session = Depends(get_db),
):
    budget = db.query(CrmCategoryBudget).filter(CrmCategoryBudget.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    for field, value in body.model_dump(exclude_none=True).items():
        setattr(budget, field, value)
    db.commit()
    db.refresh(budget)
    return budget


@router.delete("/{budget_id}", status_code=204)
def delete_budget(
    budget_id: int,
    _=Depends(require_permission("budget:write")),
    db: Session = Depends(get_db),
):
    budget = db.query(CrmCategoryBudget).filter(CrmCategoryBudget.id == budget_id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    db.delete(budget)
    db.commit()
