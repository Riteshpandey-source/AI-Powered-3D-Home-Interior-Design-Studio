import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, Download, X, Sparkles, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface JobProgressModalProps {
  jobId: string;
  onClose: () => void;
  originalImagePreview?: string;
  onJobCompleted?: (job: any) => void;
}

export const JobProgressModal: React.FC<JobProgressModalProps> = ({
  jobId,
  onClose,
  originalImagePreview,
  onJobCompleted
}) => {
  const [job, setJob] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let intervalId: any = null;

    const pollJob = async () => {
      try {
        const data = await api.getJob(jobId);
        setJob(data);

        if (data.status === 'completed') {
          clearInterval(intervalId);
          if (onJobCompleted) onJobCompleted(data);
        } else if (data.status === 'failed' || data.status === 'cancelled') {
          clearInterval(intervalId);
          setError(data.error_message || 'Job processing failed');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to poll job status');
        clearInterval(intervalId);
      }
    };

    pollJob();
    intervalId = setInterval(pollJob, 1500);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [jobId]);

  const getPublicUrl = (storagePath?: string) => {
    if (!storagePath) return '';
    if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) return storagePath;
    // Normalize windows backslashes
    const normalized = storagePath.replace(/\\/g, '/');
    const parts = normalized.split('storage/');
    if (parts.length > 1) {
      return `http://localhost:8008/storage/${parts[1]}`;
    }
    return `http://localhost:8008/storage/${normalized}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-3xl glass-card border border-white/20 shadow-2xl p-6 sm:p-8 overflow-hidden">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-bold font-display text-gray-900 dark:text-white">
              AI Generation Workflow
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Task ID: <code className="text-brand-600 dark:text-brand-400">{jobId.slice(0, 8)}...</code>
            </p>
          </div>
        </div>

        {/* State 1: Processing / Queued */}
        {(!job || job.status === 'queued' || job.status === 'processing') && (
          <div className="flex flex-col items-center justify-center py-10 space-y-6">
            <div className="relative">
              <Loader2 className="w-16 h-16 text-brand-600 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-brand-600">
                {job?.progress_pct || 15}%
              </div>
            </div>

            <div className="text-center space-y-2 max-w-sm">
              <h4 className="text-base font-semibold text-gray-900 dark:text-white">
                {job?.status === 'queued' ? 'Queued in Worker Pipeline' : 'Neural Model Inference in Progress...'}
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Running CPU-optimized execution. Generating architectural lighting and textures.
              </p>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-brand-600 to-purple-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${job?.progress_pct || 20}%` }}
              />
            </div>
          </div>
        )}

        {/* State 2: Error */}
        {error && (
          <div className="flex flex-col items-center py-8 text-center space-y-4">
            <div className="p-4 rounded-full bg-red-100 dark:bg-red-950/40 text-red-600">
              <AlertCircle className="w-10 h-10" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-gray-900 dark:text-white">Generation Error</h4>
              <p className="text-sm text-red-600 dark:text-red-400 mt-1 max-w-md">{error}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 rounded-xl bg-gray-200 dark:bg-slate-700 text-sm font-semibold text-gray-800 dark:text-gray-200 hover:bg-gray-300"
            >
              Close
            </button>
          </div>
        )}

        {/* State 3: Completed */}
        {job?.status === 'completed' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                <span>Transformation Completed</span>
              </div>
              <span className="text-xs text-gray-400">100% finished</span>
            </div>

            {/* Before / After Slider or Result Preview */}
            {originalImagePreview && job.output_image_path ? (
              <BeforeAfterSlider
                beforeImage={originalImagePreview}
                afterImage={getPublicUrl(job.output_image_path)}
                beforeLabel="Original Input"
                afterLabel="AI Result"
                aspectRatio="aspect-[16/10]"
              />
            ) : job.output_image_path ? (
              <div className="relative rounded-2xl overflow-hidden shadow-lg aspect-[16/10]">
                <img
                  src={getPublicUrl(job.output_image_path)}
                  alt="AI Generated Output"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                Close Window
              </button>

              {job.output_image_path && (
                <a
                  href={getPublicUrl(job.output_image_path)}
                  download={`cherrygold_render_${job.id.slice(0, 8)}.png`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-lg shadow-brand-500/20 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download High-Res Render</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
