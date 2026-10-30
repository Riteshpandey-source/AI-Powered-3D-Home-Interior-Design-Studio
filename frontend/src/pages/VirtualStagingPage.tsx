import React, { useState } from 'react';
import { Upload, Layers, Sparkles, Check } from 'lucide-react';
import { api } from '../lib/api';
import { JobProgressModal } from '../components/JobProgressModal';

export const VirtualStagingPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [roomType, setRoomType] = useState<string>('Open Living Area');
  const [stagingPackage, setStagingPackage] = useState<string>('Luxury Contemporary');
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const packages = [
    { id: 'Luxury Contemporary', label: 'Luxury Contemporary', desc: 'Low-profile sectional, marble coffee table, abstract oversized canvas' },
    { id: 'Scandinavian Minimal', label: 'Nordic Clean', desc: 'Light ash dining set, natural wool rug, pendant lighting' },
    { id: 'Modern Executive', label: 'Executive Workspace', desc: 'Ergonomic leather chair, solid walnut desk, curated bookshelves' },
    { id: 'Cozy Family', label: 'Warm Family Home', desc: 'Plush sectional, woven baskets, warm layered textures' }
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
      setError('Please upload an empty room photo');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('room_type', roomType);
      formData.append('style', stagingPackage);
      formData.append('prompt', `Virtually staged with ${stagingPackage} designer furniture package`);
      formData.append('strength', '0.7');

      const job = await api.redesignRoom(formData);
      setActiveJobId(job.id);
    } catch (err: any) {
      setError(err.message || 'Failed to submit virtual staging job');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <Layers className="w-3.5 h-3.5" />
          <span>Real Estate Virtual Staging</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-gray-900 dark:text-white">
          AI Virtual Staging for Empty Spaces
        </h1>
        <p className="text-sm sm:text-base text-gray-500 dark:text-gray-400 max-w-2xl">
          Turn cold, vacant rooms into inviting staged properties for real estate listings. Synthesizes properly scaled furniture, rugs, and decor matched to the room layout.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-600">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <div className="rounded-3xl border-2 border-dashed border-gray-300 dark:border-slate-700 p-8 text-center min-h-[380px] flex items-center justify-center bg-white dark:bg-surface-cardDark">
            {previewUrl ? (
              <div className="space-y-4 w-full flex flex-col items-center">
                <img src={previewUrl} alt="Empty room preview" className="max-h-[350px] rounded-2xl object-contain shadow-lg" />
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-black/70 hover:bg-black text-white">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Change Empty Room Photo</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-slate-800 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">Upload vacant or unfurnished room photo</p>
                  <p className="text-xs text-gray-400 mt-1">Wide-angle real estate photos work best</p>
                </div>
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-gray-200/80 dark:border-slate-800 space-y-6 shadow-xl">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              1. Room Purpose
            </label>
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
            >
              <option value="Open Living Area">Open Living Area</option>
              <option value="Master Bedroom">Master Bedroom</option>
              <option value="Dining Room">Dining Room</option>
              <option value="Home Office">Home Office</option>
              <option value="Kitchen & Breakfast Nook">Kitchen & Breakfast Nook</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
              2. Furniture Staging Package
            </label>
            <div className="space-y-2">
              {packages.map(p => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setStagingPackage(p.id)}
                  className={`w-full p-3 rounded-xl text-left border transition-all ${
                    stagingPackage === p.id
                      ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                      : 'border-gray-200 dark:border-slate-800 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{p.label}</span>
                    {stagingPackage === p.id && <Check className="w-3.5 h-3.5 text-amber-600" />}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{p.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="w-full py-4 rounded-2xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold shadow-xl shadow-amber-500/25 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>{loading ? 'Submitting...' : 'Stage Vacant Room'}</span>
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
