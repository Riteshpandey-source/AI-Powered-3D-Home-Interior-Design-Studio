import os
import sys
import io
import json
import httpx
from PIL import Image

def create_dummy_image(format="PNG", size=(100, 100), color=(200, 150, 100)):
    buf = io.BytesIO()
    img = Image.new("RGB", size, color=color)
    img.save(buf, format=format)
    buf.seek(0)
    return buf.getvalue()

def run_upload_audit():
    print("==================================================================")
    print("REA GLOBAL UPLOAD AUDIT & FUNCTIONAL VERIFICATION SUITE")
    print("==================================================================")

    BASE_DIRECT = "http://127.0.0.1:8000"
    BASE_PROXY = "http://127.0.0.1:5173"
    
    # 1. Check direct backend health
    try:
        with httpx.Client(base_url=BASE_DIRECT, timeout=10.0) as client:
            r = client.get("/api/health")
            print(f"[Health Check Direct] Status: {r.status_code}, Body: {r.json()}")
    except Exception as e:
        print(f"[Health Check Direct FAILED]: {e}")
        return False

    # 2. Check Vite proxy forwarding
    try:
        with httpx.Client(base_url=BASE_PROXY, timeout=10.0) as client:
            r = client.get("/api/health")
            print(f"[Health Check via Vite Proxy] Status: {r.status_code}, Body: {r.json()}")
    except Exception as e:
        print(f"[Health Check Vite Proxy WARNING]: {e}")

    # Helper function to get client with unique IP to respect rate-limit isolation
    def get_client(base_url=BASE_DIRECT, ip_suffix=1, token=None, timeout=30.0):
        headers = {"X-Forwarded-For": f"10.0.1.{ip_suffix}"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        return httpx.Client(base_url=base_url, headers=headers, timeout=timeout)

    # 3. Create Guest Session A
    with get_client(ip_suffix=1) as client:
        r = client.post("/api/auth/guest-session")
        assert r.status_code in (200, 201), f"Guest session A failed: {r.text}"
        token_a = r.json()["access_token"]
        user_a = r.json()["user"]
        print(f"[Guest Session A Created] User ID: {user_a['id']}, Email: {user_a['email']}")

    # 4. Create Guest Session B
    with get_client(ip_suffix=2) as client:
        r = client.post("/api/auth/guest-session")
        assert r.status_code in (200, 201), f"Guest session B failed: {r.text}"
        token_b = r.json()["access_token"]
        user_b = r.json()["user"]
        print(f"[Guest Session B Created] User ID: {user_b['id']}, Email: {user_b['email']}")

    dummy_png = create_dummy_image("PNG")
    dummy_jpg = create_dummy_image("JPEG")

    results = []

    # Test 1: AI Room Redesign (POST /api/ai/redesign-room)
    try:
        with get_client(ip_suffix=10, token=token_a) as c:
            files = {"image": ("living_room.png", dummy_png, "image/png")}
            data = {"room_type": "Living Room", "style": "Modern Minimalist", "strength": "0.75"}
            r = c.post("/api/ai/redesign-room", files=files, data=data)
            assert r.status_code == 202, f"Expected 202, got {r.status_code}: {r.text}"
            job_id = r.json()["id"]
            results.append(("AI Room Redesign", "POST /api/ai/redesign-room", "PASSED", f"Job ID: {job_id}"))
    except Exception as e:
        results.append(("AI Room Redesign", "POST /api/ai/redesign-room", "FAILED", str(e)))

    # Test 2: AI Exterior Redesign (POST /api/ai/redesign-exterior)
    try:
        with get_client(ip_suffix=11, token=token_a) as c:
            files = {"image": ("facade.jpg", dummy_jpg, "image/jpeg")}
            data = {"house_style": "Contemporary Villa", "environment": "Suburban Garden", "strength": "0.8"}
            r = c.post("/api/ai/redesign-exterior", files=files, data=data)
            assert r.status_code == 202, f"Expected 202, got {r.status_code}: {r.text}"
            job_id = r.json()["id"]
            results.append(("AI Exterior Redesign", "POST /api/ai/redesign-exterior", "PASSED", f"Job ID: {job_id}"))
    except Exception as e:
        results.append(("AI Exterior Redesign", "POST /api/ai/redesign-exterior", "FAILED", str(e)))

    # Test 3: Object Removal / Inpainting (POST /api/ai/remove-object)
    import time
    time.sleep(0.2)
    try:
        with get_client(ip_suffix=12, token=token_a) as c:
            files = {
                "image": ("cluttered_room.png", dummy_png, "image/png"),
                "mask": ("mask.png", dummy_png, "image/png")
            }
            data = {"mode": "erase"}
            r = c.post("/api/ai/remove-object", files=files, data=data)
            assert r.status_code == 202, f"Expected 202, got {r.status_code}: {r.text}"
            job_id = r.json()["id"]
            results.append(("Object Removal / Magic Wand", "POST /api/ai/remove-object", "PASSED", f"Job ID: {job_id}"))
    except Exception as e:
        results.append(("Object Removal / Magic Wand", "POST /api/ai/remove-object", "FAILED", str(e)))

    # Test 4: Image Enhancement (POST /api/ai/enhance-image)
    time.sleep(0.2)
    try:
        with get_client(ip_suffix=13, token=token_a) as c:
            files = {"image": ("photo.jpg", dummy_jpg, "image/jpeg")}
            data = {"scale_factor": "2", "denoise": "true", "sharpen": "true"}
            r = c.post("/api/ai/enhance-image", files=files, data=data)
            assert r.status_code == 202, f"Expected 202, got {r.status_code}: {r.text}"
            job_id = r.json()["id"]
            results.append(("Image Enhancement", "POST /api/ai/enhance-image", "PASSED", f"Job ID: {job_id}"))
    except Exception as e:
        results.append(("Image Enhancement", "POST /api/ai/enhance-image", "FAILED", str(e)))

    # Test 5: Sketch to Render (POST /api/ai/sketch-to-render)
    try:
        with get_client(ip_suffix=14, token=token_a) as c:
            files = {"image": ("sketch.png", dummy_png, "image/png")}
            data = {"render_style": "Photorealistic Architectural", "room_type": "Living Room"}
            r = c.post("/api/ai/sketch-to-render", files=files, data=data)
            assert r.status_code == 202, f"Expected 202, got {r.status_code}: {r.text}"
            job_id = r.json()["id"]
            results.append(("Sketch to Render", "POST /api/ai/sketch-to-render", "PASSED", f"Job ID: {job_id}"))
    except Exception as e:
        results.append(("Sketch to Render", "POST /api/ai/sketch-to-render", "FAILED", str(e)))

    # Test 6: 3D Model Generation (POST /api/ai/generate-3d)
    try:
        with get_client(ip_suffix=15, token=token_a) as c:
            files = {"image": ("reference.png", dummy_png, "image/png")}
            data = {"format": "glb", "prompt": "Luxury modern coffee table"}
            r = c.post("/api/ai/generate-3d", files=files, data=data)
            assert r.status_code == 202, f"Expected 202, got {r.status_code}: {r.text}"
            job_id = r.json()["id"]
            results.append(("3D Model Generation", "POST /api/ai/generate-3d", "PASSED", f"Job ID: {job_id}"))
    except Exception as e:
        results.append(("3D Model Generation", "POST /api/ai/generate-3d", "FAILED", str(e)))

    # Test 7: Floorplan Upload & Parsing (POST /api/rooms/parse-floorplan)
    uploaded_floorplan_url = None
    try:
        with get_client(ip_suffix=16, token=token_a) as c:
            files = {"file": ("blueprint.png", dummy_png, "image/png")}
            r = c.post("/api/rooms/parse-floorplan", files=files)
            assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
            resp_json = r.json()
            assert resp_json.get("success") is True, f"Floorplan parse not success: {resp_json}"
            uploaded_floorplan_url = resp_json.get("file_url")
            results.append(("Floorplan Upload & Parse", "POST /api/rooms/parse-floorplan", "PASSED", f"File URL: {uploaded_floorplan_url}"))
    except Exception as e:
        results.append(("Floorplan Upload & Parse", "POST /api/rooms/parse-floorplan", "FAILED", str(e)))

    # Test 8: Photo Quality Validation (POST /api/rooms/validate-photo)
    try:
        with get_client(ip_suffix=17, token=token_a) as c:
            files = {"image": ("test_capture.jpg", dummy_jpg, "image/jpeg")}
            r = c.post("/api/rooms/validate-photo", files=files)
            assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
            q = r.json()
            results.append(("Room Photo Validation", "POST /api/rooms/validate-photo", "PASSED", f"Score: {q.get('score')}"))
    except Exception as e:
        results.append(("Room Photo Validation", "POST /api/rooms/validate-photo", "FAILED", str(e)))

    # Test 9: My Home 3D Studio - Room Project Creation & Photo Upload (POST /api/rooms/{id}/upload-photo)
    room_project_id = None
    uploaded_room_photo_url = None
    try:
        with get_client(ip_suffix=18, token=token_a) as c:
            r = c.post("/api/rooms", json={"title": "Master Bed Suite", "description": "Audit Suite"})
            assert r.status_code == 201, f"Create room failed: {r.text}"
            room_project_id = r.json()["id"]

            files = {"image": ("room_north.jpg", dummy_jpg, "image/jpeg")}
            data = {"stage": "wall_1"}
            r = c.post(f"/api/rooms/{room_project_id}/upload-photo", files=files, data=data)
            assert r.status_code == 200, f"Upload room photo failed: {r.text}"
            uploaded_room_photo_url = r.json()["url"]
            results.append(("My Home 3D Room Photo Upload", f"POST /api/rooms/{room_project_id}/upload-photo", "PASSED", f"URL: {uploaded_room_photo_url}"))
    except Exception as e:
        results.append(("My Home 3D Room Photo Upload", "POST /api/rooms/{id}/upload-photo", "FAILED", str(e)))

    # Test 10: My Home 3D AI Style Generation (POST /api/rooms/{id}/ai-style)
    try:
        assert room_project_id is not None
        with get_client(ip_suffix=19, token=token_a, timeout=60.0) as c:
            data = {"prompt": "Warm Japandi Wood and Textured Plaster", "style_name": "Japandi", "color_palette": "Earthy Sand"}
            r = c.post(f"/api/rooms/{room_project_id}/ai-style", data=data)
            assert r.status_code == 200, f"AI Style failed: {r.text}"
            res_data = r.json()
            results.append(("My Home 3D AI Style", f"POST /api/rooms/{room_project_id}/ai-style", "PASSED", f"Version: {res_data.get('version', {}).get('id')}"))
    except Exception as e:
        results.append(("My Home 3D AI Style", "POST /api/rooms/{id}/ai-style", "FAILED", str(e)))

    # Test 11: Invalid File Type Validation Rejection (e.g. .exe / text/plain)
    try:
        with get_client(ip_suffix=20, token=token_a) as c:
            bad_file = ("malicious.exe", b"MZ\x90\x00\x03\x00\x00\x00", "application/x-msdownload")
            r = c.post("/api/ai/redesign-room", files={"image": bad_file}, data={"room_type": "Living Room"})
            assert r.status_code == 400, f"Expected 400 for bad extension, got {r.status_code}: {r.text}"
            err_msg = r.json().get("detail", "")
            assert "Unsupported file extension" in err_msg or "Unsupported image type" in err_msg, f"Unexpected msg: {err_msg}"
            results.append(("Invalid File Type Rejection", "POST /api/ai/redesign-room (.exe)", "PASSED", f"Rejected 400: '{err_msg}'"))
    except Exception as e:
        results.append(("Invalid File Type Rejection", "POST /api/ai/redesign-room (.exe)", "FAILED", str(e)))

    # Test 12: Oversized File Rejection (>10MB)
    try:
        with get_client(ip_suffix=21, token=token_a, timeout=30.0) as c:
            oversized_data = b"X" * (10 * 1024 * 1024 + 1024)  # 10MB + 1KB
            oversized_file = ("oversized.png", oversized_data, "image/png")
            r = c.post("/api/ai/redesign-room", files={"image": oversized_file}, data={"room_type": "Living Room"})
            assert r.status_code == 413, f"Expected 413 for oversized file, got {r.status_code}: {r.text}"
            err_msg = r.json().get("detail", "")
            results.append(("Oversized File Rejection (>10MB)", "POST /api/ai/redesign-room (10.01MB)", "PASSED", f"Rejected 413: '{err_msg}'"))
    except Exception as e:
        results.append(("Oversized File Rejection (>10MB)", "POST /api/ai/redesign-room (10.01MB)", "FAILED", str(e)))

    # Test 13: Storage Isolation - Guest Ownership Verification
    try:
        assert uploaded_room_photo_url is not None
        # Clean relative path
        rel_path = uploaded_room_photo_url
        if rel_path.startswith("/storage/"):
            rel_path = rel_path.replace("/storage/", "")
        
        # 13a: Guest A accesses their own file with token
        with get_client(ip_suffix=22) as c_owner:
            r_owner = c_owner.get(f"/storage/{rel_path}?token={token_a}")
            assert r_owner.status_code == 200, f"Guest A failed to access own file: {r_owner.status_code} {r_owner.text}"

        # 13b: Guest B attempts to access Guest A's file
        with get_client(ip_suffix=23) as c_other:
            r_other = c_other.get(f"/storage/{rel_path}?token={token_b}")
            assert r_other.status_code == 403, f"Guest B should be forbidden (403), got {r_other.status_code}: {r_other.text}"

        # 13c: Unauthenticated request to access file
        with get_client(ip_suffix=24) as anon_client:
            r_anon = anon_client.get(f"/storage/{rel_path}")
            assert r_anon.status_code in (401, 403), f"Anon access should be denied, got {r_anon.status_code}"

        results.append(("Guest Isolation & Storage Security", "GET /storage/{filepath}", "PASSED", "Owner 200 OK | Foreign Guest 403 Forbidden | Anon 401/403"))
    except Exception as e:
        results.append(("Guest Isolation & Storage Security", "GET /storage/{filepath}", "FAILED", str(e)))

    # Test 14: Vite Proxy Upload Verification (POST /api via Vite dev proxy on 5173)
    try:
        with get_client(base_url=BASE_PROXY, ip_suffix=25, token=token_a) as proxy_client:
            files = {"image": ("proxy_test.png", dummy_png, "image/png")}
            data = {"room_type": "Dining Room", "style": "Scandinavian"}
            r_proxy = proxy_client.post(
                "/api/ai/redesign-room",
                files=files,
                data=data
            )
            assert r_proxy.status_code == 202, f"Vite proxy upload failed: {r_proxy.status_code} {r_proxy.text}"
            results.append(("Vite Proxy Upload Flow", "POST :5173/api/ai/redesign-room", "PASSED", f"Job ID: {r_proxy.json()['id']}"))
    except Exception as e:
        results.append(("Vite Proxy Upload Flow", "POST :5173/api/ai/redesign-room", "FAILED", str(e)))

    # Print summary table
    print("\n" + "="*95)
    print(f"{'FEATURE':<32} | {'ENDPOINT':<32} | {'STATUS':<8} | {'DETAILS'}")
    print("="*95)
    all_passed = True
    for feat, ep, st, det in results:
        print(f"{feat:<32} | {ep:<32} | {st:<8} | {det}")
        if st == "FAILED":
            all_passed = False
    print("="*95)
    return all_passed

if __name__ == "__main__":
    success = run_upload_audit()
    sys.exit(0 if success else 1)
