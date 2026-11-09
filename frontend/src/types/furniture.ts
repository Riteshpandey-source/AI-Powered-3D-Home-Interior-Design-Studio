export type FurnitureCategory =
  | 'sofas'
  | 'beds'
  | 'wardrobes'
  | 'coffee_tables'
  | 'dining_tables'
  | 'chairs'
  | 'tv_units'
  | 'cabinets'
  | 'lighting'
  | 'plants';

export interface CatalogFurnitureItem {
  id: string;
  category: FurnitureCategory;
  name: string;
  description: string;
  thumbnail: string;
  defaultScale: [number, number, number]; // [width, height, depth] in meters
  modelUrl?: string; // Optional GLB / GLTF asset URL
  defaultColor: string;
  defaultMaterialType?: string;
  tags: string[];
}

export interface CollisionResult {
  hasCollision: boolean;
  isObstructingDoor: boolean;
  warning?: string;
  adjustedPosition?: [number, number, number];
}

export interface SnappingSettings {
  enabled: boolean;
  gridSize: number; // e.g. 0.1, 0.25, 0.5 meters
  snapToWalls: boolean;
}

