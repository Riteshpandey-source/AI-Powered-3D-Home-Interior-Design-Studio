import type { RoomDimensions, WallOpening, FurnitureItem } from '../types/room';
import type { CollisionResult, SnappingSettings } from '../types/furniture';

export function applyCollisionAndSnapping(
  rawPosition: [number, number, number],
  itemScale: [number, number, number],
  dimensions: RoomDimensions,
  openings: WallOpening[],
  snapping: SnappingSettings = { enabled: true, gridSize: 0.25, snapToWalls: true }
): { position: [number, number, number]; collision: CollisionResult } {
  let [x, y, z] = rawPosition;
  const [w, h, d] = itemScale;

  const halfW = dimensions.width / 2;
  const halfL = dimensions.length / 2;

  // 1. Metric Grid Snapping
  if (snapping.enabled && snapping.gridSize > 0) {
    x = Math.round(x / snapping.gridSize) * snapping.gridSize;
    z = Math.round(z / snapping.gridSize) * snapping.gridSize;
  }

  // 2. Wall Snapping (Auto-align flush with wall if closer than 0.25m)
  if (snapping.enabled && snapping.snapToWalls) {
    const wallSnapMargin = 0.25;
    // North Wall (Z = -halfL)
    if (Math.abs(z - (-halfL + d / 2)) < wallSnapMargin) {
      z = -halfL + d / 2 + 0.05;
    }
    // South Wall (Z = halfL)
    if (Math.abs(z - (halfL - d / 2)) < wallSnapMargin) {
      z = halfL - d / 2 - 0.05;
    }
    // West Wall (X = -halfW)
    if (Math.abs(x - (-halfW + w / 2)) < wallSnapMargin) {
      x = -halfW + w / 2 + 0.05;
    }
    // East Wall (X = halfW)
    if (Math.abs(x - (halfW - w / 2)) < wallSnapMargin) {
      x = halfW - w / 2 - 0.05;
    }
  }

  // 3. Room Perimeter Boundary Clamp
  const minX = -halfW + w / 2 + 0.04;
  const maxX = halfW - w / 2 - 0.04;
  const minZ = -halfL + d / 2 + 0.04;
  const maxZ = halfL - d / 2 - 0.04;

  let hasCollision = false;
  let warning: string | undefined = undefined;

  if (x < minX || x > maxX || z < minZ || z > maxZ) {
    hasCollision = true;
    warning = 'Item exceeds room wall boundaries';
    x = Math.max(minX, Math.min(maxX, x));
    z = Math.max(minZ, Math.min(maxZ, z));
  }

  // 4. Door & Window Clearance Check
  let isObstructingDoor = false;
  for (const op of openings) {
    if (op.type === 'door') {
      // Calculate door 3D coordinates
      let doorX = 0;
      let doorZ = 0;
      if (op.wall === 'south') {
        doorX = -halfW + op.position_pct * dimensions.width;
        doorZ = halfL;
      } else if (op.wall === 'north') {
        doorX = -halfW + op.position_pct * dimensions.width;
        doorZ = -halfL;
      } else if (op.wall === 'east') {
        doorX = halfW;
        doorZ = -halfL + op.position_pct * dimensions.length;
      } else if (op.wall === 'west') {
        doorX = -halfW;
        doorZ = -halfL + op.position_pct * dimensions.length;
      }

      // Clearance zone: 1.1m radius in front of entrance door
      const distToDoor = Math.sqrt((x - doorX) ** 2 + (z - doorZ) ** 2);
      if (distToDoor < (op.width_m / 2 + Math.max(w, d) / 2 + 0.3)) {
        isObstructingDoor = true;
        hasCollision = true;
        warning = `Warning: Furniture obstructs ${op.wall} entrance doorway`;
        break;
      }
    }
  }

  // Ensure item rests on floor
  y = h / 2;

  const adjustedPosition: [number, number, number] = [
    Math.round(x * 100) / 100,
    Math.round(y * 100) / 100,
    Math.round(z * 100) / 100
  ];

  return {
    position: adjustedPosition,
    collision: {
      hasCollision,
      isObstructingDoor,
      warning,
      adjustedPosition
    }
  };
}

