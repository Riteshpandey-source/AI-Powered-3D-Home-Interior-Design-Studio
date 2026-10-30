import React, { useRef, useState, useEffect } from 'react';
import { Eraser, RotateCcw, Brush, Download } from 'lucide-react';

interface CanvasMaskerProps {
  imageSrc: string;
  onMaskReady: (maskBlob: Blob) => void;
  className?: string;
}

export const CanvasMasker: React.FC<CanvasMaskerProps> = ({
  imageSrc,
  onMaskReady,
  className = ''
}) => {
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement>(null);
  const [brushSize, setBrushSize] = useState<number>(35);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;
    img.onload = () => {
      const imgCanvas = imageCanvasRef.current;
      const drawCanvas = drawCanvasRef.current;
      if (!imgCanvas || !drawCanvas) return;

      imgCanvas.width = img.naturalWidth;
      imgCanvas.height = img.naturalHeight;
      drawCanvas.width = img.naturalWidth;
      drawCanvas.height = img.naturalHeight;

      const imgCtx = imgCanvas.getContext('2d');
      if (imgCtx) {
        imgCtx.drawImage(img, 0, 0);
      }

      const drawCtx = drawCanvas.getContext('2d');
      if (drawCtx) {
        drawCtx.lineCap = 'round';
        drawCtx.lineJoin = 'round';
      }
    };
  }, [imageSrc]);

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX = 0;
    let clientY = 0;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    setHasDrawn(true);
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / (rect.width || 1);
    const { x, y } = getCanvasCoords(e);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)'; // translucent red highlighter
    ctx.lineWidth = Math.max(15, brushSize * scale);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / (rect.width || 1);
    const { x, y } = getCanvasCoords(e);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineWidth = Math.max(15, brushSize * scale);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    exportMask();
  };

  const clearMask = () => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setHasDrawn(false);
    }
  };

  const exportMask = () => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;

    const drawCtx = drawCanvas.getContext('2d');
    if (!drawCtx) return;

    // Read drawn strokes from drawCanvas
    const drawData = drawCtx.getImageData(0, 0, drawCanvas.width, drawCanvas.height);

    // Create binary mask canvas (white for brush strokes, black for background)
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = drawCanvas.width;
    maskCanvas.height = drawCanvas.height;
    const maskCtx = maskCanvas.getContext('2d');
    if (!maskCtx) return;

    const maskData = maskCtx.createImageData(drawCanvas.width, drawCanvas.height);
    let paintedCount = 0;

    for (let i = 0; i < drawData.data.length; i += 4) {
      if (drawData.data[i + 3] > 10) {
        // Painted region -> White
        maskData.data[i] = 255;
        maskData.data[i + 1] = 255;
        maskData.data[i + 2] = 255;
        maskData.data[i + 3] = 255;
        paintedCount++;
      } else {
        // Background region -> Black
        maskData.data[i] = 0;
        maskData.data[i + 1] = 0;
        maskData.data[i + 2] = 0;
        maskData.data[i + 3] = 255;
      }
    }
    maskCtx.putImageData(maskData, 0, 0);

    maskCanvas.toBlob((blob) => {
      if (blob && paintedCount > 0) {
        onMaskReady(blob);
      }
    }, 'image/png');
  };

  return (
    <div className={`flex flex-col items-center gap-4 ${className}`}>
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl glass-card w-full justify-between">
        <div className="flex items-center gap-3">
          <Brush className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            Brush: {brushSize}px
          </span>
          <input
            type="range"
            min="15"
            max="250"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-28 sm:w-36 accent-brand-600 cursor-pointer"
          />
          <div className="hidden sm:flex items-center gap-1.5 ml-1">
            <button
              type="button"
              onClick={() => setBrushSize(30)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                brushSize === 30
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
              }`}
            >
              Small
            </button>
            <button
              type="button"
              onClick={() => setBrushSize(75)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                brushSize === 75
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
              }`}
            >
              Medium
            </button>
            <button
              type="button"
              onClick={() => setBrushSize(160)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors ${
                brushSize === 160
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
              }`}
            >
              Large Furniture
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearMask}
            disabled={!hasDrawn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear Mask
          </button>
        </div>
      </div>

      {/* Layered Canvas Container - wrapper tightly fits imageCanvas */}
      <div className="relative inline-flex items-center justify-center max-h-[550px] max-w-full overflow-hidden rounded-2xl border border-gray-200 dark:border-slate-800 bg-black/5 dark:bg-black/40 shadow-inner">
        <canvas
          ref={imageCanvasRef}
          className="max-h-[550px] w-auto max-w-full block pointer-events-none"
        />
        <canvas
          ref={drawCanvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="absolute inset-0 w-full h-full cursor-crosshair touch-none"
        />
      </div>
      <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
        💡 <strong>Tip:</strong> Brush completely over the entire furniture piece or clutter so the AI can cleanly erase and synthesize the background.
      </p>
    </div>
  );
};
