import React, { useEffect, useMemo, useState } from 'react';
import {
  FABRIC_SWATCHES,
  FabricSwatch,
  formatEgp,
  getSwatchById,
  Product,
  ProductCategory,
  PRODUCTS,
} from '../data/products';
import { renderRecoloredGarmentCutout, renderRecoloredStudioDataUrl } from '../utils/recolorCanvas';

interface CatalogSectionProps {
  onSelectProductDetail: (product: Product, swatch: FabricSwatch) => void;
  onTryInTurntable: (product: Product, swatch: FabricSwatch) => void;
  onQuickAdd: (product: Product, swatch: FabricSwatch) => void;
}

const CATEGORIES: ProductCategory[] = [
  'الكل',
  'فساتين ساتان',
  'عبايات سهرة',
  'فساتين مناسبات',
  'إطلالات فاخرة',
];

type SortMode = 'featured' | 'price-asc' | 'price-desc';

interface ProductCardImageProps {
  product: Product;
  swatch: FabricSwatch;
}

const ProductCardImage: React.FC<ProductCardImageProps> = ({ product, swatch }) => {
  const [renderedSrc, setRenderedSrc] = useState<string>(product.imageUrl);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setImgError(false);

    if (product.imageMode === 'recolor-studio') {
      renderRecoloredStudioDataUrl(product.imageUrl, swatch, {
        cropCenterStrip: false,
        width: 450,
        height: 600,
      })
        .then((url) => {
          if (!cancelled) setRenderedSrc(url);
        })
        .catch(() => {
          if (!cancelled) setRenderedSrc(product.imageUrl);
        });
    } else if (product.imageMode === 'recolor-garment') {
      renderRecoloredGarmentCutout(product.imageUrl, swatch, {
        keepBackground: true,
        width: 450,
        height: 600,
      })
        .then((url) => {
          if (!cancelled) setRenderedSrc(url);
        })
        .catch(() => {
          if (!cancelled) setRenderedSrc(product.imageUrl);
        });
    } else {
      setRenderedSrc(product.imageUrl);
    }

    return () => {
      cancelled = true;
    };
  }, [product.imageMode, product.imageUrl, swatch]);

  if (imgError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#221750] p-6 text-center">
        <span className="font-ruqaa text-2xl text-white/90">{product.nameAr}</span>
        <span className="mt-2 text-xs text-white/60">{swatch.nameAr}</span>
      </div>
    );
  }

  return (
    <img
      src={renderedSrc}
      alt={`${product.nameAr} — ${swatch.nameAr}`}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
    />
  );
};

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  onSelectProductDetail,
  onTryInTurntable,
  onQuickAdd,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('الكل');
  const [selectedColorFilter, setSelectedColorFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('featured');
  const [cardSwatches, setCardSwatches] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const p of PRODUCTS) {
      map[p.id] = p.defaultSwatchId;
    }
    return map;
  });

  const filteredProducts = useMemo(() => {
    let list = PRODUCTS.filter((p) => {
      const matchCat = selectedCategory === 'الكل' || p.category === selectedCategory;
      const matchColor =
        selectedColorFilter === 'all' || p.availableSwatches.includes(selectedColorFilter);
      return matchCat && matchColor;
    });

    if (sortMode === 'price-asc') {
      list = [...list].sort((a, b) => a.priceEgp - b.priceEgp);
    } else if (sortMode === 'price-desc') {
      list = [...list].sort((a, b) => b.priceEgp - a.priceEgp);
    }
    return list;
  }, [selectedCategory, selectedColorFilter, sortMode]);

  return (
    <section
      id="collection"
      className="relative border-t border-white/10 bg-[#1A1140] px-4 py-20 sm:px-6 lg:px-10 lg:py-28"
    >
      <div className="mx-auto max-w-[1280px]">
        {/* Section Header */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-medium tracking-wider text-white/60">
              مجموعة أتيليه القاهرة · تصاميم محتشمة بالكامل
            </p>
            <h2 className="font-ruqaa mt-2 text-balance text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
              التشكيلة المختارة من الساتان المحتشم
            </h2>
          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-3">
            <label htmlFor="catalog-sort" className="text-xs text-white/65">
              ترتيب حسب:
            </label>
            <select
              id="catalog-sort"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="h-10 rounded-lg border border-white/18 bg-[#221750] px-3.5 text-sm text-white focus:border-white/50 focus:outline-none"
            >
              <option value="featured">الأكثر طلباً</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
            </select>
          </div>
        </div>

        {/* Interactive Filter Controls (Categories + Color Swatch Filter) */}
        <div className="mt-7 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div
            role="tablist"
            aria-label="تصفية حسب النوع"
            className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#221750] p-1.5"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#2A1B55]'
                      : 'text-white/75 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-white/65">اللون:</span>
            <button
              type="button"
              onClick={() => setSelectedColorFilter('all')}
              className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ${
                selectedColorFilter === 'all'
                  ? 'bg-white text-[#2A1B55]'
                  : 'border border-white/18 text-white/75 hover:border-white/40 hover:text-white'
              }`}
            >
              كل الألوان
            </button>
            {FABRIC_SWATCHES.map((sw) => {
              const active = selectedColorFilter === sw.id;
              return (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.nameAr}
                  aria-label={`تصفية بلون ${sw.nameAr}`}
                  aria-pressed={active}
                  onClick={() => setSelectedColorFilter(active ? 'all' : sw.id)}
                  className={`h-7 w-7 rounded-full transition-transform hover:scale-110 ${
                    active ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1A1140]' : 'ring-1 ring-white/30'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              );
            })}
          </div>
        </div>

        {/* 3-Column Uniform Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-16 rounded-2xl border border-white/12 bg-[#221750]/60 p-12 text-center">
            <p className="font-ruqaa text-2xl text-white">لا توجد قطع مطابقة لهذه التصفية حالياً</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('الكل');
                setSelectedColorFilter('all');
              }}
              className="mt-5 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#2A1B55] transition-opacity hover:opacity-90"
            >
              عرض جميع القطع
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => {
              const activeSwatchId = cardSwatches[product.id] ?? product.defaultSwatchId;
              const activeSwatch = getSwatchById(activeSwatchId);

              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#21164D]/70 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:shadow-[0_24px_50px_rgba(6,3,18,0.5)]"
                >
                  {/* Uniform 3:4 Studio Image Area */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#150E36]">
                    <button
                      type="button"
                      onClick={() => onSelectProductDetail(product, activeSwatch)}
                      aria-label={`عرض تفاصيل ${product.nameAr}`}
                      className="block h-full w-full text-right focus-visible:outline-2 focus-visible:outline-white"
                    >
                      <ProductCardImage product={product} swatch={activeSwatch} />
                    </button>

                    {/* Subtle action overlay at bottom of image on hover */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#130b30]/85 via-[#130b30]/25 to-transparent" />
                    <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onTryInTurntable(product, activeSwatch)}
                        className="flex h-9 items-center gap-1.5 rounded-full border border-white/30 bg-[#1A1140]/80 px-3.5 text-xs font-medium text-white transition-colors hover:bg-white hover:text-[#2A1B55]"
                      >
                        <span>معاينة ٣٦٠°</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(product, activeSwatch)}
                        className="flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#2A1B55] transition-opacity hover:opacity-90"
                      >
                        <span>إضافة سريعة</span>
                      </button>
                    </div>
                  </div>

                  {/* Clean Metadata & Price Area (Zero pill spam) */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-white/60">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeSwatch.nameAr}</span>
                        {product.tag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-white/90">{product.tag}</span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectProductDetail(product, activeSwatch)}
                        className="mt-2 block text-right"
                      >
                        <h3 className="text-lg font-semibold text-white transition-colors group-hover:text-white/90">
                          {product.nameAr}
                        </h3>
                      </button>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/65">
                        {product.subtitleAr}
                      </p>
                    </div>

                    {/* Swatches + EGP Tabular Price Row */}
                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                      <div className="flex items-center gap-1.5">
                        {product.availableSwatches.map((swId) => {
                          const sw = getSwatchById(swId);
                          const isCurrent = swId === activeSwatchId;
                          return (
                            <button
                              key={swId}
                              type="button"
                              title={sw.nameAr}
                              aria-label={`اختيار لون ${sw.nameAr} لـ ${product.nameAr}`}
                              onClick={() =>
                                setCardSwatches((prev) => ({ ...prev, [product.id]: swId }))
                              }
                              className={`h-5 w-5 rounded-full transition-transform hover:scale-115 ${
                                isCurrent
                                  ? 'ring-2 ring-white ring-offset-2 ring-offset-[#21164D]'
                                  : 'ring-1 ring-white/25'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          );
                        })}
                      </div>

                      <div className="flex items-baseline gap-2">
                        {product.originalPriceEgp && (
                          <span className="tabular-nums text-xs text-white/45 line-through">
                            {formatEgp(product.originalPriceEgp)}
                          </span>
                        )}
                        <span className="tabular-nums text-base font-bold text-white">
                          {formatEgp(product.priceEgp)}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
