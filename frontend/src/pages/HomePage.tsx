import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Home,
  Compass,
  Wand2,
  Layers,
  Brush,
  Maximize2,
  Box,
  Cpu,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import { BeforeAfterSlider } from '../components/BeforeAfterSlider';

export const HomePage: React.FC = () => {
  const sampleBefore = "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80";
  const sampleAfter = "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1200&q=80";

  const tools = [
    {
      title: 'My Home 3D Studio',
      category: '3D Photogrammetry',
      badge: 'NEW',
      badgeColor: 'bg-amber-600',
      description: 'Capture rooms from 6 photos or blueprints and customize in full 3D with PBR materials and AI styles.',
      link: '/my-home',
      image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Interior AI',
      category: 'Room Redesign',
      badge: 'V2',
      badgeColor: 'bg-emerald-600',
      description: 'Redesign room spaces by uploading a photo and selecting from curated architectural styles.',
      link: '/tools/interior-ai',
      image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Exterior AI',
      category: 'Facade Makeover',
      badge: 'V2',
      badgeColor: 'bg-emerald-600',
      description: 'Reimagine building exteriors, facades, curb appeal, and landscaping in photorealistic detail.',
      link: '/tools/exterior-ai',
      image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Remove Furniture',
      category: 'Magic Wand Inpainting',
      badge: 'Popular',
      badgeColor: 'bg-brand-600',
      description: 'Paint over unwanted furniture, wall clutter, or fixtures to declutter spaces into empty rooms.',
      link: '/tools/remove-furniture',
      image: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Sketch to Render',
      category: 'Architectural Drafts',
      badge: 'New',
      badgeColor: 'bg-purple-600',
      description: 'Transform hand-drawn pencil sketches or CAD line drawings into photorealistic 3D visual renders.',
      link: '/tools/sketch-to-render',
      image: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Virtual Staging',
      category: 'Real Estate Staging',
      badge: 'Pro',
      badgeColor: 'bg-amber-600',
      description: 'Digitally furnish vacant properties with contemporary designer furniture sets for marketing.',
      link: '/tools/virtual-staging',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'AI 3D Model Generation',
      category: 'Interactive 3D Assets',
      badge: '3D WebGL',
      badgeColor: 'bg-blue-600',
      description: 'Generate 3D meshes from photos and explore them in an interactive Three.js orbit viewer.',
      link: '/tools/3d-gen',
      image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Image Upscaler',
      category: 'Resizer AI',
      badge: '4K',
      badgeColor: 'bg-teal-600',
      description: 'Super-resolution AI enhancement to remove noise, sharpen textures, and upscale to 4K resolution.',
      link: '/tools/enhance',
      image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=600&q=80'
    },
    {
      title: 'Floor Plan Visualizer',
      category: '2D to 3D Layouts',
      badge: 'CAD',
      badgeColor: 'bg-indigo-600',
      description: 'Convert 2D schematic blueprints into furnished 3D isometric perspective renderings.',
      link: '/tools/floor-plan',
      image: 'https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?auto=format&fit=crop&w=600&q=80'
    }
  ];

  return (
    <div className="space-y-24 pb-20">
      {/* Hero Section */}
      <section className="relative pt-12 md:pt-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="cg-badge shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#f5d77c]" />
              <span>Cherry Gold Interiors • AI Architecture Suite</span>
            </div>

            <h1 className="font-serif font-bold text-4xl sm:text-5xl lg:text-[54px] tracking-tight leading-[1.15] text-gray-950 dark:text-[#FFFDF9]">
              Beautiful Spaces.
              <br />
              Thoughtful Design.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#800020] via-[#A0112E] to-[#600018] dark:from-[#F5D77C] dark:to-[#D4AF37]">
                Lasting Value.
              </span>
            </h1>

            <div className="space-y-4 text-gray-700 dark:text-[#D1C2AF] text-base sm:text-lg leading-relaxed font-light max-w-2xl mx-auto lg:mx-0">
              <p>
                Cherry Gold Interiors provides interior design and end-to-end execution, from modular kitchens and wardrobes to complete home interiors.
              </p>
              <p>
                Our AI suite combines thoughtful design, quality materials, and generative neural architecture to visualize and transform spaces in seconds.
              </p>
            </div>

            <div className="cg-shimmer-bar my-6 max-w-md mx-auto lg:mx-0 rounded-full" />

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
              <Link
                to="/my-home"
                className="w-full sm:w-auto py-3.5 px-8 rounded-full bg-[#800020] hover:bg-[#6A001A] text-white font-serif font-semibold text-base flex items-center justify-center gap-2.5 shadow-lg shadow-[#800020]/30 hover:scale-105 active:scale-95 transition-all"
              >
                <Sparkles className="w-4 h-4 text-[#F5D77C]" />
                <span>Launch 3D Studio</span>
                <ArrowRight className="w-4 h-4 text-[#E5C378]" />
              </Link>
              <Link
                to="/tools/interior-ai"
                className="w-full sm:w-auto py-3.5 px-8 rounded-full bg-white/50 hover:bg-white/80 dark:bg-black/30 dark:hover:bg-black/50 border-2 border-[#D4AF37] text-[#800020] dark:text-[#F5D77C] font-serif font-semibold text-base flex items-center justify-center gap-2.5 hover:scale-105 active:scale-95 transition-all shadow-sm"
              >
                <span>Explore AI Suite</span>
              </Link>
            </div>

            {/* Micro feature pills */}
            <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-[#6B5E55] dark:text-[#C8B07A]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#C9A84C]" />
                <span className="tracking-wide">Zero Per-Image Fees</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#C9A84C]" />
                <span className="tracking-wide">CPU & GPU Self-Hostable</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#C9A84C]" />
                <span className="tracking-wide">Commercial Licences</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Before/After Showcase */}
          <div className="lg:col-span-5">
            <div className="relative group">
              <div className="absolute -inset-1.5 bg-gradient-to-r from-[#C9A84C] via-[#f5d77c] to-[#C9A84C] rounded-[32px] blur-xl opacity-35 group-hover:opacity-60 transition duration-700" />
              <div className="relative cg-card p-2.5 overflow-hidden shadow-[0_20px_50px_rgba(201,168,76,0.22)]">
                <div className="rounded-[18px] overflow-hidden">
                  <BeforeAfterSlider
                    beforeImage={sampleBefore}
                    afterImage={sampleAfter}
                    beforeLabel="Empty Space"
                    afterLabel="Japandi Living Room"
                    aspectRatio="aspect-[4/3]"
                  />
                </div>
              </div>
            </div>
            <p className="text-center font-light text-xs text-[#8a7550] dark:text-[#c8b07a] mt-4 tracking-wide">
              Glides automatically • Click or drag to compare details
            </p>
          </div>
        </div>
      </section>

      {/* Stats Counter Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="cg-card p-8 sm:p-12 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          <div>
            <div className="font-display font-bold text-4xl sm:text-5xl text-[#800020] dark:text-[#f5d77c]">
              100% Free
            </div>
            <div className="text-xs sm:text-sm text-[#78643E] dark:text-[#A89886] mt-1.5 font-medium tracking-wide">
              Zero Per-Image Billing
            </div>
          </div>
          <div>
            <div className="font-display font-bold text-4xl sm:text-5xl text-[#1A080C] dark:text-[#FFFDF9]">
              8+
            </div>
            <div className="text-xs sm:text-sm text-[#78643E] dark:text-[#A89886] mt-1.5 font-medium tracking-wide">
              AI Design Engines
            </div>
          </div>
          <div>
            <div className="font-display font-bold text-4xl sm:text-5xl text-[#1A080C] dark:text-[#FFFDF9]">
              &lt; 2s
            </div>
            <div className="text-xs sm:text-sm text-[#78643E] dark:text-[#A89886] mt-1.5 font-medium tracking-wide">
              CPU Inpainting Latency
            </div>
          </div>
          <div>
            <div className="font-display font-bold text-4xl sm:text-5xl text-[#C9A84C] dark:text-[#f5d77c]">
              Open Source
            </div>
            <div className="text-xs sm:text-sm text-[#78643E] dark:text-[#A89886] mt-1.5 font-medium tracking-wide">
              Apache 2.0 & MIT Stack
            </div>
          </div>
        </div>
      </section>

      {/* Tools Suite Section */}
      <section id="tools" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="cg-badge mx-auto">
            <Sparkles className="w-3.5 h-3.5 text-[#f5d77c]" />
            <span>Architectural AI Suite</span>
          </div>
          <h2 className="font-display font-bold text-4xl sm:text-5xl text-[#1A080C] dark:text-[#FFFDF9]">
            Bespoke <span className="gradient-text-gold font-serif italic">AI Design Workflows</span>
          </h2>
          <p className="font-light text-base sm:text-lg text-[#6B5E55] dark:text-[#C8B07A]">
            Tailored specifically for luxury architects, interior designers, and discerning homeowners.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {tools.map((tool, idx) => (
            <div
              key={idx}
              className="cg-card flex flex-col overflow-hidden group"
            >
              {/* Image Thumbnail */}
              <div className="relative aspect-[16/10] overflow-hidden bg-[#150004]">
                <img
                  src={tool.image}
                  alt={tool.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 opacity-90"
                />
                <div className="absolute top-3 right-3 z-10">
                  <span className="px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase text-[#0a0804] bg-gradient-to-r from-[#C9A84C] to-[#f5d77c] rounded-full shadow">
                    {tool.badge}
                  </span>
                </div>
                <div className="absolute bottom-2 left-3 z-10">
                  <span className="text-[11px] font-medium text-white/95 bg-black/60 backdrop-blur-sm px-2.5 py-0.5 rounded-full border border-white/10">
                    {tool.category}
                  </span>
                </div>
              </div>

              {/* Content Body */}
              <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                <div>
                  <h3 className="font-display font-bold text-2xl text-[#1A080C] dark:text-[#FFFDF9] group-hover:text-[#800020] dark:group-hover:text-[#f5d77c] transition-colors">
                    {tool.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6B5E55] dark:text-[#A89886] leading-relaxed mt-2">
                    {tool.description}
                  </p>
                </div>

                <Link
                  to={tool.link}
                  className="cg-btn-gold w-full py-3 text-xs tracking-wider uppercase shadow-sm group-hover:shadow-md"
                >
                  <span>Launch Tool</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture & Hardware Transparency */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-14 rounded-[32px] bg-[radial-gradient(ellipse_at_50%_50%,#1f1508_0%,#0a0804_85%)] border border-[#C9A84C]/40 shadow-[0_20px_60px_rgba(0,0,0,0.6)] relative overflow-hidden">
          <div className="max-w-3xl space-y-6">
            <div className="cg-badge">
              <Cpu className="w-3.5 h-3.5 text-[#f5d77c]" />
              <span>Self-Hosting Architecture</span>
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-5xl text-white tracking-tight">
              Engineered to Run on Standard Hardware
            </h2>
            <p className="font-light text-base sm:text-lg text-[#D1C2AF] leading-relaxed">
              Most AI platforms bill $0.05 to $0.20 per image through closed third-party cloud APIs. Cherry Gold Interiors is engineered to deploy directly on your Ubuntu VPS with CPU-optimized inference pipelines (LaMa FFC, Real-ESRGAN, SD 1.5 LCM) and browser-side WebGL rendering.
            </p>

            <div className="grid sm:grid-cols-3 gap-4 pt-4">
              <div className="p-5 rounded-2xl bg-gradient-to-b from-[#1a1205] to-[#251905] border border-[#C9A84C]/30 shadow-md">
                <ShieldCheck className="w-5 h-5 text-[#f5d77c] mb-2" />
                <h4 className="font-display font-bold text-base text-white">Private & Isolated</h4>
                <p className="text-xs text-[#a89886] mt-1.5 leading-relaxed">Your floor plans and images never leave your own server.</p>
              </div>
              <div className="p-5 rounded-2xl bg-gradient-to-b from-[#1a1205] to-[#251905] border border-[#C9A84C]/30 shadow-md">
                <Zap className="w-5 h-5 text-[#f5d77c] mb-2" />
                <h4 className="font-display font-bold text-base text-white">Fast Turnaround</h4>
                <p className="text-xs text-[#a89886] mt-1.5 leading-relaxed">Object removal in ~1s; room redesign in 1-4 latent steps.</p>
              </div>
              <div className="p-5 rounded-2xl bg-gradient-to-b from-[#1a1205] to-[#251905] border border-[#C9A84C]/30 shadow-md">
                <Box className="w-5 h-5 text-[#f5d77c] mb-2" />
                <h4 className="font-display font-bold text-base text-white">Client 3D Engine</h4>
                <p className="text-xs text-[#a89886] mt-1.5 leading-relaxed">Three.js WebGL orbit viewer runs at 60 FPS on user devices.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
