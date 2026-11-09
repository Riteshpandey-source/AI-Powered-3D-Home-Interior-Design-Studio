export type PBRMaterialCategory =
  | 'marble'
  | 'wood'
  | 'herringbone'
  | 'concrete'
  | 'ceramic'
  | 'wallpaper'
  | 'paint'
  | 'fabric'
  | 'metal'
  | 'glass';

export interface PBRMaterialDefinition {
  id: string;
  category: PBRMaterialCategory;
  name: string;
  colorHex: string;
  roughness: number;
  metalness: number;
  transmission?: number; // for glass
  ior?: number; // index of refraction
  patternType?: string; // e.g. 'calacatta', 'oak_plank', 'herringbone', 'linen_weave', 'zellige'
  previewGradient: string;
}

