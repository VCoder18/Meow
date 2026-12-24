"""Turning ORM objects into API payloads. Routers stay thin because of this."""

from .models import Application, Company, Offer, StudentProfile, User
from .schemas import (
    ApplicationOut,
    CompanyCard,
    MatchOut,
    OfferListItem,
    OfferOut,
    StudentCard,
    StudentProfileOut,
)
from .services.application_state import allowed_next
from .services.skills import score_match


def skill_names(profile: StudentProfile) -> list[str]:
    return [link.skill.canonical for link in profile.skills if link.skill is not None]


def compute_match(profile: StudentProfile, offer: Offer) -> MatchOut | None:
    if not offer.required_skills:
        return None
    result = score_match(skill_names(profile), offer.required_skills)
    return MatchOut(score=result.score, matched=result.matched, missing=result.missing)


def school_eligible(profile: StudentProfile, offer: Offer) -> bool:
    if not offer.target_schools:
        return True
    return profile.school_id in {school.id for school in offer.target_schools}


def company_card(company: Company) -> CompanyCard:
    return CompanyCard(
        name=company.name,
        sector=company.sector,
        city=company.city,
        website=company.website,
        logo_url=company.logo_url,
    )


def student_card(user: User, profile: StudentProfile) -> StudentCard:
    return StudentCard(
        full_name=user.full_name,
        email=user.email,
        headline=profile.headline,
        school_name=profile.school.name if profile.school else "",
        specialty_name=profile.specialty.name if profile.specialty else "",
        level=profile.level,
        city=profile.city,
        github_username=profile.github_username,
        skills=skill_names(profile),
    )


def to_student_profile_out(user: User, profile: StudentProfile) -> StudentProfileOut:
    return StudentProfileOut(
        full_name=user.full_name,
        email=user.email,
        headline=profile.headline,
        summary=profile.summary,
        school_id=profile.school_id,
        school_name=profile.school.name if profile.school else "",
        specialty_id=profile.specialty_id,
        specialty_name=profile.specialty.name if profile.specialty else "",
        level=profile.level,
        city=profile.city,
        github_username=profile.github_username,
        skills=skill_names(profile),
        educations=profile.educations,
        experiences=profile.experiences,
    )


def to_offer_item(
    offer: Offer,
    *,
    profile: StudentProfile | None = None,
    applied_offer_ids: set[int] | None = None,
    application_counts: dict[int, int] | None = None,
) -> OfferListItem:
    item = OfferListItem(
        id=offer.id,
        title=offer.title,
        city=offer.city,
        duration_months=offer.duration_months,
        required_skills=offer.required_skills or [],
        is_active=offer.is_active,
        created_at=offer.created_at,
        company=company_card(offer.company),
    )
    if profile is not None:
        match = compute_match(profile, offer)
        item.match_score = match.score if match else None
        item.school_eligible = school_eligible(profile, offer)
        item.already_applied = offer.id in (applied_offer_ids or set())
    if application_counts is not None:
        item.applications_count = application_counts.get(offer.id, 0)
    return item


def to_offer_out(offer: Offer, profile: StudentProfile | None) -> OfferOut:
    item = to_offer_item(offer, profile=profile)
    return OfferOut(
        **item.model_dump(),
        description=offer.description,
        schools=offer.target_schools,
        match=compute_match(profile, offer) if profile else None,
    )


def to_application_out(application: Application, viewer_role: str) -> ApplicationOut:
    offer = application.offer
    payload = ApplicationOut(
        id=application.id,
        status=application.status,
        cover_message=application.cover_message,
        created_at=application.created_at,
        updated_at=application.updated_at,
        offer_id=offer.id,
        offer_title=offer.title,
        company_name=offer.company.name,
        events=application.events,
        allowed_next=allowed_next(application.status) if viewer_role == "company" else [],
        match=compute_match(application.student, offer),
    )
    if viewer_role == "company":
        payload.student = student_card(application.student.user, application.student)
    return payload
