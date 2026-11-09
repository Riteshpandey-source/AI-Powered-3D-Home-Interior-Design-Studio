import React, { useState } from 'react';
import {
  Download,
  Save,
  X,
  Camera,
  CheckCircle2,
  Sparkles,
  Share2
} from 'lucide-react';
import { api } from '../../lib/api';

export interface ScreenshotExportModalProps {
  projectId: number;
  dataUrl: string;
  presetName: string;
  onClose: () => void;
  onSavedToProject?: (snapshot: any) => void;
}

export const ScreenshotExportModal: React.FC<ScreenshotExportModalProps> = ({
  projectId,
  dataUrl,
  presetName,
  onClose,
  onSavedToProject
}) => {
  const [title, setTitle] = useState<string>(`${presetName} View`);
  const [resolution, setResolution] = useState<string>('1920x1080');
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [saving, setSaving] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  // Download directly to device
  const handleDownload = () => {
    const link = document.createElement('a');
    link.download = `${title.toLowerCase().replace(/\s+/g, '_')}_${resolution}.${format}`;
    link.href = dataUrl;
    link.click();
  };

  // Save to project on backend
  const handleSaveToProject = async () => {
    setSaving(true);
    try {
      // Convert dataUrl to blob
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `snap_${Date.now()}.${format}`, { type: `image/${format}` });

      const formData = new FormData();
      formData.append('image', file);
      formData.append('preset_name', title);
      formData.append('resolution', resolution);

      const snapshot = await api.saveRoomSnapshot(projectId, formData);
      setSavedSuccess(true);
      if (onSavedToProject) {
        onSavedToProject(snapshot);
      }
    } catch (err: any) {
      console.error('Save snapshot error:', err);
      alert(err.message || 'Failed to save snapshot to project');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-3xl glass-card p-6 sm:p-8 border border-[#d4af37]/40 shadow-2xl space-y-6">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#800020]/15 text-[#800020] dark:text-[#f5d77c] text-xs font-semibold uppercase tracking-wider border border-[#d4af37]/30">
            <Camera className="w-3.5 h-3.5" />
            <span>3D Camera Viewport Snapshot Studio</span>
          </div>
          <h3 className="font-serif font-bold text-2xl text-gray-900 dark:text-white">
            Export Architectural Render
          </h3>
        </div>

        {/* Render Preview */}
        <div className="relative rounded-2xl overflow-hidden aspect-video border border-[#d4af37]/30 shadow-lg bg-black/90">
          <img src={dataUrl} alt="Viewport snapshot" className="w-full h-full object-contain" />
          <div className="absolute top-3 left-3 px-3 py-1 rounded-xl bg-black/70 backdrop-blur-md text-[11px] font-semibold text-[#f5d77c] border border-[#d4af37]/30">
            {presetName} Angle &bull; WebGL Native Canvas
          </div>
        </div>

        {/* Options: Title, Resolution & Format */}
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              Snapshot Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-black/40 text-xs font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              Target Resolution
            </label>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-black/40 text-xs font-medium"
            >
              <option value="1280x720">Standard HD (1280 × 720)</option>
              <option value="1920x1080">Full HD 1080p (1920 × 1080)</option>
              <option value="3840x2160">4K Ultra HD (3840 × 2160)</option>
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-gray-200 dark:border-white/10">
          <button
            type="button"
            onClick={handleDownload}
            className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-xs font-serif font-bold text-gray-900 dark:text-white flex items-center gap-2 border border-white/20"
          >
            <Download className="w-4 h-4 text-[#d4af37]" />
            <span>Download Image</span>
          </button>

          <div className="flex items-center gap-3">
            {savedSuccess ? (
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Saved to My Home Project!</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSaveToProject}
                disabled={saving}
                className="px-6 py-3 rounded-full bg-[#800020] hover:bg-[#68001a] text-white text-xs font-serif font-bold shadow-lg shadow-[#800020]/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
              >
                <Save className="w-4 h-4 text-[#f5d77c]" />
                <span>{saving ? 'Saving...' : 'Save to My Designs'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
