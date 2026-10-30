import os
import tempfile
import numpy as np
import cv2
from PIL import Image

from app.services.inpainting import inpaint_pipeline
from app.services.enhancer import enhancer_pipeline
from app.services.mesh3d import mesh_generator
from app.services.styling import styling_engine
from app.services.stager import virtual_stager


def test_virtual_stager_ceiling_mask_places_table_on_floor():
    with tempfile.TemporaryDirectory() as tmpdir:
        # Create a synthetic room image (h=400, w=300)
        # Top half: ceiling and beam with a brown fan fixture (y from 80 to 190)
        img = np.full((400, 300, 3), (240, 240, 240), dtype=np.uint8)
        # Floor area (bottom)
        img[280:400, :] = (200, 190, 180)
        # Brown fan on ceiling beam (y=80..190, x=110..190)
        img[80:190, 110:190] = (40, 60, 100)
        
        img_path = os.path.join(tmpdir, "room_with_fan.png")
        cv2.imwrite(img_path, img)

        # Mask precisely over the fan
        mask = np.zeros((400, 300), dtype=np.uint8)
        mask[80:190, 110:190] = 255
        mask_path = os.path.join(tmpdir, "fan_mask.png")
        cv2.imwrite(mask_path, mask)

        output_path = os.path.join(tmpdir, "room_with_table.png")

        # Replace the ceiling fan with a table
        res_path = virtual_stager.replace_or_stage(
            image_path=img_path,
            mask_path=mask_path,
            output_path=output_path,
            prompt="Minimalist Coffee Table"
        )
        assert os.path.exists(res_path)
        out_img = cv2.imread(res_path)
        assert out_img.shape == (400, 300, 3)

        # The ceiling fan area (y=80..190) should NOT contain the table, it should be in उन्हें cleaned/inpainted
        # And the floor area (y >= 260) should contain the staged table with oak colors and contact shadow
        diff_floor = np.abs(out_img[260:380, :].astype(int) - img[260:380, :].astype(int))
        assert np.max(diff_floor) > 30, "Table should be placed on the floor plane!"



def test_real_inpainting_pipeline():
    with tempfile.TemporaryDirectory() as tmpdir:
        # Create a synthetic room image (green background with a red chair/object in center)
        img = np.full((128, 128, 3), (200, 220, 200), dtype=np.uint8)
        # Red object in center
        img[40:88, 40:88] = (0, 0, 220)
        img_path = os.path.join(tmpdir, "base_room.png")
        cv2.imwrite(img_path, img)

        # Create a mask matching the red object
        mask = np.zeros((128, 128), dtype=np.uint8)
        mask[40:88, 40:88] = 255
        mask_path = os.path.join(tmpdir, "mask_chair.png")
        cv2.imwrite(mask_path, mask)

        output_path = os.path.join(tmpdir, "inpainted_clean.png")

        # Run real inpainting
        result_path = inpaint_pipeline.inpaint(img_path, mask_path, output_path)
        assert os.path.exists(result_path)
        assert os.path.getsize(result_path) > 0

        # Verify the inpainted center is no longer pure red
        out_img = cv2.imread(result_path)
        assert out_img.shape == (128, 128, 3)
        center_color = out_img[64, 64]
        # Should not be pure red (0, 0, 220 in BGR)
        assert center_color[2] < 200 or center_color[1] > 100


def test_real_image_enhancer_pipeline():
    with tempfile.TemporaryDirectory() as tmpdir:
        img = np.full((64, 64, 3), 120, dtype=np.uint8)
        img_path = os.path.join(tmpdir, "photo.png")
        cv2.imwrite(img_path, img)

        output_path = os.path.join(tmpdir, "enhanced_2x.png")
        result_path = enhancer_pipeline.enhance(
            image_path=img_path,
            output_path=output_path,
            scale_factor=2,
            denoise=True,
            sharpen=True
        )
        assert os.path.exists(result_path)
        out_img = cv2.imread(result_path)
        # Verify 2x super-resolution dimensions
        assert out_img.shape == (128, 128, 3)


def test_real_mesh_3d_generator():
    with tempfile.TemporaryDirectory() as tmpdir:
        output_path = os.path.join(tmpdir, "armchair.obj")
        result_path = mesh_generator.generate_obj("modern scandinavian armchair", output_path)
        assert os.path.exists(result_path)

        with open(result_path, "r", encoding="utf-8") as f:
            content = f.read()

        assert "v " in content
        assert "vn " in content
        assert "f " in content


def test_real_styling_engine():
    with tempfile.TemporaryDirectory() as tmpdir:
        img = np.full((100, 100, 3), (150, 150, 150), dtype=np.uint8)
        img_path = os.path.join(tmpdir, "room.png")
        cv2.imwrite(img_path, img)

        output_path = os.path.join(tmpdir, "styled_scandi.png")
        result_path = styling_engine.apply_style(
            image_path=img_path,
            output_path=output_path,
            style_name="Scandinavian Nordic",
            strength=0.8
        )
        assert os.path.exists(result_path)
        out_img = cv2.imread(result_path)
        assert out_img.shape == (100, 100, 3)
