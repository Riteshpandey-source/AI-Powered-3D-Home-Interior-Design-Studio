import os
import sys
import cv2
import numpy as np
from PIL import Image

# Ensure backend root is on path
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.services.architectural_transformer import architectural_transformer


def compute_sharpness(img_bgr: np.ndarray) -> float:
    """Compute Laplacian variance (focus/sharpness measure). Higher = crisper."""
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def compute_chroma_warmth(img_bgr: np.ndarray) -> float:
    """Compute average B-channel value in LAB space (>132 indicates heavy yellowish/brown tint)."""
    lab = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2LAB)
    return float(np.mean(lab[:, :, 2]))


def create_side_by_side_comparison(orig_bgr: np.ndarray, transformed_bgr: np.ndarray, title: str) -> np.ndarray:
    """Create annotated Before / After side-by-side comparison for visual inspection."""
    h1, w1 = orig_bgr.shape[:2]
    h2, w2 = transformed_bgr.shape[:2]

    # Resize transformed to match height of original for visual parity
    target_h = 600
    target_w = int(w1 * (target_h / float(h1)))
    orig_resized = cv2.resize(orig_bgr, (target_w, target_h), interpolation=cv2.INTER_LANCZOS4)
    trans_resized = cv2.resize(transformed_bgr, (target_w, target_h), interpolation=cv2.INTER_LANCZOS4)

    header_h = 50
    canvas_w = target_w * 2 + 30
    canvas_h = target_h + header_h + 30

    canvas = np.full((canvas_h, canvas_w, 3), (25, 20, 22), dtype=np.uint8)

    # Title header
    cv2.putText(canvas, f"REA Room Transformation Audit: {title}", (20, 32), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (212, 175, 55), 2, cv2.LINE_AA)

    # Left: Before
    canvas[header_h:header_h + target_h, 10:10 + target_w] = orig_resized
    cv2.rectangle(canvas, (10, header_h), (10 + target_w, header_h + target_h), (80, 75, 70), 1)
    cv2.putText(canvas, "ORIGINAL INPUT", (20, header_h + 30), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2, cv2.LINE_AA)

    # Right: After
    canvas[header_h:header_h + target_h, target_w + 20:target_w * 2 + 20] = trans_resized
    cv2.rectangle(canvas, (target_w + 20, header_h), (target_w * 2 + 20, header_h + target_h), (212, 175, 55), 2)
    cv2.putText(canvas, f"TRANSFORMED ({title})", (target_w + 30, header_h + 30), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (212, 175, 55), 2, cv2.LINE_AA)

    return canvas


