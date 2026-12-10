import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { CANVAS_THEMES, type CanvasThemePalette } from '@/constants/colors';
import type { Vec2 } from '@/math/vector';

export interface CanvasViewport {
  /** World-space point at canvas center */
  centerX: number;
  centerY: number;
  /** Pixels per 1 world unit */
  scale: number;
}

export interface DraggableHandle {
  id: string;
  position: Vec2;
  color: string;
  label?: string;
}

export interface CanvasDrawContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  viewport: CanvasViewport;
  theme: CanvasThemePalette;
  toScreen: (p: Vec2) => readonly [number, number];
  toWorld: (sx: number, sy: number) => Vec2;
  drawArrow: (
    from: Vec2,
    to: Vec2,
    options: {
      color: string;
      lineWidth?: number;
      headLength?: number;
      dashed?: boolean;
      alpha?: number;
      label?: string;
      labelOffset?: readonly [number, number];
    },
  ) => void;
  drawSegment: (
    from: Vec2,
    to: Vec2,
    options: {
      color: string;
      lineWidth?: number;
      dashed?: boolean;
      alpha?: number;
    },
  ) => void;
  drawPoint: (
    at: Vec2,
    options: {
      color: string;
      radius?: number;
      strokeColor?: string;
      label?: string;
    },
  ) => void;
  drawLabel: (text: string, worldPos: Vec2, color: string, offset?: readonly [number, number]) => void;
}

interface Canvas2DProps {
  themeMode: 'dark' | 'light';
  handles?: DraggableHandle[];
  snapToGrid?: boolean;
  snapStep?: number;
  onDragHandle?: (id: string, nextPos: Vec2) => void;
  draw: (dc: CanvasDrawContext) => void;
  initialScale?: number;
  className?: string;
  overlayTopLeft?: React.ReactNode;
}

const MIN_SCALE = 24;
const MAX_SCALE = 180;

