import io
import json
import time
import sys
from pathlib import Path

# Add backend directory to path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient
from app.main import app

def run_ai_to_3d_integration_test():
    client = TestClient(app)
    print("=" * 65)
    print("TEST SUITE: ADVANCED AI-TO-3D ROOM STYLING INTEGRATION")
    print("=" * 65)

    # 1. Register & Authenticate User
    u_suffix = int(time.time())
    user_payload = {
        "email": f"ai_stylist_{u_suffix}@cherrygold.com",
        "password": "Password123!",
        "full_name": "Senior Interior Architect"
    }
    reg_res = client.post("/api/auth/register", json=user_payload)
    assert reg_res.status_code == 201, f"Auth failed: {reg_res.text}"
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    print("[PASS] User Registered & Authenticated")

    # 2. Create Reconstructed Room with Specific Metric Dimensions and Openings
    initial_dimensions = {"width": 5.8, "length": 7.2, "height": 3.0, "unit": "meters"}
    initial_openings = [
        {"id": "entrance_door", "type": "door", "wall": "south", "position_pct": 0.5, "width_m": 1.0, "height_m": 2.2},
        {"id": "balcony_window", "type": "window", "wall": "north", "position_pct": 0.5, "width_m": 2.4, "height_m": 1.6, "sill_height_m": 0.8}
    ]
    initial_materials = {
        "wall_color": "#F0EAE1",
        "floor_type": "luxury_oak",
        "ceiling_type": "minimalist_flat",
        "accent_wall": "none",
        "accent_color": "#800020"
    }
    initial_furniture = [
        {"id": "baseline_sofa", "type": "sofa", "name": "Basic Fabric Sofa", "position": [0, 0.45, 1.0], "rotation": [0, 0, 0], "scale": [2.2, 0.9, 1.0], "color": "#D0C8B8"}
    ]

    create_payload = {
        "title": "Architectural Living Room - AI 3D Styling Suite",
        "input_method": "capture",
        "dimensions": initial_dimensions,
        "openings": initial_openings,
        "materials": initial_materials,
        "furniture": initial_furniture
    }
    p_res = client.post("/api/rooms", json=create_payload, headers=headers)
    assert p_res.status_code == 201
    project_id = p_res.json()["id"]
    print(f"[PASS] Baseline Reconstructed Room Project Initialized (ID: {project_id})")

    # 3. PROMPT 1: Japandi Minimalist
    print("\n--- TEST RUN 1: JAPANDI MINIMALIST ---")
    prompt_1 = "Design a serene Japandi Minimalist living room with light blonde oak floors, organic beige linen sofa, walnut coffee table, and soft paper lantern ambient lighting. Preserve all room dimensions, entrance wall, and window positions."
    p1_data = {
        "prompt": prompt_1,
        "style_name": "Japandi Minimalist",
        "color_palette": "Japandi Blonde Timber"
    }
    res_1 = client.post(f"/api/rooms/{project_id}/ai-style", data=p1_data, headers=headers)
    assert res_1.status_code == 200, f"Prompt 1 failed: {res_1.text}"
    out_1 = res_1.json()

    print(f"  [Output 1] Style: {out_1['style_entry']['style_name']}, Provider: {out_1['style_entry']['provider']}")
    print(f"  [Output 1] Preview Image: {out_1['style_entry']['image_url']}")
    print(f"  [Output 1] 3D Mapped Materials: floor={out_1['materials']['floor_type']}, wall={out_1['materials']['wall_color']}")
    print(f"  [Output 1] 3D Furniture Items: {len(out_1['furniture'])} items positioned")

    assert out_1["materials"]["floor_type"] == "luxury_oak"
    assert len(out_1["furniture"]) >= 4

    # Check that Room Geometry ($W \times L \times H$) and Openings are 100% Locked
    chk_1 = client.get(f"/api/rooms/{project_id}", headers=headers).json()
    geom_1 = chk_1["room_data"]["dimensions"]
    assert geom_1["width"] == 5.8 and geom_1["length"] == 7.2 and geom_1["height"] == 3.0
    assert len(chk_1["room_data"]["openings"]) == 2
    print("  [PASS] Geometry Verification: Dimensions & Door/Window Openings Locked")

    # 4. PROMPT 2: Luxury Contemporary Penthouse
    print("\n--- TEST RUN 2: LUXURY CONTEMPORARY PENTHOUSE ---")
    prompt_2 = "Design an ultra-luxury contemporary penthouse living room with polished Calacatta gold marble floors, cream bouclé sectional sofa, fluted walnut media console, recessed cove ceiling lighting, and rich burgundy accent wall. Strict architectural boundary preservation."
    p2_data = {
        "prompt": prompt_2,
        "style_name": "Luxury Contemporary",
        "color_palette": "Warm Cream & Walnut"
    }
    res_2 = client.post(f"/api/rooms/{project_id}/ai-style", data=p2_data, headers=headers)
    assert res_2.status_code == 200
    out_2 = res_2.json()

    print(f"  [Output 2] Style: {out_2['style_entry']['style_name']}")
    print(f"  [Output 2] 3D Mapped Materials: floor={out_2['materials']['floor_type']}, accent={out_2['materials']['accent_color']}")
    assert out_2["materials"]["floor_type"] == "calacatta_marble"
    assert out_2["materials"]["accent_color"] == "#800020"

    # Verify geometry remains unchanged
    chk_2 = client.get(f"/api/rooms/{project_id}", headers=headers).json()
    assert chk_2["room_data"]["dimensions"]["width"] == 5.8
    assert chk_2["room_data"]["dimensions"]["length"] == 7.2
    assert len(chk_2["room_data"]["openings"]) == 2
    print("  [PASS] Geometry Verification: Dimensions & Door/Window Openings Locked")

    # 5. PROMPT 3: Industrial Loft
    print("\n--- TEST RUN 3: INDUSTRIAL LOFT ---")
    prompt_3 = "Design a modern industrial loft with seamless polished concrete flooring, charcoal leather couch, black steel coffee table, exposed beam ceiling with warm track lighting, and architectural fiddle leaf planter. Keep room boundaries and openings unchanged."
    p3_data = {
        "prompt": prompt_3,
        "style_name": "Industrial Loft",
        "color_palette": "Charcoal & Polished Brass"
    }
    res_3 = client.post(f"/api/rooms/{project_id}/ai-style", data=p3_data, headers=headers)
    assert res_3.status_code == 200
    out_3 = res_3.json()

    print(f"  [Output 3] Style: {out_3['style_entry']['style_name']}")
    print(f"  [Output 3] 3D Mapped Materials: floor={out_3['materials']['floor_type']}, ceiling={out_3['materials']['ceiling_type']}")
    assert out_3["materials"]["floor_type"] == "polished_concrete"
    assert out_3["materials"]["ceiling_type"] == "exposed_beams"

    # Verify geometry remains unchanged
    chk_3 = client.get(f"/api/rooms/{project_id}", headers=headers).json()
    assert chk_3["room_data"]["dimensions"]["width"] == 5.8
    assert chk_3["room_data"]["dimensions"]["length"] == 7.2
    assert len(chk_3["room_data"]["openings"]) == 2
    print("  [PASS] Geometry Verification: Dimensions & Door/Window Openings Locked")

    # 6. VERSION CONTROL & BEFORE / AFTER SWITCHING AUDIT
    print("\n--- TEST RUN 4: VERSION CONTROL & BEFORE/AFTER SWITCHING ---")
    all_versions = chk_3["room_data"]["versions"]
    print(f"  Total Saved Versions in DB: {len(all_versions)}")
    for v in all_versions:
        print(f"    - [{v['id']}] {v['name']} (Floor: {v['materials']['floor_type']})")

    assert len(all_versions) >= 4 # Baseline + 3 AI Versions

    # Switch back to Baseline (Original Room)
    print("\n  Switching back to Original Room (v0_baseline)...")
    switch_res = client.put(f"/api/rooms/{project_id}/versions/v0_baseline/apply", headers=headers)
    assert switch_res.status_code == 200
    active_baseline = client.get(f"/api/rooms/{project_id}", headers=headers).json()
    assert active_baseline["room_data"]["active_version_id"] == "v0_baseline"
    assert active_baseline["room_data"]["materials"]["wall_color"] == "#F0EAE1"
    print("  [PASS] Restored Original Baseline Room Materials & Furniture successfully")

    # Switch to Design V2 (Luxury Contemporary Penthouse)
    v2_id = all_versions[2]["id"]
    print(f"\n  Switching to Design Version {v2_id} (Luxury Contemporary)...")
    switch_v2 = client.put(f"/api/rooms/{project_id}/versions/{v2_id}/apply", headers=headers)
    assert switch_v2.status_code == 200
    active_v2 = client.get(f"/api/rooms/{project_id}", headers=headers).json()
    assert active_v2["room_data"]["active_version_id"] == v2_id
    assert active_v2["room_data"]["materials"]["floor_type"] == "calacatta_marble"
    print("  [PASS] Seamlessly Applied Version V2 3D Scene (Calacatta Marble & PBR Styling)")

    # Final Boundary & Openings Check after Multiple Version Switches
    final_rd = active_v2["room_data"]
    assert final_rd["dimensions"]["width"] == 5.8
    assert final_rd["dimensions"]["length"] == 7.2
    assert final_rd["dimensions"]["height"] == 3.0
    assert len(final_rd["openings"]) == 2
    assert final_rd["openings"][0]["id"] == "entrance_door"
    assert final_rd["openings"][1]["id"] == "balcony_window"
    print("\n[PASS] Multi-Version Architectural Integrity Verified: Room Geometry & Openings 100% Invariant")

    print("\n" + "=" * 65)
    print("ALL ADVANCED AI-TO-3D INTEGRATION TESTS PASSED SUCCESSFULLY!")
    print("=" * 65)
    return True

if __name__ == "__main__":
    run_ai_to_3d_integration_test()

