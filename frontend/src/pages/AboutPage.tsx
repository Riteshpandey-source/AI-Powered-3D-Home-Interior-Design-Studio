import React from 'react';
import { Sparkles, Cpu, Layers, ShieldCheck, Heart, Award, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPage: React.FC = () => {
  return (
    <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 text-xs font-semibold uppercase tracking-wider mb-4 border border-brand-200 dark:border-brand-900/50">
          <Sparkles className="w-3.5 h-3.5" />
          Our Mission & Architecture
        </div>
        <h1 className="text-4xl sm:text-5xl font-display font-extrabold text-gray-900 dark:text-white tracking-tight">
          Empowering Designers with Open-Source AI
        </h1>
        <p className="mt-4 text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
          Cherry Gold Interiors is engineered from the ground up to give architects, interior designers, and real estate professionals enterprise-grade generative design tools without prohibitive per-generation fees or vendor lock-in.
        </p>
      </div>

      {/* Core Principles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        <div className="glass-card p-6 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4">
            <Cpu className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Self-Hosted Freedom</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            Eliminates recurring API subscription traps by relying solely on verified, open-weights models (Apache 2.0, MIT, CreativeML) deployable directly onto standard cloud servers.
          </p>
        </div>

        <div className="glass-card p-6 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-4">
            <Layers className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Modular Pipeline</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            From precision canvas inpainting with LaMa, to 4K super-resolution upscaling and ControlNet CAD sketch rendering, each stage is isolated and verifiable.
          </p>
        </div>

        <div className="glass-card p-6 rounded-2xl border border-gray-200/80 dark:border-slate-800">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Private & Confidential</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            Your client floor plans, residential photography, and intellectual property remain inside your own infrastructure. No third-party data harvesting.
          </p>
        </div>
      </div>

      {/* Tech Breakdown Banner */}
      <div className="glass-card p-8 rounded-3xl border border-brand-500/20 bg-gradient-to-br from-brand-500/5 via-purple-500/5 to-transparent mb-16">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Engineered for Performance</h2>
        <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
          <p>
            Unlike typical AI wrappers that forward user inputs directly to expensive closed APIs, Cherry Gold Interiors implements an optimized asynchronous queue with FastAPI, background job tracking, client-side Three.js interactive 3D rendering, and lightweight ONNX/PyTorch model runners.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-gray-200 dark:border-slate-800">
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-base">LaMa ONNX</div>
              <div className="text-xs text-gray-500">Fast Inpainting</div>
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-base">Real-ESRGAN</div>
              <div className="text-xs text-gray-500">Compact Super-Res</div>
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-base">SD 1.5 + LCM</div>
              <div className="text-xs text-gray-500">1-4 Step Inference</div>
            </div>
            <div>
              <div className="font-bold text-gray-900 dark:text-white text-base">Three.js WebGL</div>
              <div className="text-xs text-gray-500">60 FPS 3D Orbit</div>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link
          to="/tools/interior-ai"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-brand-600 text-white font-semibold shadow-lg shadow-brand-500/25 hover:bg-brand-700 transition-all hover:scale-105"
        >
          <span>Try AI Studio Now</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
};
