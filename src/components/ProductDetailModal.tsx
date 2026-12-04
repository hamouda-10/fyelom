import React, { useEffect, useState } from 'react';
import {
  DressSize,
  FabricSwatch,
  formatEgp,
  getSwatchById,
  Product,
} from '../data/products';
import { renderRecoloredGarmentCutout, renderRecoloredStudioDataUrl } from '../utils/recolorCanvas';

interface ProductDetailModalProps {
  product: Product | null;
  initialSwatch: FabricSwatch;
  onClose: () => void;
  onAddToCart: (product: Product, swatch: FabricSwatch, size: DressSize) => void;
  onTryInTurntable: (product: Product, swatch: FabricSwatch) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  initialSwatch,
  onClose,
  onAddToCart,
  onTryInTurntable,
}) => {
  const [selectedSwatch, setSelectedSwatch] = useState<FabricSwatch>(initialSwatch);
  const [selectedSize, setSelectedSize] = useState<DressSize>('S');
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  useEffect(() => {
    setSelectedSwatch(initialSwatch);
    setSelectedSize('S');
    setShowSizeGuide(false);
  }, [product, initialSwatch]);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;

    if (product.imageMode === 'recolor-studio') {
      renderRecoloredStudioDataUrl(product.imageUrl, selectedSwatch, {
        cropCenterStrip: false,
        width: 540,
        height: 720,
      }).then((url) => {
        if (!cancelled) setPreviewSrc(url);
      });
    } else if (product.imageMode === 'recolor-garment') {
      renderRecoloredGarmentCutout(product.imageUrl, selectedSwatch, {
        keepBackground: true,
        width: 540,
        height: 720,
      }).then((url) => {
        if (!cancelled) setPreviewSrc(url);
      });
    } else {
      setPreviewSrc(product.imageUrl);
    }

    return () => {
      cancelled = true;
    };
  }, [product, selectedSwatch]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const monthlyValu = Math.ceil((product.priceEgp * 1.08) / 12);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.nameAr}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0824]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-3xl border border-white/18 bg-[#1E1448] shadow-2xl md:grid-cols-2"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق تفاصيل المنتج"
          className="absolute top-4 left-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#1A1140]/80 text-white transition-colors hover:bg-white hover:text-[#2A1B55]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
          </svg>
        </button>

        {/* Left/Right Studio Portrait Column */}
        <div className="relative flex min-h-[340px] items-center justify-center bg-[#150E36] md:min-h-[540px]">
          <img
            src={previewSrc || product.imageUrl}
            alt={`${product.nameAr} — ${selectedSwatch.nameAr}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top"
          />
          <button
            type="button"
            onClick={() => {
              onTryInTurntable(product, selectedSwatch);
              onClose();
            }}
            className="absolute right-4 bottom-4 flex items-center gap-2 rounded-full border border-white/30 bg-[#1A1140]/85 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#2A1B55]"
          >
            <span>جرّبيها في العرض ٣٦٠°</span>
          </button>
        </div>

        {/* Contiguous Purchase Module */}
        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-white/60">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>متوفر للشحن الفوري في مصر</span>
            </div>

            <h2 className="font-ruqaa mt-2 text-3xl font-bold text-white">{product.nameAr}</h2>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="tabular-nums text-2xl font-bold text-white">
                {formatEgp(product.priceEgp)}
              </span>
              {product.originalPriceEgp && (
                <span className="tabular-nums text-sm text-white/45 line-through">
                  {formatEgp(product.originalPriceEgp)}
                </span>
              )}
              <span className="text-xs text-white/65">
                أو تقسيط شهري من <span className="tabular-nums font-semibold text-white">{formatEgp(monthlyValu)}</span> عبر فاليو
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-white/80">{product.descriptionAr}</p>

            {/* Swatch Selector */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="text-white/70">اللون المختار:</span>
                <span className="font-semibold text-white">{selectedSwatch.nameAr}</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {product.availableSwatches.map((swId) => {
                  const sw = getSwatchById(swId);
                  const active = sw.id === selectedSwatch.id;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setSelectedSwatch(sw)}
                      aria-label={`اختيار اللون ${sw.nameAr}`}
                      className={`h-8 w-8 rounded-full transition-transform hover:scale-110 ${
                        active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1E1448]' : 'ring-1 ring-white/30'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Size Selector + Guide */}
            <div className="mt-6">
              <div className="mb-2.5 flex items-center justify-between text-xs">
                <span className="text-white/70">اختاري المقاس:</span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide((v) => !v)}
                  className="text-white underline underline-offset-4 hover:text-white/80"
                >
                  {showSizeGuide ? 'إخفاء دليل المقاسات' : 'دليل المقاسات بالسنتيمتر'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`h-10 min-w-12 rounded-full px-3.5 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-white text-[#2A1B55]'
                          : 'border border-white/20 bg-white/6 text-white hover:bg-white/14'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>

              {showSizeGuide && (
                <div className="mt-3 overflow-hidden rounded-xl border border-white/12 bg-[#160F38] p-3 text-xs text-white/80">
                  <div className="grid grid-cols-4 border-b border-white/10 pb-2 font-semibold text-white">
                    <span>المقاس</span>
                    <span>الصدر</span>
                    <span>الأكمام</span>
                    <span>الطول</span>
                  </div>
                  {[
                    ['XS', '٩٢ سم', '٦٠ سم', '١٤٢ سم'],
                    ['S', '٩٦ سم', '٦١ سم', '١٤٤ سم'],
                    ['M', '١٠٢ سم', '٦٢ سم', '١٤٦ سم'],
                    ['L', '١٠٨ سم', '٦٣ سم', '١٤٨ سم'],
                    ['XL', '١١٤ سم', '٦٤ سم', '١٥٠ سم'],
                  ].map(([sz, bust, sleeve, len]) => (
                    <div key={sz} className="tabular-nums grid grid-cols-4 py-1.5 text-white/75">
                      <span className="font-semibold text-white">{sz}</span>
                      <span>{bust}</span>
                      <span>{sleeve}</span>
                      <span>{len}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Fabric & Modesty Specifications */}
            <ul className="mt-6 space-y-2 border-t border-white/10 pt-5 text-xs text-white/75">
              {product.fabricDetailsAr.map((detail) => (
                <li key={detail} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-white/70" />
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => {
              onAddToCart(product, selectedSwatch, selectedSize);
              onClose();
            }}
            className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-bold text-[#2A1B55] transition-opacity hover:opacity-90"
          >
            <span>أضيفي إلى الحقيبة · {formatEgp(product.priceEgp)}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
