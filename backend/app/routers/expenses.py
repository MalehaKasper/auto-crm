from typing import List, Optional
from datetime import date
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_expenses import CrmExpenseCategory, CrmExpense
from app.models.crm_budget import CrmCategoryBudget
from app.schemas.expenses import (
    ExpenseCategoryCreate, ExpenseCategoryUpdate, ExpenseCategoryResponse,
    ExpenseCreate, ExpenseResponse, ExpenseCreateResponse
)

router = APIRouter()


@router.get("/categories", response_model=List[ExpenseCategoryResponse])
def list_categories(
    _=Depends(require_permission("expenses:read")),
    db: Session = Depends(get_db),
):
    return db.query(CrmExpenseCategory).order_by(CrmExpenseCategory.name).all()


@router.post("/categories", response_model=ExpenseCategoryResponse, status_code=201)
def create_category(
    body: ExpenseCategoryCreate,
    _=Depends(require_permission("expenses:write")),
    db: Session = Depends(get_db),
):
    existing = db.query(CrmExpenseCategory).filter(CrmExpenseCategory.name == body.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="Category name already exists")
    cat = CrmExpenseCategory(name=body.name)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.patch("/categories/{cat_id}", response_model=ExpenseCategoryResponse)
def update_category(
    cat_id: int,
    body: ExpenseCategoryUpdate,
    _=Depends(require_permission("expenses:write")),
    db: Session = Depends(get_db),
):
    cat = db.query(CrmExpenseCategory).filter(CrmExpenseCategory.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    if body.name:
        cat.name = body.name
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{cat_id}", status_code=204)
def delete_category(
    cat_id: int,
    _=Depends(require_permission("expenses:write")),
    db: Session = Depends(get_db),
):
    cat = db.query(CrmExpenseCategory).filter(CrmExpenseCategory.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    expense_count = db.query(CrmExpense).filter(CrmExpense.category_id == cat_id).count()
    budget_count = db.query(CrmCategoryBudget).filter(CrmCategoryBudget.category_id == cat_id).count()
    if expense_count > 0 or budget_count > 0:
        raise HTTPException(status_code=409, detail=f"Category has {expense_count} expenses and {budget_count} budgets")
    db.delete(cat)
    db.commit()


@router.get("", response_model=List[ExpenseResponse])
def list_expenses(
    category_id: Optional[int] = Query(None),
    counterparty_id: Optional[int] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    include_voided: bool = Query(False),
    _=Depends(require_permission("expenses:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CrmExpense)
    if not include_voided:
        q = q.filter(CrmExpense.voided_at.is_(None))
    if category_id:
        q = q.filter(CrmExpense.category_id == category_id)
    if counterparty_id:
        q = q.filter(CrmExpense.counterparty_id == counterparty_id)
    if date_from:
        q = q.filter(CrmExpense.date >= date_from)
    if date_to:
        q = q.filter(CrmExpense.date <= date_to)
    return q.order_by(CrmExpense.date.desc()).all()


@router.post("", response_model=ExpenseCreateResponse, status_code=201)
def create_expense(
    body: ExpenseCreate,
    current_user=Depends(require_permission("expenses:write")),
    db: Session = Depends(get_db),
):
    from app.services.expenses import create_expense as svc_create
    expense, exceeded, overage = svc_create(
        amount=body.amount,
        expense_date=body.date,
        category_id=body.category_id,
        created_by=current_user.id,
        db=db,
        description=body.description,
        counterparty_id=body.counterparty_id,
        employee_id=body.employee_id,
    )
    db.commit()
    db.refresh(expense)
    return ExpenseCreateResponse(
        expense=ExpenseResponse.model_validate(expense),
        budget_exceeded=exceeded if exceeded else None,
        overage_amount=overage,
    )


@router.get("/{expense_id}", response_model=ExpenseResponse)
def get_expense(
    expense_id: int,
    _=Depends(require_permission("expenses:read")),
    db: Session = Depends(get_db),
):
    expense = db.query(CrmExpense).filter(CrmExpense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense not found")
    return expense
