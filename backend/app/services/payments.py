from decimal import Decimal
from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.crm_invoices import CrmInvoice
from app.models.crm_payments import CrmPayment
from app.models.crm_work_orders import CrmWorkOrder


def get_paid_total(invoice_id: int, db: Session) -> Decimal:
    payments = db.query(CrmPayment).filter(
        CrmPayment.invoice_id == invoice_id,
        CrmPayment.voided_at == None,
    ).all()
    return sum(Decimal(str(p.amount)) for p in payments)


def recalculate_invoice_status(invoice: CrmInvoice, db: Session):
    total_paid = get_paid_total(invoice.id, db)
    invoice_total = Decimal(str(invoice.total_amount))

    if total_paid <= 0:
        invoice.status = "UNPAID"
    elif total_paid >= invoice_total:
        invoice.status = "PAID"
        _close_work_order(invoice.work_order_id, db)
    else:
        invoice.status = "PARTIALLY_PAID"


def _close_work_order(work_order_id: int, db: Session):
    wo = db.query(CrmWorkOrder).filter(CrmWorkOrder.id == work_order_id).first()
    if wo and wo.status != "CLOSED":
        wo.status = "CLOSED"


def check_overpayment(invoice: CrmInvoice, new_amount: Decimal, db: Session):
    already_paid = get_paid_total(invoice.id, db)
    remaining = Decimal(str(invoice.total_amount)) - already_paid
    if new_amount > remaining:
        raise HTTPException(
            status_code=422,
            detail=f"Payment exceeds remaining balance ({remaining:.2f})",
        )
