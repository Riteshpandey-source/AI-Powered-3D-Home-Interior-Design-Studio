import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  RotateCw,
  Move,
  Box,
  Layers,
  Palette,
  Check,
  Maximize2,
  RefreshCw,
  Copy,
  Magnet,
  AlertTriangle,
  AlignCenter
} from 'lucide-react';
import type { FurnitureItem, RoomDimensions, WallOpening } from '../../types/room';
import type { SnappingSettings } from '../../types/furniture';
import { FURNITURE_ASSET_CATALOG } from '../../services/furnitureCatalog';
import { applyCollisionAndSnapping } from '../../utils/collisionAndSnapping';

export interface RoomFurnitureToolbarProps {
  furniture: FurnitureItem[];
  selectedFurnitureId: string | null;
  onSelectFurniture: (id: string | null) => void;
  onUpdateFurniture: (items: FurnitureItem[]) => void;
  dimensions?: RoomDimensions;
  openings?: WallOpening[];
  snapping?: SnappingSettings;
  onUpdateSnapping?: (snapping: SnappingSettings) => void;
}

export const RoomFurnitureToolbar: React.FC<RoomFurnitureToolbarProps> = ({
  furniture,
  selectedFurnitureId,
  onSelectFurniture,
  onUpdateFurniture,
  dimensions = { width: 5.4, length: 6.8, height: 2.8, unit: 'meters' },
  openings = [],
  snapping = { enabled: true, gridSize: 0.25, snapToWalls: true },
  onUpdateSnapping
}) => {
  const [internalSnapping, setInternalSnapping] = useState<SnappingSettings>(snapping);
  const currentSnapping = onUpdateSnapping ? snapping : internalSnapping;

  const updateSnapping = (newSnap: SnappingSettings) => {
    if (onUpdateSnapping) {
      onUpdateSnapping(newSnap);
    } else {
      setInternalSnapping(newSnap);
    }
  };

  const selectedItem = furniture.find((f) => f.id === selectedFurnitureId);

  // Check collision / door obstruction for active selected item
  let activeCollisionWarning: string | null = null;
  let isObstructingDoor = false;
  if (selectedItem) {
    const colCheck = applyCollisionAndSnapping(
      selectedItem.position,
      selectedItem.scale,
      dimensions,
      openings,
      { enabled: false, gridSize: 0, snapToWalls: false }
    );
    if (colCheck.collision.warning) {
      activeCollisionWarning = colCheck.collision.warning;
      isObstructingDoor = colCheck.collision.isObstructingDoor;
    }
  }

  const handleDeleteSelected = () => {
    if (!selectedFurnitureId) return;
    onUpdateFurniture(furniture.filter((f) => f.id !== selectedFurnitureId));
    onSelectFurniture(null);
  };

  const handleDuplicateSelected = () => {
    if (!selectedItem) return;
    const offset = 0.4;
    const rawPos: [number, number, number] = [
      selectedItem.position[0] + offset,
      selectedItem.position[1],
      selectedItem.position[2] + offset
    ];

    const { position } = applyCollisionAndSnapping(
      rawPos,
      selectedItem.scale,
      dimensions,
      openings,
      currentSnapping
    );

    const duplicatedItem: FurnitureItem = {
      ...selectedItem,
      id: `furn_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: `${selectedItem.name} (Copy)`,
      position
    };

    onUpdateFurniture([...furniture, duplicatedItem]);
    onSelectFurniture(duplicatedItem.id);
  };

  const handleRotateSelected = (angleDeg: number = 45) => {
    if (!selectedItem) return;
    const rad = (angleDeg * Math.PI) / 180;
    const newRotY = selectedItem.rotation[1] + rad;
    onUpdateFurniture(
      furniture.map((f) =>
        f.id === selectedItem.id
          ? { ...f, rotation: [f.rotation[0], newRotY, f.rotation[2]] }
          : f
      )
    );
  };

  const handleMoveSelected = (dx: number, dz: number) => {
    if (!selectedItem) return;
    const rawPos: [number, number, number] = [
      selectedItem.position[0] + dx,
      selectedItem.position[1],
      selectedItem.position[2] + dz
    ];

    const { position } = applyCollisionAndSnapping(
      rawPos,
      selectedItem.scale,
      dimensions,
      openings,
      currentSnapping
    );

    onUpdateFurniture(
      furniture.map((f) =>
        f.id === selectedItem.id ? { ...f, position } : f
      )
    );
  };

  const handleCenterAlignSelected = () => {
    if (!selectedItem) return;
    onUpdateFurniture(
      furniture.map((f) =>
        f.id === selectedItem.id ? { ...f, position: [0, selectedItem.position[1], 0] } : f
      )
    );
  };

  const handleChangeColor = (colorHex: string) => {
    if (!selectedItem) return;
    onUpdateFurniture(
      furniture.map((f) =>
        f.id === selectedItem.id ? { ...f, color: colorHex } : f
      )
    );
  };

  const handleResizeSelected = (factor: number) => {
    if (!selectedItem) return;
    const newScale: [number, number, number] = [
      Math.round(selectedItem.scale[0] * factor * 100) / 100,
      Math.round(selectedItem.scale[1] * factor * 100) / 100,
      Math.round(selectedItem.scale[2] * factor * 100) / 100
    ];
    const newPosY = Math.round((newScale[1] / 2) * 100) / 100;
    onUpdateFurniture(
      furniture.map((f) =>
        f.id === selectedItem.id
          ? { ...f, scale: newScale, position: [f.position[0], newPosY, f.position[2]] }
          : f
      )
    );
  };

  const handleReplaceSelected = (catalogItemName: string) => {
    if (!selectedItem) return;
    const found = FURNITURE_ASSET_CATALOG.find((cat) => cat.name === catalogItemName);
    if (!found) return;

    onUpdateFurniture(
      furniture.map((f) =>
        f.id === selectedItem.id
          ? {
              ...f,
              type: (found.category.slice(0, -1) as any) || 'sofa',
              name: found.name,
              scale: [...found.defaultScale],
              color: found.defaultColor,
              position: [f.position[0], found.defaultScale[1] / 2, f.position[2]]
            }
          : f
      )
    );
  };

  return (
    <div className="glass-card p-4 sm:p-5 rounded-2xl border border-[#d4af37]/30 space-y-4 shadow-lg">
      {/* Header & Snapping Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-serif font-bold text-[#140a0c] dark:text-[#f6efe0] border-b border-gray-200 dark:border-white/10 pb-3">
        <div className="flex items-center gap-1.5">
          <Box className="w-4 h-4 text-[#d4af37]" />
          <span>Interactive 3D Furniture & Precision Snapping</span>
        </div>

        {/* Snapping controls bar */}
        <div className="flex items-center gap-2 font-sans font-normal text-[11px]">
          <button
            type="button"
            onClick={() => updateSnapping({ ...currentSnapping, enabled: !currentSnapping.enabled })}
            className={`px-2 py-1 rounded-lg border transition-all flex items-center gap-1 cursor-pointer ${
              currentSnapping.enabled
                ? 'bg-[#800020] text-white border-[#d4af37]'
                : 'bg-white/10 text-gray-400 border-white/10'
            }`}
            title="Toggle Metric Grid Snapping"
          >
            <Magnet className="w-3 h-3 text-[#f5d77c]" />
            <span>Snap: {currentSnapping.enabled ? 'ON' : 'OFF'}</span>
          </button>

          {currentSnapping.enabled && (
            <select
              value={currentSnapping.gridSize}
              onChange={(e) => updateSnapping({ ...currentSnapping, gridSize: parseFloat(e.target.value) })}
              className="bg-black/30 text-[11px] rounded px-2 py-1 border border-white/20 text-gray-200 focus:outline-none"
            >
              <option value="0.1" className="bg-gray-900 text-white">0.10 m Grid</option>
              <option value="0.25" className="bg-gray-900 text-white">0.25 m Grid</option>
              <option value="0.5" className="bg-gray-900 text-white">0.50 m Grid</option>
            </select>
          )}

          <span className="text-[11px] font-sans text-gray-400 pl-2">
            {furniture.length} Pieces in Room
          </span>
        </div>
      </div>

      {/* Selected Furniture Controls */}
      {selectedItem ? (
        <div className="p-3.5 rounded-xl bg-[#800020]/10 border border-[#d4af37]/40 space-y-3">
          {/* Top Bar of Selection */}
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-[#d4af37] tracking-wider">
                Active Selection
              </span>
              <h4 className="font-serif font-bold text-sm text-[#140a0c] dark:text-[#f6efe0]">
                {selectedItem.name}
              </h4>
              <div className="text-[10px] text-gray-400 font-mono">
                Pos: ({selectedItem.position[0].toFixed(2)}m, {selectedItem.position[2].toFixed(2)}m) | Dim: {selectedItem.scale[0]}m × {selectedItem.scale[1]}m × {selectedItem.scale[2]}m
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDuplicateSelected}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#f5d77c] transition-colors cursor-pointer"
                title="Duplicate Furniture Item"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleCenterAlignSelected}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#f5d77c] transition-colors cursor-pointer"
                title="Center in Room"
              >
                <AlignCenter className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                title="Delete Furniture Item"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Collision Warning Banner */}
          {activeCollisionWarning && (
            <div className={`p-2 rounded-lg text-xs flex items-center gap-2 font-semibold ${
              isObstructingDoor
                ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
            }`}>
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{activeCollisionWarning}</span>
            </div>
          )}

          {/* Move D-Pad Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] text-gray-400 font-sans">Move Position</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleMoveSelected(-0.25, 0)}
                  className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                >
                  &larr; Left
                </button>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => handleMoveSelected(0, -0.25)}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                  >
                    &uarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveSelected(0, 0.25)}
                    className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                  >
                    &darr;
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleMoveSelected(0.25, 0)}
                  className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                >
                  Right &rarr;
                </button>
              </div>
            </div>

            {/* Rotate & Color Controls */}
            <div className="space-y-1.5 text-right">
              <div className="flex items-center gap-1 justify-end">
                <button
                  type="button"
                  onClick={() => handleRotateSelected(45)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#f5d77c] cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>+45°</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRotateSelected(90)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#f5d77c] cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>+90°</span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-1">
                {['#EFEBE2', '#CBB493', '#523420', '#874B28', '#800020', '#222224', '#2D5A27'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleChangeColor(c)}
                    className="w-4 h-4 rounded-full border border-white/30 cursor-pointer"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Scale & Replace Strip */}
          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Scale controls */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1">
                <Maximize2 className="w-3 h-3 text-[#d4af37]" /> Size:
              </span>
              <button
                type="button"
                onClick={() => handleResizeSelected(0.85)}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
                title="Scale Down 15%"
              >
                -15%
              </button>
              <button
                type="button"
                onClick={() => handleResizeSelected(1.15)}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
                title="Scale Up 15%"
              >
                +15%
              </button>
            </div>

            {/* Replace Item Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] uppercase font-bold text-gray-400 flex items-center gap-1">
                <RefreshCw className="w-3 h-3 text-[#d4af37]" /> Replace:
              </span>
              <select
                onChange={(e) => handleReplaceSelected(e.target.value)}
                value=""
                className="bg-black/40 text-[11px] rounded px-2 py-0.5 border border-white/20 text-gray-200 focus:outline-none"
              >
                <option value="" disabled>Swap with piece...</option>
                {FURNITURE_ASSET_CATALOG.map((cat, idx) => (
                  <option key={idx} value={cat.name} className="bg-gray-900 text-white">
                    {cat.name} ({cat.category})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-xs text-gray-500 dark:text-gray-400 p-2.5 text-center border border-dashed border-gray-300 dark:border-white/10 rounded-xl">
          Click any 3D furniture piece in the room to move, rotate, scale, duplicate, or re-materialize it.
        </div>
      )}
    </div>
  );
};
