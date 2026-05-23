from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from app.database import get_db
from app.auth.dependencies import get_current_staff
from app.models.crm_staff import CrmStaffUser, CrmRolePermission
from app.models.crm_work_orders import CrmWorkOrder
from app.models.crm_invoices import CrmInvoice
from app.models.crm_cash import CrmCashSession
from app.models.crm_inventory import CrmInventoryItem
from app.models.site_readonly import SiteBooking, CatalogListing

router = APIRouter()


def _has(permissions: set[str], *required: str) -> bool:
    return any(p in permissions for p in required)


@router.get("/dashboard/stats")
def get_dashboard_stats(
    current_user: CrmStaffUser = Depends(get_current_staff),
    db: Session = Depends(get_db),
):
    perms_rows = db.query(CrmRolePermission).filter(
        CrmRolePermission.role_id == current_user.role_id
    ).all()
    perms = {p.permission for p in perms_rows}

    work_orders: Optional[dict] = None
    if _has(perms, "workorders:read", "workorders:create"):
        active = db.query(func.count(CrmWorkOrder.id)).filter(
            CrmWorkOrder.status.in_(["IN_PROGRESS", "DRAFT"])
        ).scalar()
        work_orders = {"active": active}

    incoming_bookings: Optional[dict] = None
    if _has(perms, "workorders:read", "workorders:create"):
        pending = db.query(func.count(SiteBooking.id)).filter(
            SiteBooking.status == "PENDING"
        ).scalar()
        incoming_bookings = {"pending": pending}

    invoices: Optional[dict] = None
    if _has(perms, "invoices:read", "invoices:create"):
        awaiting = db.query(func.count(CrmInvoice.id)).filter(
            CrmInvoice.status == "UNPAID"
        ).scalar()
        invoices = {"awaiting_payment": awaiting}

    cash: Optional[dict] = None
    if _has(perms, "cash:open_session", "cash:close_session", "cash:view"):
        open_session = db.query(CrmCashSession).filter(
            CrmCashSession.closed_at.is_(None)
        ).first()
        cash = {"session_open": open_session is not None}

    inventory: Optional[dict] = None
    if _has(perms, "inventory:read", "inventory:write"):
        low_stock = db.query(func.count(CrmInventoryItem.id)).filter(
            CrmInventoryItem.quantity == 0
        ).scalar()
        inventory = {"low_stock_count": low_stock}

    catalog: Optional[dict] = None
    if _has(perms, "catalog:listings:read", "catalog:listings:write"):
        available = db.query(func.count(CatalogListing.id)).filter(
            CatalogListing.status == "AVAILABLE"
        ).scalar()
        catalog = {"available": available}

    return {
        "work_orders": work_orders,
        "incoming_bookings": incoming_bookings,
        "invoices": invoices,
        "cash": cash,
        "inventory": inventory,
        "catalog": catalog,
    }
