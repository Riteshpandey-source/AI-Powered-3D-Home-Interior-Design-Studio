import io
from PIL import Image
from fastapi.testclient import TestClient


def create_dummy_png():
    img = Image.new("RGB", (640, 480), color=(220, 210, 200))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf.getvalue()


def test_room_project_lifecycle(client: TestClient, auth_headers):
    # 1. Create a My Home 3D room project
    create_payload = {
        "title": "Scandinavian Living Room",
        "description": "Captured via 6-photo camera wizard",
        "input_method": "capture",
        "dimensions": {
            "width": 5.2,
            "length": 6.4,
            "height": 2.8,
            "unit": "meters"
        }
    }
    res = client.post("/api/rooms", json=create_payload, headers=auth_headers)
    assert res.status_code == 201
    room = res.json()
    assert room["title"] == "Scandinavian Living Room"
    assert room["category"] == "my_home"
    assert "room_data" in room
    assert room["room_data"]["dimensions"]["width"] == 5.2
    room_id = room["id"]

    # 2. List room projects
    list_res = client.get("/api/rooms", headers=auth_headers)
    assert list_res.status_code == 200
    list_data = list_res.json()
    assert list_data["total"] >= 1
    assert any(p["id"] == room_id for p in list_data["projects"])

    # 3. Get room project
    get_res = client.get(f"/api/rooms/{room_id}", headers=auth_headers)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == room_id

    # 4. Update room dimensions & furniture
    update_payload = {
        "title": "Nordic Warm Living Room",
        "room_data": {
            "dimensions": {"width": 5.6, "length": 7.0, "height": 3.0, "unit": "meters"},
            "materials": {"wall_color": "#FAF7F2", "floor_type": "herringbone_oak"}
        }
    }
    up_res = client.put(f"/api/rooms/{room_id}", json=update_payload, headers=auth_headers)
    assert up_res.status_code == 200
    updated = up_res.json()
    assert updated["title"] == "Nordic Warm Living Room"
    assert updated["room_data"]["dimensions"]["width"] == 5.6
    assert updated["room_data"]["materials"]["floor_type"] == "herringbone_oak"

    # 5. Upload photo for stage
    dummy_img = create_dummy_png()
    files = {"image": ("floor.png", dummy_img, "image/png")}
    data = {"stage": "floor"}
    upload_res = client.post(f"/api/rooms/{room_id}/upload-photo", data=data, files=files, headers=auth_headers)
    assert upload_res.status_code == 200
    up_data = upload_res.json()
    assert up_data["stage"] == "floor"
    assert "quality" in up_data

    # 6. Delete room project
    del_res = client.delete(f"/api/rooms/{room_id}", headers=auth_headers)
    assert del_res.status_code == 204
    confirm_del = client.get(f"/api/rooms/{room_id}", headers=auth_headers)
    assert confirm_del.status_code == 404


def test_room_photo_validation(client: TestClient, auth_headers):
    dummy_img = create_dummy_png()
    files = {"image": ("test_wall.png", dummy_img, "image/png")}
    res = client.post("/api/rooms/validate-photo", files=files)
    assert res.status_code == 200
    result = res.json()
    assert "sharpness" in result
    assert "brightness" in result
    assert "warnings" in result


def test_room_floorplan_parser(client: TestClient, auth_headers):
    dummy_img = create_dummy_png()
    files = {"file": ("blueprint.png", dummy_img, "image/png")}
    res = client.post("/api/rooms/parse-floorplan", files=files, headers=auth_headers)
    assert res.status_code == 200
    result = res.json()
    assert result["success"] is True
    assert "dimensions" in result
    assert "walls" in result
    assert "openings" in result
