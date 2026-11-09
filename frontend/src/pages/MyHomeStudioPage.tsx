import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Home,
  Camera,
  Layers,
  Sparkles,
  Save,
  CheckCircle2,
  Sliders,
  Eye,
  RotateCcw,
  Maximize2,
  ArrowLeft,
  Box,
  Compass,
  Download,
  Check
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  RoomProject,
  RoomDimensions,
  RoomMaterials,
  RoomLighting,
  FurnitureItem,
  WallOpening,
  WallData,
  CapturePhotoInfo,
  RoomSnapshot,
  StylingPromptHistory,
  DesignVersion
} from '../types/room';
import { Room3DViewer } from '../components/my-home/Room3DViewer';
import { RoomCaptureWizard } from '../components/my-home/RoomCaptureWizard';
import { FloorPlanUploader } from '../components/my-home/FloorPlanUploader';
import { AIDesignStudioPanel } from '../components/my-home/AIDesignStudioPanel';
import { RoomFurnitureToolbar } from '../components/my-home/RoomFurnitureToolbar';
import { FurnitureAssetDrawer } from '../components/my-home/FurnitureAssetDrawer';
import { ScreenshotExportModal } from '../components/my-home/ScreenshotExportModal';
import type { CatalogFurnitureItem, SnappingSettings } from '../types/furniture';
import type { PBRMaterialDefinition } from '../types/materials';
import { applyCollisionAndSnapping } from '../utils/collisionAndSnapping';

