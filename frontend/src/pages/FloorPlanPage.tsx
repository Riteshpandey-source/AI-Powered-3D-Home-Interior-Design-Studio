import React, { useState } from 'react';
import { Layers, Upload, Sparkles, Check } from 'lucide-react';
import { api } from '../lib/api';
import { JobProgressModal } from '../components/JobProgressModal';

export const FloorPlanPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [perspectiveStyle, setPerspectiveStyle] = useState<string>('3D Isometric Furnished');
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const perspectives = [
    { id: '3D Isometric Furnished', label: '3D Isometric Cutaway', desc: 'Walls with depth, furnished zones, ambient occlusion' },
    { id: 'Top-Down Textured', label: '2D Textured Plan', desc: 'Real wood & tile flooring, rugs, labeled dimensions' },
    { id: 'Eye-Level Walkthrough', label: 'Eye-Level Perspective', desc: 'Realistic viewpoint looking from entrance corridor' }
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please upload a 2D floor plan image');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('render_style', perspectiveStyle);
      formData.append('room_type', 'Floor Plan');
      formData.append('prompt', `3D architectural visualization of floor plan in ${perspectiveStyle} style`);

      const job = await api.sketchToRender(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit floor plan visualization');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
          <Layers className="w-3.5 h-3.5" />
          <span>Floor Planner AI</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          2D Floor Plan to 3D Visualization
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Upload 2D blueprint drawings, CAD floor plan exports, or hand-drawn sketches to generate textured 3D isometric visualizations with realistic furniture staging.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <div className="rounded-3xl border-2 border-dashed border-gray-300 dark:border-slate-700 p-8 text-center min-h-[380px] flex items-center justify-center bg-white dark:bg-surface-cardDark">
            {previewUrl ? (
              <div className="space-y-4 w-full flex flex-col items-center">
                <img src={previewUrl} alt="Floor plan preview" className="max-h-[350px] rounded-2xl object-contain shadow-lg" />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/70 hover:bg-black text-white">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Different Blueprint</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">Upload 2D floor plan schematic</p>
                  <p className="text-xs text-gray-400 mt-1">Accepts CAD line plan, PDF export screenshot, or sketch</p>
                </div>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-6 shadow-xl">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              Perspective Style
            </label>
            <div className="space-y-2">
              {perspectives.map(p => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setPerspectiveStyle(p.id)}
                  className={`w-full p-3 rounded-xl text-left border transition-all ${
                    perspectiveStyle === p.id
                      ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{p.label}</span>
                    {perspectiveStyle === p.id && <Check className="w-3.5 h-3.5 text-indigo-600" />}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold shadow-xl shadow-indigo-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Processing Floor Plan...' : 'Generate 3D Floor Plan'}</span>
          </button>
        </div>
      </form>

      {activeJobId && (
        <JobProgressModal
          jobId={activeJobId}
          onClose={() => setActiveJobId(null)}
          originalImagePreview={previewUrl || undefined}
        />
      )}
    </div>
  );
};
