from decimal import Decimal
from sqlalchemy.orm import Session
from app.models.crm_invoices import CrmInvoice, CrmInvoiceItem
from app.models.crm_work_orders import CrmWorkOrder
from app.models.crm_settings import CrmCompanySettings


def create_invoice_from_work_order(work_order_id: int, db: Session) -> CrmInvoice:
    wo = db.query(CrmWorkOrder).filter(CrmWorkOrder.id == work_order_id).first()
    settings = db.query(CrmCompanySettings).first()
    vat_rate = Decimal(str(settings.vat_rate)) if settings and settings.vat_rate else None

    invoice = CrmInvoice(work_order_id=work_order_id, vat_rate=vat_rate)
    db.add(invoice)
    db.flush()

    for wo_item in wo.items:
        line_total = Decimal(str(wo_item.quantity)) * Decimal(str(wo_item.unit_price))
        item = CrmInvoiceItem(
            invoice_id=invoice.id,
            name=wo_item.name,
            item_type=wo_item.item_type,
            quantity=wo_item.quantity,
            unit_price=wo_item.unit_price,
            discount_percent=Decimal("0"),
            total=line_total,
        )
        db.add(item)

    db.flush()
    recalculate_totals(invoice.id, db)
    return invoice


def recalculate_totals(invoice_id: int, db: Session):
    invoice = db.query(CrmInvoice).filter(CrmInvoice.id == invoice_id).first()
    items = invoice.items

    raw_subtotal = sum(
        Decimal(str(i.quantity)) * Decimal(str(i.unit_price)) * (1 - Decimal(str(i.discount_percent)) / 100)
        for i in items
    )

    inv_discount = Decimal(str(invoice.discount_percent)) / 100
    subtotal = raw_subtotal * (1 - inv_discount)

    vat_rate = Decimal(str(invoice.vat_rate)) if invoice.vat_rate else Decimal("0")
    vat_amount = subtotal * vat_rate
    total = subtotal + vat_amount

    invoice.subtotal = subtotal.quantize(Decimal("0.01"))
    invoice.vat_amount = vat_amount.quantize(Decimal("0.01"))
    invoice.total_amount = total.quantize(Decimal("0.01"))
    db.flush()
