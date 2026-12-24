from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import company_for, require_company
from ..models import User
from ..schemas import CompanyIn, CompanyOut

router = APIRouter(prefix="/api/companies", tags=["companies"])


@router.get("/me", response_model=CompanyOut)
def read_my_company(
    user: User = Depends(require_company), db: Session = Depends(get_db)
) -> CompanyOut:
    return CompanyOut.model_validate(company_for(user, db))


@router.put("/me", response_model=CompanyOut)
def update_my_company(
    payload: CompanyIn,
    user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> CompanyOut:
    company = company_for(user, db)
    for field, value in payload.model_dump().items():
        setattr(company, field, value)
    db.commit()
    db.refresh(company)
    return CompanyOut.model_validate(company)
