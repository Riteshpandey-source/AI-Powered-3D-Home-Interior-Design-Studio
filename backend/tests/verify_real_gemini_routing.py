import os
import sys
import io
import time
import httpx
from PIL import Image

def create_sample_room_image():
    buf = io.BytesIO()
    img = Image.new("RGB", (800, 600), color=(235, 230, 220))
    img.save(buf, format="JPEG")
    buf.seek(0)
    return buf.getvalue()

def run_real_routing_audit():
    print("=========================================================================================")
    print("REA GEMINI API & PROVIDER ROUTING REAL END-TO-END VERIFICATION")
    print("=========================================================================================")

    BASE_URL = "http://127.0.0.1:8000"

    with httpx.Client(base_url=BASE_URL, timeout=60.0) as client:
        # 1. Create Guest Session
        r_auth = client.post("/api/auth/guest-session")
        assert r_auth.status_code in (200, 201), f"Auth failed: {r_auth.text}"
        auth_data = r_auth.json()
        token = auth_data["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        print(f"[Guest Session] Created successfully. Guest ID: {auth_data['user']['id']}")

        # 2. Execute Real Room Redesign
        print("\n--- Test 1: Real Room Redesign (Living Room, Japandi Style) ---")
        img_bytes = create_sample_room_image()
        files = {"image": ("test_room.jpg", img_bytes, "image/jpeg")}
        data = {
            "room_type": "Living Room",
            "style": "Japandi",
            "prompt": "Warm minimalist living room with beige bouclé sofa and natural wood slats",
            "strength": "0.75"
        }
        r_redesign = client.post("/api/ai/redesign-room", files=files, data=data, headers=headers)
        assert r_redesign.status_code == 202, f"Redesign failed: {r_redesign.status_code} {r_redesign.text}"
        job1_id = r_redesign.json()["id"]
        print(f"Redesign Job Queued: {job1_id}")

        # Poll Job 1
        t0 = time.time()
        job1 = None
        while time.time() - t0 < 90:
            rj = client.get(f"/api/jobs/{job1_id}", headers=headers)
            assert rj.status_code == 200
            jdata = rj.json()
            if jdata["status"] == "completed":
                job1 = jdata
                break
            if jdata["status"] in ("failed", "cancelled"):
                raise RuntimeError(f"Job 1 failed: {jdata.get('error_message')}")
            time.sleep(2.0)

        assert job1 is not None, "Job 1 timed out"
        params1 = job1.get("parameters", {})
        print(f"Job 1 Status: {job1['status']}")
        print(f"  - Actual Provider: {params1.get('provider')}")
        print(f"  - Actual Model: {params1.get('model', 'Auto / Direct Inference')}")
        print(f"  - Output Image Path: {job1.get('output_image_path')}")
        print(f"  - Output Resolution: {params1.get('output_resolution')}")
        print(f"  - Architectural Preservation: {params1.get('architectural_preservation')}")

        # 3. Execute Real AI Design Edit
        print("\n--- Test 2: Real AI Design Edit (Refining Version 1) ---")
        edit_data = {
            "parent_job_id": job1_id,
            "instruction": "Change the sofa color to warm terracotta and add a tall fiddle leaf fig plant in the corner",
            "edit_type": "furniture_color",
            "strength": "0.60"
        }
        r_edit = client.post("/api/ai/edit-design", data=edit_data, headers=headers)
        assert r_edit.status_code == 202, f"Edit failed: {r_edit.status_code} {r_edit.text}"
        job2_id = r_edit.json()["id"]
        print(f"Design Edit Job Queued: {job2_id}")

        # Poll Job 2
        t0 = time.time()
        job2 = None
        while time.time() - t0 < 90:
            rj = client.get(f"/api/jobs/{job2_id}", headers=headers)
            assert rj.status_code == 200
            jdata = rj.json()
            if jdata["status"] == "completed":
                job2 = jdata
                break
            if jdata["status"] in ("failed", "cancelled"):
                raise RuntimeError(f"Job 2 failed: {jdata.get('error_message')}")
            time.sleep(2.0)

        assert job2 is not None, "Job 2 timed out"
        params2 = job2.get("parameters", {})
        print(f"Job 2 Status: {job2['status']}")
        print(f"  - Actual Provider: {params2.get('provider')}")
        print(f"  - Actual Model: {params2.get('model', 'Auto / Direct Inference')}")
        print(f"  - Output Image Path: {job2.get('output_image_path')}")
        print(f"  - Parent Job ID: {params2.get('parent_job_id')}")
        print(f"  - Version Label: {params2.get('version_label')}")
        print(f"  - Architectural Preservation: {params2.get('architectural_preservation')}")

        print("\n=========================================================================================")
        print("REAL ROUTING AUDIT COMPLETED SUCCESSFULLY!")
        print("=========================================================================================")
        return True

if __name__ == "__main__":
    success = run_real_routing_audit()
    if not success:
        sys.exit(1)
