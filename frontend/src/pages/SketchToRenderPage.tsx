import React, { useState } from 'react';
import { Upload, Brush, Sparkles, Check } from 'lucide-react';
import { api } from '../lib/api';
import { JobProgressModal } from '../components/JobProgressModal';

export const SketchToRenderPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [renderStyle, setRenderStyle] = useState<string>('Photorealistic Interior');
  const [roomType, setRoomType] = useState<string>('Living Room');
  const [prompt, setPrompt] = useState<string>('');
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const renderStyles = [
    { id: 'Photorealistic Interior', label: 'Photorealistic Interior', desc: 'Converts wireframe to warm realistic lighting & wood textures' },
    { id: 'Architectural Exterior', label: 'Modern Facade', desc: 'Concrete, glass curtain walls, and landscape' },
    { id: 'Scandinavian Daylight', label: 'Nordic Concept', desc: 'Bright natural sunlight, light pine, minimal styling' },
    { id: 'Cinematic Twilight', label: 'Dusk Lighting', desc: 'Interior lamps glowing against evening blue skies' }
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
      setError('Please upload a hand-drawn sketch or CAD drawing');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('render_style', renderStyle);
      formData.append('room_type', roomType);
      if (prompt.trim()) {
        formData.append('prompt', prompt.trim());
      }

      const job = await api.sketchToRender(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit sketch render task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/10 text-brand-600 dark:text-brand-400">
          <Brush className="w-3.5 h-3.5" />
          <span>Draft & Sketch AI</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          Sketch-to-Render Architecture AI
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Bring hand sketches, iPad drawings, and CAD outlines to life. The model detects geometric perspective lines and renders ray-traced materials without redrawing.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <div className="rounded-3xl border-2 border-dashed border-gray-300 dark:border-slate-700 p-8 text-center min-h-[380px] flex items-center justify-center bg-white dark:bg-surface-cardDark">
            {previewUrl ? (
              <div className="space-y-4 w-full flex flex-col items-center">
                <img src={previewUrl} alt="Sketch preview" className="max-h-[350px] rounded-2xl object-contain shadow-lg" />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/70 hover:bg-black text-white">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Another Sketch</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-slate-800 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">Upload pencil sketch or line drawing</p>
                  <p className="text-xs text-gray-400 mt-1">Accepts paper photo or digital tablet export</p>
                </div>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-6 shadow-xl">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              1. Rendering Style
            </label>
            <div className="space-y-2">
              {renderStyles.map(s => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setRenderStyle(s.id)}
                  className={`w-full p-3 rounded-xl text-left border transition-all ${
                    renderStyle === s.id
                      ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{s.label}</span>
                    {renderStyle === s.id && <Check className="w-3.5 h-3.5 text-brand-600" />}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              2. Material & Texture Description
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Polished concrete floor, warm walnut panelling, brushed brass hardware"
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-4 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold shadow-xl shadow-brand-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Submitting...' : 'Render Architectural View'}</span>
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
