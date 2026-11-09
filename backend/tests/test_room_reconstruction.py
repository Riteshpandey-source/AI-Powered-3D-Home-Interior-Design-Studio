import pytest
import numpy as np
import cv2
from fastapi.testclient import TestClient
from app.services.room_reconstructor import room_reconstructor


def create_synthetic_room_view(width=640, height=480, wall_type="wall", color=(240, 235, 226)):
    """Creates a synthetic multi-view image with perspective lines, baseboards, and opening frames."""
    img = np.full((height, width, 3), color, dtype=np.uint8)
    
    # Floor-wall baseline
    cv2.line(img, (0, int(height * 0.82)), (width, int(height * 0.82)), (120, 110, 100), 4)
    # Ceiling-wall junction
    cv2.line(img, (0, int(height * 0.16)), (width, int(height * 0.16)), (200, 195, 190), 3)
    # Left and right vertical corner lines
    cv2.line(img, (int(width * 0.08), 0), (int(width * 0.08), height), (140, 130, 120), 3)
    cv2.line(img, (int(width * 0.92), 0), (int(width * 0.92), height), (140, 130, 120), 3)

    if wall_type == "entrance":
        # Draw entrance door (ground contacting)
        dx1, dy1 = int(width * 0.42), int(height * 0.35)
        dx2, dy2 = int(width * 0.58), int(height * 0.82)
        cv2.rectangle(img, (dx1, dy1), (dx2, dy2), (40, 25, 15), -1)
        cv2.rectangle(img, (dx1, dy1), (dx2, dy2), (10, 5, 0), 4)
    elif wall_type == "window":
        # Draw daylight window (elevated sill)
        wx1, wy1 = int(width * 0.35), int(height * 0.28)
        wx2, wy2 = int(width * 0.65), int(height * 0.62)
        cv2.rectangle(img, (wx1, wy1), (wx2, wy2), (245, 250, 255), -1)
        cv2.rectangle(img, (wx1, wy1), (wx2, wy2), (50, 50, 50), 4)

    return img


def test_camera_intrinsics_and_vanishing_points():
    """Verify camera intrinsics estimation from orthogonal vanishing points."""
    img = create_synthetic_room_view(640, 480, wall_type="entrance")
    calib = room_reconstructor.estimate_camera_intrinsics_and_pose(img)

    assert "focal_length_px" in calib
    assert calib["focal_length_px"] > 300.0
    assert "fov_horizontal_deg" in calib
    assert 40.0 <= calib["fov_horizontal_deg"] <= 90.0
    assert "principal_point" in calib


def test_wall_openings_detection_and_classification():
    """Verify distinction between ground-contacting doors and elevated windows."""
    # Test door wall
    door_img = create_synthetic_room_view(640, 480, wall_type="entrance")
    door_openings = room_reconstructor.detect_wall_openings(door_img, "south", wall_width_m=6.0, wall_height_m=2.8)
    assert len(door_openings) > 0
    assert any(o["type"] == "door" for o in door_openings)

    # Test window wall
    win_img = create_synthetic_room_view(640, 480, wall_type="window")
    win_openings = room_reconstructor.detect_wall_openings(win_img, "north", wall_width_m=6.0, wall_height_m=2.8)
    assert len(win_openings) > 0
    assert any(o["type"] == "window" for o in win_openings)
    window_entry = [o for o in win_openings if o["type"] == "window"][0]
    assert window_entry["sill_height_m"] > 0.4


def test_multiview_spatial_reconstruction_pipeline():
    """Verify full end-to-end 6-view photogrammetric reconstruction."""
    views = {
        "floor": {"bytes": cv2.imencode(".png", create_synthetic_room_view(640, 480, "floor", (160, 120, 80)))[1].tobytes()},
        "ceiling": {"bytes": cv2.imencode(".png", create_synthetic_room_view(640, 480, "ceiling", (250, 250, 245)))[1].tobytes()},
        "wall_1": {"bytes": cv2.imencode(".png", create_synthetic_room_view(640, 480, "window"))[1].tobytes()},
        "wall_2": {"bytes": cv2.imencode(".png", create_synthetic_room_view(640, 480, "wall"))[1].tobytes()},
        "wall_3": {"bytes": cv2.imencode(".png", create_synthetic_room_view(640, 480, "entrance"))[1].tobytes()},
        "wall_4": {"bytes": cv2.imencode(".png", create_synthetic_room_view(640, 480, "wall"))[1].tobytes()}
    }

    result = room_reconstructor.reconstruct_from_multiview_photos(views)

    assert result["status"] == "reconstructed"
    assert result["dimensions"]["width"] > 3.0
    assert result["dimensions"]["length"] > 3.0
    assert result["dimensions"]["height"] >= 2.4
    assert len(result["walls"]) == 4
    assert len(result["openings"]) >= 1
    assert len(result["furniture"]) >= 1
    assert "metadata" in result
    assert result["metadata"]["method"] == "Multi-View Manhattan Photogrammetry (OpenCV SfM)"


def test_reconstruct_3d_api_endpoint(client: TestClient, auth_headers):
    """Verify POST /api/rooms/{id}/reconstruct-3d full integration."""
    # 1. Create room project
    proj_res = client.post("/api/rooms", json={"title": "Photogrammetry Room"}, headers=auth_headers)
    assert proj_res.status_code == 201
    proj_id = proj_res.json()["id"]

    # 2. Upload sample photo
    img_bytes = cv2.imencode(".png", create_synthetic_room_view(640, 480, "entrance"))[1].tobytes()
    up_res = client.post(
        f"/api/rooms/{proj_id}/upload-photo",
        data={"stage": "wall_3"},
        files={"image": ("wall_3.png", img_bytes, "image/png")},
        headers=auth_headers
    )
    assert up_res.status_code == 200

    # 3. Call reconstruct-3d endpoint
    rec_res = client.post(f"/api/rooms/{proj_id}/reconstruct-3d", headers=auth_headers)
    assert rec_res.status_code == 200
    rec_data = rec_res.json()
    assert rec_data["success"] is True
    assert "reconstruction" in rec_data
    assert rec_data["reconstruction"]["dimensions"]["width"] > 0
    assert rec_data["project"]["room_data"]["status"] == "reconstructed"
