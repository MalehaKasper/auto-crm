from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.database import SessionLocal

app = FastAPI(title="Auto CRM", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    _ensure_company_settings()
    _seed_expense_categories()
    _migrate_client_notes()


def _ensure_company_settings():
    from app.models.crm_settings import CrmCompanySettings
    db: Session = SessionLocal()
    try:
        if not db.query(CrmCompanySettings).first():
            db.add(CrmCompanySettings())
            db.commit()
    finally:
        db.close()


def _seed_expense_categories():
    from app.models.crm_expenses import CrmExpenseCategory
    db: Session = SessionLocal()
    try:
        if db.query(CrmExpenseCategory).count() == 0:
            defaults = ["Закупівля", "Зарплата", "Оренда", "Комунальні", "Інше"]
            for name in defaults:
                db.add(CrmExpenseCategory(name=name))
            db.commit()
    finally:
        db.close()


def _migrate_client_notes():
    from app.models.crm_clients import CrmClientProfile
    from app.models.crm_client_notes import CrmClientNote
    db: Session = SessionLocal()
    try:
        if db.query(CrmClientNote).count() > 0:
            return
        profiles = db.query(CrmClientProfile).filter(
            CrmClientProfile.notes.isnot(None),
            CrmClientProfile.notes != "",
        ).all()
        for profile in profiles:
            db.add(CrmClientNote(
                client_profile_id=profile.id,
                content=profile.notes,
                created_at=profile.created_at,
            ))
        if profiles:
            db.commit()
    finally:
        db.close()


from app.routers import (  # noqa: E402
    auth, settings, roles, staff_users, employees, clients,
    work_orders, work_order_items, invoices, invoice_items, payments, cash_sessions,
    warehouses, parts, inventory, counterparties, purchase_orders, timesheet, expenses, budget,
    catalog_listings, catalog_inquiries, client_notes, reports, incoming_bookings,
)
from app.routers import dashboard  # noqa: E402

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(settings.router, prefix="/settings", tags=["settings"])
app.include_router(roles.router, prefix="/roles", tags=["roles"])
app.include_router(staff_users.router, prefix="/staff-users", tags=["staff-users"])
app.include_router(employees.router, prefix="/employees", tags=["employees"])
app.include_router(clients.router, prefix="/clients", tags=["clients"])
app.include_router(client_notes.router, prefix="/clients", tags=["client-notes"])
app.include_router(work_orders.router, prefix="/work-orders", tags=["work-orders"])
app.include_router(work_order_items.router, prefix="/work-orders", tags=["work-order-items"])
app.include_router(invoices.router, prefix="/invoices", tags=["invoices"])
app.include_router(invoice_items.router, prefix="/invoices", tags=["invoice-items"])
app.include_router(payments.router, prefix="/payments", tags=["payments"])
app.include_router(cash_sessions.router, prefix="/cash-sessions", tags=["cash"])
app.include_router(warehouses.router, prefix="/warehouses", tags=["warehouses"])
app.include_router(parts.router, prefix="/parts", tags=["parts"])
app.include_router(inventory.router, prefix="/inventory", tags=["inventory"])
app.include_router(counterparties.router, prefix="/counterparties", tags=["counterparties"])
app.include_router(purchase_orders.router, prefix="/purchase-orders", tags=["purchase-orders"])
app.include_router(timesheet.router, prefix="/timesheet", tags=["timesheet"])
app.include_router(expenses.router, prefix="/expenses", tags=["expenses"])
app.include_router(budget.router, prefix="/budget", tags=["budget"])
app.include_router(catalog_listings.router, prefix="/catalog-listings", tags=["catalog-listings"])
app.include_router(catalog_inquiries.router, prefix="/catalog-inquiries", tags=["catalog-inquiries"])
app.include_router(reports.router, prefix="/reports", tags=["reports"])
app.include_router(incoming_bookings.router, prefix="/incoming-bookings", tags=["incoming-bookings"])
app.include_router(dashboard.router, tags=["dashboard"])
