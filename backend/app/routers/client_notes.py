from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.dependencies import get_current_staff, require_permission
from app.models.crm_client_notes import CrmClientNote, CrmClientNoteHistory
from app.models.crm_clients import CrmClientProfile
from app.models.crm_work_orders import CrmWorkOrder
from app.models.crm_staff import CrmStaffUser
from app.schemas.client_notes import NoteCreate, NoteUpdate, NoteResponse, NoteHistoryEntry

router = APIRouter()


def _note_response(note: CrmClientNote, db: Session) -> NoteResponse:
    creator = db.query(CrmStaffUser).filter(CrmStaffUser.id == note.created_by).first() if note.created_by else None
    updater = db.query(CrmStaffUser).filter(CrmStaffUser.id == note.updated_by).first() if note.updated_by else None
    return NoteResponse(
        id=note.id,
        client_profile_id=note.client_profile_id,
        work_order_id=note.work_order_id,
        content=note.content,
        created_by=note.created_by,
        created_by_name=creator.name if creator else None,
        created_at=note.created_at,
        updated_by=note.updated_by,
        updated_by_name=updater.name if updater else None,
        updated_at=note.updated_at,
        deleted_at=note.deleted_at,
    )


def _get_client_or_404(client_id: int, db: Session) -> CrmClientProfile:
    client = db.query(CrmClientProfile).filter(CrmClientProfile.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


def _get_note_or_404(note_id: int, client_id: int, db: Session) -> CrmClientNote:
    note = db.query(CrmClientNote).filter(
        CrmClientNote.id == note_id,
        CrmClientNote.client_profile_id == client_id,
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Note not found")
    return note


def _has_permission(staff_id: int, perm: str, db: Session) -> bool:
    from app.models.crm_staff import CrmRolePermission, CrmStaffUser
    staff = db.query(CrmStaffUser).filter(CrmStaffUser.id == staff_id).first()
    if not staff:
        return False
    return bool(db.query(CrmRolePermission).filter(
        CrmRolePermission.role_id == staff.role_id,
        CrmRolePermission.permission == perm,
    ).first())


@router.get("/{client_id}/notes", response_model=List[NoteResponse])
def list_notes(
    client_id: int,
    include_deleted: bool = Query(False),
    current_staff=Depends(require_permission("notes:read")),
    db: Session = Depends(get_db),
):
    _get_client_or_404(client_id, db)
    q = db.query(CrmClientNote).filter(CrmClientNote.client_profile_id == client_id)
    if include_deleted:
        if not _has_permission(current_staff.id, "notes:manage", db):
            raise HTTPException(status_code=403, detail="Permission required: notes:manage")
    else:
        q = q.filter(CrmClientNote.deleted_at.is_(None))
    notes = q.order_by(CrmClientNote.created_at.desc()).all()
    return [_note_response(n, db) for n in notes]


@router.post("/{client_id}/notes", response_model=NoteResponse, status_code=201)
def create_note(
    client_id: int,
    body: NoteCreate,
    current_staff=Depends(require_permission("notes:write")),
    db: Session = Depends(get_db),
):
    if not body.content.strip():
        raise HTTPException(status_code=422, detail="content cannot be empty")
    _get_client_or_404(client_id, db)

    if body.work_order_id:
        wo = db.query(CrmWorkOrder).filter(
            CrmWorkOrder.id == body.work_order_id,
            CrmWorkOrder.client_id == client_id,
        ).first()
        if not wo:
            raise HTTPException(status_code=422, detail="work_order_id does not belong to this client")

    note = CrmClientNote(
        client_profile_id=client_id,
        work_order_id=body.work_order_id,
        content=body.content,
        created_by=current_staff.id,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return _note_response(note, db)


@router.patch("/{client_id}/notes/{note_id}", response_model=NoteResponse)
def update_note(
    client_id: int,
    note_id: int,
    body: NoteUpdate,
    current_staff=Depends(require_permission("notes:write")),
    db: Session = Depends(get_db),
):
    if not body.content.strip():
        raise HTTPException(status_code=422, detail="content cannot be empty")
    _get_client_or_404(client_id, db)
    note = _get_note_or_404(note_id, client_id, db)

    can_manage = _has_permission(current_staff.id, "notes:manage", db)
    if note.created_by != current_staff.id and not can_manage:
        raise HTTPException(status_code=403, detail="Cannot edit another staff member's note")

    history = CrmClientNoteHistory(
        note_id=note.id,
        content=note.content,
        changed_by=current_staff.id,
        changed_at=datetime.now(timezone.utc),
    )
    db.add(history)

    note.content = body.content
    note.updated_by = current_staff.id
    note.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(note)
    return _note_response(note, db)


@router.delete("/{client_id}/notes/{note_id}", status_code=204)
def delete_note(
    client_id: int,
    note_id: int,
    current_staff=Depends(require_permission("notes:write")),
    db: Session = Depends(get_db),
):
    _get_client_or_404(client_id, db)
    note = _get_note_or_404(note_id, client_id, db)

    can_manage = _has_permission(current_staff.id, "notes:manage", db)
    if note.created_by != current_staff.id and not can_manage:
        raise HTTPException(status_code=403, detail="Cannot delete another staff member's note")

    note.deleted_at = datetime.now(timezone.utc)
    db.commit()


@router.get("/{client_id}/notes/{note_id}/history", response_model=List[NoteHistoryEntry])
def note_history(
    client_id: int,
    note_id: int,
    _=Depends(require_permission("notes:read")),
    db: Session = Depends(get_db),
):
    _get_client_or_404(client_id, db)
    _get_note_or_404(note_id, client_id, db)
    entries = (
        db.query(CrmClientNoteHistory)
        .filter(CrmClientNoteHistory.note_id == note_id)
        .order_by(CrmClientNoteHistory.changed_at.desc())
        .all()
    )
    result = []
    for e in entries:
        changer = db.query(CrmStaffUser).filter(CrmStaffUser.id == e.changed_by).first()
        result.append(NoteHistoryEntry(
            id=e.id,
            note_id=e.note_id,
            content=e.content,
            changed_by=e.changed_by,
            changed_by_name=changer.name if changer else None,
            changed_at=e.changed_at,
        ))
    return result
