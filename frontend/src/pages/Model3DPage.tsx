import React, { useState } from 'react';
import { Box, Sparkles, Download, Upload, Eye, Layers } from 'lucide-react';
import { ModelViewer3D } from '../components/ModelViewer3D';
import { api } from '../lib/api';
import { JobProgressModal } from '../components/JobProgressModal';

export const Model3DPage: React.FC = () => {
  const [prompt, setPrompt] = useState<string>('Scandinavian walnut lounge armchair with bouclé cushioning');
  const [format, setFormat] = useState<string>('glb');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      if (selectedImage) {
        formData.append('image', selectedImage);
      }
      if (prompt.trim()) {
        formData.append('prompt', prompt.trim());
      }
      formData.append('format', format);

      const job = await api.generate3D(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit 3D generation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400">
          <Box className="w-3.5 h-3.5" />
          <span>3DGen AI & WebGL Engine</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          AI 3D Model Generation & CAD Viewer
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Generate 3D textured mesh models from photos or text descriptions. Inspect geometry in real-time with full orbit, pan, zoom, and wireframe controls.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Interactive 3D Viewer Left Column */}
        <div className="lg:col-span-7 space-y-4">
          <ModelViewer3D />
          <div className="flex flex-wrap items-center justify-between text-xs text-gray-400 p-2">
            <span>Client-side WebGL acceleration active</span>
            <div className="flex items-center gap-3">
              <span className="text-emerald-500 font-semibold">&bull; 60 FPS</span>
              <a
                href="#download"
                onClick={(e) => { e.preventDefault(); alert("Exporting 3D geometry..."); }}
                className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Sample .GLB</span>
              </a>
            </div>
          </div>
        </div>

        {/* Generation Controls Right Column */}
        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-6 shadow-xl">
          <form onSubmit={handleGenerate} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                1. Text Prompt Description
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                placeholder="e.g. Minimalist architectural concrete planter, curved organic geometry"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                2. Reference Photo (Optional)
              </label>
              <label className="cursor-pointer block p-4 rounded-xl border-2 border-dashed border-gray-300 dark:border-slate-700 text-center hover:border-brand-500">
                {imagePreview ? (
                  <div className="flex items-center gap-3">
                    <img src={imagePreview} alt="Reference" className="w-12 h-12 rounded-lg object-cover" />
                    <span className="text-xs text-gray-600 dark:text-gray-300">Reference photo attached</span>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500">
                    <Upload className="w-5 h-5 mx-auto mb-1 text-gray-400" />
                    <span>Upload 2D reference photo</span>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                3. Export Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                {['glb', 'obj'].map(f => (
                  <button
                    type="button"
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`p-2.5 rounded-xl text-xs font-bold uppercase transition-all ${
                      format === f
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    .{f} Format
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold shadow-xl shadow-blue-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-5 h-5" />
              <span>{loading ? 'Synthesizing Mesh...' : 'Generate 3D Asset'}</span>
            </button>
          </form>
        </div>
      </div>

      {activeJobId && (
        <JobProgressModal
          jobId={activeJobId}
          onClose={() => setActiveJobId(null)}
          originalImagePreview={imagePreview || undefined}
        />
      )}
    </div>
  );
};
