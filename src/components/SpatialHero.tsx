import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  DRESS_SIZES,
  DressSize,
  FABRIC_SWATCHES,
  FabricSwatch,
  formatEgp,
  Product,
  STUDIO_ASSETS,
} from '../data/products';
import { renderRecoloredGarmentCutout, renderRecoloredStudioDataUrl } from '../utils/recolorCanvas';
import { TurntableCanvas } from './TurntableCanvas';
import { ThrowableGlassCard } from './ThrowableGlassCard';

interface SpatialHeroProps {
  activeProduct: Product;
  activeSwatch: FabricSwatch;
  onSelectSwatch: (swatch: FabricSwatch) => void;
  selectedSize: DressSize;
  onSelectSize: (size: DressSize) => void;
  onAddToCart: (product: Product, swatch: FabricSwatch, size: DressSize) => void;
  cartCount: number;
  orderCount: number;
  onOpenCart: () => void;
  onOpenSearch: () => void;
  onOpenOrders: () => void;
  toastMessage: string | null;
}

const ANGLE_TARGETS = [
  { id: 'front', deg: 0, label: 'زاوية أمامية', src: STUDIO_ASSETS.modelFront, mirror: false },
  { id: 'right', deg: 90, label: 'زاوية جانبية يمنى', src: STUDIO_ASSETS.modelSide, mirror: false },
  { id: 'back', deg: 180, label: 'زاوية خلفية', src: STUDIO_ASSETS.modelBack, mirror: false },
  { id: 'left', deg: 270, label: 'زاوية جانبية يسرى', src: STUDIO_ASSETS.modelSide, mirror: true },
] as const;

function shortestDeltaDeg(from: number, to: number): number {
  const diff = ((((to - from) % 360) + 540) % 360) - 180;
  return diff;
}

