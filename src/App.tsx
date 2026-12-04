/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CartItem,
  DressSize,
  FABRIC_SWATCHES,
  FabricSwatch,
  Product,
  PRODUCTS,
  SavedOrder,
} from './data/products';
import { SpatialHero } from './components/SpatialHero';
import { CatalogSection } from './components/CatalogSection';
import { AtelierSection } from './components/AtelierSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrdersModal, SearchModal } from './components/UtilityModals';

const CART_STORAGE_KEY = 'vellum_eg_cart_v1';
const ORDERS_STORAGE_KEY = 'vellum_eg_orders_v1';

export default function App() {
  // Active hero showcase product, swatch, and size
  const [heroProduct, setHeroProduct] = useState<Product>(PRODUCTS[0]);
  const [activeSwatch, setActiveSwatch] = useState<FabricSwatch>(FABRIC_SWATCHES[0]);
  const [selectedSize, setSelectedSize] = useState<DressSize>('S');

  // Shopping bag state with localStorage persistence
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<SavedOrder[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedOrder[]) : [];
    } catch {
      return [];
    }
  });

  const [promoCode, setPromoCode] = useState('');
  const [discountRate, setDiscountRate] = useState(0);

  // Overlays & modals
  const [detailState, setDetailState] = useState<{
    product: Product;
    swatch: FabricSwatch;
  } | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, swatch: FabricSwatch, size: DressSize) => {
      const key = `${product.id}__${swatch.id}__${size}`;
      setCartItems((prev) => {
        const idx = prev.findIndex((item) => item.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
          return next;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            nameAr: product.nameAr,
            priceEgp: product.priceEgp,
            swatchId: swatch.id,
            swatchNameAr: swatch.nameAr,
            swatchHex: swatch.hex,
            size,
            quantity: 1,
            imageUrl: product.imageUrl,
            imageMode: product.imageMode,
          },
        ];
      });
      showToast(`${swatch.nameAr} · مقاس ${size} — أُضيف إلى حقيبتكِ`);
    },
    [showToast]
  );

  const handleQuickAdd = useCallback(
    (product: Product, swatch: FabricSwatch) => {
      handleAddToCart(product, swatch, selectedSize);
    },
    [handleAddToCart, selectedSize]
  );

  const handleTryInTurntable = useCallback(
    (product: Product, swatch: FabricSwatch) => {
      setHeroProduct(product);
      setActiveSwatch(swatch);
      const heroEl = document.getElementById('hero-360');
      heroEl?.scrollIntoView({ behavior: 'smooth' });
      showToast(`عرض ${product.nameAr} باللون ${swatch.nameAr} بزاوية ٣٦٠°`);
    },
    [showToast]
  );

  const handleUpdateQty = useCallback((key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleRemoveItem = useCallback((key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const handleApplyPromo = useCallback((rawCode: string) => {
    const normalized = rawCode.toUpperCase();
    if (normalized === 'VELLUM10' || rawCode === 'فيلم10' || rawCode === 'فيلوم10') {
      setPromoCode('VELLUM10');
      setDiscountRate(0.1);
      return { ok: true, message: 'تم تطبيق خصم ١٠٪ بنجاح!' };
    }
    return { ok: false, message: 'كود الخصم غير صحيح. جرّبي الكود: VELLUM10' };
  }, []);

  const handleOrderComplete = useCallback(
    (order: SavedOrder) => {
      setOrders((prev) => [order, ...prev]);
      setCartItems([]);
      setPromoCode('');
      setDiscountRate(0);
      showToast(`تم تسجيل طلبكِ برقم ${order.orderNumber}`);
    },
    [showToast]
  );

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div dir="rtl" className="min-h-screen bg-[#1A1140] text-white">
      <main>
        {/* Full-screen Interactive 360° Turntable Hero with Throwable Frosted Glass Panels */}
        <SpatialHero
          activeProduct={heroProduct}
          activeSwatch={activeSwatch}
          onSelectSwatch={setActiveSwatch}
          selectedSize={selectedSize}
          onSelectSize={setSelectedSize}
          onAddToCart={handleAddToCart}
          cartCount={totalCartCount}
          orderCount={orders.length}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenOrders={() => setIsOrdersOpen(true)}
          toastMessage={toastMessage}
        />

        {/* Complete Arabic Modest Luxury Storefront Catalog */}
        <CatalogSection
          onSelectProductDetail={(product, swatch) => setDetailState({ product, swatch })}
          onTryInTurntable={handleTryInTurntable}
          onQuickAdd={handleQuickAdd}
        />

        {/* Craftsmanship, Egyptian Local Payment Trust & Footer */}
        <AtelierSection />
      </main>

      {/* Product Detail Quick-View Modal */}
      <ProductDetailModal
        product={detailState?.product ?? null}
        initialSwatch={detailState?.swatch ?? activeSwatch}
        onClose={() => setDetailState(null)}
        onAddToCart={handleAddToCart}
        onTryInTurntable={handleTryInTurntable}
      />

      {/* Slide-Over Arabic Shopping Bag */}
      <CartDrawer
        isOpen={isCartOpen}
        items={cartItems}
        promoCode={promoCode}
        discountRate={discountRate}
        onApplyPromo={handleApplyPromo}
        onRemovePromo={() => {
          setPromoCode('');
          setDiscountRate(0);
        }}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClose={() => setIsCartOpen(false)}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      {/* Egyptian Local Checkout Modal (COD / InstaPay / Wallets / Cards / ValU) */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        items={cartItems}
        discountRate={discountRate}
        promoCode={promoCode}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderComplete={handleOrderComplete}
      />

      {/* Live Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={(product, swatch) => setDetailState({ product, swatch })}
      />

      {/* Order History & Tracking Modal */}
      <OrdersModal
        isOpen={isOrdersOpen}
        orders={orders}
        onClose={() => setIsOrdersOpen(false)}
      />
    </div>
  );
}