export function Canvas2D({
  themeMode,
  handles = [],
  snapToGrid = true,
  snapStep = 0.5,
  onDragHandle,
  draw,
  initialScale = 64,
  className = '',
  overlayTopLeft,
}: Canvas2DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [viewport, setViewport] = useState<CanvasViewport>({
    centerX: 0,
    centerY: 0,
    scale: initialScale,
  });
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });
  const [hoveredHandleId, setHoveredHandleId] = useState<string | null>(null);
  const [draggingHandleId, setDraggingHandleId] = useState<string | null>(null);
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number; cx: number; cy: number }>({
    x: 0,
    y: 0,
    cx: 0,
    cy: 0,
  });

  // Track container resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setSize({ width, height });
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toScreen = useCallback(
    (p: Vec2): readonly [number, number] => {
      const sx = size.width / 2 + (p[0] - viewport.centerX) * viewport.scale;
      const sy = size.height / 2 - (p[1] - viewport.centerY) * viewport.scale;
      return [sx, sy];
    },
    [size.width, size.height, viewport],
  );

  const toWorld = useCallback(
    (sx: number, sy: number): Vec2 => {
      const wx = viewport.centerX + (sx - size.width / 2) / viewport.scale;
      const wy = viewport.centerY - (sy - size.height / 2) / viewport.scale;
      return [wx, wy];
    },
    [size.width, size.height, viewport],
  );

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;

    ctx.save();
    ctx.scale(dpr, dpr);

    const theme = CANVAS_THEMES[themeMode];

    // Background
    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, size.width, size.height);

    // Coordinate grid
    const [minX, maxY] = toWorld(0, 0);
    const [maxX, minY] = toWorld(size.width, size.height);

    // Minor grid (0.5 units when zoomed in enough)
    if (viewport.scale >= 44) {
      ctx.strokeStyle = theme.gridMinor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const startX = Math.floor(minX * 2) / 2;
      for (let x = startX; x <= maxX; x += 0.5) {
        if (Math.abs(x - Math.round(x)) < 1e-6) continue;
        const [sx] = toScreen([x, 0]);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, size.height);
      }
      const startY = Math.floor(minY * 2) / 2;
      for (let y = startY; y <= maxY; y += 0.5) {
        if (Math.abs(y - Math.round(y)) < 1e-6) continue;
        const [, sy] = toScreen([0, y]);
        ctx.moveTo(0, sy);
        ctx.lineTo(size.width, sy);
      }
      ctx.stroke();
    }

    // Major integer grid
    ctx.strokeStyle = theme.gridMajor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.floor(minX); x <= Math.ceil(maxX); x += 1) {
      if (x === 0) continue;
      const [sx] = toScreen([x, 0]);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, size.height);
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y += 1) {
      if (y === 0) continue;
      const [, sy] = toScreen([0, y]);
      ctx.moveTo(0, sy);
      ctx.lineTo(size.width, sy);
    }
    ctx.stroke();

    // Axes
    const [originX, originY] = toScreen([0, 0]);
    ctx.strokeStyle = theme.axis;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(size.width, originY);
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, size.height);
    ctx.stroke();

    // Axis tick labels
    ctx.fillStyle = theme.axisLabel;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const tickStep = viewport.scale < 36 ? 2 : 1;
    for (let x = Math.floor(minX); x <= Math.ceil(maxX); x += tickStep) {
      if (x === 0) continue;
      const [sx] = toScreen([x, 0]);
      const clampedY = Math.max(8, Math.min(size.height - 20, originY + 6));
      ctx.fillText(String(x), sx, clampedY);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y += tickStep) {
      if (y === 0) continue;
      const [, sy] = toScreen([0, y]);
      const clampedX = Math.max(24, Math.min(size.width - 8, originX - 7));
      ctx.fillText(String(y), clampedX, sy);
    }

    // Helper drawing primitives
    const drawLabel = (
      text: string,
      worldPos: Vec2,
      color: string,
      offset: readonly [number, number] = [10, -10],
    ) => {
      const [sx, sy] = toScreen(worldPos);
      const tx = sx + offset[0];
      const ty = sy + offset[1];
      ctx.save();
      ctx.font = '600 13px "Inter", "Noto Sans TC", system-ui, sans-serif';
      const metrics = ctx.measureText(text);
      const padX = 5;
      const padY = 3;
      const boxW = metrics.width + padX * 2;
      const boxH = 18 + padY;
      ctx.fillStyle = theme.labelBg;
      ctx.beginPath();
      ctx.roundRect(tx - padX, ty - boxH / 2, boxW, boxH, 5);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, tx, ty + 1);
      ctx.restore();
    };

    const drawSegment: CanvasDrawContext['drawSegment'] = (from, to, opts) => {
      const [x1, y1] = toScreen(from);
      const [x2, y2] = toScreen(to);
      ctx.save();
      ctx.strokeStyle = opts.color;
      ctx.lineWidth = opts.lineWidth ?? 1.8;
      ctx.globalAlpha = opts.alpha ?? 1;
      if (opts.dashed) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const drawArrow: CanvasDrawContext['drawArrow'] = (from, to, opts) => {
      const [x1, y1] = toScreen(from);
      const [x2, y2] = toScreen(to);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 1.5) return;

      const angle = Math.atan2(dy, dx);
      const headLength = Math.min(opts.headLength ?? 12, len * 0.45);
      const lineWidth = opts.lineWidth ?? 2.8;

      ctx.save();
      ctx.strokeStyle = opts.color;
      ctx.fillStyle = opts.color;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.globalAlpha = opts.alpha ?? 1;
      if (opts.dashed) ctx.setLineDash([6, 5]);

      const shaftEndX = x2 - Math.cos(angle) * (headLength * 0.72);
      const shaftEndY = y2 - Math.sin(angle) * (headLength * 0.72);

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(shaftEndX, shaftEndY);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - headLength * Math.cos(angle - Math.PI / 6),
        y2 - headLength * Math.sin(angle - Math.PI / 6),
      );
      ctx.lineTo(
        x2 - headLength * Math.cos(angle + Math.PI / 6),
        y2 - headLength * Math.sin(angle + Math.PI / 6),
      );
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (opts.label) {
        drawLabel(opts.label, to, opts.color, opts.labelOffset ?? [10, -10]);
      }
    };

    const drawPoint: CanvasDrawContext['drawPoint'] = (at, opts) => {
      const [sx, sy] = toScreen(at);
      ctx.save();
      ctx.fillStyle = opts.color;
      ctx.beginPath();
      ctx.arc(sx, sy, opts.radius ?? 5, 0, Math.PI * 2);
      ctx.fill();
      if (opts.strokeColor) {
        ctx.strokeStyle = opts.strokeColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
      if (opts.label) {
        drawLabel(opts.label, at, opts.color, [10, -10]);
      }
    };

    // Custom module scene
    draw({
      ctx,
      width: size.width,
      height: size.height,
      viewport,
      theme,
      toScreen,
      toWorld,
      drawArrow,
      drawSegment,
      drawPoint,
      drawLabel,
    });

    // Draw interactive handles on top
    for (const handle of handles) {
      const [hx, hy] = toScreen(handle.position);
      const isActive =
        draggingHandleId === handle.id || hoveredHandleId === handle.id;
      ctx.save();
      if (isActive) {
        ctx.fillStyle = handle.color;
        ctx.globalAlpha = 0.24;
        ctx.beginPath();
        ctx.arc(hx, hy, 15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = handle.color;
      ctx.strokeStyle = theme.handleStroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(hx, hy, isActive ? 7.5 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [
    size,
    viewport,
    themeMode,
    draw,
    handles,
    hoveredHandleId,
    draggingHandleId,
    toScreen,
    toWorld,
  ]);

  const findHitHandle = (clientX: number, clientY: number): string | null => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    let closestId: string | null = null;
    let closestDist = 18;
    for (const h of handles) {
      const [hx, hy] = toScreen(h.position);
      const dist = Math.hypot(sx - hx, sy - hy);
      if (dist <= closestDist) {
        closestDist = dist;
        closestId = h.id;
      }
    }
    return closestId;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const hitId = findHitHandle(e.clientX, e.clientY);
    if (hitId && onDragHandle) {
      setDraggingHandleId(hitId);
      return;
    }

    isPanningRef.current = true;
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      cx: viewport.centerX,
      cy: viewport.centerY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (draggingHandleId && onDragHandle) {
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      let [wx, wy] = toWorld(sx, sy);
      if (snapToGrid) {
        wx = Math.round(wx / snapStep) * snapStep;
        wy = Math.round(wy / snapStep) * snapStep;
      } else {
        wx = Math.round(wx * 20) / 20;
        wy = Math.round(wy * 20) / 20;
      }
      onDragHandle(draggingHandleId, [wx, wy]);
      return;
    }

    if (isPanningRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      const dy = e.clientY - panStartRef.current.y;
      setViewport((prev) => ({
        ...prev,
        centerX: panStartRef.current.cx - dx / prev.scale,
        centerY: panStartRef.current.cy + dy / prev.scale,
      }));
      return;
    }

    const hitId = findHitHandle(e.clientX, e.clientY);
    setHoveredHandleId(hitId);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    canvasRef.current?.releasePointerCapture(e.pointerId);
    setDraggingHandleId(null);
    isPanningRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setViewport((prev) => ({
      ...prev,
      scale: Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev.scale * factor)),
    }));
  };

  const resetView = () => {
    setViewport({ centerX: 0, centerY: 0, scale: initialScale });
  };

  const zoomBy = (factor: number) => {
    setViewport((prev) => ({
      ...prev,
      scale: Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev.scale * factor)),
    }));
  };

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`block h-full w-full touch-none ${
          draggingHandleId
            ? 'cursor-grabbing'
            : hoveredHandleId
              ? 'cursor-grab'
              : 'cursor-move'
        }`}
      />

      {overlayTopLeft && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col gap-2">
          {overlayTopLeft}
        </div>
      )}

      {/* Zoom & Reset controls */}
      <div className="absolute right-3 bottom-3 z-10 flex items-center gap-1.5 rounded-lg border border-slate-700/70 bg-slate-900/85 p-1 shadow-lg backdrop-blur-md [.light_&]:border-slate-300 [.light_&]:bg-white/90">
        <button
          type="button"
          onClick={() => zoomBy(1.2)}
          title="放大 (Zoom In)"
          className="rounded p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.2)}
          title="縮小 (Zoom Out)"
          className="rounded p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-700/70 [.light_&]:bg-slate-300" />
        <button
          type="button"
          onClick={resetView}
          title="重置視角 (Reset View)"
          className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white [.light_&]:text-slate-700 [.light_&]:hover:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>重置視角</span>
        </button>
      </div>
    </div>
  );
}
