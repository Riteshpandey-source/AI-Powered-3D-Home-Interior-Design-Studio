import React, { useState } from 'react';
import {
  Search,
  Plus,
  Box,
  Layers,
  Sparkles,
  Move,
  X,
  Palette,
  Check,
  Info
} from 'lucide-react';
import { FURNITURE_CATEGORIES, FURNITURE_ASSET_CATALOG } from '../../services/furnitureCatalog';
import { PBR_MATERIALS_CATALOG } from '../../services/pbrMaterialLibrary';
import type { FurnitureCategory, CatalogFurnitureItem } from '../../types/furniture';
import type { PBRMaterialDefinition, PBRMaterialCategory } from '../../types/materials';
import type { FurnitureItem } from '../../types/room';

interface FurnitureAssetDrawerProps {
  onAddFurniture: (catalogItem: CatalogFurnitureItem, dropPosition?: [number, number, number]) => void;
  selectedFurniture: FurnitureItem | null;
  onApplyMaterialToSelected?: (material: PBRMaterialDefinition) => void;
  className?: string;
}

export const FurnitureAssetDrawer: React.FC<FurnitureAssetDrawerProps> = ({
  onAddFurniture,
  selectedFurniture,
  onApplyMaterialToSelected,
  className = ''
}) => {
  const [activeTab, setActiveTab] = useState<'furniture' | 'materials'>('furniture');
  const [selectedCategory, setSelectedCategory] = useState<FurnitureCategory>('sofas');
  const [selectedMaterialCategory, setSelectedMaterialCategory] = useState<PBRMaterialCategory>('wood');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filtered furniture assets
  const filteredFurniture = FURNITURE_ASSET_CATALOG.filter((item) => {
    const matchesCategory = item.category === selectedCategory;
    const matchesSearch =
      searchQuery.trim() === '' ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  // Filtered PBR materials
  const filteredMaterials = PBR_MATERIALS_CATALOG.filter((m) => {
    return m.category === selectedMaterialCategory;
  });

  return (
    <div className={`glass-card p-4 sm:p-5 rounded-3xl border border-[#d4af37]/35 shadow-xl space-y-4 ${className}`}>
      {/* Top Header & Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#800020]/15 text-[#800020] dark:text-[#f5d77c] border border-[#d4af37]/30">
            <Box className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-sm text-[#140a0c] dark:text-[#f6efe0]">
              Architectural Asset & PBR Library
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Drag-and-drop 3D furniture models & realistic PBR materials
            </p>
          </div>
        </div>

        {/* View Switcher: Furniture vs Materials */}
        <div className="flex items-center p-1 rounded-xl bg-black/10 dark:bg-black/40 border border-[#d4af37]/30 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('furniture')}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
              activeTab === 'furniture'
                ? 'bg-[#800020] text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white'
            }`}
          >
            3D Furniture (10 Categories)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('materials')}
            className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
              activeTab === 'materials'
                ? 'bg-[#800020] text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-black dark:hover:text-white'
            }`}
          >
            PBR Materials (10 Finishes)
          </button>
        </div>
      </div>

      {activeTab === 'furniture' ? (
        <>
          {/* Category Tabs Strip */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
            {FURNITURE_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#800020] text-white shadow-md border border-[#d4af37]'
                      : 'bg-white/5 hover:bg-white/10 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-white/10'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${selectedCategory.replace('_', ' ')} by name or style...`}
              className="w-full pl-9 pr-4 py-2 rounded-xl text-xs border border-gray-200 dark:border-white/15 bg-white/50 dark:bg-black/30 focus:outline-none focus:border-[#d4af37]"
            />
          </div>

          {/* Drag & Drop Hint */}
          <div className="px-3 py-1.5 rounded-xl bg-[#d4af37]/10 border border-[#d4af37]/30 text-[11px] text-[#140a0c] dark:text-[#f5d77c] flex items-center gap-2">
            <Move className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
            <span>Drag any furniture card directly onto the 3D room floor, or click "Add to Room"</span>
          </div>

          {/* Furniture Catalog Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {filteredFurniture.map((item) => (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/json', JSON.stringify(item));
                }}
                className="group rounded-2xl overflow-hidden border border-gray-200 dark:border-white/10 hover:border-[#d4af37] bg-white/40 dark:bg-black/40 transition-all shadow-sm hover:shadow-md flex flex-col justify-between cursor-grab active:cursor-grabbing"
              >
                <div className="relative aspect-[4/3] bg-black/20 overflow-hidden">
                  <img
                    src={item.thumbnail}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] text-white font-mono">
                    {item.defaultScale[0]}m × {item.defaultScale[2]}m
                  </span>
                </div>

                <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-serif font-bold text-xs text-[#140a0c] dark:text-[#f6efe0] group-hover:text-[#800020] dark:group-hover:text-[#f5d77c] transition-colors line-clamp-1">
                      {item.name}
                    </h4>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 line-clamp-2 mt-0.5">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-gray-200 dark:border-white/10 flex items-center justify-between">
                    <span className="text-[10px] text-gray-400 capitalize">
                      {item.category.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddFurniture(item)}
                      className="px-2.5 py-1 rounded-lg bg-[#800020] hover:bg-[#68001a] text-white text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add to Room</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* PBR Materials Tab */
        <div className="space-y-4">
          {/* Material Category Switcher */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'marble', label: 'Marble' },
              { id: 'wood', label: 'Natural Wood' },
              { id: 'herringbone', label: 'Herringbone' },
              { id: 'concrete', label: 'Concrete' },
              { id: 'ceramic', label: 'Ceramic' },
              { id: 'wallpaper', label: 'Wallpaper' },
              { id: 'paint', label: 'Paint' },
              { id: 'fabric', label: 'Fabric' },
              { id: 'metal', label: 'Metal' },
              { id: 'glass', label: 'Glass' }
            ].map((mc) => {
              const isSelected = selectedMaterialCategory === mc.id;
              return (
                <button
                  key={mc.id}
                  type="button"
                  onClick={() => setSelectedMaterialCategory(mc.id as PBRMaterialCategory)}
                  className={`px-2.5 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#800020] text-white shadow-sm border border-[#d4af37]'
                      : 'bg-white/5 hover:bg-white/10 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-white/10'
                  }`}
                >
                  {mc.label}
                </button>
              );
            })}
          </div>

          {selectedFurniture ? (
            <div className="p-3 rounded-xl bg-[#800020]/10 border border-[#d4af37]/40 text-xs space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#d4af37]">Active Furniture</span>
              <div className="font-semibold text-gray-800 dark:text-gray-200">
                Applying to: {selectedFurniture.name}
              </div>
            </div>
          ) : (
            <div className="p-2.5 rounded-xl border border-dashed border-gray-300 dark:border-white/15 text-xs text-center text-gray-500">
              Select any furniture item in the 3D room to apply custom PBR materials
            </div>
          )}

          {/* Material Swatches Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto">
            {filteredMaterials.map((mat) => (
              <button
                key={mat.id}
                type="button"
                onClick={() => {
                  if (onApplyMaterialToSelected) onApplyMaterialToSelected(mat);
                }}
                disabled={!selectedFurniture}
                className="p-3 rounded-2xl border border-gray-200 dark:border-white/10 hover:border-[#d4af37] text-left transition-all group bg-white/40 dark:bg-black/30 disabled:opacity-50 cursor-pointer"
              >
                <div
                  className="w-full aspect-[2/1] rounded-xl mb-2 border border-black/20 shadow-inner flex items-center justify-center relative overflow-hidden"
                  style={{ background: mat.previewGradient, backgroundColor: mat.colorHex }}
                >
                  <span className="text-[9px] font-bold uppercase tracking-wider text-black/70 bg-white/80 px-2 py-0.5 rounded-full shadow-sm">
                    {mat.category}
                  </span>
                </div>
                <div className="font-serif font-bold text-xs text-[#140a0c] dark:text-[#f6efe0] group-hover:text-[#800020] dark:group-hover:text-[#f5d77c] truncate">
                  {mat.name}
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5">
                  Rough: {mat.roughness} | Metal: {mat.metalness}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

