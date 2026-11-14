import React, { useState } from 'react';
import { Upload, Sparkles, Sliders, Home, Layers, Check, Image as ImageIcon } from 'lucide-react';
import { api } from '../lib/api';
import { JobProgressModal } from '../components/JobProgressModal';

export const InteriorDesignPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [roomType, setRoomType] = useState<string>('Living Room');
  const [style, setStyle] = useState<string>('Modern Minimalist');
  const [quality, setQuality] = useState<string>('professional');
  const [prompt, setPrompt] = useState<string>('');
  const [strength, setStrength] = useState<number>(0.75);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const roomTypes = [
    'Living Room', 'Bedroom', 'Kitchen', 'Bathroom',
    'Home Office', 'Dining Room', 'Kids Room', 'Balcony'
  ];

  const qualityOptions = [
    { id: 'standard', label: 'Standard', desc: 'Native 1024px sharp architectural output' },
    { id: 'professional', label: 'Professional 2K', desc: 'Enhanced 2048px high-resolution details' },
    { id: 'ultra', label: 'Ultra 4K', desc: 'Masterpiece 3840px magazine editorial render' }
  ];

  const styles = [
    { id: 'Modern Minimalist', label: 'Minimalist', desc: 'Clean lines, warm neutrals, uncluttered' },
    { id: 'Japandi', label: 'Japandi', desc: 'Japanese simplicity meets Scandinavian warmth' },
    { id: 'Scandinavian', label: 'Scandinavian', desc: 'Light woods, airy white spaces, cozy textiles' },
    { id: 'Luxury Classic', label: 'Luxury Classic', desc: 'Marble finishes, brass accents, ambient lighting' },
    { id: 'Industrial Loft', label: 'Industrial', desc: 'Exposed brick, black steel, raw wood' },
    { id: 'Mediterranean', label: 'Mediterranean', desc: 'Terracotta, natural stone, arched niches' },
    { id: 'Bohemian Chic', label: 'Bohemian', desc: 'Layered rugs, botanical greenery, rattan' },
    { id: 'Modern Farmhouse', label: 'Farmhouse', desc: 'Reclaimed timber, shiplap, neutral palette' },
  ];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please upload an interior room photo first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('room_type', roomType);
      formData.append('style', style);
      formData.append('quality', quality);
      if (prompt.trim()) {
        formData.append('prompt', prompt.trim());
      }
      formData.append('strength', strength.toString());

      const job = await api.redesignRoom(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit room redesign request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/10 text-brand-600 dark:text-brand-400">
          <Home className="w-3.5 h-3.5" />
          <span>Interior AI Architecture</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          AI Room Redesign & Interior Transformation
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Upload any photo of a living space. Choose your target room type, preferred architectural aesthetic, and watch our neural pipeline restyle your room in seconds.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Main Form & Upload Grid */}
      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Upload Box & Preview */}
        <div className="lg:col-span-7 space-y-6">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className={`relative rounded-3xl border-2 border-dashed transition-all flex flex-col items-center justify-center p-6 sm:p-10 text-center min-h-[380px] ${
              previewUrl
                ? 'border-brand-500/40 bg-black/5 dark:bg-black/30'
                : 'border-gray-300 dark:border-slate-700 hover:border-brand-500 bg-white dark:bg-surface-cardDark'
            }`}
          >
            {previewUrl ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center space-y-4">
                <img
                  src={previewUrl}
                  alt="Upload preview"
                  className="max-h-[350px] w-auto max-w-full rounded-2xl object-contain shadow-lg"
                />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/70 hover:bg-black text-white backdrop-blur-md transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Different Photo</span>
                  <input
                    type="file"
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center justify-center space-y-4 w-full h-full">
                <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-slate-800 text-brand-600 dark:text-brand-400 flex items-center justify-center shadow-inner">
                  <Upload className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <div className="text-base font-bold text-gray-900 dark:text-white">
                    Drop your room image here, or <span className="text-brand-600 dark:text-brand-400 underline">browse</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Supports JPG, PNG, WebP up to 10MB
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Right Column: Customization Controls */}
        <div className="lg:col-span-5 space-y-6 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-xl">
          {/* Room Type Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              1. Room Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {roomTypes.map(type => (
                <button
                  type="button"
                  key={type}
                  onClick={() => setRoomType(type)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all text-center ${
                    roomType === type
                      ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
                      : 'bg-gray-100 dark:bg-slate-800/80 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Design Style Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              2. Design Style
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
              {styles.map(s => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setStyle(s.id)}
                  className={`p-3 rounded-xl text-left border transition-all ${
                    style === s.id
                      ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-300'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{s.label}</span>
                    {style === s.id && <Check className="w-3.5 h-3.5 text-brand-600" />}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Prompt input */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              3. Custom Prompt (Optional)
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. White oak hardwood flooring, concealed warm LED strips, floor-to-ceiling drapery"
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Resolution & Quality Level Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              4. Rendering Quality Level
            </label>
            <div className="grid grid-cols-3 gap-2">
              {qualityOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setQuality(opt.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    quality === opt.id
                      ? 'border-brand-600 bg-brand-500/10 text-brand-600 dark:text-brand-400 font-semibold ring-1 ring-brand-500'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300 text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-900'
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5 leading-tight">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Creativity / Transformation Strength Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                5. Transformation Strength
              </span>
              <span className="font-bold text-brand-600 dark:text-brand-400">
                {Math.round(strength * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.2"
              max="0.95"
              step="0.05"
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
              className="w-full accent-brand-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-gray-400">
              <span>Subtle Refinement (20%)</span>
              <span>Complete Reimagination (95%)</span>
            </div>
          </div>

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-4 rounded-2xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold text-base shadow-xl shadow-brand-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Submitting Job...' : 'Generate Redesigned Interior'}</span>
          </button>
        </div>
      </form>

      {/* Progress & Result Modal */}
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
