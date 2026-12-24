def auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def register(client, email: str, role: str, full_name: str = "Test User") -> str:
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": "Password123!", "full_name": full_name, "role": role},
    )
    assert response.status_code == 201, response.text
    return response.json()["access_token"]
