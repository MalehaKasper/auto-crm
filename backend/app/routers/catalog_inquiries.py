from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import require_permission
from app.models.site_readonly import CatalogInquiry, CatalogListing
from app.schemas.catalog_inquiries import CatalogInquiryResponse, CatalogInquiryStatusUpdate

router = APIRouter()

VALID_STATUSES = {"NEW", "IN_PROGRESS", "CLOSED"}


def _build_response(inq: CatalogInquiry, db: Session) -> CatalogInquiryResponse:
    listing_make = listing_model = listing_year = None
    if inq.listing_id:
        listing = db.query(CatalogListing).filter(CatalogListing.id == inq.listing_id).first()
        if listing:
            listing_make = listing.make
            listing_model = listing.model
            listing_year = listing.year
    return CatalogInquiryResponse(
        **{c.name: getattr(inq, c.name) for c in inq.__table__.columns},
        listing_make=listing_make,
        listing_model=listing_model,
        listing_year=listing_year,
    )


@router.get("", response_model=List[CatalogInquiryResponse])
def list_inquiries(
    status: Optional[str] = Query(None),
    type: Optional[str] = Query(None),
    listing_id: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    _=Depends(require_permission("catalog:inquiries:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CatalogInquiry)
    if status:
        q = q.filter(CatalogInquiry.status == status.upper())
    if type:
        q = q.filter(CatalogInquiry.type == type.upper())
    if listing_id:
        q = q.filter(CatalogInquiry.listing_id == listing_id)
    inquiries = q.order_by(CatalogInquiry.created_at.desc()).offset(skip).limit(limit).all()
    return [_build_response(inq, db) for inq in inquiries]


@router.get("/{inquiry_id}", response_model=CatalogInquiryResponse)
def get_inquiry(
    inquiry_id: str,
    _=Depends(require_permission("catalog:inquiries:read")),
    db: Session = Depends(get_db),
):
    inq = db.query(CatalogInquiry).filter(CatalogInquiry.id == inquiry_id).first()
    if not inq:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    return _build_response(inq, db)


@router.patch("/{inquiry_id}", response_model=CatalogInquiryResponse)
def update_inquiry_status(
    inquiry_id: str,
    body: CatalogInquiryStatusUpdate,
    _=Depends(require_permission("catalog:inquiries:manage")),
    db: Session = Depends(get_db),
):
    inq = db.query(CatalogInquiry).filter(CatalogInquiry.id == inquiry_id).first()
    if not inq:
        raise HTTPException(status_code=404, detail="Inquiry not found")
    new_status = body.status.upper()
    if new_status not in VALID_STATUSES:
        raise HTTPException(status_code=422, detail=f"Invalid status: {new_status}")
    inq.status = new_status
    db.commit()
    db.refresh(inq)
    return _build_response(inq, db)
