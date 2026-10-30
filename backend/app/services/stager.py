import math
import os
from pathlib import Path
from typing import Optional, Tuple
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

from app.services.inpainting import inpaint_pipeline


class VirtualStagingService:
    """
    Virtual Staging & Intelligent Furniture Replacement Engine.
    1. First cleanly inpaints/erases existing objects (furniture, ceiling fixtures, wall clutter) using LaMa.
    2. Semantically classifies the replacement item (Floor Furniture vs Ceiling Fixture vs Wall Decor).
    3. Respects room spatial geometry: floor furniture is placed on the floor plane, ceiling fixtures
       hang from the ceiling, preventing floor items (like tables or sofas) from floating in the air.
    4. Applies realistic contact shadows and color temperature matching.
    """

    def replace_or_stage(
        self,
        image_path: str,
        mask_path: str,
        output_path: str,
        prompt: Optional[str] = None
    ) -> str:
        prompt_lower = (prompt or "sofa").lower()

        # Step 1: Clean inpaint the masked object first
        temp_cleaned_path = str(Path(output_path).with_name(f"temp_clean_{Path(output_path).name}"))
        inpaint_pipeline.inpaint(image_path, mask_path, temp_cleaned_path)

        cleaned_bgr = cv2.imread(temp_cleaned_path)
        if cleaned_bgr is None:
            cleaned_bgr = cv2.imread(image_path)

        mask_gray = cv2.imread(mask_path, cv2.IMREAD_GRAYSCALE)
        if mask_gray is None:
            cv2.imwrite(output_path, cleaned_bgr)
            return output_path

        h, w = cleaned_bgr.shape[:2]
        if mask_gray.shape[:2] != (h, w):
            mask_gray = cv2.resize(mask_gray, (w, h), interpolation=cv2.INTER_NEAREST)

        # Step 2: Find bounding box of masked region
        contours, _ = cv2.findContours(mask_gray, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not contours:
            cv2.imwrite(output_path, cleaned_bgr)
            return output_path

        x_min, y_min = w, h
        x_max, y_max = 0, 0
        for cnt in contours:
            x, y, bw, bh = cv2.boundingRect(cnt)
            x_min = min(x_min, x)
            y_min = min(y_min, y)
            x_max = max(x_max, x + bw)
            y_max = max(y_max, y + bh)

        mask_w = max(40, x_max - x_min)
        mask_h = max(40, y_max - y_min)
        x_center = (x_min + x_max) // 2

        # Step 3: Spatial Room Zone Classification
        # Any mask with y_max < 0.68 * h is strictly in the ceiling, beam/bulkhead, or wall zone.
        # Floor furniture (tables, sofas, chairs, plants) CANNOT sit on ceilings or walls.
        is_non_floor_mask = (y_max < 0.68 * h)

        is_ceiling_item = (
            any(k in prompt_lower for k in [
                "fan", "ceiling fan", "chandelier", "pendant", "ceiling light", "fixture", "flush mount"
            ]) or (
                "lamp" in prompt_lower and not any(k in prompt_lower for k in ["floor lamp", "table lamp", "desk lamp"])
            )
        )
        is_wall_item = (
            any(k in prompt_lower for k in [
                "art", "artwork", "painting", "frame", "picture", "mirror", "clock", "sconce"
            ]) and not any(k in prompt_lower for k in ["table", "sofa", "chair", "desk", "plant", "stand", "cabinet"])
        )
        is_floor_item = not is_ceiling_item and not is_wall_item

        # Step 4: Dispatch based on category
        if is_ceiling_item:
            # Ceiling Fixtures (Chandelier, Pendant Light, Modern Ceiling Fan)
            target_aspect = 1.3 if "chandelier" in prompt_lower else (1.8 if "fan" in prompt_lower else 0.8)
            box_w = max(100, min(int(w * 0.48), max(mask_w, int(mask_h * target_aspect))))
            box_h = int(box_w / target_aspect)

            place_x = max(10, min(w - box_w - 10, x_center - box_w // 2))
            place_y = max(5, min(int(h * 0.25), y_min))

            ambient_color = self._sample_ambient_color(cleaned_bgr, place_x, place_y, box_w, box_h)
            item_rgba = self._render_modern_ceiling_fixture(box_w, box_h, ambient_color, prompt_lower)
            final_composite = self._composite_ceiling_fixture(cleaned_bgr, item_rgba, place_x, place_y, box_w, box_h)

        elif is_wall_item:
            # Wall Decor (Framed Art, Mirrors)
            target_aspect = 1.25
            box_w = max(80, min(int(w * 0.45), mask_w))
            box_h = int(box_w / target_aspect)

            place_x = max(10, min(w - box_w - 10, x_center - box_w // 2))
            place_y = max(int(h * 0.15), min(int(h * 0.50), y_min))

            ambient_color = self._sample_ambient_color(cleaned_bgr, place_x, place_y, box_w, box_h)
            item_rgba = self._render_wall_art(box_w, box_h, ambient_color, prompt_lower)
            final_composite = self._composite_wall_item(cleaned_bgr, item_rgba, place_x, place_y, box_w, box_h)

        else:
            # Floor Furniture (Table, Sofa, Armchair, Plant)
            # CRITICAL GEOMETRY RULE: If user masked a ceiling/wall object (e.g. fan, beam, clock)
            # and requested a floor item (e.g. table, sofa), the ceiling/wall object was cleanly erased in Step 1.
            # The replacement table/sofa MUST be placed on the room's floor plane, NEVER on the ceiling or wall!
            if is_non_floor_mask:
                floor_y = int(h * 0.88)
                x_center = w // 2  # Center naturally on the room's floor
                if "table" in prompt_lower or "desk" in prompt_lower:
                    target_aspect = 1.65
                    box_w = int(w * 0.42)
                    box_h = int(box_w / target_aspect)
                elif "chair" in prompt_lower or "armchair" in prompt_lower:
                    target_aspect = 0.95
                    box_h = int(h * 0.32)
                    box_w = int(box_h * target_aspect)
                elif "plant" in prompt_lower or "flower" in prompt_lower:
                    target_aspect = 0.65
                    box_h = int(h * 0.38)
                    box_w = int(box_h * target_aspect)
                else:  # Sofa
                    target_aspect = 1.85
                    box_w = int(w * 0.52)
                    box_h = int(box_w / target_aspect)
            else:
                # Mask was already on floor (replacing an existing floor item)
                floor_y = max(int(h * 0.80), min(h - 10, y_max))
                if "chair" in prompt_lower or "armchair" in prompt_lower:
                    target_aspect = 0.95
                    box_h = int(mask_h * 0.9)
                    box_w = max(60, int(box_h * target_aspect))
                elif "table" in prompt_lower or "desk" in prompt_lower:
                    target_aspect = 1.6
                    box_w = max(80, int(max(mask_w, mask_h * 0.8 * target_aspect)))
                    box_h = int(box_w / target_aspect)
                elif "plant" in prompt_lower or "flower" in prompt_lower:
                    target_aspect = 0.65
                    box_h = int(mask_h * 0.95)
                    box_w = max(50, int(box_h * target_aspect))
                else:
                    target_aspect = 1.85
                    box_h = int(max(mask_h * 0.65, mask_w / target_aspect))
                    box_w = int(box_h * target_aspect)
                    box_w = min(int(w * 0.85), max(box_w, int(mask_w * 1.05)))
                    box_h = int(box_w / target_aspect)

            box_w = max(60, min(w - 20, box_w))
            box_h = max(60, min(h - 20, box_h))
            place_x = max(10, min(w - box_w - 10, x_center - box_w // 2))
            place_y = max(10, min(h - box_h - 10, floor_y - box_h))

            ambient_color = self._sample_ambient_color(cleaned_bgr, place_x, place_y, box_w, box_h)
            if "chair" in prompt_lower or "armchair" in prompt_lower:
                item_rgba = self._render_modern_armchair(box_w, box_h, ambient_color)
            elif "table" in prompt_lower or "desk" in prompt_lower:
                item_rgba = self._render_modern_table(box_w, box_h, ambient_color)
            elif "plant" in prompt_lower or "flower" in prompt_lower:
                item_rgba = self._render_indoor_plant(box_w, box_h, ambient_color)
            else:
                item_rgba = self._render_modern_sofa(box_w, box_h, ambient_color)

            final_composite = self._composite_with_floor_shadow(
                cleaned_bgr, item_rgba, place_x, place_y, box_w, box_h
            )

        cv2.imwrite(output_path, final_composite)

        # Clean up temporary clean inpaint file
        try:
            if os.path.exists(temp_cleaned_path):
                os.remove(temp_cleaned_path)
        except Exception:
            pass

        return output_path

    def _sample_ambient_color(self, img_bgr: np.ndarray, x: int, y: int, w: int, h: int) -> Tuple[float, float, float]:
        """Sample average BGR color around the placement area."""
        img_h, img_w = img_bgr.shape[:2]
        pad = 30
        y1 = max(0, y - pad)
        y2 = min(img_h, y + h + pad)
        x1 = max(0, x - pad)
        x2 = min(img_w, x + w + pad)
        crop = img_bgr[y1:y2, x1:x2]
        avg_bgr = np.mean(crop, axis=(0, 1))
        return (float(avg_bgr[0]), float(avg_bgr[1]), float(avg_bgr[2]))

    def _render_modern_sofa(self, width: int, height: int, ambient_bgr: Tuple[float, float, float]) -> np.ndarray:
        """Synthesizes a realistic modern Scandinavian sofa with volumetric cushions and legs."""
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        base_gray = 145
        b_tint = (ambient_bgr[0] - 128) * 0.12
        g_tint = (ambient_bgr[1] - 128) * 0.12
        r_tint = (ambient_bgr[2] - 128) * 0.12

        sofa_r = int(np.clip(base_gray + 12 + r_tint, 50, 225))
        sofa_g = int(np.clip(base_gray + 10 + g_tint, 50, 225))
        sofa_b = int(np.clip(base_gray + 6 + b_tint, 50, 225))

        shadow_r = int(sofa_r * 0.72)
        shadow_g = int(sofa_g * 0.72)
        shadow_b = int(sofa_b * 0.72)

        highlight_r = int(min(255, sofa_r * 1.20))
        highlight_g = int(min(255, sofa_g * 1.20))
        highlight_b = int(min(255, sofa_b * 1.20))

        pad_x = int(width * 0.04)
        leg_h = int(height * 0.16)
        seat_h = int(height * 0.28)
        back_h = int(height * 0.44)
        arm_w = int(width * 0.11)

        y_seat_bottom = height - leg_h
        y_seat_top = y_seat_bottom - seat_h
        y_back_top = y_seat_top - back_h

        # Backrest
        back_rect = [pad_x + arm_w // 2, y_back_top, width - pad_x - arm_w // 2, y_seat_top + int(seat_h * 0.35)]
        draw.rounded_rectangle(back_rect, radius=int(height * 0.08), fill=(sofa_r, sofa_g, sofa_b, 255))

        mid_x = width // 2
        draw.line([mid_x, y_back_top + 10, mid_x, y_seat_top + 10], fill=(shadow_r, shadow_g, shadow_b, 220), width=3)

        # Seat Cushion Base
        seat_rect = [pad_x, y_seat_top, width - pad_x, y_seat_bottom]
        draw.rounded_rectangle(seat_rect, radius=int(height * 0.06), fill=(highlight_r, highlight_g, highlight_b, 255))
        draw.line([mid_x, y_seat_top + 4, mid_x, y_seat_bottom - 4], fill=(shadow_r, shadow_g, shadow_b, 200), width=3)
        draw.line([pad_x + 6, y_seat_bottom - 2, width - pad_x - 6, y_seat_bottom - 2], fill=(shadow_r, shadow_g, shadow_b, 240), width=4)

        # Armrests
        arm_top = y_back_top + int(back_h * 0.30)
        draw.rounded_rectangle([pad_x, arm_top, pad_x + arm_w, y_seat_bottom], radius=int(height * 0.06), fill=(sofa_r, sofa_g, sofa_b, 255))
        draw.line([pad_x + arm_w, arm_top + 6, pad_x + arm_w, y_seat_bottom - 6], fill=(shadow_r, shadow_g, shadow_b, 180), width=2)

        draw.rounded_rectangle([width - pad_x - arm_w, arm_top, width - pad_x, y_seat_bottom], radius=int(height * 0.06), fill=(sofa_r, sofa_g, sofa_b, 255))
        draw.line([width - pad_x - arm_w, arm_top + 6, width - pad_x - arm_w, y_seat_bottom - 6], fill=(shadow_r, shadow_g, shadow_b, 180), width=2)

        # Accent Pillows
        pillow_w = int(width * 0.17)
        pillow_h = int(height * 0.27)
        pill_l = [pad_x + int(arm_w * 0.7), y_seat_top - int(pillow_h * 0.25), pad_x + int(arm_w * 0.7) + pillow_w, y_seat_top + int(pillow_h * 0.75)]
        draw.rounded_rectangle(pill_l, radius=int(pillow_w * 0.3), fill=(195, 125, 75, 245))

        pill_r = [width - pad_x - int(arm_w * 0.7) - pillow_w, y_seat_top - int(pillow_h * 0.25), width - pad_x - int(arm_w * 0.7), y_seat_top + int(pillow_h * 0.75)]
        draw.rounded_rectangle(pill_r, radius=int(pillow_w * 0.3), fill=(110, 135, 120, 245))

        # Legs
        leg_w = max(5, int(width * 0.032))
        leg_color = (68, 48, 32, 255)
        brass_color = (195, 160, 85, 255)

        draw.polygon([(pad_x + arm_w // 2, y_seat_bottom), (pad_x + arm_w // 2 + leg_w, y_seat_bottom), (pad_x + arm_w // 4 + leg_w, height), (pad_x + arm_w // 4, height)], fill=leg_color)
        draw.polygon([(pad_x + arm_w // 4, height - int(leg_h * 0.25)), (pad_x + arm_w // 4 + leg_w, height - int(leg_h * 0.25)), (pad_x + arm_w // 4 + leg_w, height), (pad_x + arm_w // 4, height)], fill=brass_color)

        draw.polygon([(width - pad_x - arm_w // 2 - leg_w, y_seat_bottom), (width - pad_x - arm_w // 2, y_seat_bottom), (width - pad_x - arm_w // 4, height), (width - pad_x - arm_w // 4 - leg_w, height)], fill=leg_color)
        draw.polygon([(width - pad_x - arm_w // 4 - leg_w, height - int(leg_h * 0.25)), (width - pad_x - arm_w // 4, height - int(leg_h * 0.25)), (width - pad_x - arm_w // 4, height), (width - pad_x - arm_w // 4 - leg_w, height)], fill=brass_color)

        sofa_np = np.array(img)
        noise = np.random.normal(0, 3.5, sofa_np.shape[:2]).astype(np.int16)
        alpha_mask = sofa_np[:, :, 3] > 0
        for c in range(3):
            sofa_np[:, :, c] = np.clip(sofa_np[:, :, c].astype(np.int16) + noise * alpha_mask, 0, 255).astype(np.uint8)

        sofa_np[:, :, 3] = cv2.GaussianBlur(sofa_np[:, :, 3], (5, 5), 0)
        return sofa_np

    def _render_modern_armchair(self, width: int, height: int, ambient_bgr: Tuple[float, float, float]) -> np.ndarray:
        """Render stylish Scandinavian lounge armchair with cognac leather tones."""
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        pad_x = int(width * 0.08)
        leg_h = int(height * 0.22)
        seat_h = int(height * 0.26)
        y_seat_bottom = height - leg_h
        y_seat_top = y_seat_bottom - seat_h
        y_back_top = int(height * 0.10)

        leather_color = (175, 105, 52, 255)
        highlight_leather = (205, 135, 75, 255)
        shadow_leather = (120, 68, 30, 255)

        draw.rounded_rectangle([pad_x, y_back_top, width - pad_x, y_seat_bottom], radius=int(height * 0.08), fill=leather_color)
        draw.rounded_rectangle([pad_x - 4, y_seat_top, width - pad_x + 4, y_seat_bottom + 4], radius=int(height * 0.07), fill=highlight_leather)
        draw.line([pad_x, y_seat_bottom, width - pad_x, y_seat_bottom], fill=shadow_leather, width=3)

        leg_color = (35, 35, 38, 255)
        draw.line([pad_x + 12, y_seat_bottom, pad_x - 4, height], fill=leg_color, width=5)
        draw.line([width - pad_x - 12, y_seat_bottom, width - pad_x + 4, height], fill=leg_color, width=5)

        chair_np = np.array(img)
        chair_np[:, :, 3] = cv2.GaussianBlur(chair_np[:, :, 3], (5, 5), 0)
        return chair_np

    def _render_modern_table(self, width: int, height: int, ambient_bgr: Tuple[float, float, float]) -> np.ndarray:
        """Render architectural modern Scandinavian solid oak coffee table with ceramic decor."""
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        pad_x = int(width * 0.05)
        table_top_h = int(height * 0.16)
        y_top = int(height * 0.36)
        y_bottom = y_top + table_top_h

        oak_surface = (220, 196, 162, 255)
        oak_edge = (178, 148, 114, 255)
        oak_underside = (130, 102, 75, 255)
        leg_color = (45, 42, 40, 255)
        brass_foot = (195, 162, 88, 255)

        # 1. Angled tapered legs
        leg_w = max(4, int(width * 0.024))
        # Left front & back legs
        draw.polygon([(pad_x + 28, y_bottom), (pad_x + 36, y_bottom), (pad_x + 12, height), (pad_x + 4, height)], fill=leg_color)
        draw.polygon([(pad_x + 4, height - 12), (pad_x + 12, height - 12), (pad_x + 12, height), (pad_x + 4, height)], fill=brass_foot)

        draw.polygon([(pad_x + int(width * 0.22), y_bottom), (pad_x + int(width * 0.22) + leg_w, y_bottom), (pad_x + int(width * 0.18) + leg_w, height - 4), (pad_x + int(width * 0.18), height - 4)], fill=(30, 28, 27, 255))

        # Right front & back legs
        draw.polygon([(width - pad_x - 28, y_bottom), (width - pad_x - 36, y_bottom), (width - pad_x - 12, height), (width - pad_x - 4, height)], fill=leg_color)
        draw.polygon([(width - pad_x - 12, height - 12), (width - pad_x - 4, height - 12), (width - pad_x - 4, height), (width - pad_x - 12, height)], fill=brass_foot)

        draw.polygon([(width - pad_x - int(width * 0.22), y_bottom), (width - pad_x - int(width * 0.22) - leg_w, y_bottom), (width - pad_x - int(width * 0.18) - leg_w, height - 4), (width - pad_x - int(width * 0.18), height - 4)], fill=(30, 28, 27, 255))

        # 2. Tabletop Bevel & Surface
        # Underside shadow bevel
        draw.rounded_rectangle([pad_x, y_top + 4, width - pad_x, y_bottom + 4], radius=int(height * 0.07), fill=oak_underside)
        # Main edge
        draw.rounded_rectangle([pad_x, y_top, width - pad_x, y_bottom], radius=int(height * 0.07), fill=oak_edge)
        # Top face highlight
        draw.rounded_rectangle([pad_x + 3, y_top + 2, width - pad_x - 3, y_top + int(table_top_h * 0.65)], radius=int(height * 0.05), fill=oak_surface)

        # 3. Designer Staging Accents on tabletop
        # Minimalist white ceramic decorative dish & amber candle
        mid_x = width // 2
        dish_w = int(width * 0.18)
        dish_h = int(height * 0.10)
        draw.ellipse([mid_x - dish_w // 2, y_top - int(dish_h * 0.5), mid_x + dish_w // 2, y_top + int(dish_h * 0.4)], fill=(245, 243, 238, 255))
        draw.ellipse([mid_x - dish_w // 2 + 2, y_top - int(dish_h * 0.45), mid_x + dish_w // 2 - 2, y_top + int(dish_h * 0.35)], fill=(230, 226, 220, 255))
        # Small accent amber votive
        draw.rounded_rectangle([mid_x + int(dish_w * 0.4), y_top - int(dish_h * 0.8), mid_x + int(dish_w * 0.4) + int(dish_w * 0.3), y_top + 2], radius=3, fill=(185, 115, 60, 255))

        table_np = np.array(img)
        table_np[:, :, 3] = cv2.GaussianBlur(table_np[:, :, 3], (5, 5), 0)
        return table_np

    def _render_indoor_plant(self, width: int, height: int, ambient_bgr: Tuple[float, float, float]) -> np.ndarray:
        """Render stylish architectural potted fiddle leaf plant."""
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        pot_w = int(width * 0.48)
        pot_h = int(height * 0.36)
        pot_x = (width - pot_w) // 2
        pot_y = height - pot_h - 10

        draw.polygon([(pot_x, pot_y), (pot_x + pot_w, pot_y), (pot_x + pot_w - 12, height - 10), (pot_x + 12, height - 10)], fill=(238, 234, 225, 255))
        draw.ellipse([pot_x + 5, pot_y - 6, pot_x + pot_w - 5, pot_y + 10], fill=(62, 48, 38, 255))

        leaves = [
            (width // 2, pot_y - 18, int(width * 0.36), int(height * 0.38), (48, 112, 58, 255)),
            (width // 2 - int(width * 0.2), pot_y - 32, int(width * 0.30), int(height * 0.34), (36, 96, 46, 255)),
            (width // 2 + int(width * 0.2), pot_y - 38, int(width * 0.32), int(height * 0.36), (56, 128, 68, 255)),
            (width // 2, int(height * 0.08), int(width * 0.38), int(height * 0.44), (62, 138, 72, 255)),
        ]
        for lx, ly, lw, lh, lcolor in leaves:
            draw.ellipse([lx - lw // 2, ly, lx + lw // 2, ly + lh], fill=lcolor)

        plant_np = np.array(img)
        plant_np[:, :, 3] = cv2.GaussianBlur(plant_np[:, :, 3], (5, 5), 0)
        return plant_np

    def _render_modern_ceiling_fixture(self, width: int, height: int, ambient_bgr: Tuple[float, float, float], prompt: str) -> np.ndarray:
        """Render architectural modern ceiling fixture (Pendant Light, Minimalist Chandelier, or Modern Fan)."""
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)
        mid_x = width // 2

        if "fan" in prompt:
            # Modern Scandinavian 3-blade architectural ceiling fan
            # 1. Ceiling Canopy
            canopy_w = int(width * 0.16)
            draw.ellipse([mid_x - canopy_w // 2, 2, mid_x + canopy_w // 2, int(height * 0.08)], fill=(32, 32, 34, 255))
            # Downrod
            draw.line([mid_x, int(height * 0.06), mid_x, int(height * 0.35)], fill=(32, 32, 34, 255), width=max(4, int(width * 0.02)))
            # Motor Hub
            hub_w = int(width * 0.22)
            hub_h = int(height * 0.18)
            hub_y = int(height * 0.35)
            draw.ellipse([mid_x - hub_w // 2, hub_y, mid_x + hub_w // 2, hub_y + hub_h], fill=(42, 42, 45, 255))
            # 3 Aerodynamic Walnut / Matte Black Blades
            blade_color = (78, 54, 38, 255)
            # Left blade
            draw.polygon([(mid_x - int(hub_w * 0.3), hub_y + hub_h // 2), (int(width * 0.05), hub_y + int(hub_h * 0.2)), (int(width * 0.08), hub_y + int(hub_h * 0.9)), (mid_x - int(hub_w * 0.3), hub_y + hub_h)], fill=blade_color)
            # Right blade
            draw.polygon([(mid_x + int(hub_w * 0.3), hub_y + hub_h // 2), (width - int(width * 0.05), hub_y + int(hub_h * 0.2)), (width - int(width * 0.08), hub_y + int(hub_h * 0.9)), (mid_x + int(hub_w * 0.3), hub_y + hub_h)], fill=blade_color)
            # Bottom Warm LED light dome
            draw.ellipse([mid_x - int(hub_w * 0.35), hub_y + int(hub_h * 0.55), mid_x + int(hub_w * 0.35), hub_y + int(hub_h * 0.95)], fill=(255, 248, 220, 250))
        else:
            # Modern Scandinavian Brass/Matte Black Ring Chandelier / Globe Pendant
            # 1. Ceiling Canopy
            canopy_w = int(width * 0.14)
            draw.ellipse([mid_x - canopy_w // 2, 2, mid_x + canopy_w // 2, int(height * 0.07)], fill=(28, 28, 30, 255))
            # 2. Slim suspension cables
            cable_w = max(2, int(width * 0.008))
            draw.line([mid_x - int(width * 0.12), int(height * 0.05), mid_x - int(width * 0.22), int(height * 0.55)], fill=(195, 160, 85, 255), width=cable_w)
            draw.line([mid_x + int(width * 0.12), int(height * 0.05), mid_x + int(width * 0.22), int(height * 0.55)], fill=(195, 160, 85, 255), width=cable_w)
            draw.line([mid_x, int(height * 0.05), mid_x, int(height * 0.55)], fill=(195, 160, 85, 255), width=cable_w)

            # 3. Illuminated Architectural Ring / Chandelier Body
            ring_w = int(width * 0.70)
            ring_h = int(height * 0.24)
            ring_y = int(height * 0.55)
            brass_ring = (210, 175, 95, 255)
            draw.ellipse([mid_x - ring_w // 2, ring_y, mid_x + ring_w // 2, ring_y + ring_h], outline=brass_ring, width=max(4, int(height * 0.04)))

            # Luminous Warm Frosted Glass Globes
            globe_r = max(10, int(height * 0.10))
            for gx in [mid_x - int(ring_w * 0.38), mid_x, mid_x + int(ring_w * 0.38)]:
                gy = ring_y + ring_h // 2
                draw.ellipse([gx - globe_r, gy - globe_r, gx + globe_r, gy + globe_r], fill=(255, 250, 235, 255), outline=(230, 195, 120, 255), width=2)

        fixture_np = np.array(img)
        fixture_np[:, :, 3] = cv2.GaussianBlur(fixture_np[:, :, 3], (5, 5), 0)
        return fixture_np

    def _render_wall_art(self, width: int, height: int, ambient_bgr: Tuple[float, float, float], prompt: str) -> np.ndarray:
        """Render contemporary framed architectural canvas artwork or wall mirror."""
        img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        pad = int(min(width, height) * 0.06)
        frame_color = (25, 25, 28, 255)
        mat_color = (248, 246, 240, 255)

        # Frame border
        draw.rounded_rectangle([pad, pad, width - pad, height - pad], radius=4, fill=frame_color)
        # Inner white mat
        draw.rounded_rectangle([pad + 6, pad + 6, width - pad - 6, height - pad - 6], radius=2, fill=mat_color)

        # Minimalist abstract color block art
        art_pad = int(min(width, height) * 0.18)
        draw.rounded_rectangle([art_pad, art_pad, width - art_pad, height - art_pad], radius=2, fill=(235, 230, 220, 255))
        # Terra cotta & sage organic abstract shapes
        draw.ellipse([art_pad + 10, art_pad + 10, width // 2 + 10, height // 2 + 20], fill=(195, 115, 70, 230))
        draw.ellipse([width // 2 - 10, height // 2 - 10, width - art_pad - 10, height - art_pad - 10], fill=(110, 135, 125, 230))

        art_np = np.array(img)
        art_np[:, :, 3] = cv2.GaussianBlur(art_np[:, :, 3], (3, 3), 0)
        return art_np

    def _composite_ceiling_fixture(self, base_bgr: np.ndarray, item_rgba: np.ndarray, x: int, y: int, w: int, h: int) -> np.ndarray:
        """Composites a ceiling fixture with soft ambient warm glow and subtle canopy drop shadow."""
        canvas_h, canvas_w = base_bgr.shape[:2]
        result = base_bgr.copy()

        # Warm ambient light glow on ceiling and upper room
        glow_canvas = np.zeros((canvas_h, canvas_w), dtype=np.float32)
        glow_cx = x + w // 2
        glow_cy = y + int(h * 0.70)
        glow_rad = int(max(w, h) * 0.75)
        cv2.circle(glow_canvas, (glow_cx, glow_cy), glow_rad, 0.25, -1)
        glow_blurred = cv2.GaussianBlur(glow_canvas, (91, 91), 0)

        # Add warm tint (slightly raise R and G channels)
        result[:, :, 2] = np.clip(result[:, :, 2].astype(np.float32) + glow_blurred * 22, 0, 255).astype(np.uint8)
        result[:, :, 1] = np.clip(result[:, :, 1].astype(np.float32) + glow_blurred * 14, 0, 255).astype(np.uint8)

        # Alpha composite fixture
        item_resized = cv2.resize(item_rgba, (w, h), interpolation=cv2.INTER_LANCZOS4)
        item_bgr = cv2.cvtColor(item_resized[:, :, :3], cv2.COLOR_RGB2BGR)
        item_alpha = item_resized[:, :, 3].astype(np.float32) / 255.0

        y1, y2 = max(0, y), min(canvas_h, y + h)
        x1, x2 = max(0, x), min(canvas_w, x + w)
        crop_item_bgr = item_bgr[0:(y2 - y1), 0:(x2 - x1)]
        crop_alpha = np.repeat(item_alpha[0:(y2 - y1), 0:(x2 - x1), np.newaxis], 3, axis=2)

        result[y1:y2, x1:x2] = (
            result[y1:y2, x1:x2].astype(np.float32) * (1.0 - crop_alpha) +
            crop_item_bgr.astype(np.float32) * crop_alpha
        ).astype(np.uint8)
        return result

    def _composite_wall_item(self, base_bgr: np.ndarray, item_rgba: np.ndarray, x: int, y: int, w: int, h: int) -> np.ndarray:
        """Composites wall artwork with delicate drop shadow onto the wall surface."""
        canvas_h, canvas_w = base_bgr.shape[:2]
        result = base_bgr.copy()

        # Wall drop shadow (downward and to the right)
        shadow_canvas = np.zeros((canvas_h, canvas_w), dtype=np.float32)
        cv2.rectangle(shadow_canvas, (x + 8, y + 10), (min(canvas_w - 2, x + w + 8), min(canvas_h - 2, y + h + 10)), 0.40, -1)
        shadow_blurred = cv2.GaussianBlur(shadow_canvas, (21, 21), 0)

        for c in range(3):
            result[:, :, c] = np.clip(result[:, :, c].astype(np.float32) * (1.0 - shadow_blurred * 0.45), 0, 255).astype(np.uint8)

        # Alpha composite art
        item_resized = cv2.resize(item_rgba, (w, h), interpolation=cv2.INTER_LANCZOS4)
        item_bgr = cv2.cvtColor(item_resized[:, :, :3], cv2.COLOR_RGB2BGR)
        item_alpha = item_resized[:, :, 3].astype(np.float32) / 255.0

        y1, y2 = max(0, y), min(canvas_h, y + h)
        x1, x2 = max(0, x), min(canvas_w, x + w)
        crop_item_bgr = item_bgr[0:(y2 - y1), 0:(x2 - x1)]
        crop_alpha = np.repeat(item_alpha[0:(y2 - y1), 0:(x2 - x1), np.newaxis], 3, axis=2)

        result[y1:y2, x1:x2] = (
            result[y1:y2, x1:x2].astype(np.float32) * (1.0 - crop_alpha) +
            crop_item_bgr.astype(np.float32) * crop_alpha
        ).astype(np.uint8)
        return result

    def _composite_with_floor_shadow(
        self,
        base_bgr: np.ndarray,
        item_rgba: np.ndarray,
        x: int,
        y: int,
        w: int,
        h: int
    ) -> np.ndarray:
        """
        Blends the rendered furniture with realistic contact shadow onto the floor,
        strictly respecting BGR color space.
        """
        canvas_h, canvas_w = base_bgr.shape[:2]
        result = base_bgr.copy()

        # Step A: Contact shadow on floor directly under base
        shadow_canvas = np.zeros((canvas_h, canvas_w), dtype=np.float32)
        shadow_w = int(w * 0.92)
        shadow_h = int(h * 0.16)
        shadow_cx = x + w // 2
        shadow_cy = min(canvas_h - 5, y + h - shadow_h // 3)

        cv2.ellipse(
            shadow_canvas,
            (shadow_cx, shadow_cy),
            (shadow_w // 2, max(6, shadow_h // 2)),
            angle=0,
            startAngle=0,
            endAngle=360,
            color=0.55,
            thickness=-1
        )
        # Deep contact occlusion line
        cv2.ellipse(
            shadow_canvas,
            (shadow_cx, min(canvas_h - 2, y + h)),
            (int(shadow_w * 0.42), max(4, int(shadow_h * 0.25))),
            angle=0,
            startAngle=0,
            endAngle=360,
            color=0.85,
            thickness=-1
        )

        shadow_blurred = cv2.GaussianBlur(shadow_canvas, (31, 31), 0)
        # Apply shadow by darkening floor pixels
        for c in range(3):
            result[:, :, c] = np.clip(
                result[:, :, c].astype(np.float32) * (1.0 - shadow_blurred * 0.60), 0, 255
            ).astype(np.uint8)

        # Step B: Convert RGBA from PIL to BGR + Alpha for correct OpenCV compositing
        item_resized = cv2.resize(item_rgba, (w, h), interpolation=cv2.INTER_LANCZOS4)
        item_rgb = item_resized[:, :, :3]
        item_bgr = cv2.cvtColor(item_rgb, cv2.COLOR_RGB2BGR)
        item_alpha = item_resized[:, :, 3].astype(np.float32) / 255.0
        item_alpha_3c = np.repeat(item_alpha[:, :, np.newaxis], 3, axis=2)

        y1 = max(0, y)
        y2 = min(canvas_h, y + h)
        x1 = max(0, x)
        x2 = min(canvas_w, x + w)

        crop_item_bgr = item_bgr[0:(y2 - y1), 0:(x2 - x1)]
        crop_alpha = item_alpha_3c[0:(y2 - y1), 0:(x2 - x1)]

        result[y1:y2, x1:x2] = (
            result[y1:y2, x1:x2].astype(np.float32) * (1.0 - crop_alpha) +
            crop_item_bgr.astype(np.float32) * crop_alpha
        ).astype(np.uint8)

        return result


virtual_stager = VirtualStagingService()
