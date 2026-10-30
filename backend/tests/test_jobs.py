import io
from fastapi.testclient import TestClient


def create_mock_png() -> bytes:
    # 1x1 valid PNG binary bytes
    return (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
        b"\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01"
        b"\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    )


def test_submit_redesign_room_job(client: TestClient, auth_headers):
    file_bytes = create_mock_png()
    files = {"image": ("test_bedroom.png", io.BytesIO(file_bytes), "image/png")}
    data = {
        "room_type": "Master Bedroom",
        "style": "Scandinavian Modern",
        "prompt": "Warm ambient lighting with white oak flooring",
        "strength": "0.75"
    }
    response = client.post("/api/ai/redesign-room", data=data, files=files, headers=auth_headers)
    assert response.status_code == 202
    job = response.json()
    assert "id" in job
    assert job["task_type"] == "redesign_interior"
    assert job["status"] in ["queued", "processing", "completed"]

    # Poll job status
    job_id = job["id"]
    status_res = client.get(f"/api/jobs/{job_id}", headers=auth_headers)
    assert status_res.status_code == 200
    assert status_res.json()["id"] == job_id


def test_submit_remove_object_job(client: TestClient, auth_headers):
    base_bytes = create_mock_png()
    mask_bytes = create_mock_png()
    files = {
        "image": ("living_room.png", io.BytesIO(base_bytes), "image/png"),
        "mask": ("living_room_mask.png", io.BytesIO(mask_bytes), "image/png")
    }
    data = {"mode": "clean_erase"}
    response = client.post("/api/ai/remove-object", data=data, files=files, headers=auth_headers)
    assert response.status_code == 202
    job = response.json()
    assert job["task_type"] == "remove_object"


def test_invalid_upload_extension(client: TestClient, auth_headers):
    invalid_file = {"image": ("malicious.exe", io.BytesIO(b"executable content"), "application/octet-stream")}
    data = {"room_type": "Living Room"}
    response = client.post("/api/ai/redesign-room", data=data, files=invalid_file, headers=auth_headers)
    assert response.status_code == 400
    assert "Unsupported file extension" in response.json()["detail"]


def test_get_nonexistent_job(client: TestClient, auth_headers):
    response = client.get("/api/jobs/nonexistent-uuid-1234", headers=auth_headers)
    assert response.status_code == 404
