"""Integration test for the bulk import endpoint (CSV upload + rejected lines)."""

from app.models import School, Specialty
from tests.helpers import register

CSV = """ecole,ville,specialite
USTHB,Alger,Informatique
USTHB,Alger,Informatique
,Alger,Informatique
ESI,Alger,Réseaux
"""


def test_admin_import_creates_reference_data_and_reports_bad_lines(client, db):
    response = client.post(
        "/api/admin/schools/import",
        headers={"X-Admin-Token": "test-admin-token"},
        files={"file": ("schools.csv", CSV, "text/csv")},
    )
    assert response.status_code == 200, response.text
    body = response.json()

    assert body["imported"] == 2
    assert body["created_schools"] == 2
    assert body["created_specialties"] == 2
    assert len(body["rejected"]) == 2
    assert {item["reason"] for item in body["rejected"]} == {
        "duplicate school + specialty",
        "missing school name",
    }

    assert db.query(School).count() == 2
    assert db.query(Specialty).count() == 2


def test_import_requires_the_operator_token(client):
    register(client, "someone@example.dz", "student")
    response = client.post(
        "/api/admin/schools/import",
        files={"file": ("schools.csv", CSV, "text/csv")},
    )
    assert response.status_code == 403
