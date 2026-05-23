from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import get_current_staff, require_permission
from app.models.crm_invoices import CrmInvoice
from app.models.crm_payments import CrmPayment
from app.models.crm_cash import CrmCashSession, CrmCashTransaction
from app.models.crm_staff import CrmStaffUser
from app.services.payments import check_overpayment, recalculate_invoice_status
from app.schemas.payments import PaymentCreate, PaymentRead
from decimal import Decimal

router = APIRouter()


@router.post("", response_model=PaymentRead, status_code=201)
def create_payment(
    body: PaymentCreate,
    current_user: CrmStaffUser = Depends(require_permission("invoices:write")),
    db: Session = Depends(get_db),
):
    invoice = db.query(CrmInvoice).filter(CrmInvoice.id == body.invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if invoice.status == "CANCELLED":
        raise HTTPException(status_code=422, detail="Cannot add payment to a cancelled invoice")
    if invoice.status == "PAID":
        raise HTTPException(status_code=422, detail="Invoice is already fully paid")

    check_overpayment(invoice, body.amount, db)

    cash_session_id = None
    if body.method == "CASH":
        session = db.query(CrmCashSession).filter(
            CrmCashSession.cashier_id == current_user.id,
            CrmCashSession.closed_at == None,
        ).first()
        if not session:
            raise HTTPException(status_code=422, detail="No open cash session")
        cash_session_id = session.id

    payment = CrmPayment(
        invoice_id=body.invoice_id,
        amount=body.amount,
        method=body.method,
        cash_session_id=cash_session_id,
        created_by=current_user.id,
    )
    db.add(payment)
    db.flush()

    if body.method == "CASH" and cash_session_id:
        db.add(CrmCashTransaction(
            session_id=cash_session_id,
            transaction_type="CASH_IN",
            amount=body.amount,
            description=f"Payment for invoice #{body.invoice_id}",
            payment_id=payment.id,
        ))

    recalculate_invoice_status(invoice, db)
    db.commit()
    db.refresh(payment)
    return payment


@router.post("/{payment_id}/void", response_model=PaymentRead)
def void_payment(
    payment_id: int,
    current_user: CrmStaffUser = Depends(require_permission("invoices:write")),
    db: Session = Depends(get_db),
):
    payment = db.query(CrmPayment).filter(CrmPayment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    if payment.voided_at:
        raise HTTPException(status_code=422, detail="Payment already voided")

    payment.voided_at = datetime.now(timezone.utc)
    payment.voided_by = current_user.id

    invoice = db.query(CrmInvoice).filter(CrmInvoice.id == payment.invoice_id).first()
    recalculate_invoice_status(invoice, db)
    db.commit()
    db.refresh(payment)
    return payment
