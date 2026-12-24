from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user
from ..models import School, Skill, Specialty, User
from ..schemas import SchoolOut, SpecialtyOut

router = APIRouter(prefix="/api/meta", tags=["meta"])


@router.get("/schools", response_model=list[SchoolOut])
def list_schools(
    _: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[SchoolOut]:
    return list(db.scalars(select(School).order_by(School.name)))


@router.get("/specialties", response_model=list[SpecialtyOut])
def list_specialties(
    school_id: int | None = Query(default=None),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SpecialtyOut]:
    query = select(Specialty).order_by(Specialty.name)
    if school_id is not None:
        query = query.where(Specialty.school_id == school_id)
    return list(db.scalars(query))


@router.get("/skills", response_model=list[str])
def list_skills(_: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[str]:
    return list(db.scalars(select(Skill.canonical).order_by(Skill.canonical)))
