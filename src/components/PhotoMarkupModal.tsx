import React, { useEffect, useRef, useState } from 'react';
import {
  Pencil,
  Square,
  Circle,
  ArrowUpRight,
  Type,
  Undo2,
  RotateCcw,
  Check,
  X,
} from 'lucide-react';
import { PhotoAttachment } from '../types/construction';

type DrawTool = 'pen' | 'rect' | 'circle' | 'arrow' | 'text';

interface StrokeShape {
  tool: DrawTool;
  color: string;
  lineWidth: number;
  points: { x: number; y: number }[];
  text?: string;
}

interface PhotoMarkupModalProps {
  photo: PhotoAttachment | null;
  onClose: () => void;
  onSave: (photoId: string, annotatedDataUrl: string, caption?: string) => void;
}

const COLORS = [
  { label: 'Red', value: '#DC2626' },
  { label: 'Amber', value: '#F59E0B' },
  { label: 'Blue', value: '#2563EB' },
  { label: 'Green', value: '#16A34A' },
  { label: 'White', value: '#FFFFFF' },
];

export const PhotoMarkupModal: React.FC<PhotoMarkupModalProps> = ({
  photo,
  onClose,
  onSave,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<DrawTool>('arrow');
  const [color, setColor] = useState<string>('#DC2626');
  const [lineWidth, setLineWidth] = useState<number>(5);
  const [strokes, setStrokes] = useState<StrokeShape[]>([]);
  const [activeStroke, setActiveStroke] = useState<StrokeShape | null>(null);
  const [useCleanOriginal, setUseCleanOriginal] = useState<boolean>(false);
  const [caption, setCaption] = useState<string>('');
  const [pendingTextPoint, setPendingTextPoint] = useState<{ x: number; y: number } | null>(null);
  const [textDraft, setTextDraft] = useState<string>('');
  const [canvasDims, setCanvasDims] = useState<{ width: number; height: number }>({
    width: 960,
    height: 640,
  });

  useEffect(() => {
    if (!photo) return;
    setStrokes([]);
    setActiveStroke(null);
    setUseCleanOriginal(false);
    setCaption(photo.caption ?? '');
    setPendingTextPoint(null);
    setTextDraft('');

    const img = new Image();
    img.onload = () => {
      bgImageRef.current = img;
      setCanvasDims({ width: img.naturalWidth || 960, height: img.naturalHeight || 640 });
    };
    img.src = photo.annotatedDataUrl || photo.originalDataUrl;
  }, [photo]);

  useEffect(() => {
    if (!photo || !useCleanOriginal) return;
    const img = new Image();
    img.onload = () => {
      bgImageRef.current = img;
      setCanvasDims({ width: img.naturalWidth || 960, height: img.naturalHeight || 640 });
      setStrokes([]);
    };
    img.src = photo.originalDataUrl;
  }, [useCleanOriginal, photo]);

  const drawSingleStroke = (ctx: CanvasRenderingContext2D, s: StrokeShape) => {
    if (s.points.length === 0) return;
    ctx.save();
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = s.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const start = s.points[0];
    const end = s.points[s.points.length - 1];

    if (s.tool === 'pen') {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x, s.points[i].y);
      }
      ctx.stroke();
    } else if (s.tool === 'rect') {
      ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
    } else if (s.tool === 'circle') {
      const rx = Math.abs(end.x - start.x) / 2;
      const ry = Math.abs(end.y - start.y) / 2;
      const cx = start.x + (end.x - start.x) / 2;
      const cy = start.y + (end.y - start.y) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.tool === 'arrow') {
      const headLen = Math.max(14, s.lineWidth * 4);
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle - Math.PI / 6),
        end.y - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        end.x - headLen * Math.cos(angle + Math.PI / 6),
        end.y - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    } else if (s.tool === 'text' && s.text) {
      const fontSize = Math.max(18, s.lineWidth * 4 + 8);
      ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
      const metrics = ctx.measureText(s.text);
      const padX = 8;
      const padY = 6;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillRect(start.x - padX, start.y - fontSize, metrics.width + padX * 2, fontSize + padY);
      ctx.fillStyle = s.color;
      ctx.fillText(s.text, start.x, start.y);
    }

    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = bgImageRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    strokes.forEach((s) => drawSingleStroke(ctx, s));
    if (activeStroke) {
      drawSingleStroke(ctx, activeStroke);
    }
  }, [strokes, activeStroke, canvasDims]);

  if (!photo) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (tool === 'text') {
      setPendingTextPoint(pt);
      setTextDraft('');
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveStroke({
      tool,
      color,
      lineWidth,
      points: [pt],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStroke) return;
    const pt = getCanvasPoint(e);
    if (activeStroke.tool === 'pen') {
      setActiveStroke({
        ...activeStroke,
        points: [...activeStroke.points, pt],
      });
    } else {
      setActiveStroke({
        ...activeStroke,
        points: [activeStroke.points[0], pt],
      });
    }
  };

  const handlePointerUp = () => {
    if (!activeStroke) return;
    if (activeStroke.points.length >= 1) {
      setStrokes((prev) => [...prev, activeStroke]);
    }
    setActiveStroke(null);
  };

  const handlePlaceText = () => {
    if (!pendingTextPoint || !textDraft.trim()) {
      setPendingTextPoint(null);
      return;
    }
    setStrokes((prev) => [
      ...prev,
      {
        tool: 'text',
        color,
        lineWidth,
        points: [pendingTextPoint],
        text: textDraft.trim(),
      },
    ]);
    setPendingTextPoint(null);
    setTextDraft('');
  };

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleResetToOriginal = () => {
    setUseCleanOriginal(true);
    setStrokes([]);
  };

  const handleSaveAnnotated = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    onSave(photo.id, dataUrl, caption.trim() || undefined);
    onClose();
  };

  const toolButtons: { id: DrawTool; label: string; icon: React.ReactNode }[] = [
    { id: 'arrow', label: 'Arrow', icon: <ArrowUpRight className="h-4 w-4" /> },
    { id: 'rect', label: 'Box', icon: <Square className="h-4 w-4" /> },
    { id: 'circle', label: 'Circle', icon: <Circle className="h-4 w-4" /> },
    { id: 'pen', label: 'Freehand', icon: <Pencil className="h-4 w-4" /> },
    { id: 'text', label: 'Label', icon: <Type className="h-4 w-4" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-markup-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-900 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 id="photo-markup-title" className="text-base font-bold text-white">
              Photo Defect Markup · {photo.name}
            </h2>
            <p className="text-xs text-slate-400">
              Draw arrows, boxes, circles, or callout labels directly on the field photo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close markup studio"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawing Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/60 px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {toolButtons.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTool(t.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tool === t.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Color Swatches */}
            <div className="flex items-center gap-1.5">
              {COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  title={c.label}
                  className={`h-7 w-7 rounded-md border-2 transition-transform ${
                    color === c.value ? 'scale-110 border-white' : 'border-slate-600'
                  }`}
                  style={{ backgroundColor: c.value }}
                  aria-label={`Select ${c.label} markup color`}
                />
              ))}
            </div>

            {/* Stroke Width */}
            <div className="flex items-center gap-1 rounded-md bg-slate-800 p-1">
              {[3, 5, 8].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setLineWidth(w)}
                  className={`rounded px-2.5 py-1 text-xs font-mono font-semibold ${
                    lineWidth === w ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {w}px
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokes.length === 0}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={handleResetToOriginal}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Original
              </button>
            </div>
          </div>
        </div>

        {/* Canvas Viewport */}
        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-slate-950 p-4">
          <canvas
            ref={canvasRef}
            width={canvasDims.width}
            height={canvasDims.height}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="max-h-[60vh] max-w-full touch-none cursor-crosshair rounded border border-slate-700 shadow-lg"
          />

          {pendingTextPoint && (
            <div className="absolute bottom-6 left-1/2 flex w-full max-w-sm -translate-x-1/2 items-center gap-2 rounded-lg border border-slate-600 bg-slate-900 p-3 shadow-xl">
              <input
                type="text"
                autoFocus
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handlePlaceText();
                  if (e.key === 'Escape') setPendingTextPoint(null);
                }}
                placeholder="Type defect callout text..."
                className="flex-1 rounded border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handlePlaceText}
                className="rounded bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Place
              </button>
              <button
                type="button"
                onClick={() => setPendingTextPoint(null)}
                className="rounded bg-slate-800 px-2.5 py-2 text-xs text-slate-300 hover:bg-slate-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col gap-3 border-t border-slate-800 bg-slate-900 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Optional photo caption or defect note..."
            className="min-h-[42px] flex-1 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
          />
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAnnotated}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              <Check className="h-4 w-4" />
              Save Markup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
