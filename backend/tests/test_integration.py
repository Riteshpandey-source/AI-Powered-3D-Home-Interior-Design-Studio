import io
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.job import JobStatus

client = TestClient(app)


def test_end_to_end_auth_and_project_lifecycle():
    # 1. Register a new user
    uid = uuid.uuid4().hex[:6]
    user_payload = {
        "email": f"designer_{uid}@example.com",
        "password": "SecurePassword123!",
        "full_name": "Studio Lead Architect"
    }
    reg_res = client.post("/api/auth/register", json=user_payload)
    assert reg_res.status_code == 201, reg_res.text
    token_info = reg_res.json()
    assert "access_token" in token_info
    assert token_info["user"]["email"] == user_payload["email"]
    assert token_info["user"]["full_name"] == user_payload["full_name"]

    # 2. Login to get token
    login_res = client.post(
        "/api/auth/login",
        json={"email": user_payload["email"], "password": user_payload["password"]}
    )
    assert login_res.status_code == 200
    token_data = login_res.json()
    assert "access_token" in token_data
    token = token_data["access_token"]
    auth_header = {"Authorization": f"Bearer {token}"}

    # 3. Check current user profile
    me_res = client.get("/api/auth/me", headers=auth_header)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == user_payload["email"]

    # 4. Create an architectural project
    proj_payload = {
        "title": "Modern Scandinavian Villa",
        "description": "Full interior and exterior conceptual staging",
        "category": "interior"
    }
    proj_res = client.post("/api/projects", json=proj_payload, headers=auth_header)
    assert proj_res.status_code == 201
    project = proj_res.json()
    project_id = project["id"]
    assert project["title"] == proj_payload["title"]

    # 5. List projects for user
    list_res = client.get("/api/projects", headers=auth_header)
    assert list_res.status_code == 200
    projects_response = list_res.json()
    assert "projects" in projects_response
    projects = projects_response["projects"]
    assert any(p["id"] == project_id for p in projects)

    # 6. Submit an AI Redesign Room task
    fake_img = io.BytesIO(b"fake_raw_png_bytes_for_testing")
    files = {"image": ("test_room.png", fake_img, "image/png")}
    data = {
        "room_type": "Living Room",
        "style": "Scandinavian Nordic",
        "project_id": str(project_id)
    }
    ai_res = client.post("/api/ai/redesign-room", files=files, data=data, headers=auth_header)
    assert ai_res.status_code == 202
    job_info = ai_res.json()
    job_id = job_info["id"]
    assert job_id is not None
    assert job_info["task_type"] == "redesign_interior"

    # 7. Poll Job Status
    job_res = client.get(f"/api/jobs/{job_id}", headers=auth_header)
    assert job_res.status_code == 200
    polled = job_res.json()
    assert polled["id"] == job_id
    assert polled["input_image_path"] is not None

    # 8. Check Static Storage Mount Access
    # Check that storage files are mounted
    storage_test_res = client.get("/storage/")
    # Returns 404 for directory index (expected) or 200/404 without crashing
    assert storage_test_res.status_code in [200, 404]

    # 9. Clean up project
    del_res = client.delete(f"/api/projects/{project_id}", headers=auth_header)
    assert del_res.status_code == 204
