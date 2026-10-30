from fastapi.testclient import TestClient


def test_create_and_list_projects(client: TestClient, auth_headers):
    # Create project
    create_payload = {
        "title": "Minimalist Penthouse",
        "description": "Penthouse interior with natural oak and neutral stones",
        "category": "interior"
    }
    response = client.post("/api/projects", json=create_payload, headers=auth_headers)
    assert response.status_code == 201
    created = response.json()
    assert created["title"] == "Minimalist Penthouse"
    project_id = created["id"]

    # List projects
    list_res = client.get("/api/projects", headers=auth_headers)
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert list_data["total"] >= 1
    assert any(p["id"] == project_id for p in list_data["projects"])

    # Get project by ID
    get_res = client.get(f"/api/projects/{project_id}", headers=auth_headers)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == project_id

    # Update project
    update_payload = {"title": "Updated Penthouse Project"}
    update_res = client.put(f"/api/projects/{project_id}", json=update_payload, headers=auth_headers)
    assert update_res.status_code == 200
    assert update_res.json()["title"] == "Updated Penthouse Project"

    # Delete project
    del_res = client.delete(f"/api/projects/{project_id}", headers=auth_headers)
    assert del_res.status_code == 204

    # Confirm deletion
    confirm_res = client.get(f"/api/projects/{project_id}", headers=auth_headers)
    assert confirm_res.status_code == 404


def test_project_user_isolation(client: TestClient, auth_headers, secondary_auth_headers):
    # User 1 creates project
    create_payload = {"title": "User 1 Secret Project", "category": "exterior"}
    create_res = client.post("/api/projects", json=create_payload, headers=auth_headers)
    assert create_res.status_code == 201
    project_id = create_res.json()["id"]

    # User 2 attempts to view User 1's project -> 404
    sec_get_res = client.get(f"/api/projects/{project_id}", headers=secondary_auth_headers)
    assert sec_get_res.status_code == 404

    # User 2 attempts to delete User 1's project -> 404
    sec_del_res = client.delete(f"/api/projects/{project_id}", headers=secondary_auth_headers)
    assert sec_del_res.status_code == 404
