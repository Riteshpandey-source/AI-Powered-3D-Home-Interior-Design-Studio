import React, { useState } from 'react';
import {
  Sparkles,
  RotateCcw,
  Palette,
  Layers,
  Sun,
  History,
  Check,
  Split,
  Eye,
  Sliders,
  Bookmark,
  CheckCircle2,
  Clock
} from 'lucide-react';
import type { RoomMaterials, RoomLighting, StylingPromptHistory, DesignVersion } from '../../types/room';

export interface AIDesignStudioPanelProps {
  materials: RoomMaterials;
  lighting: RoomLighting;
  promptHistory: StylingPromptHistory[];
  versions?: DesignVersion[];
  activeVersionId?: string;
  onSwitchVersion?: (versionId: string) => void;
  onUpdateMaterials: (materials: RoomMaterials) => void;
  onUpdateLighting: (lighting: RoomLighting) => void;
  onGenerateDesign: (prompt: string, style: string, colorPalette: string) => Promise<void>;
  onUndoLastStyle?: () => void;
  loading?: boolean;
}

const STYLE_PRESETS = [
  { id: 'Luxury Contemporary', name: 'Luxury Contemporary', desc: 'Italian marble, walnut accents, warm recessed illumination', wallColor: '#F7F3EE', floor: 'calacatta_marble', accent: '#800020' },
  { id: 'Japandi Minimalist', name: 'Japandi Minimalist', desc: 'Wabi-sabi calm, light blonde oak, organic linen textures', wallColor: '#F5EFE6', floor: 'luxury_oak', accent: '#3A2E26' },
  { id: 'Scandinavian Warm', name: 'Scandinavian Warm', desc: 'Airy brightness, blonde timber, cozy hygge atmosphere', wallColor: '#FAF7F2', floor: 'herringbone_oak', accent: '#B8860B' },
  { id: 'Industrial Loft', name: 'Industrial Loft', desc: 'Concrete floors, matte black steel, rich cognac leather', wallColor: '#E6E4DF', floor: 'polished_concrete', accent: '#262626' },
  { id: 'Modern Farmhouse', name: 'Modern Farmhouse', desc: 'Rustic oak beams, crisp shiplap, neutral tailored upholstery', wallColor: '#FAF9F6', floor: 'herringbone_oak', accent: '#4A3B32' },
  { id: 'Mediterranean Villa', name: 'Mediterranean Villa', desc: 'Terracotta tiles, limewash plaster, warm artisanal touches', wallColor: '#FDF9F3', floor: 'terracotta_tile', accent: '#9E4B28' }
];

const COLOR_PALETTES = [
  { id: 'warm_cream_walnut', name: 'Warm Cream & Walnut', primary: '#FAF6EE', secondary: '#5C3A21', accent: '#D4AF37' },
  { id: 'japandi_blonde', name: 'Japandi Blonde Timber', primary: '#F5EFE6', secondary: '#B8895B', accent: '#2F3E32' },
  { id: 'charcoal_brass', name: 'Charcoal & Polished Brass', primary: '#2B2B2B', secondary: '#D4AF37', accent: '#800020' },
  { id: 'earthy_terracotta', name: 'Earthy Terracotta & Linen', primary: '#F4ECE4', secondary: '#A85D42', accent: '#4E5340' }
];

