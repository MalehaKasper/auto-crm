import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
import httpx

from app.database import get_db
from app.auth.dependencies import require_permission
from app.config import settings
from app.models.site_readonly import CatalogListing
from app.schemas.catalog_listings import (
    CatalogListingCreate, CatalogListingUpdate, CatalogListingResponse,
    UploadUrlRequest, UploadUrlResponse, PhotoRegisterRequest, PhotoDeleteRequest,
)

router = APIRouter()

ALLOWED_TRANSITIONS = {
    "AVAILABLE": {"RESERVED", "SOLD", "CLOSED"},
    "RESERVED": {"AVAILABLE", "SOLD", "CLOSED"},
    "SOLD": {"AVAILABLE"},
    "CLOSED": {"AVAILABLE"},
}


def _get_listing_or_404(listing_id: str, db: Session) -> CatalogListing:
    listing = db.query(CatalogListing).filter(CatalogListing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing


@router.get("", response_model=List[CatalogListingResponse])
def list_listings(
    type: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    _=Depends(require_permission("catalog:listings:read")),
    db: Session = Depends(get_db),
):
    q = db.query(CatalogListing)
    if type:
        q = q.filter(CatalogListing.type == type.upper())
    if status:
        q = q.filter(CatalogListing.status == status.upper())
    return q.order_by(CatalogListing.created_at.desc()).offset(skip).limit(limit).all()


@router.post("", response_model=CatalogListingResponse, status_code=201)
def create_listing(
    body: CatalogListingCreate,
    _=Depends(require_permission("catalog:listings:write")),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone
    now = datetime.now(timezone.utc)
    listing = CatalogListing(
        id=str(uuid.uuid4()),
        photos=[],
        status="AVAILABLE",
        created_at=now,
        updated_at=now,
        **body.model_dump(),
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return listing


@router.get("/{listing_id}", response_model=CatalogListingResponse)
def get_listing(
    listing_id: str,
    _=Depends(require_permission("catalog:listings:read")),
    db: Session = Depends(get_db),
):
    return _get_listing_or_404(listing_id, db)


@router.patch("/{listing_id}", response_model=CatalogListingResponse)
def update_listing(
    listing_id: str,
    body: CatalogListingUpdate,
    _=Depends(require_permission("catalog:listings:write")),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone
    listing = _get_listing_or_404(listing_id, db)
    data = body.model_dump(exclude_none=True)

    if "status" in data:
        new_status = data["status"].upper()
        allowed = ALLOWED_TRANSITIONS.get(listing.status, set())
        if new_status not in allowed:
            raise HTTPException(
                status_code=422,
                detail=f"Cannot transition from {listing.status} to {new_status}",
            )
        data["status"] = new_status

    for field, value in data.items():
        setattr(listing, field, value)
    listing.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(listing)
    return listing


@router.delete("/{listing_id}", status_code=204)
def delete_listing(
    listing_id: str,
    _=Depends(require_permission("catalog:listings:write")),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone
    listing = _get_listing_or_404(listing_id, db)
    listing.status = "CLOSED"
    listing.updated_at = datetime.now(timezone.utc)
    db.commit()


@router.post("/{listing_id}/upload-url", response_model=UploadUrlResponse)
def request_upload_url(
    listing_id: str,
    body: UploadUrlRequest,
    _=Depends(require_permission("catalog:listings:write")),
    db: Session = Depends(get_db),
):
    _get_listing_or_404(listing_id, db)
    ext = body.filename.rsplit(".", 1)[-1] if "." in body.filename else "bin"
    key = f"catalog/{listing_id}/{uuid.uuid4()}.{ext}"

    try:
        resp = httpx.post(
            f"{settings.SITE_API_BASE_URL}/internal/storage/upload-url",
            json={"key": key, "contentType": body.content_type},
            headers={"x-internal-key": settings.INTERNAL_API_KEY},
            timeout=10,
        )
        resp.raise_for_status()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Storage service error: {exc}")

    data = resp.json()
    return UploadUrlResponse(
        presigned_url=data["presignedUrl"],
        public_url=data["publicUrl"],
        key=key,
    )


@router.post("/{listing_id}/photos", response_model=CatalogListingResponse)
def register_photo(
    listing_id: str,
    body: PhotoRegisterRequest,
    _=Depends(require_permission("catalog:listings:write")),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone
    listing = _get_listing_or_404(listing_id, db)
    photos = list(listing.photos or [])
    photos.append(body.public_url)
    listing.photos = photos
    listing.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(listing)
    return listing


@router.delete("/{listing_id}/photos", response_model=CatalogListingResponse)
def delete_photo(
    listing_id: str,
    body: PhotoDeleteRequest,
    _=Depends(require_permission("catalog:listings:write")),
    db: Session = Depends(get_db),
):
    from datetime import datetime, timezone
    listing = _get_listing_or_404(listing_id, db)

    try:
        resp = httpx.request(
            "DELETE",
            f"{settings.SITE_API_BASE_URL}/internal/storage/object",
            json={"key": body.key},
            headers={"x-internal-key": settings.INTERNAL_API_KEY},
            timeout=10,
        )
        resp.raise_for_status()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Storage service error: {exc}")

    public_url_prefix = body.key
    photos = [p for p in (listing.photos or []) if not p.endswith(public_url_prefix)]
    listing.photos = photos
    listing.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(listing)
    return listing
