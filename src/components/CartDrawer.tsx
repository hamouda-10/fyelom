import React, { useEffect, useState } from 'react';
import {
  CartItem,
  FREE_SHIPPING_THRESHOLD_EGP,
  formatEgp,
  getSwatchById,
} from '../data/products';
import { renderRecoloredGarmentCutout, renderRecoloredStudioDataUrl } from '../utils/recolorCanvas';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  promoCode: string;
  discountRate: number;
  onApplyPromo: (code: string) => { ok: boolean; message: string };
  onRemovePromo: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClose: () => void;
  onProceedToCheckout: () => void;
}

const CartItemThumb: React.FC<{ item: CartItem }> = ({ item }) => {
  const [src, setSrc] = useState(item.imageUrl);

  useEffect(() => {
    let cancelled = false;
    const swatch = getSwatchById(item.swatchId);
    if (item.imageMode === 'recolor-studio') {
      renderRecoloredStudioDataUrl(item.imageUrl, swatch, {
        cropCenterStrip: true,
        width: 120,
        height: 160,
      }).then((u) => {
        if (!cancelled) setSrc(u);
      });
    } else if (item.imageMode === 'recolor-garment') {
      renderRecoloredGarmentCutout(item.imageUrl, swatch, {
        keepBackground: true,
        width: 120,
        height: 160,
      }).then((u) => {
        if (!cancelled) setSrc(u);
      });
    } else {
      setSrc(item.imageUrl);
    }
    return () => {
      cancelled = true;
    };
  }, [item.imageMode, item.imageUrl, item.swatchId]);

  return (
    <img
      src={src}
      alt={item.nameAr}
      referrerPolicy="no-referrer"
      className="h-24 w-20 shrink-0 rounded-xl bg-[#150E36] object-cover object-top"
    />
  );
};

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  promoCode,
  discountRate,
  onApplyPromo,
  onRemovePromo,
  onUpdateQty,
  onRemoveItem,
  onClose,
  onProceedToCheckout,
}) => {
  const [promoInput, setPromoInput] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, i) => sum + i.priceEgp * i.quantity, 0);
  const discount = Math.round(subtotal * discountRate);
  const netSubtotal = Math.max(0, subtotal - discount);
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_EGP - netSubtotal);
  const progressPct = Math.min(100, (netSubtotal / FREE_SHIPPING_THRESHOLD_EGP) * 100);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = onApplyPromo(promoInput.trim());
    setPromoFeedback(result);
    if (result.ok) setPromoInput('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="حقيبة التسوق"
      className="fixed inset-0 z-50 flex justify-end bg-[#0c0720]/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-r border-white/15 bg-[#1C1245] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/12 px-6 py-5">
          <div>
            <h2 className="font-ruqaa text-2xl font-bold text-white">حقيبة التسوق</h2>
            <p className="tabular-nums mt-0.5 text-xs text-white/60">
              {items.reduce((sum, i) => sum + i.quantity, 0)} قطعة مختارة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق حقيبة التسوق"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/18 text-white transition-colors hover:bg-white hover:text-[#2A1B55]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Free Shipping Progress Indicator */}
        {items.length > 0 && (
          <div className="border-b border-white/10 bg-[#231854] px-6 py-3.5">
            <div className="flex items-center justify-between text-xs text-white/85">
              {remainingForFreeShipping === 0 ? (
                <span className="font-semibold text-white">تهانينا! مؤهلة للشحن المجاني داخل مصر</span>
              ) : (
                <span>
                  أضيفي بقيمة{' '}
                  <span className="tabular-nums font-bold text-white">
                    {formatEgp(remainingForFreeShipping)}
                  </span>{' '}
                  للحصول على شحن مجاني
                </span>
              )}
              <span className="tabular-nums text-white/65">{Math.round(progressPct)}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Item List */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-ruqaa text-2xl text-white">حقيبتكِ فارغة حالياً</p>
              <p className="mt-2 max-w-xs text-sm text-white/65">
                استكشفي فساتين الساتان المحتشمة واختاري اللون والمقاس المناسب لإطلالتك.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#2A1B55] transition-opacity hover:opacity-90"
              >
                العودة للتسوق
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex gap-4 border-b border-white/10 pb-4 last:border-b-0"
                >
                  <CartItemThumb item={item} />

                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white">{item.nameAr}</h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={`حذف ${item.nameAr}`}
                          className="text-xs text-white/50 transition-colors hover:text-white"
                        >
                          حذف
                        </button>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-white/65">
                        <span
                          className="inline-block h-3 w-3 rounded-full ring-1 ring-white/30"
                          style={{ backgroundColor: item.swatchHex }}
                        />
                        <span>{item.swatchNameAr}</span>
                        <span aria-hidden="true">·</span>
                        <span>مقاس {item.size}</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center rounded-full border border-white/20 bg-white/6">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="تقليل الكمية"
                          className="flex h-8 w-8 items-center justify-center text-sm text-white hover:bg-white/12 rounded-r-full"
                        >
                          −
                        </button>
                        <span className="tabular-nums min-w-7 text-center text-xs font-semibold text-white">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label="زيادة الكمية"
                          className="flex h-8 w-8 items-center justify-center text-sm text-white hover:bg-white/12 rounded-l-full"
                        >
                          +
                        </button>
                      </div>

                      <span className="tabular-nums text-sm font-bold text-white">
                        {formatEgp(item.priceEgp * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Totals + Promo Code + Checkout CTA */}
        {items.length > 0 && (
          <div className="border-t border-white/12 bg-[#160E39] px-6 py-5">
            {/* Promo Code Form */}
            {promoCode ? (
              <div className="mb-4 flex items-center justify-between rounded-xl border border-white/15 bg-white/8 px-3.5 py-2.5 text-xs">
                <span className="text-white">
                  كود الخصم مفعّل: <strong className="font-mono">{promoCode}</strong> (خصم ١٠٪)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onRemovePromo();
                    setPromoFeedback(null);
                  }}
                  className="text-white/70 underline hover:text-white"
                >
                  إزالة
                </button>
              </div>
            ) : (
              <form onSubmit={handlePromoSubmit} className="mb-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="كود الخصم (جرّبي VELLUM10)"
                    className="h-10 flex-1 rounded-xl border border-white/18 bg-[#221750] px-3.5 text-xs text-white placeholder:text-white/45 focus:border-white/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-[#2A1B55]"
                  >
                    تطبيق
                  </button>
                </div>
                {promoFeedback && (
                  <p
                    className={`mt-1.5 text-xs ${
                      promoFeedback.ok ? 'text-white/90' : 'text-rose-300'
                    }`}
                  >
                    {promoFeedback.message}
                  </p>
                )}
              </form>
            )}

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between text-white/70">
                <span>المجموع الفرعي</span>
                <span className="tabular-nums">{formatEgp(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between text-emerald-300">
                  <span>الخصم ({promoCode})</span>
                  <span className="tabular-nums">− {formatEgp(discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-white/70">
                <span>الشحن</span>
                <span>
                  {remainingForFreeShipping === 0 ? 'مجاني' : 'يُحسب حسب المحافظة'}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-white/12 pt-3 text-base font-bold text-white">
                <span>الإجمالي المبدئي</span>
                <span className="tabular-nums">{formatEgp(netSubtotal)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-white text-sm font-bold text-[#2A1B55] transition-opacity hover:opacity-90"
            >
              إتمام الطلب والدفع بالجنيه المصري
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