export const AIDesignStudioPanel: React.FC<AIDesignStudioPanelProps> = ({
  materials,
  lighting,
  promptHistory,
  versions = [],
  activeVersionId,
  onSwitchVersion,
  onUpdateMaterials,
  onUpdateLighting,
  onGenerateDesign,
  onUndoLastStyle,
  loading = false
}) => {
  const [prompt, setPrompt] = useState<string>(
    'Design a warm modern living room with a cream sofa, walnut TV unit, beige marble flooring, a false ceiling with warm recessed lighting, indoor plants, and elegant wall decor. Maintain the existing room dimensions, entrance position, windows, and architectural structure.'
  );
  const [selectedStyle, setSelectedStyle] = useState<string>('Luxury Contemporary');
  const [selectedPalette, setSelectedPalette] = useState<string>('warm_cream_walnut');
  const [showHistoryModal, setShowHistoryModal] = useState<boolean>(false);
  const [compareSplit, setCompareSplit] = useState<boolean>(false);

  const handleApplyPreset = (preset: typeof STYLE_PRESETS[0]) => {
    setSelectedStyle(preset.id);
    onUpdateMaterials({
      ...materials,
      wall_color: preset.wallColor,
      floor_type: preset.floor as any,
      accent_color: preset.accent
    });
  };

  const handleApplyPalette = (palette: typeof COLOR_PALETTES[0]) => {
    setSelectedPalette(palette.id);
    onUpdateMaterials({
      ...materials,
      wall_color: palette.primary,
      accent_color: palette.accent
    });
  };

  const handleTriggerGenerate = async () => {
    if (!prompt.trim()) return;
    const paletteObj = COLOR_PALETTES.find((p) => p.id === selectedPalette);
    await onGenerateDesign(prompt, selectedStyle, paletteObj ? paletteObj.name : 'Warm Neutral');
  };

  const latestRender = promptHistory.length > 0 ? promptHistory[promptHistory.length - 1] : null;

  return (
    <div className="space-y-6 glass-card p-6 rounded-3xl border border-[#d4af37]/35 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#800020]/15 text-[#800020] dark:text-[#f5d77c] border border-[#d4af37]/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-lg text-[#140a0c] dark:text-[#f6efe0]">
              AI Styling Studio
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Prompt-driven PBR interior restyling & geometric preservation
            </p>
          </div>
        </div>

        {promptHistory.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistoryModal(!showHistoryModal)}
              className="px-3 py-1.5 rounded-xl border border-gray-300 dark:border-white/10 text-xs font-medium flex items-center gap-1.5 hover:bg-white/10"
            >
              <History className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>History ({promptHistory.length})</span>
            </button>
            {onUndoLastStyle && (
              <button
                type="button"
                onClick={onUndoLastStyle}
                title="Undo last styling change"
                className="p-1.5 rounded-xl border border-gray-300 dark:border-white/10 text-xs hover:bg-white/10"
              >
                <RotateCcw className="w-4 h-4 text-gray-400" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Design Versions & Switcher */}
      {versions.length > 0 && onSwitchVersion && (
        <div className="p-3.5 rounded-2xl bg-black/20 dark:bg-black/40 border border-[#d4af37]/30 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-serif font-bold text-[#800020] dark:text-[#f5d77c] uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Design Versions & Before/After</span>
            </span>
            <span className="text-[10px] text-gray-400">
              {versions.length} versions saved
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {versions.map((ver) => {
              const isActive = activeVersionId === ver.id;
              const isBaseline = ver.id === 'v0_baseline' || ver.version_number === 0;
              return (
                <button
                  key={ver.id}
                  type="button"
                  onClick={() => onSwitchVersion(ver.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#800020] text-white shadow-md border border-[#d4af37]'
                      : 'bg-white/10 hover:bg-white/20 text-gray-700 dark:text-gray-300 border border-white/10'
                  }`}
                >
                  {isBaseline ? (
                    <Clock className="w-3 h-3 text-[#d4af37]" />
                  ) : (
                    <Sparkles className="w-3 h-3 text-[#f5d77c]" />
                  )}
                  <span>{ver.name}</span>
                  {isActive && <Check className="w-3 h-3 ml-0.5 text-[#f5d77c]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main AI Prompt Input */}
      <div className="space-y-2">
        <label className="block text-xs font-serif font-bold uppercase tracking-wider text-[#800020] dark:text-[#f5d77c]">
          Natural-Language Architectural Prompt
        </label>
        <textarea
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe your desired furniture, materials, ceiling lighting, and styling..."
          className="w-full px-4 py-3 rounded-2xl border border-gray-300 dark:border-white/15 bg-white dark:bg-black/40 text-xs sm:text-sm font-sans leading-relaxed focus:outline-none focus:border-[#d4af37] shadow-inner"
        />
      </div>

      {/* Style Presets Carousels */}
      <div className="space-y-2">
        <label className="block text-xs font-serif font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
          Architectural Style Presets
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {STYLE_PRESETS.map((s) => {
            const isSelected = selectedStyle === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleApplyPreset(s)}
                className={`p-3 rounded-2xl text-left border transition-all ${
                  isSelected
                    ? 'border-[#800020] dark:border-[#f5d77c] bg-[#800020]/10 dark:bg-[#d4af37]/15 shadow-sm'
                    : 'border-gray-200 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20'
                }`}
              >
                <div className="font-serif font-bold text-xs text-[#140a0c] dark:text-[#f6efe0] truncate">
                  {s.name}
                </div>
                <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                  {s.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Palettes Selection */}
      <div className="space-y-2">
        <label className="block text-xs font-serif font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
          Color Palette & Tonal Harmony
        </label>
        <div className="grid grid-cols-2 gap-2">
          {COLOR_PALETTES.map((cp) => {
            const isSelected = selectedPalette === cp.id;
            return (
              <button
                key={cp.id}
                type="button"
                onClick={() => handleApplyPalette(cp)}
                className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                  isSelected
                    ? 'border-[#800020] dark:border-[#f5d77c] bg-[#800020]/10 dark:bg-[#d4af37]/15'
                    : 'border-gray-200 dark:border-white/10 hover:bg-white/5'
                }`}
              >
                <span className="text-xs font-medium text-[#140a0c] dark:text-[#f6efe0]">
                  {cp.name}
                </span>
                <div className="flex items-center gap-1">
                  <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: cp.primary }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: cp.secondary }} />
                  <span className="w-3.5 h-3.5 rounded-full border border-black/20" style={{ backgroundColor: cp.accent }} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Flooring Material Picker */}
      <div className="space-y-2">
        <label className="block text-xs font-serif font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
          3D Flooring Material
        </label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'luxury_oak', label: 'Natural Oak' },
            { id: 'herringbone_oak', label: 'Herringbone' },
            { id: 'calacatta_marble', label: 'Calacatta Marble' },
            { id: 'polished_concrete', label: 'Concrete' },
            { id: 'terracotta_tile', label: 'Terracotta' }
          ].map((fl) => (
            <button
              key={fl.id}
              type="button"
              onClick={() => onUpdateMaterials({ ...materials, floor_type: fl.id as any })}
              className={`py-2 px-2.5 rounded-xl text-center text-xs font-medium border transition-all ${
                materials.floor_type === fl.id
                  ? 'bg-[#d4af37] text-[#140a0c] font-bold border-[#d4af37]'
                  : 'bg-white/5 border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-white/10'
              }`}
            >
              {fl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Generate Button Action */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleTriggerGenerate}
          disabled={loading}
          className="w-full py-4 px-6 rounded-full bg-[#800020] hover:bg-[#68001a] text-white font-serif font-bold text-base shadow-xl shadow-[#800020]/30 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="w-5 h-5 text-[#f5d77c]" />
          <span>{loading ? 'Generating AI Architectural Render...' : 'Apply AI Style & Synthesize View'}</span>
        </button>
      </div>

      {/* Latest AI Synthesis Card / Side-by-Side Compare */}
      {latestRender && (
        <div className="p-4 rounded-2xl bg-black/40 border border-[#d4af37]/30 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#f5d77c]">
            <span className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              <span>Latest AI Photorealistic Reference</span>
            </span>
            <span className="text-[10px] text-gray-400">Locked Room Boundaries</span>
          </div>

          <div className="relative rounded-xl overflow-hidden aspect-video border border-white/10">
            <img
              src={latestRender.image_url}
              alt="AI Styling Reference"
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-black/70 text-[10px] text-white backdrop-blur-md">
              Style: {latestRender.style_name}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