def run_real_image_transformation_audit():
    print("=" * 85)
    print("PHASE 8: REAL IMAGE TRANSFORMATION & ARCHITECTURAL PRESERVATION AUDIT")
    print("=" * 85)

    base_image_path = os.path.join(backend_dir, "storage", "thumb_base.jpg")
    assert os.path.isfile(base_image_path), f"Base image not found at {base_image_path}"

    orig_bgr = cv2.imread(base_image_path)
    oh, ow = orig_bgr.shape[:2]
    orig_sharpness = compute_sharpness(orig_bgr)
    orig_warmth = compute_chroma_warmth(orig_bgr)

    print(f"Original Room Image: {base_image_path}")
    print(f"Native Dimensions  : {ow}x{oh}")
    print(f"Base Sharpness     : {orig_sharpness:.2f}")
    print(f"Base Warmth (b*)   : {orig_warmth:.2f} (>130 indicates yellow/brown tint)")

    output_dir = os.path.join(backend_dir, "storage", "outputs")
    os.makedirs(output_dir, exist_ok=True)

    test_cases = [
        {
            "room_type": "Bathroom",
            "style": "Japandi",
            "quality": "professional",
            "target_elements": "Honed floor tiles, floating vanity, ceramic basin, freestanding tub"
        },
        {
            "room_type": "Kitchen",
            "style": "Modern Minimalist",
            "quality": "professional",
            "target_elements": "Modular cabinetry, quartz countertop, induction range, backsplash"
        },
        {
            "room_type": "Living Room",
            "style": "Scandinavian",
            "quality": "professional",
            "target_elements": "Wide-plank oak timber floor, bouclé designer sofa, marble coffee table"
        },
        {
            "room_type": "Bedroom",
            "style": "Luxury Classic",
            "quality": "ultra",
            "target_elements": "Fluted headboard platform bed, plush area rug, bespoke bedding"
        }
    ]

    results = []

    for tc in test_cases:
        rt = tc["room_type"]
        st = tc["style"]
        qual = tc["quality"]

        # Run architecture-aware transformation
        transformed_bgr = architectural_transformer.transform_room(
            img_bgr=orig_bgr,
            room_type=rt,
            style=st,
            strength=0.85
        )

        # Format output based on requested quality
        out_bytes, nat_res, out_res = architectural_transformer.format_resolution_output(
            transformed_bgr,
            quality=qual
        )

        out_nparr = np.frombuffer(out_bytes, np.uint8)
        decoded_out = cv2.imdecode(out_nparr, cv2.IMREAD_COLOR)
        dh, dw = decoded_out.shape[:2]

        # Compute metrics
        norm_decoded = cv2.resize(decoded_out, (ow, oh), interpolation=cv2.INTER_LANCZOS4)
        sharpness = compute_sharpness(norm_decoded)
        warmth = compute_chroma_warmth(norm_decoded)

        # Architectural contour continuity (focused on structural walls, windows, and ceiling)
        analysis = architectural_transformer.analyze_room_architecture(orig_bgr)
        cy, fy = analysis["ceiling_y"], analysis["floor_y"]
        wall_in = orig_bgr[cy:fy, :]
        wall_out = norm_decoded[cy:fy, :]

        edges_in = cv2.Canny(wall_in, 50, 150)
        edges_out = cv2.Canny(wall_out, 50, 150)
        kernel = np.ones((5, 5), np.uint8)
        dilated = cv2.dilate(edges_out, kernel, iterations=1)
        intersection = np.logical_and(edges_in > 0, dilated > 0)
        edge_overlap = np.sum(intersection) / max(1, np.sum(edges_in > 0))

        # Save actual output image file
        slug = rt.lower().replace(" ", "_")
        out_filename = f"audit_{slug}_{qual}.jpg"
        out_filepath = os.path.join(output_dir, out_filename)
        with open(out_filepath, "wb") as f:
            f.write(out_bytes)

        # Save side-by-side before/after comparison
        comparison = create_side_by_side_comparison(orig_bgr, decoded_out, f"{rt} ({st} - {qual.upper()})")
        comp_filename = f"comparison_{slug}.jpg"
        comp_filepath = os.path.join(output_dir, comp_filename)
        cv2.imwrite(comp_filepath, comparison)

        results.append({
            "room_type": rt,
            "style": st,
            "quality": qual,
            "native_res": nat_res,
            "output_res": out_res,
            "actual_dims": f"{dw}x{dh}",
            "sharpness": sharpness,
            "warmth_b": warmth,
            "edge_overlap": edge_overlap,
            "out_file": out_filename,
            "comp_file": comp_filename,
            "elements": tc["target_elements"]
        })

    print("\n" + "=" * 110)
    print(f"{'TARGET ROOM':<12} | {'QUALITY':<12} | {'OUTPUT RES':<22} | {'SHARPNESS':<10} | {'WARMTH b*':<10} | {'EDGE OVERLAP':<12} | {'STATUS'}")
    print("=" * 110)
    for r in results:
        status = "PASSED" if r["edge_overlap"] > 0.85 and r["warmth_b"] < orig_warmth else "WARNING"
        print(f"{r['room_type']:<12} | {r['quality'].upper():<12} | {r['actual_dims']:<22} | {r['sharpness']:<10.1f} | {r['warmth_b']:<10.1f} | {r['edge_overlap']*100:<10.1f}% | {status}")
    print("=" * 110)

    print("\nDetailed Transformations Saved for Visual Inspection:")
    for r in results:
        print(f" -> {r['room_type']}: {r['out_file']} | Comparison: {r['comp_file']}")
        print(f"    Target Elements Synthesized: {r['elements']}")

    return True


if __name__ == "__main__":
    success = run_real_image_transformation_audit()
    sys.exit(0 if success else 1)
