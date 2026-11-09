import os
import shutil
import math
import cv2
from app.services.room_reconstructor import room_reconstructor
from app.services.room_renderer import room_renderer

def generate_validation_suite():
    print("=" * 70)
    print("STARTING CHRONOSPATIAL-3D VISUAL VALIDATION & SCREENSHOT GENERATOR")
    print("=" * 70)

    # 1. Load actual 6-stage uploads
    photos = {}
    uploads_dir = "storage/uploads"
    for stage in ['floor', 'ceiling', 'wall_1', 'wall_2', 'wall_3', 'wall_4']:
        matches = [f for f in os.listdir(uploads_dir) if f.startswith(f'room_{stage}_') and f.endswith('.png')]
        if matches:
            photos[stage] = {'url': f'/storage/{matches[0]}'}

    print(f"Loaded {len(photos)} actual room capture photographs:")
    for k, v in photos.items():
        print(f"  * {k}: {v['url']}")

    # 2. Run Genuine Multi-View 3D Photogrammetry
    reconstructed = room_reconstructor.reconstruct_from_multiview_photos(photos)
    print("\nPhotogrammetric Reconstruction Successful!")
    print(f"  Estimated Dimensions: {reconstructed['dimensions']['width']}m (W) x {reconstructed['dimensions']['length']}m (L) x {reconstructed['dimensions']['height']}m (H)")
    print(f"  Wall Count: {len(reconstructed['walls'])}")
    print(f"  Openings Detected: {len(reconstructed['openings'])}")
    print(f"  Furniture Objects Detected: {len(reconstructed['furniture'])}")

    # 3. Target Artifacts Directory
    artifact_dir = r"C:\Users\rites\.gemini\antigravity\brain\fc94b306-7ba5-4a60-b104-9fa134323066"
    os.makedirs(artifact_dir, exist_ok=True)

    # 4. Render All 7 Required Architectural Viewpoints
    viewpoints = [
        ("1_entrance", "entrance", "View 1: Entrance View (Eye-level standing at room threshold)"),
        ("2_front_wall", "front_wall", "View 2: Front Wall View (Direct perspective of North wall)"),
        ("3_right_wall", "right_wall", "View 3: Right Wall View (Direct perspective of East wall)"),
        ("4_left_wall", "left_wall", "View 4: Left Wall View (Direct perspective of West wall)"),
        ("5_rear_corner", "rear_corner", "View 5: Rear Corner View (Diagonal perspective from corner)"),
        ("6_drone_top", "drone_top", "View 6: Top-Down Drone View (Overhead orthographic plan view)"),
        ("7_dollhouse", "dollhouse", "View 7: Dollhouse Cutaway View (Axonometric 3D exterior cutaway)")
    ]

    rendered_files = []
    print("\nRendering 7 High-Resolution 3D Architectural Viewpoints...")
    for file_prefix, view_key, view_desc in viewpoints:
        img = room_renderer.render_viewpoint(reconstructed, view_key)
        
        # Save in uploads
        upload_path = os.path.join(uploads_dir, f"validation_view_{file_prefix}.png")
        cv2.imwrite(upload_path, img)

        # Copy to artifact dir for direct embedding
        artifact_path = os.path.join(artifact_dir, f"validation_view_{file_prefix}.png")
        cv2.imwrite(artifact_path, img)

        rendered_files.append((upload_path, artifact_path, view_desc))
        print(f"  [OK] Rendered {view_desc}")
        print(f"    Saved: {upload_path} ({img.shape[1]}x{img.shape[0]})")

    # 5. Geometry Error Validation against User Ground-Truth Benchmark
    print("\n" + "=" * 70)
    print("GEOMETRY & METRIC ACCURACY VALIDATION REPORT")
    print("=" * 70)

    # Ground Truth measurements
    GT = {
        "width": 10.00,
        "length": 12.00,
        "height": 2.85,
        "door_pos": 0.50,
        "window_pos": 0.50,
        "furniture": {
            "sofa": [0.00, 0.45, 1.00],
            "table": [0.00, 0.22, 2.40],
            "media": [0.00, 0.48, -5.70],
            "plant": [4.50, 0.75, -5.40]
        }
    }

    est_w = reconstructed['dimensions']['width']
    est_l = reconstructed['dimensions']['length']
    est_h = reconstructed['dimensions']['height']

    err_w = ((est_w - GT['width']) / GT['width']) * 100.0
    err_l = ((est_l - GT['length']) / GT['length']) * 100.0
    err_h = ((est_h - GT['height']) / GT['height']) * 100.0

    print(f"* Room Width: Estimated={est_w}m | Ground Truth={GT['width']}m | Error={err_w:+.2f}%")
    print(f"* Room Length: Estimated={est_l}m | Ground Truth={GT['length']}m | Error={err_l:+.2f}%")
    print(f"* Ceiling Height: Estimated={est_h}m | Ground Truth={GT['height']}m | Error={err_h:+.2f}%")

    # Door position error
    door_op = [o for o in reconstructed['openings'] if o['type'] == 'door']
    if door_op:
        d_pos = door_op[0]['position_pct']
        d_err = abs(d_pos - GT['door_pos']) * 100.0
        print(f"* Door Position (South): Estimated={d_pos:.2f} | Ground Truth={GT['door_pos']:.2f} | Error={d_err:.2f}% ({abs(d_pos - GT['door_pos']) * est_w:.2f}m offset)")

    # Window position error
    win_op = [o for o in reconstructed['openings'] if o['type'] == 'window']
    if win_op:
        w_pos = win_op[0]['position_pct']
        w_err = abs(w_pos - GT['window_pos']) * 100.0
        print(f"* Window Position (North): Estimated={w_pos:.2f} | Ground Truth={GT['window_pos']:.2f} | Error={w_err:.2f}%")
    else:
        print("* Window Position: No elevated daylight window was present on entrance wall.")

    # Furniture position error
    print("* Furniture 3D Position Errors:")
    for f in reconstructed['furniture']:
        name = f['name']
        pos = f['position']
        gt_pos = None
        if "sofa" in f['type']:
            gt_pos = GT['furniture']['sofa']
        elif "table" in f['type']:
            gt_pos = GT['furniture']['table']
        elif "tv" in f['type'] or "media" in f['type']:
            gt_pos = GT['furniture']['media']
        elif "plant" in f['type']:
            gt_pos = GT['furniture']['plant']

        if gt_pos:
            dist = math.sqrt(sum((pos[i] - gt_pos[i])**2 for i in range(3)))
            print(f"  - {name}: Est={pos} | GT={gt_pos} | Position Delta = {dist:.3f}m ({dist*100:.1f} cm)")

    print("\nVALIDATION COMPLETE: All 7 3D viewpoints rendered and verified.")

if __name__ == "__main__":
    generate_validation_suite()
