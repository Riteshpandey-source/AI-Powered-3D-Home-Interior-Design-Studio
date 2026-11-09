from fastapi.testclient import TestClient
from app.main import app

def test_guest_session_generation():
    client = TestClient(app)
    res = client.post("/api/auth/guest-session")
    assert res.status_code == 201
    data = res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    user = data["user"]
    assert user["is_guest"] is True
    assert user["is_superuser"] is False
    assert user["is_active"] is True
    assert "guest_" in user["email"]


def test_independent_guest_isolation():
    client = TestClient(app)
    
    # 1. Create Guest Session A
    res_a = client.post("/api/auth/guest-session")
    assert res_a.status_code == 201
    token_a = res_a.json()["access_token"]
    user_a = res_a.json()["user"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # 2. Create Guest Session B
    res_b = client.post("/api/auth/guest-session")
    assert res_b.status_code == 201
    token_b = res_b.json()["access_token"]
    user_b = res_b.json()["user"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Ensure unique IDs
    assert user_a["id"] != user_b["id"]
    assert token_a != token_b

    # 3. Guest A creates a room project
    create_payload = {
        "title": "Guest A Penthouse",
        "input_method": "capture",
        "dimensions": {"width": 6.0, "length": 8.0, "height": 3.0, "unit": "meters"}
    }
    proj_res = client.post("/api/rooms", json=create_payload, headers=headers_a)
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    # 4. Guest A can read their room
    get_res = client.get(f"/api/rooms/{project_id}", headers=headers_a)
    assert get_res.status_code == 200
    assert get_res.json()["title"] == "Guest A Penthouse"

    # 5. Guest B CANNOT read Guest A's room (404 Not Found)
    b_read_res = client.get(f"/api/rooms/{project_id}", headers=headers_b)
    assert b_read_res.status_code == 404

    # 6. Guest B CANNOT update Guest A's room (404 Not Found)
    b_update_res = client.put(
        f"/api/rooms/{project_id}",
        json={"title": "Hacked Title"},
        headers=headers_b
    )
    assert b_update_res.status_code == 404

    # Verify title was NOT modified
    verify_res = client.get(f"/api/rooms/{project_id}", headers=headers_a)
    assert verify_res.json()["title"] == "Guest A Penthouse"

    # 7. Guest B CANNOT delete Guest A's room (404 Not Found)
    b_delete_res = client.delete(f"/api/rooms/{project_id}", headers=headers_b)
    assert b_delete_res.status_code == 404

    # 8. Guest B list does NOT contain Guest A's room
    b_list_res = client.get("/api/rooms", headers=headers_b)
    assert b_list_res.status_code == 200
    b_room_ids = [p["id"] for p in b_list_res.json()["projects"]]
    assert project_id not in b_room_ids

    # 9. Guest A list DOES contain Guest A's room
    a_list_res = client.get("/api/rooms", headers=headers_a)
    assert a_list_res.status_code == 200
    a_room_ids = [p["id"] for p in a_list_res.json()["projects"]]
    assert project_id in a_room_ids


def test_guest_no_superuser_privileges():
    client = TestClient(app)
    res = client.post("/api/auth/guest-session")
    token = res.json()["access_token"]
    user = res.json()["user"]
    assert user["is_superuser"] is False
    assert user["is_guest"] is True


def test_invalid_and_unauthorized_access():
    client = TestClient(app)
    # No token
    res = client.get("/api/rooms")
    assert res.status_code == 401

    # Fake / invalid token
    res_fake = client.get("/api/rooms", headers={"Authorization": "Bearer fake_token_12345"})
    assert res_fake.status_code == 401

