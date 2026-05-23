from decimal import Decimal
from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.crm_cash import CrmCashSession, CrmCashTransaction
from app.models.crm_staff import CrmStaffUser


def open_session(cashier_id: int, opening_balance: Decimal, db: Session) -> CrmCashSession:
    existing = db.query(CrmCashSession).filter(
        CrmCashSession.cashier_id == cashier_id,
        CrmCashSession.closed_at == None,
    ).first()
    if existing:
        raise HTTPException(status_code=422, detail="You already have an open session")

    session = CrmCashSession(cashier_id=cashier_id, opening_balance=opening_balance)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def close_session(session_id: int, closing_balance: Decimal, cashier: CrmStaffUser, db: Session) -> CrmCashSession:
    session = db.query(CrmCashSession).filter(CrmCashSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.closed_at:
        raise HTTPException(status_code=422, detail="Session already closed")

    is_owner = session.cashier_id == cashier.id
    from app.models.crm_staff import CrmRolePermission
    is_admin = db.query(CrmRolePermission).filter(
        CrmRolePermission.role_id == cashier.role_id,
        CrmRolePermission.permission == "settings:write",
    ).first()
    if not is_owner and not is_admin:
        raise HTTPException(status_code=403, detail="Cannot close another cashier's session")

    transactions = db.query(CrmCashTransaction).filter(CrmCashTransaction.session_id == session_id).all()
    cash_in = sum(Decimal(str(t.amount)) for t in transactions if t.transaction_type == "CASH_IN")
    cash_out = sum(Decimal(str(t.amount)) for t in transactions if t.transaction_type == "CASH_OUT")
    expected = Decimal(str(session.opening_balance)) + cash_in - cash_out

    session.closing_balance = closing_balance
    session.expected_balance = expected.quantize(Decimal("0.01"))
    session.discrepancy = (closing_balance - expected).quantize(Decimal("0.01"))
    session.closed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(session)
    return session


def add_transaction(session_id: int, tx_type: str, amount: Decimal, description: Optional[str], cashier: CrmStaffUser, db: Session) -> CrmCashTransaction:
    session = db.query(CrmCashSession).filter(CrmCashSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.closed_at:
        raise HTTPException(status_code=422, detail="Session is closed")
    if session.cashier_id != cashier.id:
        raise HTTPException(status_code=403, detail="Cannot add transaction to another cashier's session")

    tx = CrmCashTransaction(
        session_id=session_id,
        transaction_type=tx_type,
        amount=amount,
        description=description,
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx
