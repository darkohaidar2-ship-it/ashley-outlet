import React, { useMemo, useState } from 'react';
import {
  X,
  Heart,
  Printer,
  Trash2,
  Copy,
  Check,
  MessageCircle,
  Sparkles,
  ImageOff,
  ExternalLink
} from 'lucide-react';
import AshleyOfficialSeal from './AshleyOfficialSeal';
import { getOptimizedImageUrl } from '../utils/imageUrl';

function resolveModelPricing(m) {
  const orig = Number(m?.originalPrice) || 0;
  const sale = Number(m?.salePrice) || 0;
  const hasDiscount = sale > 0 && orig > sale;
  const active = hasDiscount ? sale : (orig > 0 ? orig : sale);
  const baseline = orig > 0 ? orig : active;
  return {
    active,
    baseline,
    hasDiscount,
    savings: hasDiscount ? orig - sale : 0,
  };
}

export default function WishlistDrawer({
  isOpen,
  onClose,
  wishlistModels = [],
  categories = [],
  collections = [],
  t,
  lang = 'ku',
  seasonalTheme = 'christmas_velvet',
  onRemove,
  onClear,
  onOpenDetails,
  onPrintWishlist,
}) {
  const [copied, setCopied] = useState(false);

  const totals = useMemo(() => {
    let activeTotal = 0;
    let baselineTotal = 0;
    let savingsTotal = 0;
    wishlistModels.forEach((m) => {
      const p = resolveModelPricing(m);
      activeTotal += p.active;
      baselineTotal += p.baseline;
      savingsTotal += p.savings;
    });
    return { activeTotal, baselineTotal, savingsTotal };
  }, [wishlistModels]);

  if (!isOpen) return null;

  const isVelvet = seasonalTheme === 'christmas_velvet';
  const isFrost = seasonalTheme === 'christmas_frost';
  const currency = t?.currency || '$';

  const getCategoryName = (catId) => {
    const cat = categories.find((c) => c.id === catId);
    if (!cat) return '';
    return lang === 'ku' ? (cat.name_ku || cat.name) : lang === 'ar' ? (cat.name_ar || cat.name) : (cat.name_en || cat.name);
  };

  const getCollectionName = (colId) => {
    const col = collections.find((c) => c.id === colId);
    return col ? col.name : '';
  };

  const buildShareText = () => {
    const header =
      lang === 'ar'
        ? `🎄 قائمة المفضلة - Ashley Outlet (${wishlistModels.length} موديلات)`
        : lang === 'en'
          ? `🎄 Ashley Outlet Wishlist (${wishlistModels.length} items)`
          : `🎄 سەبەتەی دڵخوازی ئەلبوومی Ashley Outlet (${wishlistModels.length} مۆدێل)`;
    const lines = wishlistModels.map((m, i) => {
      const { active } = resolveModelPricing(m);
      const priceLabel = active > 0 ? `${active.toLocaleString()} ${currency}` : '—';
      const stockLabel = m.stock > 0 ? `${m.stock} ${t.piece || 'دانە'}` : (t.outOfStock || 'نەماوە');
      return `${i + 1}. ${m.name} — ${priceLabel} (${stockLabel})`;
    });
    const footer =
      lang === 'ar'
        ? `\nالإجمالي: ${totals.activeTotal.toLocaleString()} ${currency}`
        : lang === 'en'
          ? `\nTotal: ${totals.activeTotal.toLocaleString()} ${currency}`
          : `\nکۆی گشتی نرخ: ${totals.activeTotal.toLocaleString()} ${currency}` +
            (totals.savingsTotal > 0 ? `\nداشکاندن / پاشەکەوت: ${totals.savingsTotal.toLocaleString()} ${currency}` : '');
    return `${header}\n${lines.join('\n')}${footer}\n\nASHLEY DK97 • SULAIMANIYAH`;
  };

  const handleCopyQuote = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored on restricted clipboard
    }
  };

  const handleWhatsAppShare = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildShareText())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden no-print">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-sm cursor-pointer animate-fadeIn"
      />

      {/* Slide-over Drawer Panel */}
      <aside
        className={`absolute inset-y-0 end-0 w-full max-w-md shadow-2xl flex flex-col overflow-hidden animate-slideInRight ${
          isVelvet
            ? 'bg-gradient-to-b from-[#2f040a] via-[#210206] to-[#120103] border-s border-amber-300/35 text-white'
            : isFrost
              ? 'bg-gradient-to-b from-sky-50 to-white border-s border-sky-200 text-slate-900'
              : 'bg-white border-s border-slate-200 text-slate-900'
        }`}
      >
        {/* Top Gold Hairline */}
        <div
          className={`h-1 w-full shrink-0 ${
            isVelvet
              ? 'bg-gradient-to-r from-amber-500 via-yellow-200 to-amber-500'
              : isFrost
                ? 'bg-gradient-to-r from-rose-500 via-sky-500 to-rose-500'
                : 'bg-blue-600'
          }`}
        />

        {/* Drawer Header with ASHLEY DK97 Seal */}
        <div
          className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${
            isVelvet
              ? 'bg-black/30 border-amber-300/20'
              : 'bg-slate-50/80 border-slate-200/80'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AshleyOfficialSeal
              variant={isVelvet ? 'velvet' : isFrost ? 'frost' : 'classic'}
              size="sm"
              showLabel={false}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className={`text-sm sm:text-base font-black truncate ${isVelvet ? 'text-amber-100' : 'text-slate-900'}`}>
                  {t?.wishlist || 'سەبەتەی دڵخواز'}
                </h3>
                <span
                  className={`text-[11px] font-black font-mono px-2 py-0.5 rounded-full ${
                    isVelvet
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-rose-600 text-white'
                  }`}
                >
                  {wishlistModels.length}
                </span>
              </div>
              <p className={`text-[10.5px] font-semibold truncate ${isVelvet ? 'text-amber-200/75' : 'text-slate-500'}`}>
                ASHLEY DK97 • مۆدێلە هەڵبژێردراوەکانت
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isVelvet
                ? 'text-amber-200 hover:text-white hover:bg-white/10'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/70'
            }`}
            aria-label={t?.cancel || 'داخستن'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {wishlistModels.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-3 border ${
                  isVelvet
                    ? 'bg-rose-950/60 border-amber-300/30 text-amber-300'
                    : 'bg-rose-50 border-rose-200 text-rose-500'
                }`}
              >
                <Heart className="w-8 h-8" />
              </div>
              <h4 className={`text-sm font-black mb-1 ${isVelvet ? 'text-white' : 'text-slate-900'}`}>
                {t?.wishlistEmpty || 'سەبەتەی دڵخواز هێشتا بەتاڵە'}
              </h4>
              <p className={`text-xs leading-relaxed ${isVelvet ? 'text-amber-100/70' : 'text-slate-500'}`}>
                لەسەر هەر مۆدێلێک کلیک لە نیشانەی دڵ (❤️) بکە بۆ ئەوەی لێرە کۆببنەوە و وەک ئەلبوومی تایبەتی خۆت چاپیان بکەیت یان بیاننێریت.
              </p>
            </div>
          ) : (
            wishlistModels.map((model) => {
              const p = resolveModelPricing(model);
              const catName = getCategoryName(model.categoryId);
              const colName = getCollectionName(model.collectionId);
              return (
                <div
                  key={model.id}
                  className={`flex items-center gap-3 p-2.5 rounded-2xl border transition-all ${
                    isVelvet
                      ? 'bg-white text-slate-900 border-amber-300/45 shadow-lg'
                      : 'bg-white text-slate-900 border-slate-200/90 shadow-sm'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenDetails?.(model)}
                    className="relative w-[72px] h-[72px] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 cursor-pointer group"
                    title={model.name}
                  >
                    {model.image ? (
                      <img
                        src={getOptimizedImageUrl(model.image, 'thumb')}
                        alt={model.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <ImageOff className="w-5 h-5" />
                      </div>
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    {(catName || colName) && (
                      <div className="text-[10px] font-bold text-slate-500 truncate mb-0.5">
                        {catName}
                        {colName ? ` / ${colName}` : ''}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenDetails?.(model)}
                      className="text-xs font-black text-slate-900 hover:text-[#7a0e19] text-start line-clamp-2 leading-snug cursor-pointer flex items-start gap-1"
                    >
                      <span>{model.name}</span>
                      <ExternalLink className="w-3 h-3 opacity-40 shrink-0 mt-0.5" />
                    </button>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-1.5 font-mono">
                        <span className="text-sm font-black text-emerald-700">
                          {p.active > 0 ? `${p.active.toLocaleString()} ${currency}` : '—'}
                        </span>
                        {p.hasDiscount && (
                          <span className="text-[10px] font-bold text-rose-500 line-through">
                            {p.baseline.toLocaleString()} {currency}
                          </span>
                        )}
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          model.stock > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {model.stock > 0 ? `${model.stock} ${t?.piece || 'دانە'}` : (t?.outOfStock || 'نەماوە')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemove?.(model.id)}
                    className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer shrink-0"
                    title={t?.removeFromWishlist || 'لابردن لە سەبەتە'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Summary & Export Footer */}
        {wishlistModels.length > 0 && (
          <div
            className={`p-4 border-t space-y-3 shrink-0 ${
              isVelvet
                ? 'bg-black/45 border-amber-300/25'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            {/* Total & Savings Summary */}
            <div
              className={`p-3 rounded-2xl border space-y-1.5 ${
                isVelvet
                  ? 'bg-[#3b060d]/85 border-amber-300/30'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span className={isVelvet ? 'text-amber-100/80' : 'text-slate-600'}>
                  {t?.totalValue || 'کۆی گشتی نرخ'}:
                </span>
                <span className={`text-base font-black font-mono ${isVelvet ? 'text-amber-300' : 'text-slate-900'}`}>
                  {totals.activeTotal.toLocaleString()} {currency}
                </span>
              </div>

              {totals.savingsTotal > 0 && (
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={isVelvet ? 'text-emerald-300' : 'text-emerald-700'}>
                    ✨ {t?.totalSavings || 'پاشەکەوتکراوی داشکاندن'}:
                  </span>
                  <span className={`font-mono font-black ${isVelvet ? 'text-emerald-300' : 'text-emerald-700'}`}>
                    {totals.savingsTotal.toLocaleString()} {currency}
                  </span>
                </div>
              )}
            </div>

            {/* Primary Print Wishlist Album CTA */}
            <button
              type="button"
              onClick={() => onPrintWishlist?.(wishlistModels)}
              className={`w-full py-3 px-4 rounded-2xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98] cursor-pointer ${
                isVelvet
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 text-slate-950 hover:brightness-105'
                  : 'bg-[#7a0e19] hover:bg-rose-900 text-white'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>{t?.wishlistPrint || 'چاپکردنی ئەلبوومی دڵخواز (A4)'}</span>
              <Sparkles className="w-3.5 h-3.5" />
            </button>

            {/* Secondary: WhatsApp, Copy, Clear */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleCopyQuote}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                  isVelvet
                    ? 'bg-black/40 hover:bg-black/60 text-amber-100 border-amber-300/25'
                    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (t?.copied || 'کۆپی کرا!') : (t?.copyList || 'کۆپی')}</span>
              </button>

              <button
                type="button"
                onClick={onClear}
                className={`py-2 px-2.5 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                  isVelvet
                    ? 'bg-rose-950/70 hover:bg-rose-900 text-rose-200 border-rose-400/25'
                    : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t?.clearWishlist || 'بەتاڵکردن'}</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
