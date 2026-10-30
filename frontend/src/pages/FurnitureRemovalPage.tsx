import React, { useState } from 'react';
import { Upload, Wand2, Sparkles, Eraser, Check } from 'lucide-react';
import { api } from '../lib/api';
import { CanvasMasker } from '../components/CanvasMasker';
import { JobProgressModal } from '../components/JobProgressModal';

export const FurnitureRemovalPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [maskBlob, setMaskBlob] = useState<Blob | null>(null);
  const [mode, setMode] = useState<string>('clean_erase');
  const [replacementPrompt, setReplacementPrompt] = useState<string>('');
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file));
      setMaskBlob(null);
      setError(null);
    }
  };

  const handleMaskReady = (blob: Blob) => {
    setMaskBlob(blob);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please upload a room image first');
      return;
    }
    if (!maskBlob) {
      setError('Please brush over the furniture or objects you want to erase');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('mask', maskBlob, 'mask.png');
      formData.append('mode', mode);
      if (mode === 'replace') {
        const promptToUse = replacementPrompt.trim() || 'Modern Scandinavian Sofa';
        formData.append('replacement_prompt', promptToUse);
      }

      const job = await api.removeObject(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit inpainting erasure task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400">
          <Wand2 className="w-3.5 h-3.5" />
          <span>Magic Wand Inpainting</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          Remove Furniture & Objects AI
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Erase unwanted furniture, fixtures, decor clutter, or cables. Brush over any object to trigger neural texture synthesis, restoring clean floors and bare walls.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {!imagePreview ? (
        <div className="rounded-3xl border-2 border-dashed border-gray-300 dark:border-slate-700 p-12 text-center bg-white dark:bg-surface-cardDark max-w-2xl mx-auto">
          <label className="cursor-pointer flex flex-col items-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 dark:bg-slate-800 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Upload className="w-7 h-7" />
            </div>
            <div>
              <p className="font-bold text-gray-900 dark:text-white">Upload room photo to edit</p>
              <p className="text-xs text-gray-400 mt-1">Supports JPG, PNG, WebP up to 10MB</p>
            </div>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Canvas Painting Left Column */}
          <div className="lg:col-span-8 space-y-4">
            <CanvasMasker imageSrc={imagePreview} onMaskReady={handleMaskReady} />
            <div className="flex justify-between items-center text-xs text-gray-400">
              <span>Original Photo Loaded</span>
              <label className="cursor-pointer text-brand-600 hover:underline">
                Upload Different Image
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            </div>
          </div>

          {/* Action Settings Right Column */}
          <div className="lg:col-span-4 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-6 shadow-xl">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                Erasure Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('clean_erase')}
                  className={`p-3 rounded-xl text-left border text-xs font-semibold ${
                    mode === 'clean_erase'
                      ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/40 text-purple-600'
                      : 'border-gray-200 dark:border-slate-800'
                  }`}
                >
                  <Eraser className="w-4 h-4 mb-1" />
                  Clean Erase
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('replace');
                    if (!replacementPrompt) setReplacementPrompt('Modern Scandinavian Sofa');
                  }}
                  className={`p-3 rounded-xl text-left border text-xs font-semibold ${
                    mode === 'replace'
                      ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/40 text-purple-600'
                      : 'border-gray-200 dark:border-slate-800'
                  }`}
                >
                  <Sparkles className="w-4 h-4 mb-1" />
                  Replace
                </button>
              </div>
            </div>

            {mode === 'replace' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1">
                    Replacement Object Prompt
                  </label>
                  <input
                    type="text"
                    value={replacementPrompt}
                    onChange={(e) => setReplacementPrompt(e.target.value)}
                    placeholder="e.g. Modern Scandinavian Sofa"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-900 focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Modern Scandinavian Sofa',
                    'Scandinavian Armchair',
                    'Minimalist Coffee Table',
                    'Indoor Fiddle Leaf Plant'
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setReplacementPrompt(preset)}
                      className="px-2.5 py-1 text-xs rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors border border-purple-200/50 dark:border-purple-800/50"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || !maskBlob}
              className="w-full py-4 rounded-2xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-semibold shadow-xl shadow-purple-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              {mode === 'replace' ? <Sparkles className="w-5 h-5" /> : <Wand2 className="w-5 h-5" />}
              <span>
                {loading
                  ? 'Processing AI...'
                  : mode === 'replace'
                  ? 'Replace Furniture with AI'
                  : 'Erase Highlighted Objects'}
              </span>
            </button>
          </div>
        </div>
      )}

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
