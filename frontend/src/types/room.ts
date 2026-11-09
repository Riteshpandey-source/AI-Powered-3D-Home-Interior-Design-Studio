export interface RoomDimensions {
  width: number;  // in meters (X axis)
  length: number; // in meters (Z axis)
  height: number; // in meters (Y axis)
  unit: 'meters' | 'feet';
}

export interface WallOpening {
  id: string;
  type: 'door' | 'window';
  wall: 'north' | 'east' | 'south' | 'west'; // north = front, south = entrance
  position_pct: number; // 0.0 to 1.0 along the wall
  width_m: number;
  height_m: number;
  sill_height_m?: number; // for windows
}

export interface WallData {
  id: string;
  name: string;
  side: 'north' | 'east' | 'south' | 'west';
  color: string;
  has_window: boolean;
  has_door: boolean;
  is_entrance?: boolean;
}

export type RoomFloorType =
  | 'luxury_oak'
  | 'herringbone_oak'
  | 'calacatta_marble'
  | 'polished_concrete'
  | 'terracotta_tile'
  | (string & {});

export interface RoomMaterials {
  wall_color: string;
  floor_type: RoomFloorType;
  ceiling_type: 'recessed_warm' | 'minimalist_flat' | 'coffered_wood' | 'exposed_beams';
  accent_wall?: 'north' | 'east' | 'south' | 'west' | 'none';
  accent_color?: string;
}

export type FurnitureItemType =
  | 'sofa'
  | 'sectional_sofa'
  | 'armchair'
  | 'table'
  | 'media_console'
  | 'plant'
  | 'rug'
  | 'lamp'
  | 'bookshelf'
  | 'sofas'
  | 'beds'
  | 'wardrobes'
  | 'coffee_tables'
  | 'dining_tables'
  | 'chairs'
  | 'tv_units'
  | 'kitchen_cabinets'
  | 'lighting'
  | 'plants'
  | (string & {});

export interface FurnitureItem {
  id: string;
  type: FurnitureItemType;
  name: string;
  position: [number, number, number]; // [x, y, z] in meters
  rotation: [number, number, number]; // [x, y, z] in radians
  scale: [number, number, number];
  color: string;
  material?: string;
}

export interface RoomLighting {
  ambient_intensity: number;
  daylight_intensity: number;
  recessed_warm: boolean;
  color_temperature: string;
}

export interface CapturePhotoInfo {
  url: string;
  filename?: string;
  capturedAt?: string;
  quality?: {
    valid: boolean;
    warnings: string[];
    sharpness: number;
    brightness: number;
    contrast: number;
  };
}

export interface RoomSnapshot {
  id: string;
  title: string;
  url: string;
  resolution: string;
  camera?: {
    position: [number, number, number];
    target: [number, number, number];
    fov?: number;
  };
  createdAt?: string;
}

export interface StylingPromptHistory {
  id: string;
  prompt: string;
  style_name: string;
  color_palette: string;
  provider: string;
  image_url: string;
  createdAt?: string;
}

export interface DesignVersion {
  id: string;
  version_number: number;
  name: string;
  prompt?: string;
  style_name?: string;
  color_palette?: string;
  preview_image_url?: string;
  materials: RoomMaterials;
  lighting: RoomLighting;
  furniture: FurnitureItem[];
  created_at?: string;
}

export interface RoomData {
  status: 'draft' | 'captured' | 'reconstructed' | 'styled';
  input_method: 'capture' | 'floorplan';
  dimensions: RoomDimensions;
  walls: WallData[];
  openings: WallOpening[];
  materials: RoomMaterials;
  furniture: FurnitureItem[];
  lighting: RoomLighting;
  capture_photos: Record<string, CapturePhotoInfo>;
  floorplan_ref?: {
    file_url: string;
    detected_features?: string[];
    confidence?: number;
    calibrated?: boolean;
    known_measurement?: {
      wall: string;
      length_m: number;
    };
  };
  styling_prompts: StylingPromptHistory[];
  snapshots: RoomSnapshot[];
  versions?: DesignVersion[];
  active_version_id?: string;
  baseline_version?: DesignVersion;
}

export interface RoomProject {
  id: number;
  user_id: number;
  title: string;
  description?: string;
  category: string;
  thumbnail_url?: string;
  room_data: RoomData;
  created_at: string;
  updated_at: string;
}
