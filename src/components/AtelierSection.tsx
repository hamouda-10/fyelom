import React from 'react';
import { FREE_SHIPPING_THRESHOLD_EGP, formatEgp } from '../data/products';

export const AtelierSection: React.FC = () => {
  return (
    <>
      {/* Craftsmanship & Modest Couture Philosophy */}
      <section
        id="atelier"
        className="border-t border-white/10 bg-[#170F3A] px-4 py-20 sm:px-6 lg:px-10 lg:py-24"
      >
        <div className="mx-auto max-w-[1280px]">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-white/60">حرفية دار فيلّوم · القاهرة</p>
            <h2 className="font-ruqaa mt-2 text-balance text-3xl font-bold text-white sm:text-4xl">
              احتشام كامل لا يتنازل عن فخامة الحرير
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-white/75 sm:text-base">
              نختار أقمشة الساتان الثقيلة ذات الانسيابية الطبيعية ونصمّم كل قطعة ببطانة قطنية ناعمة
              وأكمام طويلة وياقات راقية لتمنحكِ ثقة كاملة وراحة تدوم من الصباح حتى السهرة.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-10 border-t border-white/10 pt-10 md:grid-cols-3">
            <div>
              <p className="tabular-nums text-xs font-medium text-white/50">٠١</p>
              <h3 className="font-ruqaa mt-2 text-2xl text-white">تغطية كاملة غير شفافة</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                جميع فساتيننا وعباياتنا مصمّمة بقصّات فضفاضة محتشمة وأكمام كاملة وبطانة داخلية متقنة
                تضمن عدم الشفافية تحت جميع الإضاءات.
              </p>
            </div>

            <div>
              <p className="tabular-nums text-xs font-medium text-white/50">٠٢</p>
              <h3 className="font-ruqaa mt-2 text-2xl text-white">معاينة حقيقية بزاوية ٣٦٠°</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                شاهدِي سقوط القماش وانعكاس الساتان وتناسق اللون المختار من الأمام والجانبين والخلف
                قبل إتمام طلبكِ بكل طمأنينة.
              </p>
            </div>

            <div>
              <p className="tabular-nums text-xs font-medium text-white/50">٠٣</p>
              <h3 className="font-ruqaa mt-2 text-2xl text-white">توصيل سريع واستبدال مجاني</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">
                شحن خلال ٢٤–٤٨ ساعة للقاهرة والجيزة وحتى ٤ أيام لكافة المحافظات، مع إمكانية المعاينة
                واستبدال المقاس مجاناً خلال ١٤ يوماً.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Local Egyptian Payment & Shipping Trust Strip */}
      <section
        id="payment-trust"
        className="border-t border-white/10 bg-[#1A1140] px-4 py-16 sm:px-6 lg:px-10"
      >
        <div className="mx-auto max-w-[1280px]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-medium text-white/60">وسائل دفع محلية آمنة بالجنيه المصري</p>
              <h2 className="font-ruqaa mt-2 text-2xl font-bold text-white sm:text-3xl">
                ادفعي بالطريقة الأنسب لكِ في مصر
              </h2>
            </div>
            <p className="text-xs text-white/70">
              شحن مجاني للطلبات بقيمة{' '}
              <span className="tabular-nums font-semibold text-white">
                {formatEgp(FREE_SHIPPING_THRESHOLD_EGP)}
              </span>{' '}
              أو أكثر · كود خصم ١٠٪:{' '}
              <span className="font-mono font-semibold text-white">VELLUM10</span>
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                title: 'الدفع عند الاستلام',
                desc: 'نقداً أو عبر ماكينة الدفع مع المندوب بعد المعاينة.',
              },
              {
                title: 'إنستا باي (InstaPay)',
                desc: 'تحويل بنكي لحظي بدون رسوم إضافية على عنوان الأتيليه.',
              },
              {
                title: 'محافظ إلكترونية',
                desc: 'فودافون كاش، أورنج كاش، اتصالات كاش ووي باي.',
              },
              {
                title: 'ميزة وفيزا وماستركارد',
                desc: 'دفع مباشر وآمن بالبطاقات البنكية المصرية بالجنيه.',
              },
              {
                title: 'تقسيط فاليو وسهولة',
                desc: 'قسّطي مشترياتك على ٦ أو ١٢ شهراً بأقساط مرنة.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/12 bg-[#21164D]/65 p-5"
              >
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-white/65">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Minimal Editorial Footer */}
      <footer className="border-t border-white/10 bg-[#140D32] px-4 py-12 sm:px-6 lg:px-10">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <span className="font-ruqaa text-2xl font-bold text-white">فيلّوم</span>
            <p className="mt-1 text-xs text-white/55">
              دار الأزياء الساتان المحتشمة · الزمالك، القاهرة، مصر
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-white/65">
            <a href="#hero-360" className="transition-colors hover:text-white">
              العرض ٣٦٠°
            </a>
            <a href="#collection" className="transition-colors hover:text-white">
              التشكيلة
            </a>
            <a href="#atelier" className="transition-colors hover:text-white">
              حرفيتنا
            </a>
            <a href="#payment-trust" className="transition-colors hover:text-white">
              خيارات الدفع
            </a>
          </div>

          <p className="text-xs text-white/45">© ٢٠٢٦ دار فيلّوم للأزياء المحتشمة. جميع الحقوق محفوظة.</p>
        </div>
      </footer>
    </>
  );
};
