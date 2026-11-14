import React, { useEffect, useState } from 'react';
import {
  CheckCircle2, AlertCircle, Loader2, Download, X, Sparkles,
  ShieldCheck, Layers, History, Wand2, RefreshCw, CornerUpLeft,
  Palette, Plus, Trash2, Sliders, ArrowRight
} from 'lucide-react';
import { api, getStorageUrl } from '../lib/api';
import { BeforeAfterSlider } from './BeforeAfterSlider';

interface JobProgressModalProps {
  jobId: string;
  onClose: () => void;
  originalImagePreview?: string;
  onJobCompleted?: (job: any) => void;
}

interface DesignVersion {
  version_id: string;
  version_index: number;
  version_label: string;
  parent_version_id?: string;
  edit_instruction?: string;
  edit_type?: string;
  image_url?: string;
  original_image_url?: string;
  provider?: string;
  status: string;
  created_at: string;
  quality?: string;
}

export const JobProgressModal: React.FC<JobProgressModalProps> = ({
  jobId,
  onClose,
  originalImagePreview,
  onJobCompleted
}) => {
  const [activeJobId, setActiveJobId] = useState<string>(jobId);
  const [job, setJob] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Version History State
  const [versions, setVersions] = useState<DesignVersion[]>([]);
  const [selectedVersionId, setSelectedVersionId] = useState<string>(jobId);

  // Design Editing State
  const [showEditPanel, setShowEditPanel] = useState<boolean>(true);
  const [editInstruction, setEditInstruction] = useState<string>('');
  const [selectedQuickEdit, setSelectedQuickEdit] = useState<string>('custom');
  const [editStrength, setEditStrength] = useState<number>(0.60);
  const [editQuality, setEditQuality] = useState<string>('standard');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState<boolean>(false);

  const quickEditOptions = [
    { id: 'add_furniture', label: '+ Add Furniture', prompt: 'Add a stylish piece of furniture (e.g. bookshelf, accent chair) without modifying existing items.' },
    { id: 'remove_furniture', label: '- Remove Furniture', prompt: 'Remove cluttered items and open up clean floor space.' },
    { id: 'replace_furniture', label: '⟲ Replace Furniture', prompt: 'Replace the bed / sofa / wardrobe with a modern minimalist design.' },
    { id: 'furniture_color', label: '🎨 Change Furniture Colour', prompt: 'Change the bed / sofa colour to pastel blue while keeping everything else unchanged.' },
    { id: 'wall_color', label: '🖌️ Change Wall Colour', prompt: 'Repaint walls with a warm greige lime-plaster finish while keeping trim and furniture.' },
    { id: 'flooring', label: '🪵 Change Flooring', prompt: 'Replace flooring with wide-plank European blonde white oak hardwood.' },
    { id: 'lighting', label: '💡 Change Lighting', prompt: 'Upgrade lighting to warm 2700K recessed architectural cove lighting and designer pendant.' },
    { id: 'curtains', label: '🪟 Change Curtains', prompt: 'Replace window coverings with airy floor-to-ceiling sheer linen drapes.' },
    { id: 'materials', label: '🧱 Change Materials', prompt: 'Upgrade room materials to Calacatta marble, brushed brass accents, and fluted timber.' },
    { id: 'style', label: '✨ Change Interior Style', prompt: 'Re-style room aesthetic to Scandinavian Japandi while preserving the furniture layout.' },
    { id: 'decor', label: '🌿 Add Decorations', prompt: 'Add curated framed abstract canvas art, indoor potted fiddle leaf fig plant, and plush cushions.' },
  ];

  // Poll job status
  useEffect(() => {
    let intervalId: any = null;

    const pollJob = async () => {
      try {
        const data = await api.getJob(activeJobId);
        setJob(data);

        if (data.status === 'completed') {
          clearInterval(intervalId);
          if (onJobCompleted) onJobCompleted(data);
          loadVersions(activeJobId);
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
    intervalId = setInterval(pollJob, 1800);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeJobId]);

  // Load versions
  const loadVersions = async (currentId: string) => {
    try {
      const res = await api.getDesignVersions(currentId);
      if (res && res.versions && res.versions.length > 0) {
        setVersions(res.versions);
        setSelectedVersionId(currentId);
      }
    } catch (e) {
      console.warn('Could not load design versions:', e);
    }
  };

  const getPublicUrl = (storagePath?: string) => {
    return getStorageUrl(storagePath);
  };

  // Quick edit chip click
  const handleQuickEditSelect = (option: typeof quickEditOptions[0]) => {
    setSelectedQuickEdit(option.id);
    setEditInstruction(option.prompt);
  };

  // Submit AI Design Edit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editInstruction.trim()) return;

    try {
      setIsSubmittingEdit(true);
      setError(null);

      const formData = new FormData();
      formData.append('parent_job_id', selectedVersionId);
      formData.append('instruction', editInstruction.trim());
      formData.append('edit_type', selectedQuickEdit);
      formData.append('strength', editStrength.toString());
      formData.append('quality', editQuality);

      const newJob = await api.editDesign(formData);
      setActiveJobId(newJob.id);
      setSelectedVersionId(newJob.id);
      setJob(newJob);
      setEditInstruction('');
      setIsSubmittingEdit(false);
    } catch (err: any) {
      setIsSubmittingEdit(false);
      setError(err.message || 'Failed to submit design edit');
    }
  };

  // Restore previous version
  const handleRestoreVersion = (ver: DesignVersion) => {
    setSelectedVersionId(ver.version_id);
    // Find job details
    if (ver.version_id === job?.id) return;
    // Set active
    setActiveJobId(ver.version_id);
  };

  const currentDisplayImage = () => {
    const activeVer = versions.find(v => v.version_id === selectedVersionId);
    if (activeVer && activeVer.image_url) {
      return getPublicUrl(activeVer.image_url);
    }
    return getPublicUrl(job?.output_image_path);
  };

  const selectedVerObj = versions.find(v => v.version_id === selectedVersionId);
  const currentVersionNum = selectedVerObj?.version_index || job?.parameters?.version_index || 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[94vh] flex flex-col rounded-3xl glass-card border border-white/20 shadow-2xl p-5 sm:p-7 overflow-hidden bg-white/95 dark:bg-slate-900/95">
        
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors z-20"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4 shrink-0">
          <div className="p-2.5 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg sm:text-xl font-bold font-display text-gray-900 dark:text-white">
                AI Design Studio & Refinement
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                Version {currentVersionNum}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Task: <code className="text-brand-600 dark:text-brand-400">{activeJobId.slice(0, 8)}</code>
              {selectedVerObj?.edit_instruction && (
                <span className="ml-2 text-gray-600 dark:text-gray-300 italic">
                  — "{selectedVerObj.edit_instruction.slice(0, 45)}..."
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Scrollable Main Area */}
        <div className="flex-1 overflow-y-auto space-y-5 pr-1">

          {/* State 1: Processing / Queued */}
          {(!job || job.status === 'queued' || job.status === 'processing') && (
            <div className="flex flex-col items-center justify-center py-12 space-y-6">
              <div className="relative">
                <Loader2 className="w-16 h-16 text-brand-600 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-brand-600">
                  {job?.progress_pct || 20}%
                </div>
              </div>

              <div className="text-center space-y-2 max-w-sm">
                <h4 className="text-base font-semibold text-gray-900 dark:text-white">
                  {job?.task_type === 'edit_design'
                    ? 'Executing Semantic Design Refinement...'
                    : job?.status === 'queued' ? 'Queued in AI Synthesis Engine...' : 'Generating Photorealistic Renders...'}
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {job?.task_type === 'edit_design'
                    ? 'Applying natural language modifications while preserving room architecture & geometry.'
                    : 'Synthesizing furniture, architectural materials, and balanced daylighting.'}
                </p>
              </div>

              {/* Progress Bar */}
              <div className="w-full max-w-md bg-gray-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${job?.progress_pct || 25}%` }}
                />
              </div>
            </div>
          )}

          {/* State 2: Error Banner */}
          {error && (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-red-800 dark:text-red-300">Design Generation Issue</h4>
                <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          {/* State 3: Completed Design View */}
          {job?.status === 'completed' && (
            <>
              {/* Version History Navigation Ribbon */}
              {versions.length > 0 && (
                <div className="p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700/60">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200/60 dark:border-slate-700/60">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300">
                      <History className="w-3.5 h-3.5 text-brand-600" />
                      <span>Design Version History ({versions.length} versions)</span>
                    </div>
                    <span className="text-[11px] text-gray-500">Click any version to preview or restore</span>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {versions.map((ver) => {
                      const isActive = ver.version_id === selectedVersionId;
                      return (
                        <button
                          key={ver.version_id}
                          type="button"
                          onClick={() => setSelectedVersionId(ver.version_id)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium shrink-0 transition-all ${
                            isActive
                              ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20 scale-[1.02]'
                              : 'bg-white dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-600 border border-gray-200 dark:border-slate-600'
                          }`}
                        >
                          <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            isActive ? 'bg-white/20 text-white' : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400'
                          }`}>
                            V{ver.version_index}
                          </span>
                          <span className="max-w-[130px] truncate text-left">
                            {ver.version_index === 1 ? 'Initial Design' : (ver.edit_instruction || 'Edit Revision')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Before / After Comparison Slider */}
              <div className="rounded-2xl overflow-hidden shadow-md">
                {originalImagePreview && currentDisplayImage() ? (
                  <BeforeAfterSlider
                    beforeImage={originalImagePreview}
                    afterImage={currentDisplayImage()}
                    beforeLabel="Original Room Photo"
                    afterLabel={`Design Version ${currentVersionNum}`}
                    aspectRatio="aspect-[16/10]"
                  />
                ) : currentDisplayImage() ? (
                  <div className="relative aspect-[16/10] overflow-hidden bg-black">
                    <img
                      src={currentDisplayImage()}
                      alt="Current Design Version"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : null}
              </div>

              {/* Architectural & Generation Metadata Card */}
              <div className="rounded-2xl p-3.5 bg-gray-50/80 dark:bg-slate-900/80 border border-gray-200/80 dark:border-slate-800 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200/60 dark:border-slate-800/80 pb-2">
                  <div className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 font-semibold">
                    <Layers className="w-3.5 h-3.5 text-brand-500" />
                    <span>Active Provider:</span>
                    <span className="font-bold text-gray-900 dark:text-white px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                      {selectedVerObj?.provider || job.parameters?.provider || job.provider || 'Pollinations AI (Flux Semantic Refinement)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{job.parameters?.architectural_preservation || 'Unchanged Geometry & Furniture Anchored'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-0.5 text-[11px]">
                  <div>
                    <span className="text-gray-400 block">Room Envelope</span>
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
                    <span className="text-gray-400 block">Quality Mode</span>
                    <span className="font-semibold text-brand-600 dark:text-brand-400 uppercase">
                      {selectedVerObj?.quality || job.parameters?.quality || 'Standard'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400 block">Resolution</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                      {job.parameters?.output_resolution || 'Native Aspect Ratio'}
                    </span>
                  </div>
                </div>
              </div>

              {/* SECTION: EDIT WITH AI (NATURAL LANGUAGE DESIGN REFINEMENT) */}
              <div className="rounded-3xl p-4 sm:p-5 border-2 border-brand-500/20 bg-gradient-to-b from-brand-50/50 via-white to-transparent dark:from-slate-800/50 dark:via-slate-900 dark:to-transparent space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-brand-500 text-white shadow-md shadow-brand-500/30">
                      <Wand2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                        Edit & Refine This Design with AI
                      </h4>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        Iterate on Version {currentVersionNum} using natural language without re-uploading the original photo.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowEditPanel(!showEditPanel)}
                    className="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline"
                  >
                    {showEditPanel ? 'Hide Controls' : 'Show Controls'}
                  </button>
                </div>

                {showEditPanel && (
                  <form onSubmit={handleEditSubmit} className="space-y-3.5">
                    {/* Quick Edit Options Chips */}
                    <div>
                      <span className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 block mb-1.5">
                        Quick Edit Categories:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {quickEditOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleQuickEditSelect(opt)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                              selectedQuickEdit === opt.id
                                ? 'bg-brand-600 text-white shadow-sm'
                                : 'bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 border border-gray-200/60 dark:border-slate-700'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Natural Language Prompt Input */}
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300 mb-1">
                        Custom Edit Instructions:
                      </label>
                      <textarea
                        rows={3}
                        value={editInstruction}
                        onChange={(e) => setEditInstruction(e.target.value)}
                        placeholder="e.g. Change the bed to pastel blue, add a bookshelf beside the study desk, and replace the wardrobe with white wooden furniture."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-brand-500 outline-none resize-none"
                      />
                    </div>

                    {/* Parameters Row (Strength & Quality) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <div className="flex justify-between text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                          <span>Refinement Strength: {Math.round(editStrength * 100)}%</span>
                          <span className="text-gray-400">{editStrength < 0.5 ? 'Subtle Edit' : editStrength < 0.7 ? 'Balanced Edit' : 'Deep Edit'}</span>
                        </div>
                        <input
                          type="range"
                          min="0.30"
                          max="0.80"
                          step="0.05"
                          value={editStrength}
                          onChange={(e) => setEditStrength(parseFloat(e.target.value))}
                          className="w-full accent-brand-600 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-[11px] font-medium text-gray-600 dark:text-gray-400">Quality:</label>
                        <select
                          value={editQuality}
                          onChange={(e) => setEditQuality(e.target.value)}
                          className="flex-1 px-2.5 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 text-gray-800 dark:text-gray-200"
                        >
                          <option value="standard">Standard (Native 1024px)</option>
                          <option value="professional">Professional 2K</option>
                          <option value="ultra">Ultra 4K</option>
                        </select>
                      </div>
                    </div>

                    {/* Submit Edit Button */}
                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          // Start over from base original image
                          if (versions.length > 0) {
                            setSelectedVersionId(versions[0].version_id);
                            setActiveJobId(versions[0].version_id);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <CornerUpLeft className="w-3.5 h-3.5" />
                        <span>Reset to Version 1</span>
                      </button>

                      <button
                        type="submit"
                        disabled={isSubmittingEdit || !editInstruction.trim()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-brand-500/25 active:scale-95 transition-all"
                      >
                        {isSubmittingEdit ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Queuing Revision...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            <span>Generate Revision (Version {versions.length + 1})</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-100 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            Close Studio
          </button>

          {currentDisplayImage() && (
            <div className="flex items-center gap-2">
              <a
                href={currentDisplayImage()}
                download={`rea_design_v${currentVersionNum}_${activeJobId.slice(0, 8)}.jpg`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 active:scale-95 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Version {currentVersionNum}</span>
              </a>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
