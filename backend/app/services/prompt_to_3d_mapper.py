import re
from typing import Dict, Any, List

# Catalog of supported PBR materials
FLOOR_KEYWORDS = {
    "calacatta_marble": ["marble", "calacatta", "carrara", "stone", "granite", "quartz", "tile", "luxury tile"],
    "herringbone_oak": ["herringbone", "chevron", "parquet", "french oak", "patterned wood"],
    "luxury_oak": ["oak", "wood", "hardwood", "timber", "blonde wood", "plank", "light wood", "japandi wood"],
    "polished_concrete": ["concrete", "cement", "industrial", "loft", "microcement", "matte gray"],
    "terracotta_tile": ["terracotta", "clay", "mediterranean", "spanish", "rustic tile", "warm tile", "terracotta tile"]
}

CEILING_KEYWORDS = {
    "coffered_wood": ["coffered", "wood ceiling", "timber ceiling", "wooden beams", "wood slats"],
    "exposed_beams": ["exposed beams", "rustic beams", "industrial ceiling", "black steel beams"],
    "recessed_warm": ["recessed", "cove", "false ceiling", "ambient glow", "warm lights", "led strip", "layered lighting"],
    "minimalist_flat": ["minimalist", "clean ceiling", "flush", "flat ceiling", "white ceiling", "modern ceiling"]
}

STYLE_DEFAULTS = {
    "luxury contemporary": {
        "wall_color": "#F7F3EE",
        "floor_type": "calacatta_marble",
        "ceiling_type": "recessed_warm",
        "accent_wall": "north",
        "accent_color": "#800020",
        "lighting": {"ambient_intensity": 0.85, "daylight_intensity": 1.15, "recessed_warm": True, "color_temperature": "#FFF5E4"},
        "furniture_palette": ["#E6DEC8", "#5C3A21", "#3D2617", "#D4AF37", "#2D5A27"]
    },
    "japandi minimalist": {
        "wall_color": "#F5EFE6",
        "floor_type": "luxury_oak",
        "ceiling_type": "minimalist_flat",
        "accent_wall": "north",
        "accent_color": "#3A2E26",
        "lighting": {"ambient_intensity": 0.8, "daylight_intensity": 1.25, "recessed_warm": True, "color_temperature": "#FFF8F0"},
        "furniture_palette": ["#F0ECE1", "#C5B49D", "#5C3A21", "#3A2E26", "#2F3E32"]
    },
    "scandinavian warm": {
        "wall_color": "#FAF7F2",
        "floor_type": "herringbone_oak",
        "ceiling_type": "recessed_warm",
        "accent_wall": "none",
        "accent_color": "#B8860B",
        "lighting": {"ambient_intensity": 0.9, "daylight_intensity": 1.3, "recessed_warm": True, "color_temperature": "#FFFFFF"},
        "furniture_palette": ["#ECE8E1", "#D5C9B7", "#8C7355", "#4A5568", "#3B5323"]
    },
    "industrial loft": {
        "wall_color": "#E6E4DF",
        "floor_type": "polished_concrete",
        "ceiling_type": "exposed_beams",
        "accent_wall": "north",
        "accent_color": "#262626",
        "lighting": {"ambient_intensity": 0.7, "daylight_intensity": 1.0, "recessed_warm": False, "color_temperature": "#FFF0D4"},
        "furniture_palette": ["#3D2617", "#222222", "#4A4A4A", "#8B5A2B", "#1C1C1C"]
    },
    "modern farmhouse": {
        "wall_color": "#FAF9F6",
        "floor_type": "herringbone_oak",
        "ceiling_type": "exposed_beams",
        "accent_wall": "north",
        "accent_color": "#4A3B32",
        "lighting": {"ambient_intensity": 0.85, "daylight_intensity": 1.2, "recessed_warm": True, "color_temperature": "#FFF5E4"},
        "furniture_palette": ["#EFEBE4", "#C8B69E", "#5C3A21", "#2F382E", "#3A2D28"]
    },
    "mediterranean villa": {
        "wall_color": "#FDF9F3",
        "floor_type": "terracotta_tile",
        "ceiling_type": "coffered_wood",
        "accent_wall": "north",
        "accent_color": "#9E4B28",
        "lighting": {"ambient_intensity": 0.8, "daylight_intensity": 1.3, "recessed_warm": True, "color_temperature": "#FFE9C4"},
        "furniture_palette": ["#F4ECE4", "#A85D42", "#8B5A2B", "#4E5340", "#654321"]
    }
}


