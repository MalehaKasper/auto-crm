from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.crm_invoices import CrmInvoice, CrmInvoiceItem
from app.services.invoices import recalculate_totals
from app.schemas.invoices import InvoiceItemRead, InvoiceItemUpdate

router = APIRouter()


@router.patch("/{invoice_id}/items/{item_id}", response_model=InvoiceItemRead)
def update_item_discount(
    invoice_id: int,
    item_id: int,
    body: InvoiceItemUpdate,
    _=Depends(require_permission("invoices:write")),
    db: Session = Depends(get_db),
):
    inv = db.query(CrmInvoice).filter(CrmInvoice.id == invoice_id).first()
    if not inv:
        raise HTTPException(status_code=404, detail="Invoice not found")
    if inv.status == "CANCELLED":
        raise HTTPException(status_code=422, detail="Cannot modify a cancelled invoice")
    item = db.query(CrmInvoiceItem).filter(CrmInvoiceItem.id == item_id, CrmInvoiceItem.invoice_id == invoice_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    item.discount_percent = body.discount_percent
    recalculate_totals(invoice_id, db)
    db.commit()
    db.refresh(item)
    return item
