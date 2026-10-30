import React, { useState, useRef, useEffect, useCallback } from 'react';

interface BeforeAfterSliderProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
  aspectRatio?: string;
  autoAnimate?: boolean;
  cycleDuration?: number; // Duration in ms for a full back-and-forth cycle
  idleResumeDelay?: number; // Delay in ms after interaction before resuming
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Original',
  afterLabel = 'AI Redesigned',
  className = '',
  aspectRatio = 'aspect-[16/10]',
  autoAnimate = true,
  cycleDuration = 5500,
  idleResumeDelay = 2200
}) => {
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const currentPosRef = useRef<number>(50);
  const phaseRef = useRef<number>(0); // 0 to 2*PI in sine cycle
  const directionRef = useRef<number>(1); // 1 = moving right, -1 = moving left
  const isInteractingRef = useRef<boolean>(false);
  const idleTimerRef = useRef<number | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const reducedMotionRef = useRef<boolean>(false);

  // Apply slider position to DOM style via CSS variable for 60fps GPU performance
  const updateSliderStyle = useCallback((percentage: number) => {
    if (containerRef.current) {
      containerRef.current.style.setProperty('--slider-pos', `${percentage.toFixed(2)}%`);
    }
  }, []);

  // Compute position from clientX
  const getPercentageFromClientX = useCallback((clientX: number): number => {
    if (!containerRef.current) return 50;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    return Math.max(0, Math.min(100, (x / rect.width) * 100));
  }, []);

  // Smoothly resume automatic animation from current position
  const resumeAnimation = useCallback(() => {
    const minPos = 18;
    const maxPos = 82;
    const mid = (minPos + maxPos) / 2;
    const amp = (maxPos - minPos) / 2;

    const current = currentPosRef.current;
    const clampedRatio = Math.max(-1, Math.min(1, (current - mid) / amp));

    let basePhase = Math.asin(clampedRatio);
    // If we were moving left, reflect phase across PI/2 to keep moving left
    if (directionRef.current < 0) {
      basePhase = Math.PI - basePhase;
    }

    phaseRef.current = (basePhase + 2 * Math.PI) % (2 * Math.PI);
    lastTimeRef.current = performance.now();
    isInteractingRef.current = false;
  }, []);

  // Check prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;

    const listener = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  // Animation Loop (Continuous sine wave oscillation like Luw.ai)
  useEffect(() => {
    if (!autoAnimate) return;

    const animate = (time: number) => {
      if (!reducedMotionRef.current && !isInteractingRef.current) {
        if (lastTimeRef.current !== null) {
          const dt = time - lastTimeRef.current;
          // Angular speed: (2 * PI) / cycleDuration
          const dPhase = (2 * Math.PI * dt) / cycleDuration;
          phaseRef.current = (phaseRef.current + dPhase) % (2 * Math.PI);

          // Update motion direction from derivative (cos)
          directionRef.current = Math.cos(phaseRef.current) >= 0 ? 1 : -1;

          // Smooth oscillation between 18% and 82%
          const minPos = 18;
          const maxPos = 82;
          const mid = (minPos + maxPos) / 2;
          const amp = (maxPos - minPos) / 2;
          const newPos = mid + amp * Math.sin(phaseRef.current);

          currentPosRef.current = newPos;
          updateSliderStyle(newPos);
        }
        lastTimeRef.current = time;
      } else {
        lastTimeRef.current = time;
      }

      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (idleTimerRef.current !== null) {
        clearTimeout(idleTimerRef.current);
      }
    };
  }, [autoAnimate, cycleDuration, updateSliderStyle]);

  // Handle pointer down (mouse or touch)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Left click or touch only
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    if (idleTimerRef.current !== null) {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }

    isInteractingRef.current = true;
    setIsDragging(true);

    const newPos = getPercentageFromClientX(e.clientX);
    directionRef.current = newPos >= currentPosRef.current ? 1 : -1;
    currentPosRef.current = newPos;
    setSliderPosition(newPos);
    updateSliderStyle(newPos);

    // Capture pointer to track dragging seamlessly across the entire screen
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  // Handle pointer move
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;

    const newPos = getPercentageFromClientX(e.clientX);
    if (newPos !== currentPosRef.current) {
      directionRef.current = newPos > currentPosRef.current ? 1 : -1;
    }
    currentPosRef.current = newPos;
    setSliderPosition(newPos);
    updateSliderStyle(newPos);
  };

  // Handle pointer up/cancel
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture was already released
    }

    // Start idle timer to resume automatic movement
    if (idleTimerRef.current !== null) {
      clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      resumeAnimation();
    }, idleResumeDelay);
  };

  // Keyboard accessibility (Arrow keys)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();

      if (idleTimerRef.current !== null) {
        clearTimeout(idleTimerRef.current);
      }
      isInteractingRef.current = true;

      const step = e.key === 'ArrowLeft' ? -3 : 3;
      const newPos = Math.max(0, Math.min(100, currentPosRef.current + step));
      directionRef.current = step > 0 ? 1 : -1;
      currentPosRef.current = newPos;
      setSliderPosition(newPos);
      updateSliderStyle(newPos);

      idleTimerRef.current = window.setTimeout(() => {
        resumeAnimation();
      }, idleResumeDelay);
    }
  };

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label="Image comparison slider"
      aria-valuenow={Math.round(sliderPosition)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`relative select-none overflow-hidden rounded-2xl shadow-xl group cursor-ew-resize touch-none focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50 ${aspectRatio} ${className}`}
      style={{ '--slider-pos': `${sliderPosition}%` } as React.CSSProperties}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
    >
      {/* After image (background layer) */}
      <img
        src={afterImage}
        alt={afterLabel}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        draggable={false}
      />

      {/* Before image (clipped overlay) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none will-change-[clip-path]"
        style={{
          clipPath: 'polygon(0 0, var(--slider-pos) 0, var(--slider-pos) 100%, 0 100%)'
        }}
      >
        <img
          src={beforeImage}
          alt={beforeLabel}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          draggable={false}
        />
      </div>

      {/* Labels */}
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-black/60 text-white backdrop-blur-md border border-white/20 shadow-md">
          {beforeLabel}
        </span>
      </div>
      <div className="absolute top-4 right-4 z-20 pointer-events-none">
        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-[#800020]/90 text-white backdrop-blur-md border border-[#D4AF37]/40 shadow-md">
          {afterLabel}
        </span>
      </div>

      {/* Divider Line & Draggable Handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_rgba(0,0,0,0.6)] z-30 pointer-events-none will-change-[left]"
        style={{ left: 'var(--slider-pos)' }}
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white dark:bg-[#1E090C] border-2 border-[#D4AF37] shadow-xl flex items-center justify-center text-[#800020] dark:text-[#F5D77C] transition-transform group-hover:scale-110 active:scale-95">
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path d="M8.59 16.59L13.17 12 8.59 7.41 10 6l6 6-6 6-1.41-1.41z" transform="rotate(180 12 12)" />
            <path d="M15.41 16.59L19.99 12 15.41 7.41 16.82 6l6 6-6 6-1.41-1.41z" />
          </svg>
        </div>
      </div>
    </div>
  );
};
