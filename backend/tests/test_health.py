from fastapi.testclient import TestClient


def test_root_endpoint(client: TestClient):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "documentation" in data
    assert data["health"] == "/api/health"


def test_health_endpoint(client: TestClient):
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database"] == "connected"


def test_openapi_schema(client: TestClient):
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert "paths" in schema
    assert "/api/auth/register" in schema["paths"]
    assert "/api/ai/redesign-room" in schema["paths"]
    assert "/api/projects" in schema["paths"]
    assert "/api/jobs/{job_id}" in schema["paths"]


def test_ai_capabilities_endpoint(client: TestClient):
    response = client.get("/api/ai/capabilities")
    assert response.status_code == 200
    data = response.json()
    assert "device" in data
    assert "models" in data
    assert "object_removal" in data["models"]
    assert data["models"]["object_removal"]["cpu_ready"] is True
