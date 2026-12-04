import React, { useEffect, useState } from 'react';
import {
  CartItem,
  EGYPTIAN_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD_EGP,
  formatEgp,
  SavedOrder,
} from '../data/products';

interface CheckoutModalProps {
  isOpen: boolean;
  items: CartItem[];
  discountRate: number;
  promoCode: string;
  onClose: () => void;
  onOrderComplete: (order: SavedOrder) => void;
}

type PaymentMethodId = 'cod' | 'instapay' | 'wallet' | 'card' | 'valu';

const PAYMENT_METHODS: Array<{
  id: PaymentMethodId;
  titleAr: string;
  subtitleAr: string;
}> = [
  {
    id: 'cod',
    titleAr: 'الدفع عند الاستلام',
    subtitleAr: 'نقداً أو بالبطاقة عند استلام الطلب ومعاينته',
  },
  {
    id: 'instapay',
    titleAr: 'إنستا باي (InstaPay)',
    subtitleAr: 'تحويل لحظي على vellum.atelier@instapay بدون رسوم',
  },
  {
    id: 'wallet',
    titleAr: 'فودافون كاش / محفظة إلكترونية',
    subtitleAr: 'فودافون كاش · أورنج كاش · اتصالات كاش · وي باي',
  },
  {
    id: 'card',
    titleAr: 'بطاقة بنكية (ميزة / فيزا / ماستركارد)',
    subtitleAr: 'دفع فوري مباشر بالجنيه المصري',
  },
  {
    id: 'valu',
    titleAr: 'تقسيط فاليو / سهولة',
    subtitleAr: 'قسّطي على ٦ أو ١٢ شهراً بالجنيه المصري',
  },
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  items,
  discountRate,
  promoCode,
  onClose,
  onOrderComplete,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorateId, setGovernorateId] = useState('cairo');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('cod');
  const [instapayHandle, setInstapayHandle] = useState('');
  const [walletProvider, setWalletProvider] = useState('فودافون كاش');
  const [walletPhone, setWalletPhone] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardLastFour, setCardLastFour] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [valuMonths, setValuMonths] = useState<6 | 12>(12);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<SavedOrder | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (!confirmedOrder) setStep(1);
    }
  }, [isOpen, confirmedOrder]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!isOpen) return null;

  const selectedGov =
    EGYPTIAN_GOVERNORATES.find((g) => g.id === governorateId) ?? EGYPTIAN_GOVERNORATES[0];

  const subtotal = items.reduce((sum, i) => sum + i.priceEgp * i.quantity, 0);
  const discount = Math.round(subtotal * discountRate);
  const netSubtotal = Math.max(0, subtotal - discount);
  const shipping = netSubtotal >= FREE_SHIPPING_THRESHOLD_EGP ? 0 : selectedGov.shippingEgp;
  const total = netSubtotal + shipping;

  const valuMonthly = Math.ceil((total * (valuMonths === 6 ? 1.04 : 1.08)) / valuMonths);

  const handleClose = () => {
    setConfirmedOrder(null);
    setStep(1);
    onClose();
  };

  const validateStep1 = () => {
    if (customerName.trim().length < 3) {
      setErrorMsg('يرجى إدخال الاسم بالكامل.');
      return false;
    }
    const cleanPhone = phone.replace(/\s+/g, '');
    if (!/^01[0125][0-9]{8}$/.test(cleanPhone)) {
      setErrorMsg('يرجى إدخال رقم موبايل مصري صحيح مكوّن من ١١ رقماً يبدأ بـ 01.');
      return false;
    }
    if (address.trim().length < 8) {
      setErrorMsg('يرجى كتابة العنوان بالتفصيل (الحي، الشارع، رقم العمارة والشقة).');
      return false;
    }
    setErrorMsg(null);
    return true;
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();

    if (paymentMethod === 'instapay' && instapayHandle.trim().length < 3) {
      setErrorMsg('يرجى كتابة حساب إنستا باي أو رقم التحويل المرجعي لتأكيد الطلب.');
      return;
    }
    if (paymentMethod === 'wallet' && !/^01[0125][0-9]{8}$/.test(walletPhone.replace(/\s+/g, ''))) {
      setErrorMsg('يرجى إدخال رقم المحفظة الإلكترونية المصرية بشكل صحيح (١١ رقماً).');
      return;
    }
    if (paymentMethod === 'card' && (cardHolder.trim().length < 3 || cardLastFour.replace(/\s+/g, '').length < 12)) {
      setErrorMsg('يرجى إدخال اسم حامل البطاقة ورقم البطاقة بشكل صحيح.');
      return;
    }

    setErrorMsg(null);
    const chosenMethod = PAYMENT_METHODS.find((m) => m.id === paymentMethod);
    let paymentLabel = chosenMethod?.titleAr ?? 'الدفع عند الاستلام';
    if (paymentMethod === 'wallet') {
      paymentLabel = `${walletProvider} (${walletPhone})`;
    } else if (paymentMethod === 'valu') {
      paymentLabel = `تقسيط فاليو / سهولة (${valuMonths} شهراً × ${formatEgp(valuMonthly)})`;
    } else if (paymentMethod === 'instapay') {
      paymentLabel = `إنستا باي (${instapayHandle})`;
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const order: SavedOrder = {
      orderNumber: `VLM-2026-${randomCode}`,
      createdAt: new Date().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      customerName: customerName.trim(),
      phone: phone.trim(),
      governorate: selectedGov.nameAr,
      address: address.trim(),
      paymentMethodLabel: paymentLabel,
      items: [...items],
      subtotalEgp: subtotal,
      discountEgp: discount,
      shippingEgp: shipping,
      totalEgp: total,
      statusAr: 'تم تأكيد الطلب — جاري التجهيز في أتيليه القاهرة',
    };

    setConfirmedOrder(order);
    setStep(3);
    onOrderComplete(order);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إتمام الطلب"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c0720]/82 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-white/18 bg-[#1C1245] p-6 shadow-2xl sm:p-8"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/12 pb-5">
          <div>
            <h2 className="font-ruqaa text-2xl font-bold text-white sm:text-3xl">
              {step === 3 ? 'تم تأكيد طلبكِ بنجاح' : 'إتمام الطلب والشحن داخل مصر'}
            </h2>
            {step < 3 && (
              <div className="mt-2 flex items-center gap-3 text-xs text-white/65">
                <span className={step === 1 ? 'font-bold text-white' : ''}>
                  ١. بيانات التوصيل
                </span>
                <span aria-hidden="true">/</span>
                <span className={step === 2 ? 'font-bold text-white' : ''}>
                  ٢. وسيلة الدفع بالجنيه المصري
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق نافذة إتمام الطلب"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/18 text-white transition-colors hover:bg-white hover:text-[#2A1B55]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* STEP 1: EGYPTIAN SHIPPING DETAILS */}
        {step === 1 && (
          <form onSubmit={handleContinueToPayment} className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-5">
            <div className="space-y-4 md:col-span-3">
              <div>
                <label htmlFor="chk-name" className="mb-1.5 block text-xs font-medium text-white/80">
                  الاسم بالكامل
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: سارة أحمد محمود"
                  className="h-11 w-full rounded-xl border border-white/18 bg-[#241957] px-4 text-sm text-white placeholder:text-white/40 focus:border-white/55 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="chk-phone" className="mb-1.5 block text-xs font-medium text-white/80">
                    رقم الموبايل المصري
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01012345678"
                    className="tabular-nums h-11 w-full rounded-xl border border-white/18 bg-[#241957] px-4 text-left text-sm text-white placeholder:text-white/40 focus:border-white/55 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="chk-gov" className="mb-1.5 block text-xs font-medium text-white/80">
                    المحافظة
                  </label>
                  <select
                    id="chk-gov"
                    value={governorateId}
                    onChange={(e) => setGovernorateId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/18 bg-[#241957] px-3.5 text-sm text-white focus:border-white/55 focus:outline-none"
                  >
                    {EGYPTIAN_GOVERNORATES.map((gov) => (
                      <option key={gov.id} value={gov.id}>
                        {gov.nameAr} — {netSubtotal >= FREE_SHIPPING_THRESHOLD_EGP ? 'مجاني' : formatEgp(gov.shippingEgp)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="chk-addr" className="mb-1.5 block text-xs font-medium text-white/80">
                  العنوان التفصيلي
                </label>
                <textarea
                  id="chk-addr"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="الحي / المنطقة، اسم الشارع، رقم العمارة، الدور والشقة"
                  className="w-full rounded-xl border border-white/18 bg-[#241957] px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-white/55 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="chk-notes" className="mb-1.5 block text-xs font-medium text-white/80">
                  ملاحظات للمندوب أو تعديل الطول (اختياري)
                </label>
                <input
                  id="chk-notes"
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: الاتصال قبل الوصول بنصف ساعة"
                  className="h-11 w-full rounded-xl border border-white/18 bg-[#241957] px-4 text-sm text-white placeholder:text-white/40 focus:border-white/55 focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                className="flex h-12 w-full items-center justify-center rounded-full bg-white text-sm font-bold text-[#2A1B55] transition-opacity hover:opacity-90"
              >
                المتابعة لاختيار طريقة الدفع
              </button>
            </div>

            {/* Order Summary Sidebar */}
            <div className="rounded-2xl border border-white/12 bg-[#160E39] p-5 md:col-span-2">
              <h3 className="text-sm font-bold text-white">ملخص الطلب</h3>
              <div className="mt-4 space-y-2.5 text-xs text-white/75">
                {items.map((item) => (
                  <div key={item.key} className="flex items-start justify-between gap-2">
                    <span>
                      {item.nameAr} ({item.swatchNameAr} · {item.size}) × {item.quantity}
                    </span>
                    <span className="tabular-nums shrink-0 font-semibold text-white">
                      {formatEgp(item.priceEgp * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2 border-t border-white/12 pt-4 text-xs">
                <div className="flex justify-between text-white/70">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums">{formatEgp(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>خصم ({promoCode})</span>
                    <span className="tabular-nums">− {formatEgp(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-white/70">
                  <span>شحن ({selectedGov.nameAr})</span>
                  <span className="tabular-nums">
                    {shipping === 0 ? 'مجاني' : formatEgp(shipping)}
                  </span>
                </div>
                <div className="flex justify-between text-white/60">
                  <span>مدة التوصيل المتوقعة</span>
                  <span>{selectedGov.deliveryDaysAr}</span>
                </div>
                <div className="flex justify-between border-t border-white/12 pt-3 text-base font-bold text-white">
                  <span>الإجمالي</span>
                  <span className="tabular-nums">{formatEgp(total)}</span>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* STEP 2: EGYPTIAN LOCAL PAYMENT OPTIONS */}
        {step === 2 && (
          <form onSubmit={handleConfirmOrder} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-3">
              {PAYMENT_METHODS.map((pm) => {
                const selected = paymentMethod === pm.id;
                return (
                  <div
                    key={pm.id}
                    className={`rounded-2xl border transition-colors ${
                      selected
                        ? 'border-white/65 bg-[#261A5C]'
                        : 'border-white/14 bg-[#170F3B] hover:border-white/30'
                    }`}
                  >
                    <label className="flex cursor-pointer items-center justify-between gap-4 p-4">
                      <div className="flex items-center gap-3.5">
                        <input
                          type="radio"
                          name="payment-method"
                          checked={selected}
                          onChange={() => {
                            setPaymentMethod(pm.id);
                            setErrorMsg(null);
                          }}
                          className="h-4 w-4 accent-white"
                        />
                        <div>
                          <div className="text-sm font-bold text-white">{pm.titleAr}</div>
                          <div className="mt-0.5 text-xs text-white/65">{pm.subtitleAr}</div>
                        </div>
                      </div>
                      {pm.id === 'valu' && (
                        <span className="tabular-nums shrink-0 text-xs font-semibold text-white">
                          من {formatEgp(valuMonthly)}/شهر
                        </span>
                      )}
                    </label>

                    {/* Method-specific input panels */}
                    {selected && pm.id === 'instapay' && (
                      <div className="border-t border-white/12 px-4 pt-3 pb-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#1A1140] px-3.5 py-2.5">
                          <span className="text-white/75">عنوان التحويل الفوري (IPA):</span>
                          <span dir="ltr" className="font-mono font-semibold text-white">
                            vellum.atelier@instapay
                          </span>
                        </div>
                        <input
                          type="text"
                          value={instapayHandle}
                          onChange={(e) => setInstapayHandle(e.target.value)}
                          placeholder="اكتبي اسم حسابكِ على إنستا باي أو رقم العملية المرجعي"
                          className="mt-3 h-10 w-full rounded-xl border border-white/20 bg-[#1A1140] px-3.5 text-xs text-white placeholder:text-white/45 focus:border-white/60 focus:outline-none"
                        />
                      </div>
                    )}

                    {selected && pm.id === 'wallet' && (
                      <div className="grid grid-cols-1 gap-3 border-t border-white/12 px-4 pt-3 pb-4 sm:grid-cols-2">
                        <select
                          value={walletProvider}
                          onChange={(e) => setWalletProvider(e.target.value)}
                          className="h-10 rounded-xl border border-white/20 bg-[#1A1140] px-3 text-xs text-white focus:outline-none"
                        >
                          <option value="فودافون كاش">فودافون كاش</option>
                          <option value="أورنج كاش">أورنج كاش</option>
                          <option value="اتصالات كاش">اتصالات كاش</option>
                          <option value="وي باي">وي باي (WE Pay)</option>
                        </select>
                        <input
                          type="tel"
                          dir="ltr"
                          value={walletPhone}
                          onChange={(e) => setWalletPhone(e.target.value)}
                          placeholder="010xxxxxxxx"
                          className="tabular-nums h-10 rounded-xl border border-white/20 bg-[#1A1140] px-3.5 text-left text-xs text-white placeholder:text-white/45 focus:border-white/60 focus:outline-none"
                        />
                      </div>
                    )}

                    {selected && pm.id === 'card' && (
                      <div className="space-y-3 border-t border-white/12 px-4 pt-3 pb-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            placeholder="الاسم المدون على البطاقة"
                            className="h-10 rounded-xl border border-white/20 bg-[#1A1140] px-3.5 text-xs text-white placeholder:text-white/45 focus:outline-none"
                          />
                          <input
                            type="text"
                            dir="ltr"
                            maxLength={19}
                            value={cardLastFour}
                            onChange={(e) => setCardLastFour(e.target.value)}
                            placeholder="5078 0300 1234 5678"
                            className="tabular-nums h-10 rounded-xl border border-white/20 bg-[#1A1140] px-3.5 text-left text-xs text-white placeholder:text-white/45 focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <input
                            type="text"
                            dir="ltr"
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(e.target.value)}
                            placeholder="MM/YY"
                            className="tabular-nums h-10 rounded-xl border border-white/20 bg-[#1A1140] px-3.5 text-left text-xs text-white placeholder:text-white/45 focus:outline-none"
                          />
                          <input
                            type="password"
                            dir="ltr"
                            maxLength={4}
                            placeholder="CVV"
                            className="tabular-nums h-10 rounded-xl border border-white/20 bg-[#1A1140] px-3.5 text-left text-xs text-white placeholder:text-white/45 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {selected && pm.id === 'valu' && (
                      <div className="border-t border-white/12 px-4 pt-3 pb-4">
                        <div className="flex gap-2">
                          {([6, 12] as const).map((m) => {
                            const monthly = Math.ceil((total * (m === 6 ? 1.04 : 1.08)) / m);
                            return (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setValuMonths(m)}
                                className={`flex-1 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                                  valuMonths === m
                                    ? 'border-white bg-white text-[#2A1B55]'
                                    : 'border-white/20 bg-[#1A1140] text-white'
                                }`}
                              >
                                <span className="tabular-nums">{m} شهور</span> ·{' '}
                                <span className="tabular-nums">{formatEgp(monthly)} / شهرياً</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col-reverse gap-3 border-t border-white/12 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="h-12 rounded-full border border-white/25 px-6 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                العودة لبيانات الشحن
              </button>
              <button
                type="submit"
                className="h-12 flex-1 rounded-full bg-white px-6 text-sm font-bold text-[#2A1B55] transition-opacity hover:opacity-90 sm:flex-none sm:min-w-[260px]"
              >
                تأكيد الطلب · {formatEgp(total)}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: ORDER CONFIRMATION RECEIPT */}
        {step === 3 && confirmedOrder && (
          <div className="mt-6 space-y-6">
            <div className="rounded-2xl border border-white/18 bg-[#241957] p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-4">
                <div>
                  <p className="text-xs text-white/65">رقم تتبع الطلب</p>
                  <p dir="ltr" className="font-mono mt-1 text-xl font-bold text-white">
                    {confirmedOrder.orderNumber}
                  </p>
                </div>
                <div className="text-left">
                  <p className="text-xs text-white/65">الحالة</p>
                  <p className="mt-1 text-sm font-semibold text-white">{confirmedOrder.statusAr}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 text-xs text-white/80 sm:grid-cols-2">
                <div>
                  <p className="text-white/55">العميلة</p>
                  <p className="mt-1 font-semibold text-white">{confirmedOrder.customerName}</p>
                  <p dir="ltr" className="tabular-nums mt-0.5 text-right text-white/75">
                    {confirmedOrder.phone}
                  </p>
                </div>
                <div>
                  <p className="text-white/55">عنوان التوصيل</p>
                  <p className="mt-1 text-white">
                    {confirmedOrder.governorate} — {confirmedOrder.address}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-white/55">طريقة الدفع</p>
                  <p className="mt-1 font-semibold text-white">{confirmedOrder.paymentMethodLabel}</p>
                </div>
              </div>

              <div className="mt-5 border-t border-white/12 pt-4">
                <div className="flex items-center justify-between text-base font-bold text-white">
                  <span>الإجمالي النهائي</span>
                  <span className="tabular-nums">{formatEgp(confirmedOrder.totalEgp)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="flex h-12 w-full items-center justify-center rounded-full bg-white text-sm font-bold text-[#2A1B55] transition-opacity hover:opacity-90"
            >
              العودة إلى المتجر
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
