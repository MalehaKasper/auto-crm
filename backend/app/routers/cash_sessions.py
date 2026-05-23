from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.auth.dependencies import get_current_staff, require_permission
from app.models.crm_cash import CrmCashSession
from app.models.crm_staff import CrmStaffUser
from app.services.cash import open_session, close_session, add_transaction
from app.schemas.cash import CashSessionRead, CashSessionCreate, CashSessionClose, CashTransactionRead, CashTransactionCreate

router = APIRouter()


@router.get("", response_model=List[CashSessionRead])
def list_sessions(
    open_only: bool = Query(False),
    current_user: CrmStaffUser = Depends(get_current_staff),
    db: Session = Depends(get_db),
):
    q = db.query(CrmCashSession)
    if open_only:
        q = q.filter(CrmCashSession.closed_at == None)
    return q.order_by(CrmCashSession.opened_at.desc()).limit(50).all()


@router.post("", response_model=CashSessionRead, status_code=201)
def open_cash_session(
    body: CashSessionCreate,
    current_user: CrmStaffUser = Depends(require_permission("cash:open_session")),
    db: Session = Depends(get_db),
):
    return open_session(current_user.id, body.opening_balance, db)


@router.post("/{session_id}/close", response_model=CashSessionRead)
def close_cash_session(
    session_id: int,
    body: CashSessionClose,
    current_user: CrmStaffUser = Depends(require_permission("cash:close_session")),
    db: Session = Depends(get_db),
):
    return close_session(session_id, body.closing_balance, current_user, db)


@router.post("/{session_id}/transactions", response_model=CashTransactionRead, status_code=201)
def add_cash_transaction(
    session_id: int,
    body: CashTransactionCreate,
    current_user: CrmStaffUser = Depends(require_permission("cash:manage_transactions")),
    db: Session = Depends(get_db),
):
    return add_transaction(session_id, body.transaction_type, body.amount, body.description, current_user, db)
