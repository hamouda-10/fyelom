export interface FabricSwatch {
  id: string;
  nameAr: string;
  adjectiveAr: string;
  hex: string;
  linear: [number, number, number];
}

export type DressSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export type ProductCategory = 'الكل' | 'فساتين ساتان' | 'عبايات سهرة' | 'فساتين مناسبات' | 'إطلالات فاخرة';

export interface Product {
  id: string;
  nameAr: string;
  subtitleAr: string;
  category: Exclude<ProductCategory, 'الكل'>;
  priceEgp: number;
  originalPriceEgp?: number;
  defaultSwatchId: string;
  availableSwatches: string[];
  sizes: DressSize[];
  descriptionAr: string;
  fabricDetailsAr: string[];
  imageMode: 'static' | 'recolor-studio' | 'recolor-garment';
  imageUrl: string;
  recolorSwatchId?: string;
  supportsTurntable?: boolean;
  tag?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  nameAr: string;
  priceEgp: number;
  swatchId: string;
  swatchNameAr: string;
  swatchHex: string;
  size: DressSize;
  quantity: number;
  imageUrl: string;
  imageMode: Product['imageMode'];
}

export interface EgyptianGovernorate {
  id: string;
  nameAr: string;
  shippingEgp: number;
  deliveryDaysAr: string;
}

export interface SavedOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  paymentMethodLabel: string;
  items: CartItem[];
  subtotalEgp: number;
  discountEgp: number;
  shippingEgp: number;
  totalEgp: number;
  statusAr: string;
}

export const STUDIO_ASSETS = {
  modelFront: '/src/assets/images/vellum_model_front_1796390801756.jpg',
  modelSide: '/src/assets/images/vellum_model_side_1796390936459.jpg',
  modelBack: '/src/assets/images/vellum_model_back_1796390936934.jpg',
  garmentIvory: '/src/assets/images/vellum_garment_ivory_1796390936817.jpg',
  catalogPlum: '/src/assets/images/vellum_catalog_plum_1796390937952.jpg',
  catalogNavy: '/src/assets/images/vellum_catalog_navy_1796390939327.jpg',
} as const;

export const FABRIC_SWATCHES: FabricSwatch[] = [
  {
    id: 'black',
    nameAr: 'أسود حالك',
    adjectiveAr: 'الأسود الحالك',
    hex: '#0C0C10',
    linear: [0.04, 0.04, 0.05],
  },
  {
    id: 'plum',
    nameAr: 'برقوقي ملكي',
    adjectiveAr: 'البرقوقي الملكي',
    hex: '#5A1650',
    linear: [0.37, 0.085, 0.32],
  },
  {
    id: 'navy',
    nameAr: 'كحلي ليلي',
    adjectiveAr: 'الكحلي الليلي',
    hex: '#1C2A6E',
    linear: [0.11, 0.165, 0.44],
  },
  {
    id: 'mauve',
    nameAr: 'موف ناعم',
    adjectiveAr: 'الموف الناعم',
    hex: '#A5587F',
    linear: [0.66, 0.35, 0.51],
  },
  {
    id: 'ivory',
    nameAr: 'عاجي لؤلؤي',
    adjectiveAr: 'العاجي اللؤلؤي',
    hex: '#EDE6D6',
    linear: [0.96, 0.9, 0.8],
  },
  {
    id: 'sage',
    nameAr: 'زيتوني هادئ',
    adjectiveAr: 'الزيتوني الهادئ',
    hex: '#8A9A82',
    linear: [0.54, 0.61, 0.51],
  },
];

export const DRESS_SIZES: DressSize[] = ['XS', 'S', 'M', 'L', 'XL'];

export const FREE_SHIPPING_THRESHOLD_EGP = 5000;