export const MyHomeStudioPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const projectId = id ? parseInt(id, 10) : 101;
  const initialMode = searchParams.get('mode') || '3d'; // '3d' | 'capture' | 'floorplan' | 'ai_style'

  const [activeTab, setActiveTab] = useState<'3d' | 'capture' | 'floorplan' | 'ai_style' | 'snapshots'>(
    initialMode === 'capture' ? 'capture' : initialMode === 'floorplan' ? 'floorplan' : '3d'
  );

  const [project, setProject] = useState<RoomProject | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [confirmedRoom, setConfirmedRoom] = useState<boolean>(false);

  // Editable 3D Scene State
  const [title, setTitle] = useState<string>('Master Living Room');
  const [dimensions, setDimensions] = useState<RoomDimensions>({
    width: 5.4,
    length: 6.8,
    height: 2.8,
    unit: 'meters'
  });
  const [materials, setMaterials] = useState<RoomMaterials>({
    wall_color: '#F5EFE6',
    floor_type: 'luxury_oak',
    ceiling_type: 'recessed_warm',
    accent_wall: 'north',
    accent_color: '#800020'
  });
  const [lighting, setLighting] = useState<RoomLighting>({
    ambient_intensity: 0.8,
    daylight_intensity: 1.1,
    recessed_warm: true,
    color_temperature: '#FFF5E4'
  });
  const [openings, setOpenings] = useState<WallOpening[]>([
    { id: 'entrance_door', type: 'door', wall: 'south', position_pct: 0.5, width_m: 0.95, height_m: 2.1 },
    { id: 'main_window', type: 'window', wall: 'north', position_pct: 0.5, width_m: 2.0, height_m: 1.4, sill_height_m: 0.9 },
    { id: 'side_window', type: 'window', wall: 'west', position_pct: 0.6, width_m: 1.4, height_m: 1.4, sill_height_m: 0.9 }
  ]);
  const [furniture, setFurniture] = useState<FurnitureItem[]>([
    { id: 'sofa_1', type: 'sectional_sofa', name: 'Bouclé Sectional Sofa', position: [0, 0.45, 0.5], rotation: [0, 0, 0], scale: [2.4, 0.9, 1.6], color: '#E6DEC8' },
    { id: 'coffee_table_1', type: 'table', name: 'Walnut Oval Coffee Table', position: [0, 0.25, 2.0], rotation: [0, 0, 0], scale: [1.2, 0.45, 0.7], color: '#5C3A21' },
    { id: 'tv_unit_1', type: 'media_console', name: 'Fluted Walnut Media Unit', position: [0, 0.5, -2.9], rotation: [0, 0, 0], scale: [2.6, 0.6, 0.45], color: '#3D2617' },
    { id: 'floor_plant_1', type: 'plant', name: 'Fiddle Leaf Fig Planter', position: [2.1, 0.75, -2.6], rotation: [0, 0, 0], scale: [0.6, 1.5, 0.6], color: '#2D5A27' },
    { id: 'rug_1', type: 'rug', name: 'Woven Berber Rug', position: [0, 0.02, 1.2], rotation: [0, 0, 0], scale: [3.2, 0.04, 2.4], color: '#DDD6CA' }
  ]);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [isDollhouse, setIsDollhouse] = useState<boolean>(false);
  const [snappingSettings, setSnappingSettings] = useState<SnappingSettings>({
    enabled: true,
    gridSize: 0.25,
    snapToWalls: true
  });

  // History & Snapshots
  const [capturePhotos, setCapturePhotos] = useState<Record<string, CapturePhotoInfo>>({});
  const [stylingPrompts, setStylingPrompts] = useState<StylingPromptHistory[]>([]);
  const [snapshots, setSnapshots] = useState<RoomSnapshot[]>([]);
  const [versions, setVersions] = useState<DesignVersion[]>([]);
  const [activeVersionId, setActiveVersionId] = useState<string>('v0_baseline');

  // Add furniture piece from catalog with collision & snapping
  const handleAddFurnitureFromCatalog = (
    catalogItem: CatalogFurnitureItem,
    dropPosition?: [number, number, number]
  ) => {
    const initialPos: [number, number, number] = dropPosition || [
      0,
      catalogItem.defaultScale ? catalogItem.defaultScale[1] / 2 : 0.4,
      0
    ];
    const snapped = applyCollisionAndSnapping(
      initialPos,
      catalogItem.defaultScale,
      dimensions,
      openings,
      snappingSettings
    );

    const newItem: FurnitureItem = {
      id: `furn_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      type: catalogItem.category,
      name: catalogItem.name,
      position: snapped.position,
      rotation: [0, 0, 0],
      scale: [...catalogItem.defaultScale],
      color: catalogItem.defaultColor || '#8B7355',
      material: catalogItem.category
    };

    setFurniture((prev) => [...prev, newItem]);
    setSelectedFurnitureId(newItem.id);
  };

  // Apply PBR Material to selected furniture piece or room surfaces
  const handleApplyMaterialToSelected = (material: PBRMaterialDefinition) => {
    if (selectedFurnitureId) {
      setFurniture((prev) =>
        prev.map((item) =>
          item.id === selectedFurnitureId
            ? { ...item, color: material.colorHex, material: material.id }
            : item
        )
      );
    } else {
      // If no furniture is selected, apply flooring or wall paint to the room
      if (
        material.category === 'marble' ||
        material.category === 'wood' ||
        material.category === 'herringbone' ||
        material.category === 'concrete' ||
        material.category === 'ceramic'
      ) {
        setMaterials((prev) => ({
          ...prev,
          floor_type: material.id
        }));
      } else if (material.category === 'paint' || material.category === 'wallpaper') {
        setMaterials((prev) => ({
          ...prev,
          wall_color: material.colorHex,
          accent_color: material.colorHex
        }));
      }
    }
  };

  // Screenshot Export Modal
  const [snapshotModalData, setSnapshotModalData] = useState<{
    dataUrl: string;
    presetName: string;
  } | null>(null);
  const [aiGenerating, setAiGenerating] = useState<boolean>(false);

  // Load project from API
  useEffect(() => {
    const loadProject = async () => {
      setLoading(true);
      try {
        const data = await api.getRoom(projectId);
        if (data) {
          setProject(data);
          setTitle(data.title || 'Master Living Room');
          if (data.room_data) {
            const rd = data.room_data;
            if (rd.dimensions) setDimensions(rd.dimensions);
            if (rd.materials) setMaterials(rd.materials);
            if (rd.lighting) setLighting(rd.lighting);
            if (rd.openings) setOpenings(rd.openings);
            if (rd.furniture) setFurniture(rd.furniture);
            if (rd.capture_photos) setCapturePhotos(rd.capture_photos);
            if (rd.styling_prompts) setStylingPrompts(rd.styling_prompts);
            if (rd.snapshots) setSnapshots(rd.snapshots);
            if (rd.versions) setVersions(rd.versions);
            if (rd.active_version_id) setActiveVersionId(rd.active_version_id);
            if (rd.status === 'reconstructed' || rd.status === 'styled') {
              setConfirmedRoom(true);
            }
          }
        }
      } catch (err: any) {
        console.warn('Could not load specific project from API, using default studio model:', err);
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [projectId]);

  // Save Project to API
  const handleSaveProject = async () => {
    setSaving(true);
    try {
      const payload = {
        title,
        room_data: {
          status: confirmedRoom ? 'reconstructed' : 'draft',
          dimensions,
          materials,
          lighting,
          openings,
          furniture,
          capture_photos: capturePhotos,
          styling_prompts: stylingPrompts,
          snapshots,
          versions,
          active_version_id: activeVersionId
        }
      };
      await api.updateRoom(projectId, payload);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err: any) {
      console.error('Save room error:', err);
      alert(err.message || 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  // Handle Capture Wizard Complete with Genuine 3D Photogrammetric Data
  const handleCaptureComplete = (
    photos: Record<string, CapturePhotoInfo>,
    reconstructionData?: any
  ) => {
    setCapturePhotos(photos);
    if (reconstructionData) {
      if (reconstructionData.dimensions) setDimensions(reconstructionData.dimensions);
      if (reconstructionData.openings) setOpenings(reconstructionData.openings);
      if (reconstructionData.furniture) setFurniture(reconstructionData.furniture);
      if (reconstructionData.materials) setMaterials(reconstructionData.materials);
      if (reconstructionData.metadata) {
        console.log('Genuine 3D Photogrammetric Reconstruction Metadata:', reconstructionData.metadata);
      }
    }
    setConfirmedRoom(true);
    setActiveTab('3d');
  };

  // Handle Floor Plan Parsed
  const handleFloorplanParsed = (data: {
    dimensions: RoomDimensions;
    walls: WallData[];
    openings: WallOpening[];
    fileUrl: string;
  }) => {
    setDimensions(data.dimensions);
    setOpenings(data.openings);
    setConfirmedRoom(true);
    setActiveTab('3d');
  };

  // Switch between Design Versions or Back to Original Room
  const handleSwitchVersion = async (versionId: string) => {
    try {
      const res = await api.applyRoomVersion(projectId, versionId);
      if (res && res.target_version) {
        const tv = res.target_version;
        if (tv.materials) setMaterials(tv.materials);
        if (tv.lighting) setLighting(tv.lighting);
        if (tv.furniture) setFurniture(tv.furniture);
        setActiveVersionId(versionId);
      }
    } catch (err) {
      const localVer = versions.find((v) => v.id === versionId);
      if (localVer) {
        if (localVer.materials) setMaterials(localVer.materials);
        if (localVer.lighting) setLighting(localVer.lighting);
        if (localVer.furniture) setFurniture(localVer.furniture);
        setActiveVersionId(versionId);
      }
    }
  };

  // Trigger AI Style Generation with 3D Scene Property Mapping
  const handleGenerateAiStyle = async (promptText: string, styleName: string, colorPalette: string) => {
    setAiGenerating(true);
    try {
      const formData = new FormData();
      formData.append('prompt', promptText);
      formData.append('style_name', styleName);
      formData.append('color_palette', colorPalette);

      const res = await api.generateRoomAiStyle(projectId, formData);
      if (res) {
        if (res.style_entry) setStylingPrompts((prev) => [...prev, res.style_entry]);
        if (res.version) {
          setVersions((prev) => {
            const exists = prev.some((v) => v.id === res.version.id);
            return exists ? prev.map(v => v.id === res.version.id ? res.version : v) : [...prev, res.version];
          });
          setActiveVersionId(res.version.id);
        }
        if (res.materials) setMaterials(res.materials);
        if (res.lighting) setLighting(res.lighting);
        if (res.furniture) setFurniture(res.furniture);
      }
      setConfirmedRoom(true);
    } catch (err: any) {
      console.warn('AI style error:', err);
      // Client-side fallback preview
      const fallbackEntry: StylingPromptHistory = {
        id: `style_${Date.now()}`,
        prompt: promptText,
        style_name: styleName,
        color_palette: colorPalette,
        provider: 'Cherry Gold Architectural Reference',
        image_url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80'
      };
      setStylingPrompts((prev) => [...prev, fallbackEntry]);
    } finally {
      setAiGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-3xl glass-card border border-[#d4af37]/30 shadow-lg">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/my-home')}
            className="p-2 rounded-xl border border-gray-300 dark:border-white/10 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            title="Back to My Home Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="font-serif font-bold text-xl sm:text-2xl text-[#140a0c] dark:text-[#f6efe0] bg-transparent border-b border-transparent hover:border-[#d4af37] focus:border-[#800020] focus:outline-none transition-colors"
              />
              {confirmedRoom && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/30 flex items-center gap-1">
                  <Check className="w-3 h-3" />
                  <span>Geometry Confirmed</span>
                </span>
              )}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-3 font-sans mt-0.5">
              <span>
                {dimensions.width}m (W) × {dimensions.length}m (L) × {dimensions.height}m (H)
              </span>
              <span>&bull;</span>
              <span>{openings.length} Architectural Openings</span>
              <span>&bull;</span>
              <span>{furniture.length} 3D Furniture Items</span>
            </div>
          </div>
        </div>

        {/* Top Right Actions */}
        <div className="flex items-center gap-3">
          {savedNotice && (
            <div className="text-xs text-emerald-400 font-bold flex items-center gap-1 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" />
              <span>Saved!</span>
            </div>
          )}

          {!confirmedRoom && (
            <button
              type="button"
              onClick={() => {
                setConfirmedRoom(true);
                handleSaveProject();
              }}
              className="px-4 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-serif font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
              <span>Confirm My Room</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveProject}
            disabled={saving}
            className="px-5 py-2.5 rounded-full bg-[#800020] hover:bg-[#68001a] text-white font-serif font-bold text-xs shadow-lg shadow-[#800020]/25 transition-all hover:scale-105 flex items-center gap-2"
          >
            <Save className="w-4 h-4 text-[#f5d77c]" />
            <span>{saving ? 'Saving...' : 'Save Project'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 dark:border-white/10 pb-2">
        {[
          { id: '3d', label: '3D Scene & Walkthrough', icon: Box },
          { id: 'capture', label: 'Guided 6-Photo Capture', icon: Camera },
          { id: 'floorplan', label: '2D Floor Plan & CAD', icon: Layers },
          { id: 'ai_style', label: 'AI Styling Studio', icon: Sparkles },
          { id: 'snapshots', label: `Saved Views (${snapshots.length})`, icon: Eye }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-serif font-semibold transition-all flex items-center gap-2 ${
                isActive
                  ? 'bg-[#800020] text-white shadow-md'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-white/10'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#f5d77c]' : 'text-[#d4af37]'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Studio Views Based on Active Tab */}
      {activeTab === '3d' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Main 3D Canvas Column */}
          <div className="lg:col-span-8 space-y-4">
            {/* Design Version Bar & Before/After Comparison */}
            {versions.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl glass-card border border-[#d4af37]/35 shadow-md">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-serif font-bold text-[#d4af37] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#f5d77c]" />
                    <span>Design Versions:</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {versions.map((ver) => {
                      const isActive = activeVersionId === ver.id;
                      return (
                        <button
                          key={ver.id}
                          type="button"
                          onClick={() => handleSwitchVersion(ver.id)}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                            isActive
                              ? 'bg-[#800020] text-white shadow-md border border-[#d4af37]'
                              : 'bg-white/10 hover:bg-white/20 text-gray-700 dark:text-gray-300 border border-white/10'
                          }`}
                        >
                          <span>{ver.name}</span>
                          {isActive && <Check className="w-3 h-3 text-[#f5d77c]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Toggle Before / After */}
                {versions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const latestVersion = versions[versions.length - 1];
                      if (activeVersionId === 'v0_baseline') {
                        handleSwitchVersion(latestVersion.id);
                      } else {
                        handleSwitchVersion('v0_baseline');
                      }
                    }}
                    className="px-3 py-1 rounded-xl bg-[#d4af37]/20 hover:bg-[#d4af37]/30 text-[#140a0c] dark:text-[#f5d77c] border border-[#d4af37]/40 text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <span>Toggle Before / After</span>
                  </button>
                )}
              </div>
            )}

            <Room3DViewer
              dimensions={dimensions}
              materials={materials}
              openings={openings}
              furniture={furniture}
              lighting={lighting}
              selectedFurnitureId={selectedFurnitureId}
              onSelectFurniture={setSelectedFurnitureId}
              onUpdateFurniture={setFurniture}
              onAddFurnitureFromCatalog={handleAddFurnitureFromCatalog}
              isDollhouse={isDollhouse}
              onToggleDollhouse={() => setIsDollhouse(!isDollhouse)}
              onCaptureScreenshot={(dataUrl, presetName) => {
                setSnapshotModalData({ dataUrl, presetName });
              }}
            />

            {/* Furniture Placement Controls */}
            <RoomFurnitureToolbar
              furniture={furniture}
              selectedFurnitureId={selectedFurnitureId}
              onSelectFurniture={setSelectedFurnitureId}
              onUpdateFurniture={setFurniture}
              dimensions={dimensions}
              openings={openings}
              snapping={snappingSettings}
              onUpdateSnapping={setSnappingSettings}
            />
          </div>

          {/* Right Column: Asset Drawer & Real-time Metric Dimension Sliders */}
          <div className="lg:col-span-4 space-y-6">
            {/* 10-Category 3D Furniture & PBR Material Drawer */}
            <FurnitureAssetDrawer
              onAddFurniture={handleAddFurnitureFromCatalog}
              selectedFurniture={furniture.find((f) => f.id === selectedFurnitureId) || null}
              onApplyMaterialToSelected={handleApplyMaterialToSelected}
            />

            <div className="glass-card p-6 rounded-3xl border border-[#d4af37]/35 space-y-5 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-serif font-bold uppercase tracking-wider text-[#800020] dark:text-[#f5d77c]">
                <Sliders className="w-4 h-4" />
                <span>Room Dimensions (Meters)</span>
              </div>

              {/* Width Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-gray-700 dark:text-gray-300">Room Width (East to West)</span>
                  <span className="text-[#800020] dark:text-[#f5d77c] font-sans">{dimensions.width} m</span>
                </div>
                <input
                  type="range"
                  min="3.0"
                  max="12.0"
                  step="0.1"
                  value={dimensions.width}
                  onChange={(e) =>
                    setDimensions({ ...dimensions, width: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#800020]"
                />
              </div>

              {/* Length Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-gray-700 dark:text-gray-300">Room Length (Entrance to Front)</span>
                  <span className="text-[#800020] dark:text-[#f5d77c] font-sans">{dimensions.length} m</span>
                </div>
                <input
                  type="range"
                  min="3.0"
                  max="15.0"
                  step="0.1"
                  value={dimensions.length}
                  onChange={(e) =>
                    setDimensions({ ...dimensions, length: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#800020]"
                />
              </div>

              {/* Height Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-gray-700 dark:text-gray-300">Ceiling Height</span>
                  <span className="text-[#800020] dark:text-[#f5d77c] font-sans">{dimensions.height} m</span>
                </div>
                <input
                  type="range"
                  min="2.4"
                  max="4.5"
                  step="0.1"
                  value={dimensions.height}
                  onChange={(e) =>
                    setDimensions({ ...dimensions, height: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#800020]"
                />
              </div>

              {/* Architectural Openings Controls */}
              <div className="pt-3 border-t border-gray-200 dark:border-white/10 space-y-3">
                <span className="block text-xs font-serif font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Architectural Openings
                </span>
                <div className="space-y-2">
                  {openings.map((op, idx) => (
                    <div
                      key={op.id}
                      className="p-3 rounded-xl bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#140a0c] dark:text-white capitalize">
                          {op.type}: {op.wall} Wall
                        </div>
                        <div className="text-[11px] text-gray-400">
                          {op.width_m}m (W) × {op.height_m}m (H)
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold text-[10px]">
                        Positioned
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lighting Temperature Switcher */}
              <div className="pt-3 border-t border-gray-200 dark:border-white/10 space-y-2">
                <span className="block text-xs font-serif font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Lighting Illumination
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      setLighting({ ...lighting, ambient_intensity: 0.9, daylight_intensity: 1.3 })
                    }
                    className="p-2 rounded-xl border border-gray-200 dark:border-white/10 text-center hover:bg-white/10"
                  >
                    Bright Daylight
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLighting({ ...lighting, ambient_intensity: 0.5, daylight_intensity: 0.6 })
                    }
                    className="p-2 rounded-xl border border-gray-200 dark:border-white/10 text-center hover:bg-white/10"
                  >
                    Warm Ambient Evening
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guided 6-Photo Capture Tab */}
      {activeTab === 'capture' && (
        <RoomCaptureWizard
          projectId={projectId}
          existingPhotos={capturePhotos}
          onCompleteCapture={handleCaptureComplete}
          onCancel={() => setActiveTab('3d')}
        />
      )}

      {/* Floor Plan CAD Tab */}
      {activeTab === 'floorplan' && (
        <FloorPlanUploader
          onFloorplanParsed={handleFloorplanParsed}
          onCancel={() => setActiveTab('3d')}
        />
      )}

      {/* AI Styling Studio Tab */}
      {activeTab === 'ai_style' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <Room3DViewer
              dimensions={dimensions}
              materials={materials}
              openings={openings}
              furniture={furniture}
              lighting={lighting}
              onCaptureScreenshot={(dataUrl, presetName) => {
                setSnapshotModalData({ dataUrl, presetName });
              }}
            />
          </div>
          <div className="lg:col-span-5">
            <AIDesignStudioPanel
              materials={materials}
              lighting={lighting}
              promptHistory={stylingPrompts}
              versions={versions}
              activeVersionId={activeVersionId}
              onSwitchVersion={handleSwitchVersion}
              onUpdateMaterials={setMaterials}
              onUpdateLighting={setLighting}
              onGenerateDesign={handleGenerateAiStyle}
              loading={aiGenerating}
            />
          </div>
        </div>
      )}

      {/* Snapshots Gallery Tab */}
      {activeTab === 'snapshots' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-2xl text-[#140a0c] dark:text-[#f6efe0]">
                Exported Architectural Viewpoints
              </h3>
              <p className="text-xs text-gray-400">
                High-resolution screenshots rendered directly from the real 3D room canvas
              </p>
            </div>
          </div>

          {snapshots.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="rounded-3xl overflow-hidden glass-card border border-[#d4af37]/30 shadow-lg space-y-3 p-3 flex flex-col justify-between"
                >
                  <div className="aspect-video bg-black/80 rounded-2xl overflow-hidden relative">
                    <img src={snap.url} alt={snap.title} className="w-full h-full object-contain" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-[10px] font-bold text-[#f5d77c]">
                      {snap.resolution}
                    </span>
                  </div>
                  <div className="px-2 flex items-center justify-between">
                    <div>
                      <h4 className="font-serif font-bold text-sm text-white">{snap.title}</h4>
                      <span className="text-[10px] text-gray-400">Native Canvas WebGL</span>
                    </div>
                    <a
                      href={snap.url}
                      download={`${snap.title.toLowerCase().replace(/\s+/g, '_')}.png`}
                      className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                      title="Download Screenshot"
                    >
                      <Download className="w-4 h-4 text-[#d4af37]" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center glass-card rounded-3xl border border-dashed border-[#d4af37]/40 space-y-3">
              <Camera className="w-12 h-12 text-[#d4af37] mx-auto opacity-60" />
              <p className="text-sm font-serif font-bold text-gray-300">
                No viewpoints captured yet
              </p>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                Go to the 3D Scene, position the virtual camera, and click "Capture View" to save pristine views.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('3d')}
                className="px-5 py-2.5 rounded-full bg-[#800020] text-white font-serif font-bold text-xs"
              >
                Go to 3D Scene
              </button>
            </div>
          )}
        </div>
      )}

      {/* Export Screenshot Modal */}
      {snapshotModalData && (
        <ScreenshotExportModal
          projectId={projectId}
          dataUrl={snapshotModalData.dataUrl}
          presetName={snapshotModalData.presetName}
          onClose={() => setSnapshotModalData(null)}
          onSavedToProject={(newSnap) => {
            setSnapshots((prev) => [...prev, newSnap]);
            handleSaveProject();
          }}
        />
      )}
    </div>
  );
};
