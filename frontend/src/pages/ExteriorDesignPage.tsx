import React, { useState } from 'react';
import { Upload, Sparkles, Compass, Sun, Moon, Check } from 'lucide-react';
import { api } from '../lib/api';
import { JobProgressModal } from '../components/JobProgressModal';

export const ExteriorDesignPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [houseStyle, setHouseStyle] = useState<string>('Modern Villa');
  const [environment, setEnvironment] = useState<string>('Sunny Daylight');
  const [prompt, setPrompt] = useState<string>('');
  const [strength, setStrength] = useState<number>(0.75);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const houseStyles = [
    { id: 'Modern Villa', label: 'Modern Villa', desc: 'Cantilevered slabs, dark steel trims, glass walls' },
    { id: 'Contemporary Craftsman', label: 'Craftsman', desc: 'Exposed beams, stone bases, deep roof eaves' },
    { id: 'Modern Farmhouse', label: 'Farmhouse', desc: 'White board-and-batten, black gable roof accents' },
    { id: 'Mediterranean', label: 'Mediterranean', desc: 'Stucco walls, clay tile roofing, terracotta walkways' },
    { id: 'Colonial Revival', label: 'Colonial', desc: 'Symmetrical facades, shuttered windows, porticos' },
    { id: 'Scandinavian Timber', label: 'Timber Nordic', desc: 'Vertical charred timber, floor-to-ceiling glass' }
  ];

  const environments = [
    'Sunny Daylight', 'Golden Hour Sunset', 'Twilight Blue Hour', 'Dramatic Overcast'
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
      setError('Please upload a facade or exterior building photo');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('house_style', houseStyle);
      formData.append('environment', environment);
      if (prompt.trim()) {
        formData.append('prompt', prompt.trim());
      }
      formData.append('strength', strength.toString());

      const job = await api.redesignExterior(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit exterior redesign');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <Compass className="w-3.5 h-3.5" />
          <span>Exterior AI Architecture</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          AI Exterior Redesign & Facade Makeover
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Transform home exteriors, roofs, wall cladding, and landscaping. Choose architectural facades and lighting atmospheres to render instant curb appeal makeovers.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Upload Container */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border-2 border-dashed border-gray-300 dark:border-slate-700 p-6 sm:p-10 text-center min-h-[380px] flex items-center justify-center bg-white dark:bg-surface-cardDark">
            {previewUrl ? (
              <div className="space-y-4 w-full flex flex-col items-center">
                <img src={previewUrl} alt="Exterior preview" className="max-h-[350px] rounded-2xl object-contain shadow-lg" />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/70 hover:bg-black text-white">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Change Photo</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">Upload house or building exterior photo</p>
                  <p className="text-xs text-gray-400 mt-1">JPG, PNG, WebP up to 10MB</p>
                </div>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}
          </div>
        </div>

        {/* Options Container */}
        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-6 shadow-xl">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              1. Architectural Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {houseStyles.map(s => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => setHouseStyle(s.id)}
                  className={`p-3 rounded-xl text-left border transition-all ${
                    houseStyle === s.id
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-300'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{s.label}</span>
                    {houseStyle === s.id && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              2. Lighting & Atmosphere
            </label>
            <div className="grid grid-cols-2 gap-2">
              {environments.map(env => (
                <button
                  type="button"
                  key={env}
                  onClick={() => setEnvironment(env)}
                  className={`p-2.5 rounded-xl text-xs font-semibold transition-all ${
                    environment === env
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200'
                  }`}
                >
                  {env}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              3. Custom Prompt (Optional)
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Limestone wall panels, manicured Japanese garden, dark bronze fixtures"
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold shadow-xl shadow-emerald-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Submitting...' : 'Generate Exterior Transformation'}</span>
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
