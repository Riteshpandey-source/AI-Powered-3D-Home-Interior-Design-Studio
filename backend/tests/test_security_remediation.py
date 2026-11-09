import uuid
from pathlib import Path
import pytest
from pydantic import ValidationError
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.rate_limit import InMemoryRateLimiter
from app.models.job import Job
from app.schemas.job import JobStatus, JobTaskType
from app.models.user import User


def test_job_authorization_guest_isolation(client: TestClient, db_session: Session):
    """Priority 1: Ensure strict guest ownership and token verification on jobs."""
    # 1. Create two guest sessions
    res_a = client.post("/api/auth/guest-session")
    assert res_a.status_code == 201
    guest_a_token = res_a.json()["access_token"]
    guest_a_id = res_a.json()["user"]["id"]

    res_b = client.post("/api/auth/guest-session")
    assert res_b.status_code == 201
    guest_b_token = res_b.json()["access_token"]

    # 2. Create job belonging to Guest A
    job_id = f"test-job-{uuid.uuid4().hex[:8]}"
    job = Job(
        id=job_id,
        user_id=guest_a_id,
        task_type=JobTaskType.REDESIGN_INTERIOR.value,
        status=JobStatus.COMPLETED.value,
        progress_pct=100
    )
    db_session.add(job)
    db_session.commit()

    # 3. Unauthenticated access must return 401
    res_unauth = client.get(f"/api/jobs/{job_id}")
    assert res_unauth.status_code == 401

    # 4. Invalid token must return 401
    res_invalid = client.get(
        f"/api/jobs/{job_id}",
        headers={"Authorization": "Bearer invalid_gibberish_token"}
    )
    assert res_invalid.status_code == 401

    # 5. Cross-guest access (Guest B trying to read Guest A's job) must return 403
    res_cross = client.get(
        f"/api/jobs/{job_id}",
        headers={"Authorization": f"Bearer {guest_b_token}"}
    )
    assert res_cross.status_code == 403

    # 6. Legitimate owner (Guest A) must succeed with 200
    res_owner = client.get(
        f"/api/jobs/{job_id}",
        headers={"Authorization": f"Bearer {guest_a_token}"}
    )
    assert res_owner.status_code == 200
    assert res_owner.json()["id"] == job_id


def test_storage_authorization_and_traversal_defense(client: TestClient, db_session: Session, tmp_path):
    """Priority 2: Test authenticated file serving, anti-traversal, and ownership checks."""
    # 1. Create Guest A and Guest B
    res_a = client.post("/api/auth/guest-session")
    token_a = res_a.json()["access_token"]
    user_a_id = res_a.json()["user"]["id"]

    res_b = client.post("/api/auth/guest-session")
    token_b = res_b.json()["access_token"]

    # 2. Create physical test file inside storage/uploads
    from app.core.config import settings
    test_filename = f"test_artifact_{uuid.uuid4().hex[:8]}.png"
    file_path = Path(settings.STORAGE_LOCAL_ROOT) / "uploads" / test_filename
    file_path.parent.mkdir(parents=True, exist_ok=True)
    file_path.write_bytes(b"\x89PNG\r\n\x1a\nTestImageData")

    try:
        # Register file to Guest A's job
        job_id = f"job-file-{uuid.uuid4().hex[:8]}"
        job = Job(
            id=job_id,
            user_id=user_a_id,
            task_type=JobTaskType.REDESIGN_INTERIOR.value,
            status=JobStatus.COMPLETED.value,
            progress_pct=100,
            output_image_path=str(file_path).replace("\\", "/")
        )
        db_session.add(job)
        db_session.commit()

        # 3. Unauthenticated request to /storage/uploads/{test_filename} must return 401
        res_no_auth = client.get(f"/storage/uploads/{test_filename}")
        assert res_no_auth.status_code == 401

        # 4. Cross-guest access (Guest B) must return 403 Forbidden
        res_cross = client.get(
            f"/storage/uploads/{test_filename}",
            headers={"Authorization": f"Bearer {token_b}"}
        )
        assert res_cross.status_code == 403

        # 5. Owner access via Header must return 200
        res_owner_header = client.get(
            f"/storage/uploads/{test_filename}",
            headers={"Authorization": f"Bearer {token_a}"}
        )
        assert res_owner_header.status_code == 200
        assert b"TestImageData" in res_owner_header.content

        # 6. Owner access via Query Parameter (?token=...) must return 200 (for <img src="...">)
        res_owner_query = client.get(
            f"/storage/uploads/{test_filename}?token={token_a}"
        )
        assert res_owner_query.status_code == 200
        assert b"TestImageData" in res_owner_query.content

        # 7. Path traversal attack must be blocked (400)
        res_traversal = client.get(
            f"/storage/../../etc/passwd?token={token_a}"
        )
        assert res_traversal.status_code in (400, 404)

        # 8. Forbidden file extension access must be blocked (403)
        res_db = client.get(
            f"/storage/luwai_dev.db?token={token_a}"
        )
        assert res_db.status_code in (400, 403)

    finally:
        if file_path.exists():
            file_path.unlink()


