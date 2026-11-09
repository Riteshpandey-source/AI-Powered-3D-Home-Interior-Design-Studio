import React from 'react';
import { Check, Cpu, Zap, Shield, Server, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PricingPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <Server className="w-3.5 h-3.5" />
          <span>Transparent Self-Hosted Architecture</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-gray-900 dark:text-white">
          Zero Per-Image Fees. <span className="gradient-text">100% Free Self-Hosting</span>
        </h1>
        <p className="text-base sm:text-lg text-gray-600 dark:text-gray-400">
          Unlike commercial SaaS services that bill $0.10 to $0.50 per render, Cherry Gold Interiors is engineered to run on standard VPS and local hardware with open-source neural models.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {/* Card 1: Community Self-Hosted */}
        <div className="p-8 sm:p-10 cg-card relative flex flex-col justify-between border-2 border-[#C9A84C] shadow-2xl">
          <div className="absolute top-0 right-8 -translate-y-1/2 bg-gradient-to-r from-[#C9A84C] to-[#f5d77c] text-[#0a0804] text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full shadow-md">
            Recommended
          </div>

          <div className="space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#800020] dark:text-[#f5d77c]">
                Self-Hosted VPS (Hostinger)
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="font-display font-bold text-5xl text-[#1A080C] dark:text-[#FFFDF9]">$0</span>
                <span className="font-serif italic text-sm text-[#78643E] dark:text-[#c8b07a]">/ forever (Free & Open Source)</span>
              </div>
              <p className="text-xs text-[#6B5E55] dark:text-[#A89886] mt-2 leading-relaxed">
                Deploy on your Hostinger Ubuntu 22.04 VPS with CPU-optimized inference.
              </p>
            </div>

            <ul className="space-y-3.5 text-sm text-[#6B5E55] dark:text-[#C8B07A]">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>Unlimited Interior & Exterior generations</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>High-speed Object Removal (&lt; 1.5s on CPU)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>Super-resolution 2x & 4x Image Upscaling</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>Three.js WebGL in-browser 3D Model Viewer</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>100% private data stored on your own server</span>
              </li>
            </ul>
          </div>

          <Link
            to="/my-home"
            className="w-full mt-8 py-3.5 cg-btn-gold text-xs font-bold uppercase tracking-wider"
          >
            Start Designing Now
          </Link>
        </div>

        {/* Card 2: GPU Worker (Optional Scale-Out) */}
        <div className="p-8 sm:p-10 cg-card flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#78643E] dark:text-[#A89886]">
                Optional Hardware Scale-Out
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="font-display font-bold text-4xl text-[#1A080C] dark:text-[#FFFDF9]">BYO GPU</span>
                <span className="font-serif italic text-sm text-[#78643E] dark:text-[#c8b07a]">(Bring Your Own)</span>
              </div>
              <p className="text-xs text-[#6B5E55] dark:text-[#A89886] mt-2 leading-relaxed">
                Connect an optional workstation with an NVIDIA GPU for ultra-fast multi-step inference.
              </p>
            </div>

            <ul className="space-y-3.5 text-sm text-[#6B5E55] dark:text-[#C8B07A]">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>Sub-second SDXL 1024x1024 generations</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>Dense high-polygon 3D neural reconstruction</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>Fast batch processing for high-volume studios</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#C9A84C] shrink-0" />
                <span>Compatible with RTX 3060, 4070, or cloud GPU spot instances</span>
              </li>
            </ul>
          </div>

          <Link
            to="/tools/interior-ai"
            className="w-full mt-8 py-3.5 cg-btn-outline text-xs font-semibold uppercase tracking-wider text-center"
          >
            Explore AI Workflows
          </Link>
        </div>
      </div>

      {/* Hardware Feasibility Breakdown Table */}
      <div className="max-w-4xl mx-auto rounded-3xl glass-card p-6 sm:p-8 border border-gray-200/80 dark:border-slate-800 space-y-6">
        <h3 className="font-display font-bold text-xl text-gray-900 dark:text-white">
          Hardware Feasibility & Processing Speed Reality
        </h3>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
          We maintain transparent technical benchmarks. Here is how each feature runs on your Hostinger CPU VPS vs a dedicated GPU machine:
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-800 text-gray-400 uppercase text-[11px]">
                <th className="py-3 px-2">AI Feature</th>
                <th className="py-3 px-2">Selected Open-Source Model</th>
                <th className="py-3 px-2">Ubuntu VPS (CPU-Only)</th>
                <th className="py-3 px-2">With Optional GPU</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 text-gray-700 dark:text-gray-300">
              <tr>
                <td className="py-3 px-2 font-semibold">Furniture Removal</td>
                <td className="py-3 px-2">LaMa (Fast Fourier Convolutions)</td>
                <td className="py-3 px-2 text-emerald-600 dark:text-emerald-400 font-medium">~0.5s - 1.5s (Ultra Fast)</td>
                <td className="py-3 px-2 text-gray-400">~0.1s</td>
              </tr>
              <tr>
                <td className="py-3 px-2 font-semibold">Image Enhancement</td>
                <td className="py-3 px-2">Real-ESRGAN Compact</td>
                <td className="py-3 px-2 text-emerald-600 dark:text-emerald-400 font-medium">~2.0s - 4.0s (Very Fast)</td>
                <td className="py-3 px-2 text-gray-400">~0.3s</td>
              </tr>
              <tr>
                <td className="py-3 px-2 font-semibold">Room Redesign</td>
                <td className="py-3 px-2">SD 1.5 + LCM-LoRA (1-4 steps)</td>
                <td className="py-3 px-2 text-amber-600 dark:text-amber-400 font-medium">~12s - 25s (Viable)</td>
                <td className="py-3 px-2 text-gray-400">~1.5s</td>
              </tr>
              <tr>
                <td className="py-3 px-2 font-semibold">Sketch to Render</td>
                <td className="py-3 px-2">SD 1.5 + ControlNet Scribble + LCM</td>
                <td className="py-3 px-2 text-amber-600 dark:text-amber-400 font-medium">~15s - 30s (Viable)</td>
                <td className="py-3 px-2 text-gray-400">~2.0s</td>
              </tr>
              <tr>
                <td className="py-3 px-2 font-semibold">3D Model Viewer</td>
                <td className="py-3 px-2">Three.js WebGL Client Engine</td>
                <td className="py-3 px-2 text-emerald-600 dark:text-emerald-400 font-medium">Instant 60 FPS (Client side)</td>
                <td className="py-3 px-2 text-gray-400">Instant 60 FPS</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
