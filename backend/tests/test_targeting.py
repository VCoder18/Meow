from app.models import Offer, School, StudentProfile
from app.serializers import school_eligible


def offer_targeting(school_ids: list[int]) -> Offer:
    offer = Offer(title="Stage test")
    offer.target_schools = [School(id=i, name=f"School {i}") for i in school_ids]
    return offer


def test_offer_without_targeting_accepts_every_school():
    profile = StudentProfile(user_id=1, school_id=42)
    assert school_eligible(profile, offer_targeting([])) is True


def test_student_from_a_partner_school_is_eligible():
    profile = StudentProfile(user_id=1, school_id=3)
    assert school_eligible(profile, offer_targeting([1, 3])) is True


def test_student_from_another_school_is_not_eligible():
    profile = StudentProfile(user_id=1, school_id=9)
    assert school_eligible(profile, offer_targeting([1, 3])) is False