class PromptTo3DMapper:
    """
    Translates unstructured customer natural-language design prompts
    and aesthetic descriptors into coherent 3D scene properties
    (PBR materials, lighting temperatures, and dimensional furniture arrangements).
    """

    def parse_prompt(
        self,
        prompt: str,
        style_name: str = "Luxury Contemporary",
        color_palette: str = "Warm Cream & Walnut",
        dimensions: Dict[str, Any] = None
    ) -> Dict[str, Any]:
        p_lower = (prompt + " " + style_name + " " + color_palette).lower()
        width = float(dimensions.get("width", 5.4)) if dimensions else 5.4
        length = float(dimensions.get("length", 6.8)) if dimensions else 6.8
        height = float(dimensions.get("height", 2.8)) if dimensions else 2.8

        # 1. Determine Floor Type
        matched_floor = None
        for ftype, keywords in FLOOR_KEYWORDS.items():
            if any(k in p_lower for k in keywords):
                matched_floor = ftype
                break

        # 2. Determine Ceiling Type
        matched_ceiling = None
        for ctype, keywords in CEILING_KEYWORDS.items():
            if any(k in p_lower for k in keywords):
                matched_ceiling = ctype
                break

        # 3. Base Style lookup
        style_key = style_name.lower().strip()
        base_style = STYLE_DEFAULTS.get("luxury contemporary")
        for k, v in STYLE_DEFAULTS.items():
            if k in style_key or style_key in k:
                base_style = v
                break

        floor_type = matched_floor or base_style["floor_type"]
        ceiling_type = matched_ceiling or base_style["ceiling_type"]

        # 4. Color & Accents
        wall_color = base_style["wall_color"]
        accent_color = base_style["accent_color"]
        accent_wall = base_style["accent_wall"]

        if any(w in p_lower for w in ["dark", "moody", "charcoal", "black"]):
            wall_color = "#333130"
            accent_color = "#1A1A1A"
        elif any(w in p_lower for w in ["white", "airy", "crisp"]):
            wall_color = "#FCFBF9"
        elif any(w in p_lower for w in ["beige", "cream", "warm"]):
            wall_color = "#F5EFE6"
        elif any(w in p_lower for w in ["terracotta", "warm earth"]):
            wall_color = "#F4ECE4"
            accent_color = "#A85D42"

        if "no accent" in p_lower or "neutral walls" in p_lower:
            accent_wall = "none"

        # 5. Lighting parameters
        lighting = dict(base_style["lighting"])
        if any(w in p_lower for w in ["warm", "cozy", "dim", "evening", "candlelight", "golden"]):
            lighting["ambient_intensity"] = 0.7
            lighting["recessed_warm"] = True
            lighting["color_temperature"] = "#FFE0B2"
        elif any(w in p_lower for w in ["bright", "daylight", "sunny", "sunlight", "airy"]):
            lighting["ambient_intensity"] = 0.95
            lighting["daylight_intensity"] = 1.35
            lighting["color_temperature"] = "#FFFFFF"

        # 6. Curate 3D Furniture Placement according to Room Dimensions
        furniture_palette = base_style["furniture_palette"]
        furniture_items = self._generate_furniture_layout(
            p_lower=p_lower,
            width=width,
            length=length,
            palette=furniture_palette
        )

        materials = {
            "wall_color": wall_color,
            "floor_type": floor_type,
            "ceiling_type": ceiling_type,
            "accent_wall": accent_wall,
            "accent_color": accent_color
        }

        return {
            "materials": materials,
            "lighting": lighting,
            "furniture": furniture_items
        }

    def _generate_furniture_layout(
        self,
        p_lower: str,
        width: float,
        length: float,
        palette: List[str]
    ) -> List[Dict[str, Any]]:
        # Safe bounds to prevent clipping into walls
        half_w = width / 2.0
        half_l = length / 2.0

        items: List[Dict[str, Any]] = []

        # 1. Main Seating Group (Sectional or 3-Seater Sofa)
        has_sectional = any(w in p_lower for w in ["sectional", "l-shape", "corner sofa", "boucle sectional"])
        sofa_z = max(0.4, length * 0.08)
        sofa_color = palette[0]

        if has_sectional or "sofa" not in p_lower:
            items.append({
                "id": "sofa_main",
                "type": "sectional_sofa",
                "name": "Bouclé Sectional Lounge",
                "position": [0, 0.45, round(sofa_z, 2)],
                "rotation": [0, 0, 0],
                "scale": [min(2.6, width * 0.48), 0.9, 1.6],
                "color": sofa_color
            })
        else:
            items.append({
                "id": "sofa_main",
                "type": "sofa",
                "name": "Tailored Contemporary Sofa",
                "position": [0, 0.42, round(sofa_z, 2)],
                "rotation": [0, 0, 0],
                "scale": [min(2.3, width * 0.45), 0.85, 0.95],
                "color": sofa_color
            })

        # 2. Coffee Table (In front of sofa)
        table_z = round(sofa_z + 1.25, 2)
        if table_z < half_l - 0.7:
            items.append({
                "id": "coffee_table",
                "type": "table",
                "name": "Sculptural Oval Coffee Table",
                "position": [0, 0.22, table_z],
                "rotation": [0, 0, 0],
                "scale": [min(1.3, width * 0.28), 0.45, 0.7],
                "color": palette[1]
            })

        # 3. TV Media Console (Opposite entrance against front wall Z = -half_l + margin)
        tv_z = round(-half_l + 0.45, 2)
        items.append({
            "id": "media_unit",
            "type": "media_console",
            "name": "Fluted Media Console & Screen",
            "position": [0, 0.5, tv_z],
            "rotation": [0, 0, 0],
            "scale": [min(2.6, width * 0.5), 0.6, 0.42],
            "color": palette[2]
        })

        # 4. Accent Armchair (If space permits or requested)
        chair_x = round(half_w - 0.9, 2)
        chair_z = round(sofa_z + 0.6, 2)
        if width >= 4.2:
            items.append({
                "id": "armchair_accent",
                "type": "armchair",
                "name": "Architectural Accent Lounge Chair",
                "position": [chair_x, 0.4, chair_z],
                "rotation": [0, -0.65, 0],
                "scale": [0.88, 0.82, 0.88],
                "color": palette[3] if len(palette) > 3 else palette[0]
            })

        # 5. Natural Flora (Fiddle leaf fig / planter)
        plant_x = round(half_w - 0.7, 2)
        plant_z = round(-half_l + 0.7, 2)
        items.append({
            "id": "corner_plant",
            "type": "plant",
            "name": "Fiddle Leaf Fig Planter",
            "position": [plant_x, 0.75, plant_z],
            "rotation": [0, 0, 0],
            "scale": [0.65, 1.5, 0.65],
            "color": palette[4] if len(palette) > 4 else "#2D5A27"
        })

        # 6. Woven Area Rug (Anchoring the conversation grouping)
        rug_z = round((sofa_z + table_z) / 2.0, 2)
        items.append({
            "id": "area_rug",
            "type": "rug",
            "name": "Hand-Knotted Textured Rug",
            "position": [0, 0.02, rug_z],
            "rotation": [0, 0, 0],
            "scale": [min(3.4, width * 0.65), 0.04, min(2.6, length * 0.42)],
            "color": "#DDD6CA"
        })

        return items


prompt_3d_mapper = PromptTo3DMapper()

