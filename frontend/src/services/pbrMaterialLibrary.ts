import * as THREE from 'three';
import type { PBRMaterialDefinition, PBRMaterialCategory } from '../types/materials';

export const PBR_MATERIALS_CATALOG: PBRMaterialDefinition[] = [
  // 1. MARBLE
  {
    id: 'marble_calacatta_gold',
    category: 'marble',
    name: 'Calacatta Gold Italian Marble',
    colorHex: '#F7F5EE',
    roughness: 0.18,
    metalness: 0.08,
    patternType: 'calacatta',
    previewGradient: 'linear-gradient(135deg, #FAF8F2 0%, #D8CFC0 50%, #FAF8F2 100%)'
  },
  {
    id: 'marble_nero_marquina',
    category: 'marble',
    name: 'Nero Marquina Black Marble',
    colorHex: '#1C1C1E',
    roughness: 0.22,
    metalness: 0.12,
    patternType: 'black_marble',
    previewGradient: 'linear-gradient(135deg, #18181A 0%, #303034 50%, #18181A 100%)'
  },

  // 2. NATURAL WOOD
  {
    id: 'wood_european_oak',
    category: 'wood',
    name: 'European White Oak Plank',
    colorHex: '#CBB493',
    roughness: 0.45,
    metalness: 0.02,
    patternType: 'oak_plank',
    previewGradient: 'linear-gradient(135deg, #D4BE9F 0%, #B69C79 100%)'
  },
  {
    id: 'wood_american_walnut',
    category: 'wood',
    name: 'American Walnut Timber',
    colorHex: '#523420',
    roughness: 0.4,
    metalness: 0.03,
    patternType: 'walnut_grain',
    previewGradient: 'linear-gradient(135deg, #5C3A21 0%, #3D2513 100%)'
  },

  // 3. HERRINGBONE FLOORING
  {
    id: 'herringbone_french_oak',
    category: 'herringbone',
    name: 'French Oak Herringbone Parquet',
    colorHex: '#C5A880',
    roughness: 0.38,
    metalness: 0.02,
    patternType: 'herringbone',
    previewGradient: 'linear-gradient(45deg, #CAA980 25%, #B4946E 25%, #B4946E 50%, #CAA980 50%, #CAA980 75%, #B4946E 75%)'
  },

  // 4. CONCRETE
  {
    id: 'concrete_polished_microcement',
    category: 'concrete',
    name: 'Polished Architectural Microcement',
    colorHex: '#BFBDBA',
    roughness: 0.55,
    metalness: 0.05,
    patternType: 'microcement',
    previewGradient: 'linear-gradient(135deg, #C8C5C2 0%, #AFAAA6 100%)'
  },

  // 5. CERAMIC TILES
  {
    id: 'ceramic_artisan_zellige',
    category: 'ceramic',
    name: 'Artisanal Glazed Zellige Tile',
    colorHex: '#EAE6DC',
    roughness: 0.15,
    metalness: 0.06,
    patternType: 'zellige',
    previewGradient: 'linear-gradient(135deg, #FAF8F2 0%, #DBD5C5 100%)'
  },

  // 6. WALLPAPER
  {
    id: 'wallpaper_linen_weave',
    category: 'wallpaper',
    name: 'Textured Belgian Linen Wallpaper',
    colorHex: '#F0ECE1',
    roughness: 0.88,
    metalness: 0.0,
    patternType: 'linen_weave',
    previewGradient: 'linear-gradient(135deg, #F5F1E8 0%, #E2DDD0 100%)'
  },

  // 7. WALL PAINT
  {
    id: 'paint_chantilly_white',
    category: 'paint',
    name: 'Chantilly Architectural White',
    colorHex: '#FAF7F2',
    roughness: 0.85,
    metalness: 0.0,
    previewGradient: 'linear-gradient(135deg, #FFFFFF 0%, #FAF7F2 100%)'
  },
  {
    id: 'paint_royal_burgundy',
    category: 'paint',
    name: 'Cherry Gold Signature Burgundy',
    colorHex: '#800020',
    roughness: 0.72,
    metalness: 0.02,
    previewGradient: 'linear-gradient(135deg, #8B1828 0%, #5E0018 100%)'
  },

  // 8. FABRIC
  {
    id: 'fabric_ivory_boucle',
    category: 'fabric',
    name: 'Textured Ivory Bouclé Wool',
    colorHex: '#EFEBE2',
    roughness: 0.85,
    metalness: 0.0,
    patternType: 'boucle',
    previewGradient: 'linear-gradient(135deg, #F7F4EC 0%, #DDD8CD 100%)'
  },
  {
    id: 'fabric_cognac_leather',
    category: 'fabric',
    name: 'Saddle Cognac Pull-Up Leather',
    colorHex: '#874B28',
    roughness: 0.42,
    metalness: 0.08,
    previewGradient: 'linear-gradient(135deg, #9C5730 0%, #68361A 100%)'
  },

  // 9. METAL
  {
    id: 'metal_brushed_brass',
    category: 'metal',
    name: 'Brushed Warm Artisan Brass',
    colorHex: '#D4AF37',
    roughness: 0.28,
    metalness: 0.92,
    previewGradient: 'linear-gradient(135deg, #E5C358 0%, #B8860B 100%)'
  },
  {
    id: 'metal_matte_black',
    category: 'metal',
    name: 'Matte Powder-Coated Steel',
    colorHex: '#222224',
    roughness: 0.45,
    metalness: 0.75,
    previewGradient: 'linear-gradient(135deg, #2E2E32 0%, #151516 100%)'
  },

  // 10. GLASS
  {
    id: 'glass_fluted_clear',
    category: 'glass',
    name: 'Architectural Fluted Glass',
    colorHex: '#E8F1F5',
    roughness: 0.12,
    metalness: 0.05,
    transmission: 0.88,
    ior: 1.52,
    previewGradient: 'linear-gradient(135deg, rgba(235, 245, 250, 0.8) 0%, rgba(190, 215, 230, 0.5) 100%)'
  }
];

