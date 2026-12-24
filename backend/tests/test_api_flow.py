"""End-to-end: the whole graded business rule in one scenario.

School targeting -> one-click apply -> guarded status machine.
"""

from app.models import School
from tests.helpers import auth, register


def make_offer(client, token: str, school_ids: list[int]) -> int:
    response = client.post(
        "/api/offers",
        headers=auth(token),
        json={
            "title": "Stage Ingénieur Frontend React",
            "description": "Refonte de l'espace client.",
            "city": "Alger",
            "duration_months": 4,
            "required_skills": ["JavaScript", "React", "CSS"],
            "school_ids": school_ids,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_full_application_flow(client, db):
    esi = School(name="ESI", city="Alger")
    other = School(name="Université de Blida 1", city="Blida")
    db.add_all([esi, other])
    db.commit()

    company_token = register(client, "hr@yassir.dz", "company", "Yassir Tech")
    offer_id = make_offer(client, company_token, [esi.id])

    student_token = register(client, "amine@usthb.dz", "student", "Amine Belkacem")
    profile = {
        "school_id": other.id,
        "skills": ["JS", "React"],
        "level": "Master 1",
        "city": "Alger",
    }
    saved = client.put("/api/students/me", headers=auth(student_token), json=profile)
    assert saved.status_code == 200, saved.text

    match = client.get(f"/api/offers/{offer_id}/match", headers=auth(student_token))
    assert match.status_code == 200
    assert match.json() == {
        "score": 67,
        "matched": ["javascript", "react"],
        "missing": ["css"],
    }

    blocked = client.post(
        f"/api/offers/{offer_id}/applications", headers=auth(student_token), json={}
    )
    assert blocked.status_code == 403, "an offer restricted to ESI must refuse another school"

    client.put(
        "/api/students/me",
        headers=auth(student_token),
        json={**profile, "school_id": esi.id},
    )
    applied = client.post(
        f"/api/offers/{offer_id}/applications",
        headers=auth(student_token),
        json={"cover_message": "Disponible dès juin."},
    )
    assert applied.status_code == 201, applied.text
    application_id = applied.json()["id"]
    assert applied.json()["status"] == "RECEIVED"

    duplicate = client.post(
        f"/api/offers/{offer_id}/applications", headers=auth(student_token), json={}
    )
    assert duplicate.status_code == 409

    applications = client.get(f"/api/offers/{offer_id}/applications", headers=auth(company_token))
    assert applications.status_code == 200
    assert len(applications.json()) == 1
    assert applications.json()[0]["student"]["full_name"] == "Amine Belkacem"

    def move(status: str):
        return client.patch(
            f"/api/applications/{application_id}/status",
            headers=auth(company_token),
            json={"status": status},
        )

    assert move("UNDER_REVIEW").status_code == 200
    assert move("ACCEPTED").status_code == 409, "cannot skip the interview step"
    assert move("INTERVIEW").status_code == 200
    assert move("ACCEPTED").status_code == 200
    assert move("REJECTED").status_code == 409, "a terminal status cannot move"

    mine = client.get("/api/applications/me", headers=auth(student_token))
    assert mine.status_code == 200
    assert mine.json()[0]["status"] == "ACCEPTED"
    assert len(mine.json()[0]["events"]) == 4

    intruder = register(client, "intruder@usthb.dz", "student", "Intruder")
    assert (
        client.get(f"/api/applications/{application_id}", headers=auth(intruder)).status_code == 404
    )
