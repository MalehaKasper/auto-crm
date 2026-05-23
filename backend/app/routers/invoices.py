from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_invoices import CrmInvoice
from app.services.invoices import recalculate_totals
from app.schemas.invoices import InvoiceRead, InvoiceUpdate

router = APIRouter()


@router.get("", response_model=List[InvoiceRead])
def list_invoices(
    status: Optional[str] = Query(None),
    _=Depends(require_permission("invoices:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CrmInvoice)
    if status:
        q = q.filter(CrmInvoice.status == status)
    return q.order_by(CrmInvoice.created_at.desc()).all()


@router.get("/{invoice_id}", response_model=InvoiceRead)
def get_invoice(
    invoice_id: int,
    _=Depends(require_permission("invoices:read")),
    db: Session = Depends(get_db),
):
    inv = db.query(CrmInvoice).filter(CrmInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return inv


@router.patch("/{invoice_id}", response_model=InvoiceRead)
def update_invoice(
    invoice_id: int,
    body: InvoiceUpdate,
    _=Depends(require_permission("invoices:write")),
    db: Session = Depends(get_db),
):
    inv = db.query(CrmInvoice).filter(CrmInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if inv.status == "CANCELLED":
        raise HTTPException(status_code=422, detail="Cannot modify a cancelled invoice")
    if body.discount_percent is not None:
        inv.discount_percent = body.discount_percent
        recalculate_totals(invoice_id, db)
    db.commit()
    db.refresh(inv)
    return inv


@router.post("/{invoice_id}/cancel", response_model=InvoiceRead)
def cancel_invoice(
    invoice_id: int,
    _=Depends(require_permission("invoices:write")),
    db: Session = Depends(get_db),
):
    inv = db.query(CrmInvoice).filter(CrmInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if inv.status == "CANCELLED":
        raise HTTPException(status_code=422, detail="Invoice already cancelled")
    inv.status = "CANCELLED"
    db.commit()
    db.refresh(inv)
    return inv