export const SpatialHero: React.FC<SpatialHeroProps> = ({
  activeProduct,
  activeSwatch,
  onSelectSwatch,
  selectedSize,
  onSelectSize,
  onAddToCart,
  cartCount,
  orderCount,
  onOpenCart,
  onOpenSearch,
  onOpenOrders,
  toastMessage,
}) => {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [isDraggingStage, setIsDraggingStage] = useState(false);
  const [activeQuarter, setActiveQuarter] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [texturesReady, setTexturesReady] = useState(false);

  // Recolored garment cutout & 4 angle thumbnails
  const [garmentUrl, setGarmentUrl] = useState<string>(STUDIO_ASSETS.garmentIvory);
  const [thumbUrls, setThumbUrls] = useState<string[]>([
    STUDIO_ASSETS.modelFront,
    STUDIO_ASSETS.modelSide,
    STUDIO_ASSETS.modelBack,
    STUDIO_ASSETS.modelSide,
  ]);

  // Physics & animation refs for zero-lag 60fps WebGL loop
  const angleDegRef = useRef<number>(0);
  const baseAngleRef = useRef<number>(0);
  const followAngleRef = useRef<number>(0);
  const velocityRef = useRef<number>(0);
  const needsDrawRef = useRef<boolean>(true);
  const pointerNormRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStateRef = useRef({
    active: false,
    lastX: 0,
  });

  // Animated swing transition (intro spin or thumbnail hover/click)
  const tweenRef = useRef<{
    active: boolean;
    startAngle: number;
    delta: number;
    startTime: number;
    duration: number;
  }>({
    active: false,
    startAngle: 0,
    delta: 0,
    startTime: 0,
    duration: 700,
  });

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(mqMotion.matches);
    updateMotion();
    mqMotion.addEventListener('change', updateMotion);

    const updateSize = () => setIsDesktop(window.innerWidth >= 1024);
    updateSize();
    window.addEventListener('resize', updateSize);

    return () => {
      mqMotion.removeEventListener('change', updateMotion);
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Re-render garment card cutout & 4 angle thumbnails whenever swatch changes
  useEffect(() => {
    let cancelled = false;

    renderRecoloredGarmentCutout(STUDIO_ASSETS.garmentIvory, activeSwatch, {
      keepBackground: false,
      width: 280,
      height: 370,
    }).then((url) => {
      if (!cancelled) setGarmentUrl(url);
    });

    Promise.all(
      ANGLE_TARGETS.map((t) =>
        renderRecoloredStudioDataUrl(t.src, activeSwatch, {
          mirror: t.mirror,
          cropCenterStrip: true,
          width: 140,
          height: 210,
        })
      )
    ).then((urls) => {
      if (!cancelled) setThumbUrls(urls);
    });

    return () => {
      cancelled = true;
    };
  }, [activeSwatch]);

  // Intro 360° smooth turn (1.5s) once WebGL textures are ready
  const handleCanvasReady = useCallback(() => {
    setTexturesReady(true);
    if (reducedMotion) return;
    tweenRef.current = {
      active: true,
      startAngle: 0,
      delta: 360,
      startTime: performance.now(),
      duration: 1500,
    };
  }, [reducedMotion]);

  // Swing smoothly along shortest angular arc to a target angle
  const swingToAngle = useCallback(
    (targetDeg: number, durationMs: number) => {
      velocityRef.current = 0;
      if (reducedMotion) {
        baseAngleRef.current = targetDeg;
        followAngleRef.current = 0;
        angleDegRef.current = targetDeg;
        needsDrawRef.current = true;
        return;
      }
      const current = baseAngleRef.current;
      const delta = shortestDeltaDeg(current, targetDeg);
      tweenRef.current = {
        active: true,
        startAngle: current,
        delta,
        startTime: performance.now(),
        duration: durationMs,
      };
    },
    [reducedMotion]
  );

  // Main 60fps turntable physics & cursor-follow loop
  useEffect(() => {
    let rafId = 0;
    let alive = true;
    let lastQuarter = 0;

    const step = (now: number) => {
      if (!alive) return;
      rafId = requestAnimationFrame(step);

      const tw = tweenRef.current;
      if (tw.active) {
        const t = Math.min(1, (now - tw.startTime) / tw.duration);
        // Smooth cubic ease-in-out
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        baseAngleRef.current = tw.startAngle + tw.delta * eased;
        if (t >= 1) {
          tw.active = false;
          baseAngleRef.current = ((tw.startAngle + tw.delta) % 360 + 360) % 360;
        }
      } else if (!dragStateRef.current.active) {
        // Inertia momentum (velocity * 0.945 per frame)
        if (Math.abs(velocityRef.current) > 0.02) {
          baseAngleRef.current += velocityRef.current;
          velocityRef.current *= 0.945;
        } else {
          velocityRef.current = 0;
        }
      }

      // Gentle cursor follow (+/- 24 deg, eased at 6% per frame when idle)
      if (!reducedMotion && !dragStateRef.current.active && !tw.active) {
        const targetFollow = pointerNormRef.current.x * 24;
        followAngleRef.current += (targetFollow - followAngleRef.current) * 0.06;
      } else if (dragStateRef.current.active || tw.active) {
        followAngleRef.current *= 0.85;
      }

      const finalAngle = baseAngleRef.current + followAngleRef.current;
      angleDegRef.current = finalAngle;

      const norm = ((finalAngle % 360) + 360) % 360;
      const quarter = Math.round(norm / 90) % 4;
      if (quarter !== lastQuarter) {
        lastQuarter = quarter;
        setActiveQuarter(quarter);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Keyboard arrow rotation support (Left / Right arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        tweenRef.current.active = false;
        velocityRef.current = -4.2;
      } else if (e.key === 'ArrowLeft') {
        tweenRef.current.active = false;
        velocityRef.current = 4.2;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Stage pointer handlers (drag anywhere outside panels to rotate 360°)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('.vellum-glass, button, a, input, nav, header')) return;

    tweenRef.current.active = false;
    dragStateRef.current.active = true;
    dragStateRef.current.lastX = e.clientX;
    velocityRef.current = 0;
    setIsDraggingStage(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    pointerNormRef.current.x = Math.max(-1, Math.min(1, nx));
    pointerNormRef.current.y = Math.max(-1, Math.min(1, ny));

    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    dragStateRef.current.lastX = e.clientX;

    // 0.42 deg per pixel — dragging right turns the side facing the viewer right
    const degDelta = -dx * 0.42;
    baseAngleRef.current += degDelta;
    velocityRef.current = degDelta * 0.68;
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDraggingStage(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  // Horizontal trackpad wheel or Shift+Wheel spins the model without trapping normal vertical scroll
  const handleStageWheel = (e: React.WheelEvent<HTMLElement>) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      e.preventDefault();
      tweenRef.current.active = false;
      const delta = Math.abs(e.deltaX) > 0 ? e.deltaX : e.deltaY;
      baseAngleRef.current += delta * 0.25;
      velocityRef.current = delta * 0.08;
    }
  };

  const handleAddClick = () => {
    onAddToCart(activeProduct, activeSwatch, selectedSize);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1900);
  };

  return (
    <section
      id="hero-360"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onWheel={handleStageWheel}
      className={`relative h-[100svh] min-h-[700px] w-full overflow-hidden bg-[#1A1140] select-none ${
        isDraggingStage ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Full-bleed WebGL 360° Studio Canvas */}
      <div className="absolute inset-0 z-0">
        <TurntableCanvas
          angleDegRef={angleDegRef}
          swatch={activeSwatch}
          onReady={handleCanvasReady}
          needsDrawRef={needsDrawRef}
        />
      </div>

      {/* Subtle top & bottom gradient scrims for crisp contrast without muting the studio */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-[#130b30]/65 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-36 bg-gradient-to-t from-[#1A1140] via-[#1A1140]/45 to-transparent"
      />

      {/* Top Glass Pill Navbar — Strict 3-Zone Contract */}
      <header className="pointer-events-none fixed inset-x-0 top-4 z-40 flex justify-center px-4 sm:px-6">
        <div
          style={
            {
              '--glass-bg-url': `url(${STUDIO_ASSETS.modelFront})`,
              '--glass-bg-pos': 'center top',
            } as React.CSSProperties
          }
          className="vellum-glass pointer-events-auto flex h-14 w-full max-w-5xl items-center justify-between gap-8 rounded-full! px-5 sm:px-7"
        >
          {/* Zone 1: Brand Wordmark (single element, Ruqaa script) */}
          <a
            href="#hero-360"
            className="font-ruqaa shrink-0 whitespace-nowrap text-2xl font-bold tracking-wide text-white transition-opacity hover:opacity-85 sm:text-3xl"
          >
            فيلّوم
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden items-center gap-7 text-sm font-medium text-white/85 md:flex"
          >
            <a
              href="#hero-360"
              className="shrink-0 whitespace-nowrap border-b border-white pb-0.5 text-white transition-colors"
            >
              المتجر ٣٦٠°
            </a>
            <a
              href="#collection"
              className="shrink-0 whitespace-nowrap pb-0.5 text-white/80 transition-colors hover:text-white"
            >
              التشكيلة
            </a>
            <a
              href="#atelier"
              className="shrink-0 whitespace-nowrap pb-0.5 text-white/80 transition-colors hover:text-white"
            >
              حرفيتنا
            </a>
            <a
              href="#payment-trust"
              className="shrink-0 whitespace-nowrap pb-0.5 text-white/80 transition-colors hover:text-white"
            >
              الدفع والشحن
            </a>
          </nav>

          {/* Zone 3: Interactive Icons (Search, Account/Orders, Bag with Counter) */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="البحث في المنتجات"
              className="flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onOpenOrders}
              aria-label="حسابي وطلباتي"
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
              </svg>
              {orderCount > 0 && (
                <span className="tabular-nums absolute top-1 left-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#2A1B55]">
                  {orderCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label="حقيبة التسوق"
              className="relative flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 text-sm font-medium text-white transition-all hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M6 8h12l1 12H5L6 8Z" strokeLinejoin="round" />
                <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
              </svg>
              <span className="hidden whitespace-nowrap sm:inline">الحقيبة</span>
              {cartCount > 0 && (
                <span className="tabular-nums flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-[#2A1B55] transition-transform">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* White Toast Notification Dropping From Navbar */}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 transition-all duration-300 ${
          toastMessage ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0'
        }`}
      >
        {toastMessage && (
          <div className="flex items-center gap-2.5 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#2A1B55] shadow-2xl">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{toastMessage}</span>
          </div>
        )}
      </div>

      {/* Spatial Frame Overlay — Centered 1400px Max Design Stage */}
      <div className="pointer-events-none relative z-20 mx-auto flex h-full w-full max-w-[1440px] flex-col justify-between px-4 pt-20 pb-5 sm:px-8 lg:block">
        {/* 1. COPY CARD (Right side in RTL on desktop; compact top-right headline on tablet; hidden on phones) */}
        <div className="hidden lg:pointer-events-auto lg:absolute lg:top-[22%] lg:right-[6%] lg:block lg:w-[320px] xl:right-[9%] xl:w-[340px]">
          <ThrowableGlassCard
            depth={22}
            baseRotateY={-12}
            baseRotateZ={-1.2}
            glassBgPos="right center"
            pointerNormRef={pointerNormRef}
            enablePhysics={isDesktop}
            reducedMotion={reducedMotion}
            className="p-7"
          >
            <h1 className="font-ruqaa text-balance text-4xl font-bold leading-snug text-white xl:text-[2.65rem]">
              أناقة تُرى من كل زاوية
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-white/85">
              {activeProduct.nameAr} باللون{' '}
              <span className="font-semibold text-white">{activeSwatch.adjectiveAr}</span>. تصميم محتشم بالكامل بقصة انسيابية خالدة ترافقكِ برقي من النهار إلى المساء.
            </p>
            <div className="mt-6 h-px w-24 bg-white/35" />
            <div className="mt-5 flex items-center justify-between text-xs text-white/75">
              <span>تغطية كاملة · ساتان طبيعي</span>
              <a
                href="#collection"
                data-no-throw
                className="font-semibold text-white underline-offset-4 hover:underline"
              >
                التشكيلة ←
              </a>
            </div>
          </ThrowableGlassCard>
        </div>

        {/* Tablet compact copy header */}
        <div className="pointer-events-auto hidden max-w-[240px] md:block lg:hidden">
          <div className="vellum-glass p-4">
            <h1 className="font-ruqaa text-2xl font-bold text-white">أناقة تُرى من كل زاوية</h1>
            <p className="mt-1 text-xs text-white/80">
              {activeProduct.nameAr} · {activeSwatch.nameAr}
            </p>
          </div>
        </div>

        {/* 2. GARMENT & SWATCHES CARD (Upper Left in RTL on desktop; bottom pair on mobile) */}
        <div className="pointer-events-auto mt-auto grid grid-cols-2 gap-3 sm:gap-4 lg:mt-0 lg:block">
          <div className="lg:absolute lg:top-[15%] lg:left-[5%] lg:w-[305px] xl:left-[8%] xl:w-[320px]">
            <ThrowableGlassCard
              depth={16}
              baseRotateY={7}
              baseRotateZ={0.6}
              glassBgPos="left top"
              pointerNormRef={pointerNormRef}
              enablePhysics={isDesktop}
              reducedMotion={reducedMotion}
              className="p-4 sm:p-5"
            >
              <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-between">
                {/* Isolated recolored modest dress preview */}
                <div className="relative flex h-28 w-24 shrink-0 items-center justify-center sm:h-40 sm:w-32">
                  <img
                    src={garmentUrl}
                    alt={`${activeProduct.nameAr} باللون ${activeSwatch.nameAr}`}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)] transition-transform duration-300"
                  />
                </div>

                {/* 6 Round Swatches: 3x2 on mobile, 2x3 on desktop */}
                <div className="flex flex-col items-center gap-2.5 sm:items-start">
                  <span className="text-xs font-medium text-white/75">اختاري اللون</span>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-2 sm:gap-3">
                    {FABRIC_SWATCHES.map((sw) => {
                      const isSelected = sw.id === activeSwatch.id;
                      return (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => onSelectSwatch(sw)}
                          title={sw.nameAr}
                          aria-label={`تغيير لون الفستان إلى ${sw.nameAr}`}
                          aria-pressed={isSelected}
                          className={`group relative h-8 w-8 rounded-full transition-transform duration-200 hover:scale-[1.14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-9 sm:w-9 ${
                            isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-[#261A54]' : 'ring-1 ring-white/30'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </ThrowableGlassCard>
          </div>

          {/* 3. BUY CARD (Lower Left in RTL on desktop; beside Garment card on mobile) */}
          <div className="lg:absolute lg:top-[50%] lg:left-[4%] lg:w-[320px] xl:left-[6.5%] xl:w-[336px]">
            <ThrowableGlassCard
              depth={20}
              baseRotateY={11}
              baseRotateZ={-2.1}
              glassBgPos="left bottom"
              pointerNormRef={pointerNormRef}
              enablePhysics={isDesktop}
              reducedMotion={reducedMotion}
              className="flex h-full flex-col justify-between p-4 sm:p-6"
            >
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="tabular-nums text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {formatEgp(activeProduct.priceEgp)}
                  </div>
                  <span className="text-xs font-medium text-white/75 sm:text-sm">
                    {activeSwatch.nameAr}
                  </span>
                </div>

                {/* Size Selector Pills */}
                <div className="mt-3 sm:mt-4">
                  <div className="mb-2 flex items-center justify-between text-xs text-white/75">
                    <span>المقاس:</span>
                    <span className="hidden text-[11px] text-white/60 sm:inline">قصّة محتشمة مريحة</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {DRESS_SIZES.map((size) => {
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => onSelectSize(size)}
                          aria-pressed={active}
                          className={`h-8 min-w-9 rounded-full px-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-white sm:h-9 sm:min-w-10 ${
                            active
                              ? 'bg-white text-[#2A1B55] shadow-md'
                              : 'border border-white/25 bg-white/8 text-white/90 hover:bg-white/18'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Primary Add to Bag Pill Button */}
              <button
                type="button"
                onClick={handleAddClick}
                className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-white sm:mt-5 sm:h-12 ${
                  addedFeedback
                    ? 'border-white bg-white text-[#2A1B55] shadow-lg'
                    : 'border-white/55 bg-white/10 text-white hover:bg-white hover:text-[#2A1B55]'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="whitespace-nowrap">تمت الإضافة ✓</span>
                  </>
                ) : (
                  <>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M6 8h12l1 12H5L6 8Z" strokeLinejoin="round" />
                      <path d="M9 8V6a3 3 0 0 1 6 0v2" strokeLinecap="round" />
                    </svg>
                    <span className="whitespace-nowrap">أضيفي إلى الحقيبة</span>
                  </>
                )}
              </button>
            </ThrowableGlassCard>
          </div>
        </div>

        {/* 4. CENTER BOTTOM HINT & 4-ANGLE THUMBNAIL STRIP */}
        <div className="pointer-events-none hidden lg:absolute lg:inset-x-0 lg:bottom-5 lg:flex lg:flex-col lg:items-center lg:gap-3">
          {/* Drag to turn 360° Hint (hides while dragging) */}
          <div
            className={`flex items-center gap-3 text-xs font-medium tracking-wide text-white/85 transition-opacity duration-200 ${
              isDraggingStage ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <svg width="22" height="12" viewBox="0 0 24 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M22 10C17 4 9 3 3 6" strokeLinecap="round" />
              <path d="M6 2.5L2.5 6.2L6.8 8.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>{texturesReady ? 'اسحبي للتدوير ٣٦٠°' : 'جاري تجهيز العرض ٣٦٠°...'}</span>
            <svg
              width="22"
              height="12"
              viewBox="0 0 24 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="-scale-x-100"
            >
              <path d="M22 10C17 4 9 3 3 6" strokeLinecap="round" />
              <path d="M6 2.5L2.5 6.2L6.8 8.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Angle Strip Glass Tray (4 full-figure thumbnails, no overlaid text) */}
          <div
            style={
              {
                '--glass-bg-url': `url(${STUDIO_ASSETS.modelFront})`,
                '--glass-bg-pos': 'center bottom',
              } as React.CSSProperties
            }
            className="vellum-glass pointer-events-auto flex items-center gap-2.5 rounded-2xl! p-2"
          >
            {ANGLE_TARGETS.map((angleObj, idx) => {
              const isSelected = activeQuarter === idx;
              return (
                <button
                  key={angleObj.id}
                  type="button"
                  onMouseEnter={() => swingToAngle(angleObj.deg, 700)}
                  onClick={() => swingToAngle(angleObj.deg, 380)}
                  aria-label={angleObj.label}
                  className={`relative h-[78px] w-[62px] overflow-hidden rounded-xl bg-[#1A1140] transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-white ${
                    isSelected ? 'ring-2 ring-white' : 'ring-1 ring-white/20 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={thumbUrls[idx]}
                    alt={angleObj.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle Scroll Cue to Full Storefront on Mobile/Desktop */}
      <a
        href="#collection"
        aria-label="الانتقال إلى متجر المنتجات"
        className="pointer-events-auto absolute bottom-5 right-6 z-30 hidden items-center gap-2 text-xs font-medium text-white/70 transition-colors hover:text-white xl:flex"
      >
        <span>تصفّحي جميع الفساتين</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
    </section>
  );
};
