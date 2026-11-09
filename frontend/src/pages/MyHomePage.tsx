import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home,
  Camera,
  Layers,
  FolderOpen,
  Plus,
  Sparkles,
  ArrowRight,
  Maximize2,
  Trash2,
  Clock,
  Compass,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { api } from '../lib/api';
import type { RoomProject } from '../types/room';
import { useAuth } from '../context/AuthContext';

export const MyHomePage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<RoomProject[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // New Project Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('Master Living Room');
  const [newMethod, setNewMethod] = useState<'capture' | 'floorplan'>('capture');
  const [creating, setCreating] = useState<boolean>(false);

  // Fetch user projects
  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      if (isAuthenticated) {
        const res = await api.listRooms();
        if (res && res.projects) {
          setProjects(res.projects);
        }
      } else {
        // Sample architectural projects for guest demo
        setProjects([
          {
            id: 101,
            user_id: 1,
            title: 'Nordic Minimalist Living Space',
            description: '6-photo camera reconstruction with oak floors and bouclé seating',
            category: 'my_home',
            thumbnail_url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80',
            room_data: {
              status: 'styled',
              input_method: 'capture',
              dimensions: { width: 5.4, length: 6.8, height: 2.8, unit: 'meters' },
              walls: [],
              openings: [],
              materials: { wall_color: '#F5EFE6', floor_type: 'luxury_oak', ceiling_type: 'recessed_warm' },
              furniture: [],
              lighting: { ambient_intensity: 0.8, daylight_intensity: 1.1, recessed_warm: true, color_temperature: '#FFF5E4' },
              capture_photos: {},
              styling_prompts: [],
              snapshots: [
                { id: '1', title: 'Entrance View', url: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80', resolution: '1920x1080' }
              ]
            },
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        ]);
      }
    } catch (err: any) {
      console.warn('Load projects error:', err);
      setError(err.message || 'Could not load your saved room projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [isAuthenticated]);

  const handleCreateNewProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const project = await api.createRoom({
        title: newTitle.trim() || 'My 3D Room',
        input_method: newMethod
      });
      navigate(`/my-home/studio/${project.id}?mode=${newMethod}`);
    } catch (err: any) {
      console.error('Create room error:', err);
      alert(err.message || 'Failed to create room project');
    } finally {
      setCreating(false);
      setIsCreateModalOpen(false);
    }
  };

  const handleDeleteProject = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this 3D room project?')) return;
    try {
      await api.deleteRoom(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err.message || 'Failed to delete room');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Hero Banner Header */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#800020]/10 text-[#800020] dark:text-[#f5d77c] text-xs font-semibold uppercase tracking-wider border border-[#d4af37]/35 shadow-sm">
          <Home className="w-3.5 h-3.5" />
          <span>My Home &bull; 3D AI Architectural Interior Studio</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="font-serif font-extrabold text-3xl sm:text-4xl md:text-5xl text-[#140a0c] dark:text-[#f6efe0] tracking-tight">
              Design Your Real Home in 3D
            </h1>
            <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 max-w-2xl mt-2 leading-relaxed font-sans">
              Reconstruct your physical rooms into an interactive, photorealistic 3D environment using guided smartphone photography or 2D floor plans. Restyle with generative AI prompts, inspect from every angle, and export 4K views.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="self-start md:self-auto px-6 py-3.5 rounded-full bg-[#800020] hover:bg-[#68001a] text-white font-serif font-bold text-sm shadow-xl shadow-[#800020]/30 hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5"
          >
            <Plus className="w-4 h-4 text-[#f5d77c]" />
            <span>Start New Design</span>
          </button>
        </div>
      </div>

      {/* 4 Primary Navigation Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Card 1: Capture My Room */}
        <div
          onClick={() => {
            setNewTitle('Camera Room Capture');
            setNewMethod('capture');
            setIsCreateModalOpen(true);
          }}
          className="group cursor-pointer p-6 rounded-3xl glass-card border border-[#d4af37]/35 hover:border-[#800020] dark:hover:border-[#f5d77c] shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#800020]/10 text-[#800020] dark:text-[#f5d77c] flex items-center justify-center border border-[#d4af37]/30 group-hover:bg-[#800020] group-hover:text-white transition-colors">
              <Camera className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-[#140a0c] dark:text-[#f6efe0] group-hover:text-[#800020] dark:group-hover:text-[#f5d77c] transition-colors">
                Capture My Room
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                6-step smartphone camera wizard. Captures floor, ceiling, and all 4 walls with live orientation guides and quality inspection.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-serif font-bold text-[#800020] dark:text-[#f5d77c]">
            <span>Begin Guided Capture</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Card 2: Upload Floor Plan */}
        <div
          onClick={() => {
            setNewTitle('Blueprint Floor Plan');
            setNewMethod('floorplan');
            setIsCreateModalOpen(true);
          }}
          className="group cursor-pointer p-6 rounded-3xl glass-card border border-[#d4af37]/35 hover:border-[#800020] dark:hover:border-[#f5d77c] shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-500/30 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Layers className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-[#140a0c] dark:text-[#f6efe0] group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Upload Floor Plan
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                Ingest 2D CAD, PNG, JPG, or PDF blueprints. Detects walls, doors, windows, and applies known metric scale calibration.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-serif font-bold text-indigo-600 dark:text-indigo-400">
            <span>Upload Blueprint</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Card 3: My Saved Designs */}
        <div
          onClick={() => {
            const element = document.getElementById('saved-designs-section');
            if (element) element.scrollIntoView({ behavior: 'smooth' });
          }}
          className="group cursor-pointer p-6 rounded-3xl glass-card border border-[#d4af37]/35 hover:border-[#800020] dark:hover:border-[#f5d77c] shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <FolderOpen className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-[#140a0c] dark:text-[#f6efe0] group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                My Saved Designs
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                Reopen and continue editing your existing room projects. Access saved 3D geometry, furniture setups, and exported snapshots.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-serif font-bold text-amber-600 dark:text-amber-400">
            <span>{projects.length} Saved Projects</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Card 4: Start New Design */}
        <div
          onClick={() => setIsCreateModalOpen(true)}
          className="group cursor-pointer p-6 rounded-3xl glass-card border border-[#d4af37]/35 hover:border-[#800020] dark:hover:border-[#f5d77c] shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#d4af37]/15 text-[#b8860b] dark:text-[#f5d77c] flex items-center justify-center border border-[#d4af37]/30 group-hover:bg-[#d4af37] group-hover:text-[#140a0c] transition-colors">
              <Sparkles className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-[#140a0c] dark:text-[#f6efe0] group-hover:text-[#800020] dark:group-hover:text-[#f5d77c] transition-colors">
                Start New Design
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                Create a customized empty 3D room with custom dimensions, material presets, and instant interactive 360° inspection.
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-serif font-bold text-[#b8860b] dark:text-[#f5d77c]">
            <span>Launch 3D Studio</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Saved Projects Section */}
      <div id="saved-designs-section" className="space-y-6 pt-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="font-serif font-bold text-2xl text-[#140a0c] dark:text-[#f6efe0]">
              My Saved Room Projects
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Pick up right where you left off or export architectural viewpoints
            </p>
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-3xl bg-white/5 animate-pulse border border-white/10" />
            ))}
          </div>
        ) : projects.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((proj) => {
              const dims = proj.room_data?.dimensions || { width: 5.4, length: 6.8, height: 2.8 };
              const snapshotCount = proj.room_data?.snapshots?.length || 0;
              const styleCount = proj.room_data?.styling_prompts?.length || 0;

              return (
                <div
                  key={proj.id}
                  onClick={() => navigate(`/my-home/studio/${proj.id}`)}
                  className="group cursor-pointer rounded-3xl overflow-hidden glass-card border border-[#d4af37]/30 hover:border-[#800020] dark:hover:border-[#f5d77c] shadow-lg hover:shadow-2xl transition-all duration-300 flex flex-col justify-between"
                >
                  {/* Thumbnail */}
                  <div className="relative aspect-[16/10] bg-black/60 overflow-hidden">
                    <img
                      src={proj.thumbnail_url || 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80'}
                      alt={proj.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-bold text-[#f5d77c] border border-[#d4af37]/30">
                      {dims.width}m × {dims.length}m &bull; {dims.height}m Height
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteProject(proj.id, e)}
                      title="Delete Project"
                      className="absolute top-3 right-3 p-1.5 rounded-full bg-black/60 hover:bg-red-600 text-white transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    <h3 className="font-serif font-bold text-lg text-[#140a0c] dark:text-[#f6efe0] group-hover:text-[#800020] dark:group-hover:text-[#f5d77c] transition-colors truncate">
                      {proj.title}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                      {proj.description || 'Full interactive 3D room environment'}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-white/10 text-[11px] text-gray-400">
                      <span>{snapshotCount} Snapshots &bull; {styleCount} AI Styles</span>
                      <span className="font-serif font-bold text-[#800020] dark:text-[#f5d77c] flex items-center gap-1">
                        Open Studio &rarr;
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-12 rounded-3xl glass-card border border-dashed border-[#d4af37]/40 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#800020]/10 text-[#800020] dark:text-[#f5d77c] mx-auto flex items-center justify-center border border-[#d4af37]/30">
              <Compass className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-xl text-[#140a0c] dark:text-[#f6efe0]">
                No Saved Room Projects Yet
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
                Begin by capturing your room with your smartphone camera or uploading a 2D floor plan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-6 py-3 rounded-full bg-[#800020] text-white font-serif font-bold text-xs shadow-lg hover:scale-105 transition-all"
            >
              Start Your First Room
            </button>
          </div>
        )}
      </div>

      {/* Create New Project Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-3xl glass-card p-6 sm:p-8 border border-[#d4af37]/40 shadow-2xl space-y-6">
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-2xl text-gray-900 dark:text-white">
                Create New 3D Room Project
              </h3>
              <p className="text-xs text-gray-400">
                Choose how you would like to construct your room layout
              </p>
            </div>

            <form onSubmit={handleCreateNewProject} className="space-y-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Room Project Name
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Master Bedroom, Open Concept Living"
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-black/40 text-sm font-semibold"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Room Input Method
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setNewMethod('capture')}
                    className={`p-4 rounded-2xl border text-left space-y-2 transition-all ${
                      newMethod === 'capture'
                        ? 'border-[#800020] dark:border-[#f5d77c] bg-[#800020]/10 dark:bg-[#d4af37]/15'
                        : 'border-gray-200 dark:border-white/10 opacity-70'
                    }`}
                  >
                    <Camera className="w-6 h-6 text-[#d4af37]" />
                    <div>
                      <div className="font-serif font-bold text-sm text-[#140a0c] dark:text-white">
                        Camera Capture
                      </div>
                      <div className="text-[11px] text-gray-400">
                        6-photo guided walk
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewMethod('floorplan')}
                    className={`p-4 rounded-2xl border text-left space-y-2 transition-all ${
                      newMethod === 'floorplan'
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-gray-200 dark:border-white/10 opacity-70'
                    }`}
                  >
                    <Layers className="w-6 h-6 text-indigo-400" />
                    <div>
                      <div className="font-serif font-bold text-sm text-[#140a0c] dark:text-white">
                        Floor Plan CAD
                      </div>
                      <div className="text-[11px] text-gray-400">
                        Upload PNG/PDF
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-6 py-3 rounded-full bg-[#800020] hover:bg-[#68001a] text-white font-serif font-bold text-xs shadow-lg hover:scale-105 transition-all"
                >
                  {creating ? 'Creating...' : 'Continue to Studio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
