import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderPlus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Download,
  Trash2,
  Sparkles,
  Home,
  Compass,
  Wand2,
  Layers,
  Box,
  Maximize2
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'projects' | 'jobs'>('jobs');
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectCategory, setNewProjectCategory] = useState('interior');
  const [creatingProject, setCreatingProject] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [projectsData, jobsData] = await Promise.all([
        api.getProjects().catch(() => ({ projects: [] })),
        api.getUserJobs().catch(() => ({ jobs: [] }))
      ]);
      setProjects(projectsData.projects || []);
      setJobs(jobsData.jobs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim()) return;

    try {
      await api.createProject({
        title: newProjectTitle.trim(),
        category: newProjectCategory
      });
      setNewProjectTitle('');
      setCreatingProject(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to create project');
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await api.deleteProject(id);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete project');
    }
  };

  const getPublicUrl = (storagePath?: string) => {
    if (!storagePath) return '';
    if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) return storagePath;
    const normalized = storagePath.replace(/\\/g, '/');
    const parts = normalized.split('storage/');
    if (parts.length > 1) {
      return `http://localhost:8000/storage/${parts[1]}`;
    }
    return `http://localhost:8000/storage/${normalized}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Welcome Banner */}
      <div className="p-8 rounded-3xl glass-card border border-gray-200/80 dark:border-slate-800 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-gray-900 dark:text-white">
            Architect Studio Dashboard
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Welcome back, <span className="font-semibold text-brand-600 dark:text-brand-400">{user?.full_name || user?.email}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/tools/interior-ai"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-md active:scale-95 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>New Generation</span>
          </Link>
          <button
            type="button"
            onClick={() => setCreatingProject(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 text-xs font-semibold text-gray-700 dark:text-gray-200 transition-colors"
          >
            <FolderPlus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* New Project Modal */}
      {creatingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 rounded-2xl glass-card border border-gray-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-lg text-gray-900 dark:text-white">Create New Design Project</h3>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Project title (e.g. Tribeca Penthouse)"
                value={newProjectTitle}
                onChange={(e) => setNewProjectTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
              <select
                value={newProjectCategory}
                onChange={(e) => setNewProjectCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="interior">Interior Redesign</option>
                <option value="exterior">Exterior Facade</option>
                <option value="staging">Virtual Staging</option>
                <option value="sketch">Sketch & Blueprint</option>
                <option value="3d">3D Assets</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreatingProject(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-gray-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('jobs')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'jobs'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-300'
          }`}
        >
          AI Generation History ({jobs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('projects')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'projects'
              ? 'border-brand-600 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-gray-500 hover:text-gray-800 dark:hover:text-gray-300'
          }`}
        >
          Project Folders ({projects.length})
        </button>
      </div>

      {/* Tab 1: AI Generation History */}
      {activeTab === 'jobs' && (
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="p-12 text-center rounded-3xl glass-card border border-gray-200/80 dark:border-slate-800 space-y-3">
              <Sparkles className="w-10 h-10 text-gray-400 mx-auto" />
              <h3 className="font-bold text-gray-700 dark:text-gray-200">No Generations Yet</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Launch any tool from the AI suite to start transforming interior rooms or facades.
              </p>
              <Link
                to="/tools/interior-ai"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
              >
                Launch Interior AI
              </Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-2xl overflow-hidden glass-card border border-gray-200 dark:border-slate-800 flex flex-col justify-between"
                >
                  {/* Thumbnail / Output */}
                  <div className="relative aspect-[16/10] bg-slate-900 overflow-hidden">
                    {job.output_image_path ? (
                      <img
                        src={getPublicUrl(job.output_image_path)}
                        alt="Output"
                        className="w-full h-full object-cover"
                      />
                    ) : job.input_image_path ? (
                      <img
                        src={getPublicUrl(job.input_image_path)}
                        alt="Input"
                        className="w-full h-full object-cover opacity-60"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
                        No Preview Available
                      </div>
                    )}

                    <div className="absolute top-3 left-3">
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-black/60 text-white backdrop-blur-sm">
                        {job.task_type.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded flex items-center gap-1 ${
                          job.status === 'completed'
                            ? 'bg-emerald-600 text-white'
                            : job.status === 'processing'
                            ? 'bg-amber-600 text-white'
                            : job.status === 'failed'
                            ? 'bg-red-600 text-white'
                            : 'bg-gray-600 text-white'
                        }`}
                      >
                        {job.status === 'completed' && <CheckCircle2 className="w-3 h-3" />}
                        {job.status}
                      </span>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4 space-y-3">
                    <div className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(job.created_at).toLocaleString()}</span>
                    </div>

                    {job.parameters && (
                      <div className="text-xs text-gray-600 dark:text-gray-300">
                        {job.parameters.style && <div><strong>Style:</strong> {job.parameters.style}</div>}
                        {job.parameters.room_type && <div><strong>Room:</strong> {job.parameters.room_type}</div>}
                      </div>
                    )}

                    {job.output_image_path && (
                      <a
                        href={getPublicUrl(job.output_image_path)}
                        download={`render_${job.id.slice(0, 8)}.png`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 hover:bg-brand-100 text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Result</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Projects */}
      {activeTab === 'projects' && (
        <div className="space-y-4">
          {projects.length === 0 ? (
            <div className="p-12 text-center rounded-3xl glass-card border border-gray-200/80 dark:border-slate-800 space-y-3">
              <FolderPlus className="w-10 h-10 text-gray-400 mx-auto" />
              <h3 className="font-bold text-gray-700 dark:text-gray-200">No Projects Yet</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                Organize your renders by client, floor, or property address.
              </p>
              <button
                type="button"
                onClick={() => setCreatingProject(true)}
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold"
              >
                Create First Project
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="p-5 rounded-2xl glass-card border border-gray-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                      {project.category}
                    </span>
                    <h3 className="font-display font-bold text-lg text-gray-900 dark:text-white">
                      {project.title}
                    </h3>
                    {project.description && (
                      <p className="text-xs text-gray-500 line-clamp-2">{project.description}</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-slate-800 text-xs text-gray-400">
                    <span>{new Date(project.created_at).toLocaleDateString()}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(project.id)}
                      className="text-red-500 hover:text-red-700 p-1"
                      title="Delete project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