export const EGYPTIAN_GOVERNORATES: EgyptianGovernorate[] = [
  { id: 'cairo', nameAr: 'القاهرة', shippingEgp: 85, deliveryDaysAr: '٢٤ – ٤٨ ساعة' },
  { id: 'giza', nameAr: 'الجيزة', shippingEgp: 85, deliveryDaysAr: '٢٤ – ٤٨ ساعة' },
  { id: 'alexandria', nameAr: 'الإسكندرية', shippingEgp: 95, deliveryDaysAr: '٢ – ٣ أيام عمل' },
  { id: 'dakahlia', nameAr: 'الدقهلية (المنصورة)', shippingEgp: 110, deliveryDaysAr: '٢ – ٣ أيام عمل' },
  { id: 'gharbia', nameAr: 'الغربية (طنطا)', shippingEgp: 110, deliveryDaysAr: '٢ – ٣ أيام عمل' },
  { id: 'sharqia', nameAr: 'الشرقية (الزقازيق)', shippingEgp: 110, deliveryDaysAr: '٢ – ٣ أيام عمل' },
  { id: 'qalyubia', nameAr: 'القليوبية', shippingEgp: 95, deliveryDaysAr: '٢٤ – ٤٨ ساعة' },
  { id: 'monufia', nameAr: 'المنوفية', shippingEgp: 110, deliveryDaysAr: '٢ – ٣ أيام عمل' },
  { id: 'portsaid', nameAr: 'بورسعيد', shippingEgp: 115, deliveryDaysAr: '٢ – ٤ أيام عمل' },
  { id: 'ismailia', nameAr: 'الإسماعيلية', shippingEgp: 115, deliveryDaysAr: '٢ – ٤ أيام عمل' },
  { id: 'suez', nameAr: 'السويس', shippingEgp: 115, deliveryDaysAr: '٢ – ٤ أيام عمل' },
  { id: 'assiut', nameAr: 'أسيوط', shippingEgp: 130, deliveryDaysAr: '٣ – ٤ أيام عمل' },
  { id: 'sohag', nameAr: 'سوهاج', shippingEgp: 130, deliveryDaysAr: '٣ – ٤ أيام عمل' },
  { id: 'luxor', nameAr: 'الأقصر', shippingEgp: 140, deliveryDaysAr: '٣ – ٥ أيام عمل' },
  { id: 'aswan', nameAr: 'أسوان', shippingEgp: 145, deliveryDaysAr: '٣ – ٥ أيام عمل' },
  { id: 'redsea', nameAr: 'البحر الأحمر (الغردقة)', shippingEgp: 140, deliveryDaysAr: '٣ – ٥ أيام عمل' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'vellum-royal-satin',
    nameAr: 'فستان فيلّوم الساتان الملكي',
    subtitleAr: 'قصة فضفاضة محتشمة بأكمام كاملة · معروض بزاوية ٣٦٠°',
    category: 'فساتين ساتان',
    priceEgp: 4850,
    defaultSwatchId: 'black',
    availableSwatches: ['black', 'plum', 'navy', 'mauve', 'ivory', 'sage'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    descriptionAr:
      'التصميم الأيقوني من دار فيلّوم؛ فستان ساتان حريري طويل بتغطية كاملة وأكمام مسترسلة وياقة مرتفعة ناعمة تمنحك حضوراً هادئاً ينساب مع كل حركة.',
    fabricDetailsAr: [
      'ساتان حريري ثقيل غير شفاف بنسبة ١٠٠٪',
      'بطانة قطنية ناعمة لراحة فائقة طوال اليوم',
      'قصة محتشمة فضفاضة مع سحّاب خلفي مخفي',
      'صُنع بعناية في أتيليه فيلّوم بالقاهرة',
    ],
    imageMode: 'recolor-studio',
    imageUrl: STUDIO_ASSETS.modelFront,
    recolorSwatchId: 'black',
    supportsTurntable: true,
    tag: 'عرض ٣٦٠° مباشر',
  },
  {
    id: 'lilac-silk-abaya',
    nameAr: 'عباءة ليلك الحريرية الفاخرة',
    subtitleAr: 'أكمام كيمونو واسعة مع حزام ساتان متناغم',
    category: 'عبايات سهرة',
    priceEgp: 5600,
    originalPriceEgp: 6200,
    defaultSwatchId: 'plum',
    availableSwatches: ['plum', 'black', 'navy', 'mauve'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    descriptionAr:
      'عباءة سهرة محتشمة من الساتان البرقوقي السائل، مصممة بأكمام واسعة راقية وحزام خصر اختياري يبرز فخامة الثنيات دون أن يفقدها وقارها.',
    fabricDetailsAr: [
      'ساتان سائل بلمعة لؤلؤية هادئة',
      'أكمام واسعة مبطنة لتغطية كاملة ومريحة',
      'يأتي مع طرحة حريرية متطابقة اللون',
      'مثالي للسهرات الراقية والمناسبات الخاصة',
    ],
    imageMode: 'static',
    imageUrl: STUDIO_ASSETS.catalogPlum,
    supportsTurntable: true,
    tag: 'إصدار محدود',
  },
  {
    id: 'cairo-night-pleated',
    nameAr: 'فستان ليل القاهرة بطيّات محتشمة',
    subtitleAr: 'أكمام بأساور هندسية وياقة مرتفعة راقية',
    category: 'فساتين ساتان',
    priceEgp: 5200,
    defaultSwatchId: 'navy',
    availableSwatches: ['navy', 'black', 'plum', 'sage'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    descriptionAr:
      'فستان كحلي ليلي بتفاصيل معمارية دقيقة عند الأكتاف والأساور، مع تنورة منسدلة واسعة تمنح إطلالة محتشمة راقية للقاءات الرسمية والمسائية.',
    fabricDetailsAr: [
      'حرير ساتان فاخر مقاوم للتجعد',
      'أساور أكمام مصقولة بأزرار مغطاة بالقماش',
      'حزام خصر رفيع قابل للإزالة',
      'بطانة داخلية كاملة غير شفافة',
    ],
    imageMode: 'static',
    imageUrl: STUDIO_ASSETS.catalogNavy,
    supportsTurntable: true,
  },
  {
    id: 'ivory-pearl-gala',
    nameAr: 'فستان لؤلؤة العاج للمناسبات',
    subtitleAr: 'قصة كلوش انسيابية بياقة ملكية وأكمام منفوشة',
    category: 'فساتين مناسبات',
    priceEgp: 6150,
    defaultSwatchId: 'ivory',
    availableSwatches: ['ivory', 'mauve', 'sage', 'black'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    descriptionAr:
      'تحفة محتشمة بلون العاج اللؤلؤي، تجمع بين الياقة المرتفعة الناعمة والأكمام الطويلة بأساور محكمة وتنورة واسعة تنسدل بنعومة استثنائية في حفلات الخطوبة والمناسبات.',
    fabricDetailsAr: [
      'ساتان دوشيس فاخر مزدوج الطبقة غير شفاف',
      'أكمام طويلة بأساور عالية محتشمة',
      'تصميم خاص لحفلات عقد القران والسهرات الهادئة',
      'إمكانية تعديل الطول مجاناً قبل الشحن',
    ],
    imageMode: 'recolor-garment',
    imageUrl: STUDIO_ASSETS.garmentIvory,
    recolorSwatchId: 'ivory',
    supportsTurntable: true,
    tag: 'الأكثر طلباً',
  },
  {
    id: 'mauve-velvet-drape',
    nameAr: 'فستان الموف الساتان الكلاسيكي',
    subtitleAr: 'تغطية كاملة بدرجة موف حالمة هادئة',
    category: 'فساتين مناسبات',
    priceEgp: 4650,
    defaultSwatchId: 'mauve',
    availableSwatches: ['mauve', 'plum', 'ivory', 'black'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    descriptionAr:
      'قطعة محتشمة بدرجة الموف الناعم التي تعكس الضوء برقة؛ تصميم مسترسل بالكامل بدون تفاصيل زائدة ليبرز جودة القماش ورقي الحضور.',
    fabricDetailsAr: [
      'ساتان حريري ناعم الملمس بوزن متوسط',
      'تغطية كاملة للذراعين والرقبة بدون أي شفافية',
      'انسيابية ممتازة للنهار والمساء',
      'تنظيف جاف أو غسيل يدوي بارد',
    ],
    imageMode: 'recolor-studio',
    imageUrl: STUDIO_ASSETS.modelSide,
    recolorSwatchId: 'mauve',
    supportsTurntable: true,
  },
  {
    id: 'sage-serene-slip',
    nameAr: 'فستان الساتان الزيتوني الهادئ',
    subtitleAr: 'تصميم نهاري ومسائي محتشم بدرجة زيتوني راقية',
    category: 'إطلالات فاخرة',
    priceEgp: 4300,
    defaultSwatchId: 'sage',
    availableSwatches: ['sage', 'ivory', 'navy', 'black'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    descriptionAr:
      'إطلالة محتشمة معاصرة باللون الزيتوني الهادئ، مصممة بقصة مريحة تسمح بحرية الحركة الكاملة مع الحفاظ على فخامة الساتان المميز لدار فيلّوم.',
    fabricDetailsAr: [
      'ساتان مطفي جزئياً مناسب للنهار والعمل والمناسبات',
      'أكمام طويلة مريحة مع فتحة كم واسعة أنيقة',
      'قماش يسمح بالتنفس ومناسب لأجواء مصر',
      'تغليف هدايا فاخر مع كل طلب',
    ],
    imageMode: 'recolor-studio',
    imageUrl: STUDIO_ASSETS.modelFront,
    recolorSwatchId: 'sage',
    supportsTurntable: true,
  },
];

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}

export function getSwatchById(id: string): FabricSwatch {
  return FABRIC_SWATCHES.find((s) => s.id === id) ?? FABRIC_SWATCHES[0];
}
