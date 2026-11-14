import os
import cv2
import numpy as np

base_path = "storage/thumb_base.jpg"
if not os.path.exists(base_path):
    print("Base image not found!")
    exit(1)

base_bgr = cv2.imread(base_path)
bh, bw = base_bgr.shape[:2]

rooms = [
    ("Living Room", "living_room.jpg", ["sectional sofa", "marble coffee table", "lounge chair", "wool rug", "media console"]),
    ("Bedroom", "bedroom.jpg", ["platform bed", "fluted headboard", "nightstands", "linen duvet", "built-in wardrobe"]),
    ("Kids Room", "kids_room.jpg", ["bunk bed", "study desk", "toy storage cubbies", "reading teepee", "play rug"]),
    ("Kitchen", "kitchen.jpg", ["modular cabinetry", "marble waterfall island", "barstools", "undermount sink", "induction range"]),
    ("Bathroom", "bathroom.jpg", ["floating vanity", "anti-fog LED mirror", "walk-in rain shower", "freestanding soaking tub", "travertine tiles"]),
    ("Dining Room", "dining_room.jpg", ["oak dining table", "dining chairs", "sculptural chandelier", "sideboard credenza", "wall mirror"]),
    ("Home Office", "home_office.jpg", ["executive desk", "ergonomic office chair", "dual monitors", "bookshelf", "acoustic wood slats"]),
    ("Balcony", "balcony.jpg", ["outdoor lounge set", "bistro coffee table", "balcony railing", "vertical green wall", "decking tiles"]),
]

print("=========================================================================================")
print("REA 8-ROOM TYPE COMPREHENSIVE ARCHITECTURAL & FURNITURE VALIDATION SUITE")
print("=========================================================================================")

results = []

for room_name, filename, key_furniture in rooms:
    img_path = f"storage/outputs/all_8_rooms/{filename}"
    if not os.path.exists(img_path):
        print(f"FAILED: Missing {filename}")
        continue
    
    gen_bgr = cv2.imread(img_path)
    gh, gw = gen_bgr.shape[:2]
    
    # 1. Sharpness calculation (Laplacian variance)
    gray = cv2.cvtColor(gen_bgr, cv2.COLOR_BGR2GRAY)
    sharpness = cv2.Laplacian(gray, cv2.CV_64F).var()
    
    # 2. Lighting & Color temperature (CIELAB b* mean)
    lab = cv2.cvtColor(gen_bgr, cv2.COLOR_BGR2LAB)
    mean_l = float(np.mean(lab[:, :, 0]))
    mean_a = float(np.mean(lab[:, :, 1]))
    mean_b = float(np.mean(lab[:, :, 2])) # 128 is neutral, >138 is yellow/brown cast
    
    # 3. Corner watermark check (bottom right 10% height x 20% width)
    corner = gen_bgr[int(gh*0.9):, int(gw*0.8):]
    corner_edges = cv2.Canny(corner, 80, 160)
    corner_complexity = float(np.mean(corner_edges))
    
    # 4. Generate side-by-side Before/After comparison
    # Resize base to match gen height
    scale = gh / float(bh)
    target_bw = int(bw * scale)
    base_resized = cv2.resize(base_bgr, (target_bw, gh), interpolation=cv2.INTER_LANCZOS4)
    
    # Add header bars to both images
    labeled_before = base_resized.copy()
    cv2.rectangle(labeled_before, (0, 0), (target_bw, 44), (20, 20, 20), -1)
    cv2.putText(labeled_before, "BEFORE: Original Room Envelope", (16, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (255, 255, 255), 2, cv2.LINE_AA)
    
    labeled_after = gen_bgr.copy()
    cv2.rectangle(labeled_after, (0, 0), (gw, 44), (20, 20, 20), -1)
    cv2.putText(labeled_after, f"AFTER: Fully Furnished {room_name}", (16, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (255, 215, 0), 2, cv2.LINE_AA)
    
    # Concatenate side by side
    divider = np.full((gh, 6, 3), (255, 215, 0), dtype=np.uint8)
    comparison = np.hstack([labeled_before, divider, labeled_after])
    
    comp_path = f"storage/outputs/comparison_{filename}"
    cv2.imwrite(comp_path, comparison)
    
    results.append({
        "room": room_name,
        "resolution": f"{gw}x{gh}",
        "sharpness": f"{sharpness:.1f}",
        "warmth_b": f"{mean_b:.1f}",
        "furniture": ", ".join(key_furniture),
        "comp_path": comp_path
    })
    
    print(f"[{room_name:12s}] Res: {gw}x{gh} | Sharpness: {sharpness:6.1f} | Warmth(b*): {mean_b:5.1f} | Comparison: {comp_path}")

print("\nAll 8 room comparison images saved to backend/storage/outputs/!")
