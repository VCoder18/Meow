from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import (
    company_for,
    get_current_user,
    require_company,
    require_student,
)
from ..models import ROLE_COMPANY, Application, ApplicationEvent, User
from ..schemas import ApplicationOut, StatusIn
from ..serializers import to_application_out
from ..services.application_state import InvalidTransition, ensure_transition

router = APIRouter(prefix="/api/applications", tags=["applications"])


def _load_for_viewer(db: Session, application_id: int, user: User) -> Application:
    application = db.get(Application, application_id)
    if application is None:
        raise HTTPException(status_code=404, detail="Application not found")

    if user.role == ROLE_COMPANY:
        if application.offer.company_id != company_for(user, db).user_id:
            raise HTTPException(status_code=404, detail="Application not found")
    elif application.student_id != user.id:
        raise HTTPException(status_code=404, detail="Application not found")

    return application


@router.get("/me", response_model=list[ApplicationOut])
def list_my_applications(
    user: User = Depends(require_student), db: Session = Depends(get_db)
) -> list[ApplicationOut]:
    applications = db.scalars(
        select(Application)
        .where(Application.student_id == user.id)
        .order_by(Application.created_at.desc())
    )
    return [to_application_out(application, "student") for application in applications]


@router.get("/{application_id}", response_model=ApplicationOut)
def read_application(
    application_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationOut:
    application = _load_for_viewer(db, application_id, user)
    return to_application_out(application, user.role)


@router.patch("/{application_id}/status", response_model=ApplicationOut)
def change_status(
    application_id: int,
    payload: StatusIn,
    user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> ApplicationOut:
    application = _load_for_viewer(db, application_id, user)

    try:
        ensure_transition(application.status, payload.status)
    except InvalidTransition as error:
        raise HTTPException(status_code=409, detail=str(error)) from error

    previous = application.status
    application.status = payload.status
    db.add(
        ApplicationEvent(
            application_id=application.id,
            from_status=previous,
            to_status=payload.status,
            actor_id=user.id,
        )
    )
    db.commit()
    db.refresh(application)
    return to_application_out(application, "company")
