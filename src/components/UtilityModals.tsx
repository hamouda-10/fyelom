import React, { useEffect, useMemo, useState } from 'react';
import {
  FabricSwatch,
  formatEgp,
  getSwatchById,
  Product,
  PRODUCTS,
  SavedOrder,
} from '../data/products';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product, swatch: FabricSwatch) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRODUCTS;
    return PRODUCTS.filter(
      (p) =>
        p.nameAr.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.subtitleAr.toLowerCase().includes(q) ||
        p.descriptionAr.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="البحث في دار فيلّوم"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0c0720]/80 px-4 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/18 bg-[#1C1245] shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-white/12 px-5 py-4">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-white/65">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحثي عن فستان ساتان، عباءة سهرة، عاجي، برقوقي..."
            className="h-10 flex-1 bg-transparent text-sm text-white placeholder:text-white/45 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
          >
            إغلاق
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4">
          {matches.length === 0 ? (
            <p className="py-10 text-center text-sm text-white/65">
              لا توجد نتائج مطابقة لعبارة «{query}»
            </p>
          ) : (
            <div className="divide-y divide-white/10">
              {matches.map((product) => {
                const defaultSw = getSwatchById(product.defaultSwatchId);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      onSelectProduct(product, defaultSw);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-4 px-3 py-3.5 text-right transition-colors hover:bg-white/8"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{product.nameAr}</p>
                      <p className="mt-0.5 text-xs text-white/60">
                        {product.category} · {defaultSw.nameAr}
                      </p>
                    </div>
                    <span className="tabular-nums shrink-0 text-sm font-bold text-white">
                      {formatEgp(product.priceEgp)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface OrdersModalProps {
  isOpen: boolean;
  orders: SavedOrder[];
  onClose: () => void;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({ isOpen, orders, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="طلباتي السابقة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c0720]/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/18 bg-[#1C1245] p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-center justify-between border-b border-white/12 pb-4">
          <h2 className="font-ruqaa text-2xl font-bold text-white">طلباتي وتتبع الشحن</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق سجل الطلبات"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/18 text-white transition-colors hover:bg-white hover:text-[#2A1B55]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-ruqaa text-2xl text-white">لم يتم تسجيل طلبات بعد</p>
            <p className="mt-2 text-sm text-white/65">
              عند إتمام أول طلب لكِ من دار فيلّوم، سيظهر هنا رقم التتبع وكامل تفاصيل الشحن والدفع.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {orders.map((order) => (
              <div
                key={order.orderNumber}
                className="rounded-2xl border border-white/14 bg-[#241957] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <span dir="ltr" className="font-mono text-sm font-bold text-white">
                      {order.orderNumber}
                    </span>
                    <span className="mx-2 text-white/40">·</span>
                    <span className="text-xs text-white/65">{order.createdAt}</span>
                  </div>
                  <span className="tabular-nums text-sm font-bold text-white">
                    {formatEgp(order.totalEgp)}
                  </span>
                </div>
                <p className="mt-3 text-xs font-medium text-white/90">{order.statusAr}</p>
                <p className="mt-1 text-xs text-white/65">
                  {order.governorate} · {order.paymentMethodLabel}
                </p>
                <div className="mt-3 space-y-1 text-xs text-white/75">
                  {order.items.map((it) => (
                    <div key={it.key} className="flex justify-between">
                      <span>
                        {it.nameAr} ({it.swatchNameAr} · {it.size}) × {it.quantity}
                      </span>
                      <span className="tabular-nums">{formatEgp(it.priceEgp * it.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
