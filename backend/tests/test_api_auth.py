from tests.helpers import auth, register


def test_register_returns_a_usable_token(client):
    token = register(client, "student@example.dz", "student")
    me = client.get("/api/auth/me", headers=auth(token))
    assert me.status_code == 200
    assert me.json()["role"] == "student"


def test_duplicate_email_is_refused(client):
    register(client, "dup@example.dz", "student")
    response = client.post(
        "/api/auth/register",
        json={
            "email": "DUP@example.dz",
            "password": "Password123!",
            "full_name": "Copy Cat",
            "role": "student",
        },
    )
    assert response.status_code == 409


def test_wrong_password_is_refused(client):
    register(client, "login@example.dz", "student")
    response = client.post(
        "/api/auth/login", json={"email": "login@example.dz", "password": "wrong-password"}
    )
    assert response.status_code == 401


def test_protected_route_without_token_is_401(client):
    assert client.get("/api/students/me").status_code == 401


def test_garbage_token_is_401(client):
    assert client.get("/api/students/me", headers=auth("not-a-token")).status_code == 401


def test_student_cannot_reach_company_routes(client):
    token = register(client, "s@example.dz", "student")
    assert client.get("/api/companies/me", headers=auth(token)).status_code == 403
    assert (
        client.post("/api/offers", headers=auth(token), json={"title": "Stage pirate"}).status_code
        == 403
    )


def test_company_cannot_reach_student_routes(client):
    token = register(client, "c@example.dz", "company", "Company")
    assert client.get("/api/students/me", headers=auth(token)).status_code == 403
