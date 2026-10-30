import React, { useState } from 'react';
import { Upload, Maximize2, Sparkles, Sliders, Check } from 'lucide-react';
import { api } from '../lib/api';
import { JobProgressModal } from '../components/JobProgressModal';

export const ImageEnhancePage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scaleFactor, setScaleFactor] = useState<number>(2);
  const [denoise, setDenoise] = useState<boolean>(true);
  const [sharpen, setSharpen] = useState<boolean>(true);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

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
      setError('Please upload an image to upscale');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('scale_factor', scaleFactor.toString());
      formData.append('denoise', denoise.toString());
      formData.append('sharpen', sharpen.toString());

      const job = await api.enhanceImage(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit enhancement job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/10 text-teal-600 dark:text-teal-400">
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Resizer AI & Super-Resolution</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          AI Image Upscaler & Detail Enhancer
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Restore fine textures, remove compression artifacts, and upscale architectural renders up to 4K resolution using deep neural reconstruction.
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
                <img src={previewUrl} alt="Preview to upscale" className="max-h-[350px] rounded-2xl object-contain shadow-lg" />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/70 hover:bg-black text-white">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Different Image</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-teal-50 dark:bg-slate-800 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">Upload image to upscale</p>
                  <p className="text-xs text-gray-400 mt-1">Accepts low-res or noisy architectural photos</p>
                </div>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-6 shadow-xl">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              Upscale Multiplier
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[2, 4].map(scale => (
                <button
                  type="button"
                  key={scale}
                  onClick={() => setScaleFactor(scale)}
                  className={`p-4 rounded-2xl border text-center font-display font-extrabold text-xl transition-all ${
                    scaleFactor === scale
                      ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-300 shadow-md'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300'
                  }`}
                >
                  {scale}x Resolution
                  <span className="block text-xs font-normal text-gray-500 dark:text-gray-400 mt-1">
                    {scale === 2 ? 'Fast 2x Super-Resolution' : 'Ultra HD 4x Clarity'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-slate-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800/40">
              <input
                type="checkbox"
                checked={denoise}
                onChange={(e) => setDenoise(e.target.checked)}
                className="w-4 h-4 rounded text-teal-600 accent-teal-600"
              />
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Deep Denoise Filter</div>
                <div className="text-[11px] text-gray-500">Eliminate compression artifacts and sensor grain</div>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-slate-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800/40">
              <input
                type="checkbox"
                checked={sharpen}
                onChange={(e) => setSharpen(e.target.checked)}
                className="w-4 h-4 rounded text-teal-600 accent-teal-600"
              />
              <div>
                <div className="text-xs font-bold text-gray-900 dark:text-white">Architectural Edge Sharpening</div>
                <div className="text-[11px] text-gray-500">Refine window muntins, brickwork, and joinery lines</div>
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-4 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-semibold shadow-xl shadow-teal-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Upscaling Image...' : 'Enhance & Upscale Now'}</span>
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
