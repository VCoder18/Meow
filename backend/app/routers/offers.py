from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..db import get_db
from ..deps import (
    company_for,
    get_current_user,
    require_company,
    require_student,
    student_profile_for,
)
from ..models import ROLE_COMPANY, Application, ApplicationEvent, Offer, School, User
from ..schemas import ApplicationIn, ApplicationOut, MatchOut, OfferIn, OfferListItem, OfferOut
from ..serializers import (
    compute_match,
    school_eligible,
    to_application_out,
    to_offer_item,
    to_offer_out,
)
from ..services.application_state import RECEIVED
from ..services.skills import normalize_all

router = APIRouter(prefix="/api/offers", tags=["offers"])


def _load_schools(db: Session, school_ids: list[int]) -> list[School]:
    unique_ids = sorted(set(school_ids))
    if not unique_ids:
        return []
    schools = list(db.scalars(select(School).where(School.id.in_(unique_ids))))
    if len(schools) != len(unique_ids):
        raise HTTPException(status_code=422, detail="One of the selected schools does not exist")
    return schools


def _offer_owned_by(db: Session, offer_id: int, user: User) -> Offer:
    offer = db.get(Offer, offer_id)
    company = company_for(user, db)
    if offer is None or offer.company_id != company.user_id:
        raise HTTPException(status_code=404, detail="Offer not found")
    return offer


@router.get("", response_model=list[OfferListItem])
def list_offers(
    q: str | None = Query(default=None, max_length=80),
    city: str | None = Query(default=None, max_length=80),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[OfferListItem]:
    if user.role == ROLE_COMPANY:
        return _list_company_offers(db, user)

    profile = student_profile_for(user, db)
    query = select(Offer).where(Offer.is_active.is_(True)).order_by(Offer.created_at.desc())
    if q:
        query = query.where(Offer.title.ilike(f"%{q}%"))
    if city:
        query = query.where(Offer.city.ilike(f"%{city}%"))

    offers = list(db.scalars(query))
    applied = set(
        db.scalars(select(Application.offer_id).where(Application.student_id == profile.user_id))
    )
    return [to_offer_item(offer, profile=profile, applied_offer_ids=applied) for offer in offers]


def _list_company_offers(db: Session, user: User) -> list[OfferListItem]:
    company = company_for(user, db)
    counts = dict(
        db.execute(
            select(Application.offer_id, func.count(Application.id))
            .join(Offer, Offer.id == Application.offer_id)
            .where(Offer.company_id == company.user_id)
            .group_by(Application.offer_id)
        ).all()
    )
    offers = list(
        db.scalars(
            select(Offer)
            .where(Offer.company_id == company.user_id)
            .order_by(Offer.created_at.desc())
        )
    )
    return [to_offer_item(offer, application_counts=counts) for offer in offers]


@router.post("", response_model=OfferOut, status_code=status.HTTP_201_CREATED)
def create_offer(
    payload: OfferIn,
    user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> OfferOut:
    company = company_for(user, db)
    offer = Offer(
        company_id=company.user_id,
        title=payload.title.strip(),
        description=payload.description,
        city=payload.city,
        duration_months=payload.duration_months,
        required_skills=normalize_all(payload.required_skills),
        target_schools=_load_schools(db, payload.school_ids),
    )
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return to_offer_out(offer, None)


@router.get("/{offer_id}", response_model=OfferOut)
def read_offer(
    offer_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> OfferOut:
    offer = db.get(Offer, offer_id)
    if offer is None:
        raise HTTPException(status_code=404, detail="Offer not found")

    if user.role == ROLE_COMPANY:
        if offer.company_id != company_for(user, db).user_id:
            raise HTTPException(status_code=404, detail="Offer not found")
        return to_offer_out(offer, None)

    profile = student_profile_for(user, db)
    if not offer.is_active:
        raise HTTPException(status_code=404, detail="Offer not found")
    return to_offer_out(offer, profile)


@router.put("/{offer_id}", response_model=OfferOut)
def update_offer(
    offer_id: int,
    payload: OfferIn,
    user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> OfferOut:
    offer = _offer_owned_by(db, offer_id, user)
    offer.title = payload.title.strip()
    offer.description = payload.description
    offer.city = payload.city
    offer.duration_months = payload.duration_months
    offer.required_skills = normalize_all(payload.required_skills)
    offer.target_schools = _load_schools(db, payload.school_ids)
    db.commit()
    db.refresh(offer)
    return to_offer_out(offer, None)


@router.delete("/{offer_id}", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_offer(
    offer_id: int, user: User = Depends(require_company), db: Session = Depends(get_db)
) -> None:
    offer = _offer_owned_by(db, offer_id, user)
    offer.is_active = False
    db.commit()


@router.get("/{offer_id}/match", response_model=MatchOut)
def read_match(
    offer_id: int,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> MatchOut:
    offer = db.get(Offer, offer_id)
    if offer is None:
        raise HTTPException(status_code=404, detail="Offer not found")
    profile = student_profile_for(user, db)
    match = compute_match(profile, offer)
    if match is None:
        raise HTTPException(status_code=422, detail="This offer lists no required skills")
    return match


@router.get("/{offer_id}/applications", response_model=list[ApplicationOut])
def list_offer_applications(
    offer_id: int,
    user: User = Depends(require_company),
    db: Session = Depends(get_db),
) -> list[ApplicationOut]:
    offer = _offer_owned_by(db, offer_id, user)
    return [to_application_out(application, "company") for application in offer.applications]


@router.post(
    "/{offer_id}/applications",
    response_model=ApplicationOut,
    status_code=status.HTTP_201_CREATED,
)
def apply_to_offer(
    offer_id: int,
    payload: ApplicationIn,
    user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> ApplicationOut:
    offer = db.get(Offer, offer_id)
    if offer is None or not offer.is_active:
        raise HTTPException(status_code=404, detail="Offer not found")

    profile = student_profile_for(user, db)
    if not school_eligible(profile, offer):
        raise HTTPException(
            status_code=403,
            detail="This offer is reserved to partner schools",
        )

    already = db.scalar(
        select(Application).where(
            Application.offer_id == offer.id, Application.student_id == profile.user_id
        )
    )
    if already is not None:
        raise HTTPException(status_code=409, detail="You already applied to this offer")

    application = Application(
        offer_id=offer.id,
        student_id=profile.user_id,
        status=RECEIVED,
        cover_message=payload.cover_message,
    )
    application.events.append(
        ApplicationEvent(from_status="", to_status=RECEIVED, actor_id=user.id)
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return to_application_out(application, "student")
