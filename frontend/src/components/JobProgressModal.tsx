import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2, Download, X, Sparkles, ShieldCheck, Layers, Eye } from 'lucide-react';
import { api, getStorageUrl } from '../lib/api';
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
    return getStorageUrl(storagePath);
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

            {/* Architecture, Provider & Resolution Metrics Card */}
            <div className="rounded-2xl p-4 bg-gray-50/80 dark:bg-slate-900/80 border border-gray-200/80 dark:border-slate-800 text-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200/60 dark:border-slate-800/80 pb-2">
                <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 font-semibold">
                  <Layers className="w-3.5 h-3.5 text-brand-500" />
                  <span>Generating Provider:</span>
                  <span className="font-bold text-gray-900 dark:text-white px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                    {job.parameters?.provider || job.provider || 'Architectural CV Img2Img Engine'}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{job.parameters?.architectural_preservation || 'Structural Geometry Anchored'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5 text-[11px]">
                <div>
                  <span className="text-gray-400 block">Target Room</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {job.parameters?.room_type || 'Living Room'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Aesthetic Style</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {job.parameters?.style || 'Modern Minimalist'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Quality Tier</span>
                  <span className="font-semibold text-brand-600 dark:text-brand-400 uppercase">
                    {job.parameters?.quality || 'Standard'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400 block">Output Resolution</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">
                    {job.parameters?.output_resolution || 'Native Aspect Ratio'}
                  </span>
                </div>
              </div>
            </div>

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
                  download={`rea_${(job.parameters?.room_type || 'room').toLowerCase().replace(/\s+/g, '_')}_${job.id.slice(0, 8)}.jpg`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-lg shadow-brand-500/20 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Render ({job.parameters?.quality === 'ultra' ? '4K Ultra' : job.parameters?.quality === 'professional' ? '2K Pro' : 'HD'})</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
