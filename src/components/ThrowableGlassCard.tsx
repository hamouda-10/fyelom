import React, { useEffect, useRef } from 'react';
import { STUDIO_ASSETS } from '../data/products';

interface ThrowableGlassCardProps {
  children: React.ReactNode;
  className?: string;
  /** Depth parallax multiplier in px (e.g. 14 - 24) */
  depth?: number;
  /** Base 3D Y-axis angle in degrees */
  baseRotateY?: number;
  /** Base 2D Z-axis tilt in degrees */
  baseRotateZ?: number;
  /** Background alignment hint for pre-blurred studio image */
  glassBgPos?: string;
  /** Shared normalized pointer coords ref (-1..1) */
  pointerNormRef: React.MutableRefObject<{ x: number; y: number }>;
  /** Disable throwing on small touch layouts */
  enablePhysics?: boolean;
  reducedMotion?: boolean;
}

export const ThrowableGlassCard: React.FC<ThrowableGlassCardProps> = ({
  children,
  className = '',
  depth = 18,
  baseRotateY = 0,
  baseRotateZ = 0,
  glassBgPos = 'center center',
  pointerNormRef,
  enablePhysics = true,
  reducedMotion = false,
}) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    // Spring throw offset
    ox: 0,
    oy: 0,
    vx: 0,
    vy: 0,
    // Cursor drift offset (eased 7% / frame)
    dx: 0,
    dy: 0,
    // Drag tracking
    dragging: false,
    startPx: 0,
    startPy: 0,
    startOx: 0,
    startOy: 0,
    lastPx: 0,
    lastPy: 0,
    lastTime: 0,
  });

  useEffect(() => {
    let rafId = 0;
    let alive = true;

    const tick = () => {
      if (!alive) return;
      rafId = requestAnimationFrame(tick);

      const el = elRef.current;
      if (!el) return;

      const s = stateRef.current;

      if (reducedMotion || !enablePhysics) {
        el.style.transform = `perspective(1100px) rotateY(${baseRotateY}deg) rotateZ(${baseRotateZ}deg)`;
        return;
      }

      // Cursor depth parallax eased at 7% per frame
      const targetDx = -pointerNormRef.current.x * depth;
      const targetDy = -pointerNormRef.current.y * (depth * 0.65);
      s.dx += (targetDx - s.dx) * 0.07;
      s.dy += (targetDy - s.dy) * 0.07;

      // Spring-back physics (stiffness 0.09, damping 0.82)
      if (!s.dragging) {
        s.vx = (s.vx - s.ox * 0.09) * 0.82;
        s.vy = (s.vy - s.oy * 0.09) * 0.82;
        s.ox += s.vx;
        s.oy += s.vy;
        if (Math.abs(s.ox) < 0.04 && Math.abs(s.vx) < 0.04) {
          s.ox = 0;
          s.vx = 0;
        }
        if (Math.abs(s.oy) < 0.04 && Math.abs(s.vy) < 0.04) {
          s.oy = 0;
          s.vy = 0;
        }
      }

      const tiltY = baseRotateY + pointerNormRef.current.x * 3.2 + Math.max(-14, Math.min(14, s.vx * 0.35));
      const tiltX = -pointerNormRef.current.y * 2.4;
      const tiltZ = baseRotateZ + Math.max(-8, Math.min(8, s.vx * 0.14));

      el.style.transform = `translate3d(${(s.ox + s.dx).toFixed(2)}px, ${(s.oy + s.dy).toFixed(2)}px, 0) perspective(1100px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) rotateZ(${tiltZ.toFixed(2)}deg)`;
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, [baseRotateY, baseRotateZ, depth, enablePhysics, pointerNormRef, reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enablePhysics || reducedMotion) return;
    // Allow interactive buttons/links/inputs inside the glass panel to click without triggering throw
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea, [data-no-throw]')) {
      return;
    }

    e.stopPropagation();
    const s = stateRef.current;
    s.dragging = true;
    s.startPx = e.clientX;
    s.startPy = e.clientY;
    s.startOx = s.ox;
    s.startOy = s.oy;
    s.lastPx = e.clientX;
    s.lastPy = e.clientY;
    s.lastTime = performance.now();
    s.vx = 0;
    s.vy = 0;

    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (!s.dragging) return;
    e.stopPropagation();

    const now = performance.now();
    const dt = Math.max(8, now - s.lastTime);
    const dx = e.clientX - s.lastPx;
    const dy = e.clientY - s.lastPy;

    s.ox = s.startOx + (e.clientX - s.startPx);
    s.oy = s.startOy + (e.clientY - s.startPy);
    // Velocity scaled to ~16ms frame step for natural throw impulse
    s.vx = (dx / dt) * 16;
    s.vy = (dy / dt) * 16;
    s.lastPx = e.clientX;
    s.lastPy = e.clientY;
    s.lastTime = now;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (!s.dragging) return;
    e.stopPropagation();
    s.dragging = false;
    try {
      (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors when pointer left
    }
  };

  return (
    <div
      ref={elRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={
        {
          '--glass-bg-url': `url(${STUDIO_ASSETS.modelFront})`,
          '--glass-bg-pos': glassBgPos,
          willChange: 'transform',
        } as React.CSSProperties
      }
      className={`vellum-glass select-none ${enablePhysics && !reducedMotion ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
    >
      {children}
    </div>
  );
};