def test_rate_limiter_unit():
    """Priority 3: Test sliding window rate limiter functionality."""
    limiter = InMemoryRateLimiter(requests_limit=3, time_window_seconds=60, name="test_limiter")
    
    class FakeRequest:
        def __init__(self, ip):
            self.headers = {"X-Forwarded-For": ip}
            self.client = None

    req = FakeRequest("203.0.113.195")

    # First 3 calls succeed
    assert limiter(req) is True
    assert limiter(req) is True
    assert limiter(req) is True

    # 4th call must raise HTTPException 429 with Retry-After header
    with pytest.raises(Exception) as exc_info:
        limiter(req)
    
    assert exc_info.value.status_code == 429
    assert "Retry-After" in exc_info.value.headers


def test_production_secret_enforcement():
    """Priority 5: Reject default placeholder secret key in production mode."""
    # 1. Production with insecure/placeholder secret MUST raise ValidationError
    with pytest.raises(ValidationError):
        Settings(
            ENVIRONMENT="production",
            SECRET_KEY="placeholder_dev_secret_key_change_in_production_min32chars"
        )

    # 2. Production with short secret (< 32 chars) MUST raise ValidationError
    with pytest.raises(ValidationError):
        Settings(
            ENVIRONMENT="production",
            SECRET_KEY="short_production_secret_key"
        )

    # 3. Production with strong cryptographic 32+ char secret MUST succeed
    valid_prod_settings = Settings(
        ENVIRONMENT="production",
        SECRET_KEY="c8f1e09b784a56d2e3f4a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2"
    )
    assert valid_prod_settings.SECRET_KEY.startswith("c8f1e09b")


def test_guest_token_revocation_lifecycle(client: TestClient):
    """Priority 6: Test server-side guest session revocation."""
    # 1. Create two guest sessions
    res_a = client.post("/api/auth/guest-session")
    token_a = res_a.json()["access_token"]

    res_b = client.post("/api/auth/guest-session")
    token_b = res_b.json()["access_token"]

    # 2. Both tokens work initially
    me_a = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token_a}"})
    assert me_a.status_code == 200

    me_b = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token_b}"})
    assert me_b.status_code == 200

    # 3. Revoke Session A
    revoke_res = client.post(
        "/api/auth/revoke-session",
        headers={"Authorization": f"Bearer {token_a}"}
    )
    assert revoke_res.status_code == 200
    assert revoke_res.json()["status"] == "revoked"

    # 4. Token A must now be rejected with 401 Unauthorized
    me_a_revoked = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token_a}"}
    )
    assert me_a_revoked.status_code == 401

    # 5. Token B MUST remain completely valid and unaffected!
    me_b_active = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token_b}"}
    )
    assert me_b_active.status_code == 200
