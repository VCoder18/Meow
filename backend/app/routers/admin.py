import secrets

from fastapi import APIRouter, Depends, File, Header, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..schemas import ImportReportOut
from ..services.importer import apply_import, parse_schools_file

router = APIRouter(prefix="/api/admin", tags=["admin"])


def _require_admin_token(x_admin_token: str) -> None:
    # Bulk imports change shared reference data, so they need an operator token
    # instead of any authenticated account. Unset token => feature disabled.
    if not settings.admin_token:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Bulk import is disabled: ADMIN_TOKEN is not configured",
        )
    if not secrets.compare_digest(x_admin_token, settings.admin_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid admin token")


@router.post("/schools/import", response_model=ImportReportOut)
async def import_schools(
    file: UploadFile = File(...),
    x_admin_token: str = Header(default=""),
    db: Session = Depends(get_db),
) -> ImportReportOut:
    """Import a dirty CSV/JSON of schools + specialties and return the report."""
    _require_admin_token(x_admin_token)

    raw = (await file.read()).decode("utf-8-sig", errors="replace")
    if not raw.strip():
        raise HTTPException(status_code=422, detail="The uploaded file is empty")

    report = parse_schools_file(file.filename or "schools.csv", raw)
    return ImportReportOut(**apply_import(db, report))
