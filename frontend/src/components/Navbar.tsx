import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Sun,
  Moon,
  ChevronDown,
  Sparkles,
  LogOut,
  User,
  Home,
  Compass,
  Wand2,
  Layers,
  Brush,
  Maximize2,
  Box
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import logoImg from '../assets/logo.png';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout, theme, toggleTheme } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolsDropdownOpen, setToolsDropdownOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  // All 8 AI Suite Tools preserved exactly
  const tools = [
    { name: 'Interior AI (Redesign)', path: '/tools/interior-ai', icon: Home, desc: 'Redesign room interiors in 10+ styles', highlight: true },
    { name: 'Exterior AI (Facade)', path: '/tools/exterior-ai', icon: Compass, desc: 'Architectural facades & curb appeal' },
    { name: 'Object & Furniture Removal', path: '/tools/remove-furniture', icon: Wand2, desc: 'Erase clutter with canvas inpainting' },
    { name: 'Virtual Staging', path: '/tools/virtual-staging', icon: Layers, desc: 'Furnish empty rooms for real estate' },
    { name: 'Sketch to Render', path: '/tools/sketch-to-render', icon: Brush, desc: 'CAD or pencil sketch to photoreal 3D' },
    { name: 'Image Enhancement (Upscale)', path: '/tools/enhance', icon: Maximize2, desc: 'Denoise and upscale photos to 4K', highlight: true },
    { name: 'AI 3D Generation & Viewer', path: '/tools/3d-gen', icon: Box, desc: 'Single-image to 3D GLB/OBJ' },
    { name: 'Floor Plan Visualizer', path: '/tools/floor-plan', icon: Layers, desc: '2D blueprints into furnished views' },
  ];

  const isBrowseActive = location.hash === '#gallery';
  const isToolsActive = toolsDropdownOpen || location.pathname.startsWith('/tools');
  const isPricingActive = location.pathname === '/pricing';
  const isDashboardActive = location.pathname === '/dashboard';

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setToolsDropdownOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Close dropdown on Escape
  useEffect(() => {
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setToolsDropdownOpen(false);
    };
    document.addEventListener('keydown', keyHandler);
    return () => document.removeEventListener('keydown', keyHandler);
  }, []);

  // Close mobile menu & dropdown on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setToolsDropdownOpen(false);
  }, [location.pathname, location.search, location.hash]);

  const handleLinkClick = () => {
    setMobileMenuOpen(false);
    setToolsDropdownOpen(false);
  };

  const handleLogout = () => {
    logout();
    handleLinkClick();
    navigate('/login');
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 w-full transition-all duration-300 border-t-[3.5px] border-[#3B1E16]"
      style={{
        background: theme === 'dark'
          ? 'linear-gradient(110deg, #140A0C 0%, #1A0B0E 50%, #120709 100%)'
          : 'linear-gradient(110deg, #fdfbf7 0%, #faf6ee 45%, #f6efe0 100%)',
        boxShadow: '0 4px 20px -3px rgba(184, 134, 11, 0.14), 0 1px 3px rgba(0, 0, 0, 0.04)',
        borderBottom: theme === 'dark' ? '1px solid rgba(212, 175, 55, 0.25)' : '1px solid rgba(212, 175, 55, 0.35)',
      }}
    >
      {/* Decorative Golden Ribbon Waves (Signature Luxury Vector Curves) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
        {/* Top-Right Flowing Gold Ribbons */}
        <svg
          className="absolute -top-1 right-0 w-64 sm:w-96 md:w-[480px] lg:w-[620px] h-full opacity-65"
          viewBox="0 0 620 90"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="headerGoldWave1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d4af37" stopOpacity="0.15" />
              <stop offset="50%" stopColor="#f5e6b3" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#aa7c11" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="headerGoldWave2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#b8860b" stopOpacity="0.1" />
              <stop offset="40%" stopColor="#dfb746" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#fbe9b6" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <path
            d="M80 0 C 260 30, 420 8, 620 75"
            stroke="url(#headerGoldWave1)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M160 0 C 330 45, 460 22, 620 88"
            stroke="url(#headerGoldWave2)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>

        {/* Bottom-Left Flowing Gold Ribbons */}
        <svg
          className="absolute bottom-0 left-0 w-44 sm:w-72 md:w-96 h-16 md:h-20 opacity-55"
          viewBox="0 0 380 80"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="headerGoldWaveBottom" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#aa7c11" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#f5e6b3" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#d4af37" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          <path
            d="M0 65 C 120 58, 240 38, 380 0"
            stroke="url(#headerGoldWaveBottom)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M0 76 C 110 70, 210 52, 320 12"
            stroke="url(#headerGoldWaveBottom)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Main Header Bar */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 md:py-2.5 flex justify-between items-center">
        {/* Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 group transition-transform duration-300 focus:outline-none"
          onClick={handleLinkClick}
        >
          <img
            src={logoImg}
            alt="Cherry Gold Interiors"
            className="h-10 sm:h-12 md:h-14 lg:h-16 w-auto object-contain transition-transform duration-300 group-hover:scale-[1.03] filter drop-shadow-[0_2px_4px_rgba(184,134,11,0.18)]"
          />
        </Link>

        {/* Desktop Nav Links - Preserving Screenshot 2 Content Exactly: Home, Browse, AI Suite, Pricing */}
        <nav className="hidden lg:flex items-center space-x-6 xl:space-x-8">
          {/* Home */}
          <a
            href="https://www.cherrygoldinteriors.com/"
            className="px-3.5 py-2 font-serif text-[15px] xl:text-[16px] text-[#3a2c0d] dark:text-[#E2D4C0] font-medium hover:text-[#8b1828] dark:hover:text-[#F5D77C] hover:bg-[#d4af37]/10 rounded-lg transition-all duration-200 tracking-wide"
          >
            Home
          </a>

          {/* Browse */}
          <Link
            to="/#gallery"
            onClick={handleLinkClick}
            className={`relative px-3.5 py-2 font-serif text-[15px] xl:text-[16px] rounded-lg transition-all duration-200 tracking-wide ${
              isBrowseActive
                ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold bg-[#d4af37]/15 shadow-sm'
                : 'text-[#3a2c0d] dark:text-[#E2D4C0] font-medium hover:text-[#8b1828] dark:hover:text-[#F5D77C] hover:bg-[#d4af37]/10'
            }`}
          >
            <span>Browse</span>
            {isBrowseActive && (
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-6 h-[2px] bg-gradient-to-r from-[#b8860b] via-[#e5b84c] to-[#b8860b] rounded-full" />
            )}
          </Link>

          {/* AI Suite Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setToolsDropdownOpen(!toolsDropdownOpen)}
              aria-expanded={toolsDropdownOpen}
              className={`flex items-center gap-1.5 px-3.5 py-2 font-serif text-[15px] xl:text-[16px] rounded-lg transition-all duration-200 tracking-wide ${
                isToolsActive
                  ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold bg-[#d4af37]/15 shadow-sm'
                  : 'text-[#3a2c0d] dark:text-[#E2D4C0] font-medium hover:text-[#8b1828] dark:hover:text-[#F5D77C] hover:bg-[#d4af37]/10'
              }`}
            >
              <span>AI Suite</span>
              <ChevronDown
                className={`w-4 h-4 text-[#b8860b] transition-transform duration-200 ${
                  toolsDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {/* AI Suite Dropdown Menu (All 8 Tools) */}
            {toolsDropdownOpen && (
              <div
                className="absolute top-full left-0 mt-2.5 w-[560px] rounded-xl shadow-[0_12px_36px_rgba(58,44,13,0.18)] p-2.5 border border-[#d4af37]/40 z-50 backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-150"
                style={{
                  background: theme === 'dark'
                    ? 'linear-gradient(135deg, rgba(20, 10, 12, 0.98), rgba(30, 9, 12, 0.98))'
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.98), rgba(251, 246, 236, 0.98))',
                }}
              >
                <div className="grid grid-cols-2 gap-1.5">
                  {tools.map((tool) => {
                    const Icon = tool.icon;
                    const isCurrent = location.pathname === tool.path;
                    return (
                      <Link
                        key={tool.path}
                        to={tool.path}
                        onClick={handleLinkClick}
                        className={`flex items-start gap-2.5 p-2 rounded-lg transition-all duration-150 group ${
                          isCurrent
                            ? 'bg-[#d4af37]/20 text-[#8b1828] dark:text-[#F5D77C] font-semibold'
                            : 'hover:bg-[#d4af37]/10 text-[#3a2c0d] dark:text-[#F6EFE0]'
                        }`}
                      >
                        <div className="p-2 rounded-lg bg-[#FAF3EA] dark:bg-[#140A0C] text-[#800020] dark:text-[#D4AF37] group-hover:bg-[#800020] group-hover:text-white transition-colors border border-[#d4af37]/30 shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-serif font-semibold text-[#1A080C] dark:text-[#F6EFE0] group-hover:text-[#8b1828] dark:group-hover:text-[#F5D77C] truncate">
                            {tool.name}
                          </div>
                          <div className="text-[11.5px] text-[#6B5E55] dark:text-[#A89886] font-sans truncate">
                            {tool.desc}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Pricing */}
          <Link
            to="/pricing"
            onClick={handleLinkClick}
            className={`relative px-3.5 py-2 font-serif text-[15px] xl:text-[16px] rounded-lg transition-all duration-200 tracking-wide ${
              isPricingActive
                ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold bg-[#d4af37]/15 shadow-sm'
                : 'text-[#3a2c0d] dark:text-[#E2D4C0] font-medium hover:text-[#8b1828] dark:hover:text-[#F5D77C] hover:bg-[#d4af37]/10'
            }`}
          >
            <span>Pricing</span>
            {isPricingActive && (
              <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-6 h-[2px] bg-gradient-to-r from-[#b8860b] via-[#e5b84c] to-[#b8860b] rounded-full" />
            )}
          </Link>

          {/* Dashboard (if authenticated) */}
          {isAuthenticated && (
            <Link
              to="/dashboard"
              onClick={handleLinkClick}
              className={`relative px-3.5 py-2 font-serif text-[15px] xl:text-[16px] rounded-lg transition-all duration-200 tracking-wide ${
                isDashboardActive
                  ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold bg-[#d4af37]/15 shadow-sm'
                  : 'text-[#3a2c0d] dark:text-[#E2D4C0] font-medium hover:text-[#8b1828] dark:hover:text-[#F5D77C] hover:bg-[#d4af37]/10'
              }`}
            >
              <span>Dashboard</span>
              {isDashboardActive && (
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-6 h-[2px] bg-gradient-to-r from-[#b8860b] via-[#e5b84c] to-[#b8860b] rounded-full" />
              )}
            </Link>
          )}
        </nav>

        {/* Right Actions: Moon/Dark-mode icon, Login, Sign Up - Exactly as Screenshot 2 */}
        <div className="hidden lg:flex items-center space-x-6 xl:space-x-7">
          {/* Existing Moon / Dark-mode Icon */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-1.5 rounded-lg text-[#3a2c0d] hover:text-[#8b1828] dark:text-[#C8B07A] dark:hover:text-[#F5D77C] hover:bg-[#d4af37]/10 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-[#F5D77C]" />
            ) : (
              <Moon className="w-5 h-5 text-[#3a2c0d]" />
            )}
          </button>

          {!isAuthenticated ? (
            <>
              {/* Login */}
              <Link
                to="/login"
                className="font-serif text-[15px] xl:text-[16px] font-medium text-[#3a2c0d] dark:text-[#E2D4C0] hover:text-[#8b1828] dark:hover:text-[#F5D77C] transition-colors"
              >
                Login
              </Link>

              {/* Sign Up (Dark burgundy/red button with gold border, rounded corners, shadow) */}
              <Link
                to="/register"
                className="relative group overflow-hidden px-5 py-2 rounded-lg font-serif font-medium text-white shadow-md bg-gradient-to-r from-[#7a0a18] via-[#9e1224] to-[#700713] border border-[#e5b84c]/70 hover:shadow-[0_4px_16px_rgba(158,18,36,0.35)] hover:scale-[1.02] transition-all duration-200"
              >
                <span className="relative z-10 flex items-center gap-1.5 text-sm tracking-wide text-amber-50">
                  Sign Up
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/dashboard"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg font-serif text-[15px] font-medium bg-[#FAF3EA] dark:bg-[#1E090C] text-[#3a2c0d] dark:text-[#F6EFE0] hover:bg-[#d4af37]/15 border border-[#d4af37]/40 transition-colors"
              >
                <User className="w-4 h-4 text-[#b8860b]" />
                <span>{user?.full_name || user?.email.split('@')[0]}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 font-serif text-[15px] text-[#8b1828] dark:text-[#E86A82] hover:bg-[#8b1828]/10 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden xl:inline">Logout</span>
              </button>
            </div>
          )}
        </div>

        {/* Mobile Header Actions (Moon Toggle + Golden 3-Bar Hamburger) */}
        <div className="flex lg:hidden items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-[#3a2c0d] hover:text-[#8b1828] dark:text-[#C8B07A] dark:hover:text-[#F5D77C] hover:bg-[#d4af37]/10 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 text-[#F5D77C]" /> : <Moon className="w-5 h-5 text-[#3a2c0d]" />}
          </button>

          {/* Custom Luxury Golden 3-Bar Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="p-2 rounded-lg focus:outline-none transition-all duration-300 hover:bg-[#d4af37]/10"
          >
            <div className="w-7 h-5 flex flex-col justify-between items-center relative">
              <span
                className={`w-7 h-[3px] rounded-full transition-all duration-300 shadow-sm ${
                  mobileMenuOpen
                    ? 'rotate-45 translate-y-2 bg-[#8b1828] dark:bg-[#F5D77C]'
                    : 'bg-gradient-to-r from-[#aa7c11] via-[#e5b84c] to-[#c59828]'
                }`}
              />
              <span
                className={`w-7 h-[3px] rounded-full transition-all duration-300 shadow-sm ${
                  mobileMenuOpen
                    ? 'opacity-0 scale-x-0'
                    : 'opacity-100 bg-gradient-to-r from-[#aa7c11] via-[#e5b84c] to-[#c59828]'
                }`}
              />
              <span
                className={`w-7 h-[3px] rounded-full transition-all duration-300 shadow-sm ${
                  mobileMenuOpen
                    ? '-rotate-45 -translate-y-2 bg-[#8b1828] dark:bg-[#F5D77C]'
                    : 'bg-gradient-to-r from-[#aa7c11] via-[#e5b84c] to-[#c59828]'
                }`}
              />
            </div>
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden border-t border-[#d4af37]/35 py-3 px-6 space-y-1 max-h-[calc(100vh-4.5rem)] overflow-y-auto shadow-2xl animate-in slide-in-from-top-3 duration-200"
          style={{
            background: theme === 'dark'
              ? 'linear-gradient(180deg, #140A0C 0%, #1E090C 100%)'
              : 'linear-gradient(180deg, #fdfcf9 0%, #faf5ec 100%)',
          }}
        >
          <a
            href="https://www.cherrygoldinteriors.com/"
            onClick={handleLinkClick}
            className="block py-3 font-serif text-base tracking-wide border-b border-[#d4af37]/20 text-[#3a2c0d] dark:text-[#E2D4C0] hover:text-[#8b1828] dark:hover:text-[#F5D77C]"
          >
            Home
          </a>

          <Link
            to="/#gallery"
            onClick={handleLinkClick}
            className={`block py-3 font-serif text-base tracking-wide border-b border-[#d4af37]/20 ${
              isBrowseActive
                ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold'
                : 'text-[#3a2c0d] dark:text-[#E2D4C0]'
            }`}
          >
            Browse
          </Link>

          {/* Mobile AI Suite Dropdown Accordion */}
          <div className="border-b border-[#d4af37]/20">
            <button
              onClick={() => setToolsDropdownOpen(!toolsDropdownOpen)}
              className={`w-full flex items-center justify-between py-3 text-left font-serif text-base tracking-wide ${
                isToolsActive
                  ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold'
                  : 'text-[#3a2c0d] dark:text-[#E2D4C0]'
              }`}
            >
              <span>AI Suite</span>
              <ChevronDown
                className={`w-4 h-4 text-[#b8860b] transition-transform duration-200 ${
                  toolsDropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {toolsDropdownOpen && (
              <div className="pb-2.5 pl-3.5 space-y-1.5 border-l-2 border-[#d4af37]/40 ml-1 mb-2">
                {tools.map((tool) => (
                  <Link
                    key={tool.path}
                    to={tool.path}
                    onClick={handleLinkClick}
                    className="flex items-center justify-between py-2 text-sm font-serif text-[#5a4820] dark:text-[#C8B07A] hover:text-[#8b1828] dark:hover:text-[#F5D77C]"
                  >
                    <span>{tool.name}</span>
                    <Sparkles className="w-3.5 h-3.5 text-[#b8860b]" />
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/pricing"
            onClick={handleLinkClick}
            className={`block py-3 font-serif text-base tracking-wide border-b border-[#d4af37]/20 ${
              isPricingActive
                ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold'
                : 'text-[#3a2c0d] dark:text-[#E2D4C0]'
            }`}
          >
            Pricing
          </Link>

          {isAuthenticated && (
            <Link
              to="/dashboard"
              onClick={handleLinkClick}
              className={`block py-3 font-serif text-base tracking-wide border-b border-[#d4af37]/20 ${
                isDashboardActive
                  ? 'text-[#8b1828] dark:text-[#F5D77C] font-semibold'
                  : 'text-[#3a2c0d] dark:text-[#E2D4C0]'
              }`}
            >
              Dashboard
            </Link>
          )}

          {/* Mobile Auth Buttons */}
          <div className="pt-4 pb-2 space-y-2.5">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/login"
                  onClick={handleLinkClick}
                  className="block text-center py-2.5 rounded-lg font-serif font-medium text-[#3a2c0d] dark:text-[#E2D4C0] border border-[#d4af37]/50 bg-white/70 dark:bg-white/5 hover:bg-[#d4af37]/15 transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={handleLinkClick}
                  className="block text-center py-2.5 rounded-lg font-serif font-medium text-white shadow-md bg-gradient-to-r from-[#7a0a18] via-[#9e1224] to-[#700713] border border-[#e5b84c]/70 transition-transform active:scale-95"
                >
                  Sign Up
                </Link>
              </>
            ) : (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 font-serif text-[#8b1828] dark:text-[#E86A82] hover:bg-[#8b1828]/10 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
