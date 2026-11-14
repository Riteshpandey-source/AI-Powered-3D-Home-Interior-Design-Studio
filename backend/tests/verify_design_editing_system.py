import os
import sys
import io
import time
import httpx
from PIL import Image

def create_dummy_room_image(format="JPEG", size=(640, 480)):
    buf = io.BytesIO()
    img = Image.new("RGB", size, color=(225, 220, 210))
    img.save(buf, format=format)
    buf.seek(0)
    return buf.getvalue()

def run_suite():
    print("=========================================================================================")
    print("REA AI DESIGN EDITING & REFINEMENT SYSTEM END-TO-END VERIFICATION SUITE")
    print("=========================================================================================")

    BASE_URL = "http://127.0.0.1:8000"

    # Helper function to get authenticated guest client
    def get_guest_client(ip_suffix=1):
        with httpx.Client(base_url=BASE_URL, headers={"X-Forwarded-For": f"10.0.9.{ip_suffix}"}, timeout=45.0) as c:
            r = c.post("/api/auth/guest-session")
            assert r.status_code in (200, 201), f"Guest session creation failed: {r.text}"
            token = r.json()["access_token"]
            user = r.json()["user"]
        return httpx.Client(
            base_url=BASE_URL,
            headers={
                "X-Forwarded-For": f"10.0.9.{ip_suffix}",
                "Authorization": f"Bearer {token}"
            },
            timeout=45.0
        ), user

    # 1. Create Guest Session A
    client_a, user_a = get_guest_client(ip_suffix=1)
    print(f"[Guest A Session] ID: {user_a['id']}, Email: {user_a['email']}")

    # 2. Create Guest Session B (for security isolation verification)
    client_b, user_b = get_guest_client(ip_suffix=2)
    print(f"[Guest B Session] ID: {user_b['id']}, Email: {user_b['email']}")

    dummy_image = create_dummy_room_image()

    # Step 1: Initial Room Redesign (Kids Room, Minimalist) -> Design Version 1
    print("\n--- Step 1: Initial Design Generation (Kids Room) ---")
    files = {"image": ("kids_room_base.jpg", dummy_image, "image/jpeg")}
    data = {
        "room_type": "Kids Room",
        "style": "Modern Minimalist",
        "prompt": "Initial Scandinavian Kids Room with bunk bed and play space",
        "strength": "0.75"
    }
    r = client_a.post("/api/ai/redesign-room", files=files, data=data)
    assert r.status_code == 202, f"Initial redesign failed: {r.status_code} {r.text}"
    job_v1_id = r.json()["id"]
    print(f"Version 1 Job Created: {job_v1_id}")

    # Poll Job V1 until complete
    def poll_job(client, job_id, max_wait=60):
        t0 = time.time()
        while time.time() - t0 < max_wait:
            r = client.get(f"/api/jobs/{job_id}")
            assert r.status_code == 200
            j = r.json()
            if j["status"] == "completed":
                return j
            if j["status"] in ("failed", "cancelled"):
                raise RuntimeError(f"Job {job_id} failed: {j.get('error_message')}")
            time.sleep(1.5)
        raise TimeoutError(f"Job {job_id} did not complete within {max_wait}s")

    job_v1 = poll_job(client_a, job_v1_id)
    print(f"Version 1 Complete! Output: {job_v1['output_image_path']}")
    assert job_v1["output_image_path"] is not None

    # Step 2: Refine Design V2 -> Change bed to pastel blue, add bookshelf
    print("\n--- Step 2: AI Design Edit (Version 2) ---")
    edit_data_v2 = {
        "parent_job_id": job_v1_id,
        "instruction": "Change the bed to pastel blue and add a low Scandinavian bookshelf beside the study desk",
        "edit_type": "furniture_color",
        "strength": "0.55"
    }
    r2 = client_a.post("/api/ai/edit-design", data=edit_data_v2)
    assert r2.status_code == 202, f"Edit V2 failed: {r2.status_code} {r2.text}"
    job_v2_id = r2.json()["id"]
    print(f"Version 2 Job Created: {job_v2_id}")

    job_v2 = poll_job(client_a, job_v2_id)
    print(f"Version 2 Complete! Output: {job_v2['output_image_path']}")
    assert job_v2["output_image_path"] is not None

    # Step 3: Refine Design V3 -> Replace wardrobe with white wooden furniture
    print("\n--- Step 3: AI Design Edit (Version 3) ---")
    edit_data_v3 = {
        "parent_job_id": job_v2_id,
        "instruction": "Replace the wardrobe with clean white wooden cabinetry and add warm wall fairy lights",
        "edit_type": "replace_furniture",
        "strength": "0.60"
    }
    r3 = client_a.post("/api/ai/edit-design", data=edit_data_v3)
    assert r3.status_code == 202, f"Edit V3 failed: {r3.status_code} {r3.text}"
    job_v3_id = r3.json()["id"]
    print(f"Version 3 Job Created: {job_v3_id}")

    job_v3 = poll_job(client_a, job_v3_id)
    print(f"Version 3 Complete! Output: {job_v3['output_image_path']}")
    assert job_v3["output_image_path"] is not None

    # Step 4: Verify Version History Lineage
    print("\n--- Step 4: Query Version History Lineage ---")
    r_ver = client_a.get(f"/api/ai/design-versions/{job_v3_id}")
    assert r_ver.status_code == 200, f"Get versions failed: {r_ver.status_code} {r_ver.text}"
    ver_data = r_ver.json()
    print(f"Total Versions in Lineage: {ver_data['total_versions']}")
    assert ver_data["total_versions"] >= 3
    for v in ver_data["versions"]:
        print(f"  - V{v['version_index']}: {v['version_label']} (Job: {v['version_id'][:8]}..., Parent: {str(v['parent_version_id'])[:8]}...)")

    # Step 5: Test Guest Isolation Security
    print("\n--- Step 5: Verify Guest Ownership Isolation ---")
    # Guest B attempts to edit Guest A's job
    hack_data = {
        "parent_job_id": job_v1_id,
        "instruction": "Malicious edit attempt by unauthorized guest"
    }
    r_hack_edit = client_b.post("/api/ai/edit-design", data=hack_data)
    print(f"Guest B edit Guest A's job status: {r_hack_edit.status_code} (Expected 403)")
    assert r_hack_edit.status_code == 403

    # Guest B attempts to access Guest A's version history
    r_hack_ver = client_b.get(f"/api/ai/design-versions/{job_v1_id}")
    print(f"Guest B get Guest A's versions status: {r_hack_ver.status_code} (Expected 403)")
    assert r_hack_ver.status_code == 403

    # Step 6: Test Branching / Restoring an earlier version
    print("\n--- Step 6: Branch/Restore from Version 1 ---")
    edit_data_branch = {
        "parent_job_id": job_v1_id,
        "instruction": "Branch from Version 1: Change wall color to soft sage green lime-plaster",
        "edit_type": "wall_color",
        "strength": "0.50"
    }
    r_branch = client_a.post("/api/ai/edit-design", data=edit_data_branch)
    assert r_branch.status_code == 202
    job_v4_id = r_branch.json()["id"]
    job_v4 = poll_job(client_a, job_v4_id)
    print(f"Branch Revision Complete! Job V4: {job_v4_id}")

    # Re-verify versions tree has all 4 versions intact without deleting previous
    r_ver_final = client_a.get(f"/api/ai/design-versions/{job_v4_id}")
    assert r_ver_final.status_code == 200
    assert r_ver_final.json()["total_versions"] >= 4
    print("All 4 design versions preserved intact in history!")

    print("\n=========================================================================================")
    print("ALL 6 DESIGN EDITING & REFINEMENT SYSTEM VERIFICATION SUITE CHECKS PASSED!")
    print("=========================================================================================")
    return True

if __name__ == "__main__":
    success = run_suite()
    if not success:
        sys.exit(1)

