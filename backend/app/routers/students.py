from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import get_current_user, require_student, student_profile_for
from ..models import Education, Experience, School, Skill, StudentProfile, StudentSkill, User
from ..schemas import GithubUserOut, StudentProfileIn, StudentProfileOut
from ..serializers import to_student_profile_out
from ..services.github import enrich
from ..services.skills import normalize_all

router = APIRouter(prefix="/api/students", tags=["students"])


def _require_school(db: Session, school_id: int | None, specialty_id: int | None) -> None:
    if school_id is not None and db.get(School, school_id) is None:
        raise HTTPException(status_code=422, detail="Unknown school")
    if specialty_id is not None and db.get(School, specialty_id) is None:
        # Specialty ids come from /api/meta/specialties; the check is repeated here
        # so a hand-made request cannot store a dangling reference.
        from ..models import Specialty

        if db.get(Specialty, specialty_id) is None:
            raise HTTPException(status_code=422, detail="Unknown specialty")


def _sync_skills(db: Session, profile: StudentProfile, names: list[str]) -> None:
    db.execute(delete(StudentSkill).where(StudentSkill.student_id == profile.user_id))
    db.flush()
    for canonical in normalize_all(names):
        skill = db.scalar(select(Skill).where(Skill.canonical == canonical))
        if skill is None:
            skill = Skill(canonical=canonical)
            db.add(skill)
            db.flush()
        db.add(StudentSkill(student_id=profile.user_id, skill_id=skill.id))


@router.get("/me", response_model=StudentProfileOut)
def read_my_profile(
    user: User = Depends(require_student), db: Session = Depends(get_db)
) -> StudentProfileOut:
    return to_student_profile_out(user, student_profile_for(user, db))


@router.put("/me", response_model=StudentProfileOut)
def update_my_profile(
    payload: StudentProfileIn,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> StudentProfileOut:
    _require_school(db, payload.school_id, payload.specialty_id)
    profile = student_profile_for(user, db)

    profile.headline = payload.headline
    profile.summary = payload.summary
    profile.school_id = payload.school_id
    profile.specialty_id = payload.specialty_id
    profile.level = payload.level
    profile.city = payload.city
    profile.github_username = payload.github_username

    profile.educations = [Education(**education.model_dump()) for education in payload.educations]
    profile.experiences = [
        Experience(**experience.model_dump()) for experience in payload.experiences
    ]
    _sync_skills(db, profile, payload.skills)

    db.commit()
    db.expire(profile)
    return to_student_profile_out(user, profile)


@router.get("/me/github", response_model=GithubUserOut)
async def read_my_github(
    user: User = Depends(require_student), db: Session = Depends(get_db)
) -> GithubUserOut:
    """Public GitHub API, behind a 24h cache and a 5s timeout."""
    profile = student_profile_for(user, db)
    return GithubUserOut(**await enrich(db, profile.github_username))


@router.get("/{student_id}", response_model=StudentProfileOut)
def read_student_public(
    student_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StudentProfileOut:
    """Any authenticated user may read a profile; only the owner may edit it."""
    profile = db.get(StudentProfile, student_id)
    if profile is None:
        raise HTTPException(status_code=404, detail="Student not found")
    return to_student_profile_out(profile.user, profile)