class PBRMaterialFactory {
  private textureCache = new Map<string, THREE.CanvasTexture>();

  /**
   * Generates a high-resolution procedural PBR canvas texture.
   */
  public getOrCreateTexture(patternType?: string, colorHex: string = '#EFEBE2'): THREE.CanvasTexture {
    const key = `${patternType || 'plain'}_${colorHex}`;
    if (this.textureCache.has(key)) {
      return this.textureCache.get(key)!;
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, 1024, 1024);

    if (patternType === 'calacatta') {
      ctx.strokeStyle = 'rgba(180, 165, 140, 0.45)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(50, 0);
      ctx.bezierCurveTo(350, 300, 600, 650, 1000, 1024);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)'; // gold veining
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(250, 100);
      ctx.bezierCurveTo(450, 400, 750, 450, 900, 900);
      ctx.stroke();
    } else if (patternType === 'herringbone') {
      ctx.strokeStyle = 'rgba(70, 50, 30, 0.25)';
      ctx.lineWidth = 2;
      const step = 64;
      for (let x = 0; x < 1024; x += step) {
        for (let y = 0; y < 1024; y += step) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step, y + step);
          ctx.stroke();
        }
      }
    } else if (patternType === 'oak_plank' || patternType === 'walnut_grain') {
      ctx.strokeStyle = 'rgba(50, 30, 15, 0.15)';
      ctx.lineWidth = 1.5;
      for (let y = 0; y < 1024; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(300, y + 6, 700, y - 6, 1024, y);
        ctx.stroke();
      }
    } else if (patternType === 'linen_weave' || patternType === 'boucle') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let i = 0; i < 1024; i += 8) {
        ctx.fillRect(i, 0, 4, 1024);
        ctx.fillRect(0, i, 1024, 4);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    this.textureCache.set(key, tex);
    return tex;
  }

  /**
   * Constructs a real Three.js MeshPhysicalMaterial / MeshStandardMaterial matching definition
   */
  public createThreeMaterial(def: PBRMaterialDefinition): THREE.Material {
    const color = parseInt(def.colorHex.replace('#', '0x')) || 0xffffff;
    const map = def.patternType ? this.getOrCreateTexture(def.patternType, def.colorHex) : undefined;

    if (def.category === 'glass') {
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: def.roughness,
        metalness: def.metalness,
        transmission: def.transmission || 0.9,
        transparent: true,
        opacity: 0.45,
        ior: def.ior || 1.5
      });
    }

    return new THREE.MeshStandardMaterial({
      color,
      roughness: def.roughness,
      metalness: def.metalness,
      map
    });
  }
}

export const pbrMaterialFactory = new PBRMaterialFactory();

